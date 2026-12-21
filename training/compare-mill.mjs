// Separate follow-up after the main test. These games never change a policy.
import {readFile,writeFile} from 'node:fs/promises';
import {deck,dir,keys,meta,roster,seedFor,load} from './train-history.mjs';
import {match,summarize} from './compare-history.mjs';
import {encode} from './compare-seasons.mjs';
import {pool} from './season-arena.mjs';

export const settings={start:400000,repeats:4,nodes:240};
export const mill=keys.filter(k=>deck(k).tab==='Mill');
export function extraMatches(){
  const rows=[];
  for(let i=0;i<settings.repeats;i++)for(const a of mill){
    const era=meta[a];
    for(const b of roster[era])for(let first=0;first<2;first++)
      rows.push({era,a,b,first,seed:seedFor(settings.start+rows.length),nodes:settings.nodes,both:false});
  }
  return rows;
}
if(import.meta.main){
  const selection=await load('validation.json');
  const recorded=JSON.parse(await readFile(new URL('results.json',dir),'utf8'));
  if(mill.some(k=>recorded.validation.winner[k]!==selection.winner[k]))throw Error('Use the original checkpoints');
  const team=pool(Number(process.env.CWM_WORKERS||7));
  const jobs=extraMatches();
  const results=[];
  try{
    for(let i=0;i<jobs.length;i+=156){
      const rows=jobs.slice(i,i+156).map(row=>match(row,[selection.challenger]));
      results.push(...await team.play(rows));
      console.log('Mill',2*results.length,'of',jobs.length*2);
    }
    const {total,byDeck}=summarize(jobs,results);
    const decks=Object.fromEntries(mill.map(k=>[k,byDeck[k]]));
    const report={...settings,results:encode(results),total,decks};
    await writeFile(new URL('mill-results.json',dir),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(total));
    for(const id of mill)console.log(id,JSON.stringify(decks[id]));
  }finally{await team.close();}
}
