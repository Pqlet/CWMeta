// The first experiment remains frozen. A larger Mill check found different
// results for Warrior and Rogue. Lock this second selection before testing it
// on a completely new schedule, including every non-Mill list.
import {writeFile} from 'node:fs/promises';
import {pool} from './season-arena.mjs';
import {baseline,dir,keys,load,previous,table} from './train-history.mjs';
import {change,match,render,schedule,summarize} from './compare-history.mjs';
import {mill} from './compare-mill.mjs';
import {encode} from './compare-seasons.mjs';

export const finalDeals={start:500000,nodes:240};
export function releasePolicy(decision,extra){
  const selected={...decision.selected};
  for(const id of mill){
    selected[id]=change(extra.decks[id])>0?decision.winner[id]:'previous';
  }
  const weights=table(k=>selected[k]==='previous'?previous[k]:decision.challenger[k]);
  return {selected,weights};
}
if(import.meta.main){
  const [decision,extra]=await Promise.all([load('validation.json'),load('mill-results.json')]);
  const {selected,weights}=releasePolicy(decision,extra);
  await writeFile(new URL('release.js',dir),render(weights));
  console.log('Locked for release',keys.filter(k=>selected[k]!=='previous').length,'updates');
  const rows=schedule(finalDeals),team=pool(Number(process.env.CWM_WORKERS||7));
  const results=[],start=Date.now();
  try{
    for(let i=0;i<rows.length;i+=160){
      const jobs=rows.slice(i,i+160).map(row=>match(row,[decision.challenger]));
      results.push(...await team.play(jobs));
      console.log('Final',results.flat().length,'of 8170 games',Math.round((Date.now()-start)/1000)+'s');
    }
    const all=summarize(rows,results),live=summarize(rows,results,0,selected);
    const report={baseline,selected,test:{...finalDeals,results:encode(results),total:all.total,
      interval:all.interval,release:live.total,releaseInterval:live.interval}};
    await writeFile(new URL('release-results.json',dir),JSON.stringify(report,null,2)+'\n');
    console.log('Trained',JSON.stringify(all.total),all.interval);
    console.log('Release',JSON.stringify(live.total),live.interval);
  }finally{await team.close();}
}
