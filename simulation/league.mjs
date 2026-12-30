// CWMeta league. Each game uses the released bot on BOTH sides.
// No training, clock deadline, hidden-card peeking or scripted actions.
import {execFileSync} from 'node:child_process';
import {availableParallelism,constants,setPriority} from 'node:os';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {readRules} from '../tools/game-sources.mjs';

export const revision='910f8386fb471ad8a4ac2ab7970b04575287d69b';
// Keep the published tournament reproducible when more eras are added.
export async function loadSnapshot(commit,kobolds=false){
  const frozen=(await readRules({bot:true,kobolds,source:name=>execFileSync('git',['show',commit+':src/'+name+'.js'],{
    cwd:new URL('../',import.meta.url),encoding:'utf8',windowsHide:true,maxBuffer:5000000
  })})).join('\n');
  const load=new Function('CWSeasonOverride','"use strict";\n'+frozen+'\nreturn {data:CWData,rules:CWRules,bot:CWBot,history:deckHistory,seasons};');
  return {frozen,load};
}
const {frozen,load:loadSeason}=await loadSnapshot(revision);
export const limit=240;
const cache=new Map();
export function game(era){
  if(!cache.has(era))cache.set(era,loadSeason(era));
  return cache.get(era);
}
export const eras=Object.keys(game('kara').seasons);
export function catalog(){
  return eras.flatMap(era=>{
    const {data,history}=game(era);
    return Object.entries(data.decks).map(([id,d])=>({
      era,id,hero:d.heroClass,name:id==='shtan'?'Control Warrior':d.name,player:d.player||history[id].by.split(' · ')[0],source:history[id].source
    }));
  });
}
export function localPairs(decks){
  return decks.flatMap((a,i)=>decks.slice(i+1).flatMap((b,j)=>a.era===b.era?[{era:a.era,a:a.id,b:b.id,i,j:i+j+1}]:[]));
}
export function crossPairs(decks){
  // Keep the two current rulesets hot for a whole block of matches.
  return decks.flatMap((a,i)=>decks.slice(i+1).flatMap((b,j)=>a.era!==b.era?
    [{era:a.era,away:b.era,a:a.id,b:b.id,i,j:i+j+1}]:[]))
    .sort((a,b)=>eras.indexOf(a.era)-eras.indexOf(b.era)||eras.indexOf(a.away)-eras.indexOf(b.away));
}
// Exhibition only. Every action resolves in the acting player's patch,
// including triggered effects. Do not mix the two Discover/summon pools.
// Each ruleset still needs to recognize the other player's board, copies
// and starting list. Add those definitions AFTER that patch built its pools.
export function exhibition(home,away){
  if(home===away||!eras.includes(home)||!eras.includes(away))throw Error('Expected two distinct eras');
  const sides=[loadSeason(home),loadSeason(away)];
  for(const [i,{data}] of sides.entries()){
    const other=game(i?home:away).data;
    Object.assign(data.decks,other.decks);
    for(const [id,d] of Object.entries(other.classes))data.classes[id]??=d;
    for(const [id,c] of Object.entries(other.cards)){
      if(!data.cards[id]||data.cards[id].retired&&!c.retired)data.cards[id]=c;
    }
  }
  return sides;
}
// Separate the league's deals from training, selection and bot comparisons.
// The odd multiplier is a permutation modulo 2^32. Two adjacent games
// reverse the Coin, the next pair reverses the internal player indices.
export function deal(i,j,n){
  const k=15000000+n*65536+i*256+j;
  const seed=(31802673+Math.imul(k,2654435761))>>>0;
  const swap=(n>>1)&1;
  return {seed,swap,first:swap^(n&1)};
}
export function play(engine,a,b,n,i,j,nodes=limit,other=engine){
  const {seed,first,swap}=deal(i,j,n);
  const sides=swap?[other,engine]:[engine,other];
  const R=sides[first].rules;
  const g=R.create(swap?b:a,swap?a:b,seed,first);
  if(!R.exchange(g,g.players.map((p,k)=>sides[k].bot.opening(p))))throw Error('Mulligan failed');
  for(let turn=0;g.phase==='play';turn++){
    if(turn>=1000)throw Error('Action limit');
    const {bot,rules}=sides[g.active];
    const move=bot.choose(g,{nodes});
    if(!rules.act(g,move))throw Error('Illegal action '+JSON.stringify(move));
  }
  if(g.phase!=='over'||![-1,0,1].includes(g.winner))throw Error('Missing result');
  return g.winner<0?'D':g.winner===swap?'W':'L';
}
let current;
async function runBatch(batch){
  const result=[];
  for(const p of batch){
    const {era,away,a,b,i,j,start,nodes,from=0}=p;
    if(away&&(current?.[0].data.seasonId!==era||current?.[1].data.seasonId!==away))current=exhibition(era,away);
    const [engine,other]=away?current:[game(era)];
    let s='';
    for(let n=from+start;n<from+start+2;n++){
      try{s+=play(engine,a,b,n,i,j,nodes,other);}
      catch(e){throw Error(JSON.stringify({era,a,b,n,i,j,nodes})+' '+e.stack);}
    }
    result.push(s);
  }
  return result;
}
if(!isMainThread)parentPort.on('message',async jobs=>parentPort.postMessage(await runBatch(jobs)));
export function pool(limit){
  if(!Number.isInteger(limit)||limit<1)throw Error('Bad worker count');
  const threads=Array.from({length:Math.max(1,Math.min(limit,availableParallelism()-1))},()=>new Worker(new URL(import.meta.url),{execArgv:[]}));
  return {
    async run(jobs){
      let next=0;
      const out=new Array(jobs.length);
      await Promise.all(threads.map(async worker=>{
        while(next<jobs.length){
          const index=next;next+=4;
          const values=await new Promise((resolve,reject)=>{
            worker.once('error',reject);
            worker.once('message',result=>{worker.off('error',reject);resolve(result);});
            worker.postMessage(jobs.slice(index,index+4));
          });
          values.forEach((v,i)=>out[index+i]=v);
        }
      }));
      return out;
    },
    close:()=>Promise.all(threads.map(w=>w.terminate()))
  };
}
export const dir=new URL('../work/league/'+revision.slice(0,7)+'/',import.meta.url);
export async function signature(pairs){
  return createHash('sha256').update(frozen.replaceAll('\r',''))
    .update([play,deal,exhibition].join('\n').replaceAll('\r','')).update(JSON.stringify(pairs)).digest('hex');
}
export async function checkpoint(name,pairs,nodes=limit){
  const fingerprint=await signature(pairs);
  const file=new URL(name+'-'+nodes+'.json',dir);
  const state=await readFile(file,'utf8').then(JSON.parse).catch(e=>{
    if(e.code!=='ENOENT')throw e;
    return {revision,fingerprint,nodes,n:0,results:pairs.map(()=>'')};
  });
  if(state.revision!==revision||state.fingerprint!==fingerprint||state.nodes!==nodes||state.results.length!==pairs.length)throw Error('Incompatible resume file');
  if(!Number.isSafeInteger(state.n)||state.n<0||state.n%2||state.results.some((s,i)=>
    typeof s!=='string'||/[^WLD]/.test(s)||s.length!==2*Math.floor((state.n/2+pairs.length-1-i)/pairs.length))){
    throw Error('Corrupt resume file');
  }
  return state;
}
export async function compete(name,pairs,count,nodes=limit){
  if(!Number.isInteger(count)||count<=0||count%2||count>999)throw Error('Specify an even game count from 2 to 998');
  if(!Number.isInteger(nodes)||nodes<1||nodes>limit)throw Error('Bad preview budget');
  await mkdir(dir,{recursive:true});
  const file=new URL(name+'-'+nodes+'.json',dir),tmp=new URL(name+'-'+nodes+'.tmp',dir);
  const state=await checkpoint(name,pairs,nodes);
  if(state.n>=pairs.length*count)return;
  const team=pool(Number(process.env.CWM_WORKERS||8)),t0=Date.now(),before=state.n;
  try{
    while(state.n<pairs.length*count){
      const offset=state.n/2%pairs.length;
      const start=Math.floor(state.n/(2*pairs.length))*2;
      const jobs=pairs.slice(offset,offset+256).map(p=>({...p,start,nodes}));
      const outcomes=await team.run(jobs);
      for(const [i,s] of outcomes.entries()){
        if(!/^[WLD]{2}$/.test(s)||state.results[offset+i].length!==start)throw Error('Invalid batch');
        state.results[offset+i]+=s;
      }
      state.n+=2*jobs.length;
      await writeFile(tmp,JSON.stringify(state)+'\n');
      await rename(tmp,file);
      const seconds=(Date.now()-t0)/1000;
      console.log(name,state.n,'/',pairs.length*count,'games',Math.round(seconds)+'s',((state.n-before)/seconds).toFixed(2)+'/s');
    }
  }finally{await team.close();}
}
// A Worker executes this module as its own entrypoint on Node 24.
// Only the coordinator may launch the thread pool.
if(isMainThread&&import.meta.main){
  setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL);
  const cross=process.argv.includes('--cross');
  await compete(cross?'cross':'local',(cross?crossPairs:localPairs)(catalog()),Number(process.argv[2]||2));
}
