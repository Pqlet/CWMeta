// The December 21 release had 100 saved policies. Other lists resolved
// plans[key] || plans[profile] || plans.shtan in src/cpu.js.
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {fields,perturb} from './parameters.mjs';
import {gameFor,pool} from './season-arena.mjs';
import {point} from './train-seasons.mjs';

export const baseline='fc42368a5125c2ef103c5f03fe2f9e9f91a8d3ed';
export const dir=new URL('../work/history-play/',import.meta.url);
const saved=new Function((await readFile(new URL('../src/season-strategy.js',import.meta.url),'utf8'))+'\nreturn CWStrategy;')();
// The original study covered all lists up to and including Frozen Throne.
const seasons=Object.entries(gameFor('kara').seasons).filter(([,s])=>s.patch<=20457).map(([id])=>id);
export const roster=Object.fromEntries(seasons.map(id=>[id,Object.keys(gameFor(id).data.decks)]));
export const byEra=Object.fromEntries(seasons.map(id=>[id,roster[id].filter(k=>!Object.hasOwn(saved,k))]).filter(([,v])=>v.length));
export const keys=Object.values(byEra).flat();
export const meta=Object.fromEntries(seasons.flatMap(id=>roster[id].map(k=>[k,id])));
if(keys.length!==130||Object.keys(meta).length!==230||Object.keys(saved).length!==100)throw Error('Historical roster changed');
export const deck=k=>gameFor(meta[k]).data.decks[k];
export const table=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
export const vector=fn=>Object.fromEntries(fields.map(f=>[f,fn(f)]));
export const previous=Object.fromEntries(Object.keys(meta).map(k=>[k,saved[k]||saved[deck(k).profile]||saved.shtan]));
export const initial=table(k=>({...previous[k]}));
export const config={rounds:20,blocks:4,nodes:48,initialSeed:31802673,signSeed:1000512};
export const family=table(k=>{
  const name=deck(k).name;
  if(/Mill/.test(name))return 'mill';
  if(/Freeze|Anyfin|Malygos|Miracle|Oil Rogue|Patron|Burn/.test(name))return 'combo';
  if(/Token|Zoo|Face|Aggro|Pirate|Mech|Deathrattle Hunter/.test(name))return 'fast';
  if(/Ramp|Jade Druid|Big Priest/.test(name))return 'ramp';
  if(/Control|Reno|Highlander|Handlock|N’Zoth|C’Thun/.test(name))return 'control';
  return 'board';
});
export const related=table(k=>keys.filter(x=>family[x]===family[k]));
export const seedFor=i=>(config.initialSeed+Math.imul(i,2654435761))>>>0;
function signs(round){
  let x=seedFor(config.signSeed+round);
  return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x<0?-1:1;};
}
// 11 is coprime to every roster size here (20, 21, 25).
// Each new list gets two paired openings per block, one from each
// starting position. In mixed eras rotate through the full field, including
// the older fixed bots. Only the target is updated in those matches.
export function batch(round,center){
  const sign=signs(round),size=1-.5*round/(config.rounds-1);
  const jobs=[];
  function append(era,a,b,first,solo){
    const trained=solo?[a]:[a,b];
    const directions=Object.fromEntries([...new Set(trained)].map(k=>[k,vector(sign)]));
    function side(scale){
      const plan={[b]:previous[b]};
      for(const k of Object.keys(directions))plan[k]=perturb(center[k],directions[k],scale);
      return plan;
    }
    const seed=seedFor(round*1000+jobs.length);
    jobs.push({era,a,b,first,seed,nodes:config.nodes,trained,directions,plus:side(size),minus:side(-size)});
  }
  for(let block=round*config.blocks;block<(round+1)*config.blocks;block++){
    for(const [era,ids] of Object.entries(byEra)){
      const all=roster[era],n=all.length;
      for(const [j,a] of ids.entries()){
        if(n===ids.length)append(era,a,all[(j+block*11+3)%n],(block+Math.floor(block/n))%2,false);
        else for(let seat=0;seat<2;seat++){
          // A single plan object cannot give two different settings to
          // the same list. Reserve these mirrors for the comparison.
          const opponents=all.filter(k=>k!==a);
          const b=opponents[(j+11*block+3+seat*9)%opponents.length];
          append(era,a,b,seat,true);
        }
      }
    }
  }
  return jobs;
}
export function update(round,center,velocity,jobs,results){
  if(jobs.length!==results.length)throw Error('Incomplete round');
  const gradient=table(()=>vector(()=>0));
  let changed=0;
  for(const [i,[one,two]] of results.entries()){
    const reward=point(one,0)-point(two,0);
    if(!reward)continue;
    changed++;
    const {trained,directions}=jobs[i];
    for(const k of trained)for(const f of fields)gradient[k][f]+=reward*directions[k][f];
  }
  const mean=(list,f)=>list.reduce((sum,k)=>sum+gradient[k][f],0)/(2*config.blocks*list.length);
  const shared=vector(f=>mean(keys,f));
  const next=table(k=>vector(f=>{
    const gain=.22*mean([k],f)+.40*mean(related[k],f)+.38*shared[f];
    return .35*velocity[k][f]+.65*gain;
  }));
  const step=5-3*round/(config.rounds-1);
  return {changed,velocity:next,weights:table(k=>perturb(center[k],next[k],step))};
}
export async function save(file,data){
  const path=new URL(file,dir),tmp=new URL(file+'.tmp',dir);
  await writeFile(tmp,JSON.stringify(data)+'\n');
  await rename(tmp,path);
}
export const load=async file=>JSON.parse(await readFile(new URL(file,dir),'utf8'));
if(import.meta.main){
  await mkdir(dir,{recursive:true});
  const team=pool(Number(process.env.CWM_WORKERS||7));
  const history=process.argv.includes('--resume')?await load('rounds.json'):[];
  let center=history.at(-1)?.weights||initial;
  let velocity=history.at(-1)?.velocity||table(()=>vector(()=>0));
  const start=Date.now();
  try{
    for(let round=history.length;round<config.rounds;round++){
      const jobs=batch(round,center);
      const results=await team.play(jobs);
      const next=update(round,center,velocity,jobs,results);
      const played=(round+1)*jobs.length*2;
      history.push({round:round+1,played,...next,results});
      await save('rounds.json',history);
      center=next.weights;velocity=next.velocity;
      console.log('Round',round+1,'games',played,'changed pairs',next.changed,'elapsed',Math.round((Date.now()-start)/1000)+'s');
    }
  }finally{await team.close();}
}
