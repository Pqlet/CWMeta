// Build an offline report from the saved games. The HTML has no runtime dependencies.
import {readFile,writeFile} from 'node:fs/promises';
import {gameFor} from '../training/season-arena.mjs';
import {schedule,summarize,unpack} from '../training/compare-history.mjs';
import {finalDeals} from '../training/compare-release.mjs';
import {byEra} from '../training/train-history.mjs';

export function rowsFor(report){
  const rows=schedule(finalDeals);
  const {byDeck}=summarize(rows,unpack(rows,1,report.test.results));
  return Object.entries(byEra).flatMap(([era,ids])=>{
    const {decks,season}=gameFor(era).data;
    return ids.map(id=>({
      era,id,date:season.label,name:decks[id].name,player:decks[id].player,
      updated:report.selected[id]!=='previous',...byDeck[id]
    }));
  });
}
export function renderPage(html,report){
  const content=rowsFor(report).map(d=>JSON.stringify(d).replaceAll('<','\\u003c')).join(',\n');
  const marker=/\/\*scores\*\/[\s\S]*?\/\*end scores\*\//;
  if(!marker.test(html))throw Error('Missing scores in report');
  return html.replace(marker,()=>'/*scores*/[\n'+content+'\n]/*end scores*/');
}
if(import.meta.main){
  const out=new URL('../docs/bots.html',import.meta.url);
  const report=JSON.parse(await readFile(new URL('../training/release-results.json',import.meta.url),'utf8'));
  await writeFile(out,renderPage(await readFile(out,'utf8'),report));
}
