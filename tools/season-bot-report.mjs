// Regenerate the deck-by-deck report from the saved games, without playing new ones.
import {readFile,writeFile} from 'node:fs/promises';
import {loadSeason} from '../tests/season-loader.mjs';

const file=name=>new URL('../'+name,import.meta.url);
const {rosters,test,validation}=JSON.parse(await readFile(file('training/season-results.json'),'utf8'));
const lines=['# Bot results by deck','',
  '[How to read the test](bot.md) · [Raw games](../training/season-results.json)','',
  'Each row compares both bots playing the same deck against the same opponents on the same deals. Each bot played that list 40 times. A draw counts as half a point. The last column shows which settings the selection games chose.','',
  'Forty games give a rough picture. Even a list marked Previous can score differently because the opposing bot changes when the bots swap seats. A multiplier shows how much of a training update passed the tactical checks.',''];
const points=t=>t.wins+.5*t.draws;
for(const [id,keys] of Object.entries(rosters)){
  const {data:{season,decks},history}=loadSeason(id);
  lines.push('## '+season.label,'','| Deck | Player | New points | Previous points | Change | Settings |','|---|---|---:|---:|---:|---|');
  for(const key of keys){
    const deck=decks[key],{candidate,previous}=test.byDeck[key],diff=points(candidate)-points(previous);
    const label=validation.selected[key];
    const blend=validation.mix[label]?.[key];
    const which=label==='previous'?'Previous':(label==='early'?'Early':'Late')+(blend==null?'':' × '+blend);
    lines.push('| ['+deck.name+'](https://pqlet.github.io/CWMeta/?meta='+id+'&list='+key+') | '+
      history[key].by.split(' · ')[0]+' | '+points(candidate)+' | '+points(previous)+' | '+(diff>0?'+':'')+diff+' | '+which+' |');
  }
  lines.push('');
}
await writeFile(file('guide/bot-results.md'),lines.join('\n'));
