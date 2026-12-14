// node tests/duel.mjs [seeds per ordered deck pair] [starting seed index] [--legacy]
// Default compares the deployed weights to c768078. --legacy reproduces
// the earlier comparison of c768078 against bbf8635.
// Each pair of games has identical shuffles, first player and deck assignment.
// Only the two decision policies swap seats. Timing cutoffs are off for replay.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import assert from 'node:assert/strict';
import {bot,data,makeBot,rules as R} from './load.mjs';
import {old,planner,scenario} from './baseline.mjs';

const {legacy,weights}=workerData??{};
const candidate=legacy?planner:weights?makeBot(weights):bot;
const reference=legacy?old:planner;

const keys=Object.keys(data.decks);

function play(a,b,k,seat){
  const g=scenario(a,b,k);
  const policy=i=>i===seat?candidate:reference;
  R.exchange(g,g.players.map((p,i)=>policy(i).opening(p)));
  for(let n=0;g.phase==='play';n++){
    assert.ok(n<1000,'Loop in '+[a,b,k,seat]);
    const move=policy(g.active).choose(g);
    assert.ok(R.act(g,move),'Illegal move in '+[a,b,k,seat]+' '+JSON.stringify(move));
  }
  return g.winner;
}
function compare({a,b,k}){
  return [a,b,k,play(a,b,k,0),play(a,b,k,1)];
}
if(!isMainThread){
  parentPort.postMessage(workerData.jobs.map(compare));
}
export async function contest(n,offset,{legacy=false,weights,threads=5}={}){
  assert.ok(!(legacy&&weights));
  assert.ok(Number.isInteger(n)&&n>0&&Number.isInteger(offset)&&offset>=0);
  const jobs=keys.flatMap(a=>keys.flatMap(b=>Array.from({length:n},(_,i)=>({a,b,k:i+offset}))));
  const workers=Math.min(threads,Math.max(1,availableParallelism()-1));
  const results=await Promise.all(Array.from({length:workers},(_,i)=>new Promise((resolve,reject)=>{
    const task=new Worker(new URL(import.meta.url),{workerData:{legacy,weights,jobs:jobs.filter((_,k)=>k%workers===i)}});
    task.once('message',resolve);task.once('error',reject);
    task.once('exit',code=>{if(code)reject(Error('Comparison worker exited '+code));});
  })));
  const rows=results.flat();
  assert.equal(rows.length,jobs.length);
  const newScore={wins:0,losses:0,draws:0},stats={},pairs={newSweeps:0,oldSweeps:0,sameWinner:0,other:0};
  for(const key of keys)stats[key]=Object.fromEntries(keys.map(k=>[k,[0,0,0]]));
  for(const [a,b,,one,two] of rows){
    if(one===0&&two===1)pairs.newSweeps++;
    else if(one===1&&two===0)pairs.oldSweeps++;
    else if(one===two)pairs.sameWinner++;
    else pairs.other++;
    for(const [deck,enemy,result,seat] of [[a,b,one,0],[b,a,two,1]]){
      const index=result===-1?2:result===seat?0:1;
      stats[deck][enemy][index]++;
      newScore[['wins','losses','draws'][index]]++;
    }
  }
  return {baseline:legacy?'bbf8635':'c768078',n,offset,games:rows.length*2,...newScore,pairs,stats};
}
if(isMainThread&&import.meta.main){
  const n=Number(process.argv[2]||8),offset=Number(process.argv[3]||0);
  const result=await contest(n,offset,{legacy:process.argv.includes('--legacy')});
  const {stats}=result;
  console.log('Per cell: new wins / losses / draws. Columns:',keys.join(' '));
  for(const [deck,vs] of Object.entries(stats)){
    const total=[0,1,2].map(n=>Object.values(vs).reduce((s,c)=>s+c[n],0));
    console.log(deck,total.join('/'),Object.values(vs).map(c=>c.join('/')).join(' '));
  }
  console.log(JSON.stringify(result));
}
