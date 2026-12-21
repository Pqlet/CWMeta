// Reproduce the original 100-list run. Start from exactly the
// fallback the previous release used for that list (including missing profiles).
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {fields,perturb} from './parameters.mjs';
import {gameFor,pool} from './season-arena.mjs';
export const dir=new URL('../work/season-play/',import.meta.url);
// A later addition to the live menu must not reassign the saved match seeds.
export const {rosters}=JSON.parse(await readFile(new URL('season-results.json',import.meta.url),'utf8'));
export const eras=Object.keys(rosters);
export const keys=Object.values(rosters).flat();
if(new Set(keys).size!==keys.length)throw Error('Each deck needs a distinct ID');
export const table=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const vector=fn=>Object.fromEntries(fields.map(f=>[f,fn(f)]));
const meta=Object.fromEntries(eras.flatMap(id=>rosters[id].map(k=>[k,id])));
const deck=k=>gameFor(meta[k]).data.decks[k];
export const initial=table(k=>{
  const {base}=gameFor(meta[k]);
  return {...(base[k]||base[deck(k).profile]||base.shtan)};
});
export const config={rounds:20,blocks:4,nodes:48,initialSeed:206510,signSeed:1017799};
// Related lists share some evidence. Individual decks still receive their own
// updates. These groups are used only during training and never by the client.
export const group=table(k=>{
  const name=deck(k).name;
  if(/Freeze|Quest Mage|Anyfin|Malygos|Miracle|Oil Rogue|Patron/.test(name))return 'combo';
  if(/Token|Zoo|Face|Aggro|Pirate|Mech/.test(name))return 'fast';
  if(/Ramp|Jade Druid|Big Priest/.test(name))return 'ramp';
  if(/Control|Reno|Highlander|Quest Warrior|Handlock|N’Zoth|Shtan|Soggoth|C’Thun/.test(name))return 'control';
  return 'board';
});
const siblings=table(k=>keys.filter(x=>group[x]===group[k]));
// This odd multiplier maps distinct schedule indices to distinct 32-bit seeds.
export const seedFor=index=>(config.initialSeed+Math.imul(index,2654435761))>>>0;
export function schedule(start,blocks){
  const rows=[];
  for(let block=start;block<start+blocks;block++){
    for(const era of eras){
      const ids=rosters[era],n=ids.length;
      // Every n blocks cover every ordered matchup once per era, mirrors included.
      // Reverse who opens on a repeat, and decorrelate adjacent shuffles.
      for(let j=0;j<n;j++){
        const a=ids[j],b=ids[(j+block*7+3)%n];
        rows.push({era,a,b,first:(block+Math.floor(block/n))%2,seed:seedFor(start*keys.length+rows.length)});
      }
    }
  }
  return rows;
}
function signs(round){
  let x=seedFor(config.signSeed+round);
  return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x<0?-1:1;};
}
export function batch(round,center){
  const {blocks,nodes,rounds}=config;
  const sign=signs(round),size=1-.5*round/(rounds-1);
  return schedule(round*blocks,blocks).map(row=>{
    const ids=[...new Set([row.a,row.b])];
    const directions=Object.fromEntries(ids.map(k=>[k,vector(sign)]));
    const offset=scale=>Object.fromEntries(ids.map(k=>[k,perturb(center[k],directions[k],scale)]));
    return {...row,nodes,directions,plus:offset(size),minus:offset(-size)};
  });
}
export const point=(winner,seat)=>winner===-1 ? .5 : Number(winner===seat);
export function update(round,center,velocity,jobs,results){
  const gradient=table(()=>vector(()=>0));
  let changed=0;
  for(const [i,[one,two]] of results.entries()){
    const reward=point(one,0)-point(two,0);
    if(!reward)continue;
    changed++;
    const {a,b,directions}=jobs[i];
    for(const k of [a,b])for(const f of fields)gradient[k][f]+=reward*directions[k][f];
  }
  const mean=(list,f)=>list.reduce((sum,k)=>sum+gradient[k][f],0)/(2*config.blocks*list.length);
  const shared=vector(f=>mean(keys,f));
  const next=table(k=>vector(f=>{
    // A deck sees eight paired openings per round. Pool part of its estimate
    // with related strategies and the whole roster to reduce sampling noise.
    const gain=.18*mean([k],f)+.40*mean(siblings[k],f)+.42*shared[f];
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
  const team=pool(Number(process.env.CWM_WORKERS||6));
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
