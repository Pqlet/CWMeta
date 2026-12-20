// Generate a reference from the actual playable arrays to avoid roster drift.
import {writeFile} from 'node:fs/promises';
import {loadSeason} from '../tests/season-loader.mjs';

const game='https://pqlet.github.io/CWMeta/';
const context={
  tgt:'Patron Warrior could attack with fresh copies before the [October Warsong change](https://hearthstone.blizzard.com/en-us/news/19921310/hearthstone-patch-32010604-patch-notes-10-20-2015). This selection covers the ATLC finals and BlizzCon qualifiers. Constructed predates the Standard rotation.',
  kara:'Start with the [2016 World Championship group stage](https://www.hearthpwn.com/news/1810-blizzcon-2016-group-stage-decklists-groups). Specialist ladder lists from ShtanUdachi and SilverName add other ways to play Control Warrior. The September and November lists are shown with their original dates. Face Hunter uses Breath’s tournament lineup. The earlier ranked list remains in the source archive.',
  gangs:'The HCT Europe Winter lineups feature Reno Warlock, aggressive Shaman and Pirate Warrior. The [contemporary ladder report](https://www.vicioussyndicate.com/vs-data-reaper-report-36/) adds context. SilverName’s January stream and other January lists use the same pre-balance card pool.',
  ungoro:'DreamHack Austin and the HCT Spring playoffs cover the early Quest environment. Rage’s Quest Mage adds a documented Legend combo list. Quest Rogue still needs four plays before the [July change](https://hearthstone.blizzard.com/en-us/news/20904301).',
  kft:'HCT Europe Summer and early expansion ladder lists cover the period before the [September 18 balance patch](https://hearthstone.blizzard.com/en-us/news/21037556/hearthstone-update-september-18-9-18-2017). Fiery War Axe costs 2, Spreading Plague costs 5 and Innervate grants 2 mana. See the [period ladder report](https://www.vicioussyndicate.com/vs-data-reaper-report-62/).'
};
const lines=['# Historical decks','',
  'Select the date above **Choose Your Hero**. Pick a hero, select a deck and press **Battle**. Use **View deck** for the list and its source. A friend link carries the date too.','',
  'Each date has 20 distinct 30-card lineups. The selection favors tournament lists, pro players, recorded streams and documented Legend finishes. A player’s result applies only to the cited list. The tables make no claim about a universal win-rate ranking.','',
  'Dates label a rules period. The source column identifies the event, player or ladder result. The deck links open the corresponding list in the game.',''];
for(const id of Object.keys(loadSeason().seasons)){
  const {data,history}=loadSeason(id);
  const s=data.season;
  lines.push('## ['+s.label+' · '+s.title+']('+game+'?meta='+id+')','',context[id],'',
    '[Browse the '+data.pools.collectible.length+' supported cards]('+game+'?meta='+id+'&pool=catalog) · [Dated card data, build '+s.patch+'](https://api.hearthstonejson.com/v1/'+s.patch+'/enUS/cards.collectible.json)','','| Deck | Source | Why this list |','|---|---|---|');
  for(const [key,d] of Object.entries(data.decks)){
    const h=history[key];
    const by=h.by+(h.date?' · '+h.date:'');
    lines.push('| ['+h.name+']('+game+'?meta='+id+'&list='+key+') | ['+by+']('+h.source+') | '+d.tip+' |');
  }
  lines.push('');
}
lines.push('## Scope','',
  'CWMeta uses the cards it supports from each period. Random effects draw from the supported subset. A complete historical client has more outcomes. Several cards share paintings. The bot uses existing strategy profiles and extra rules for the new mechanics. It has not been trained separately on every list.','',
  'The browser and room server use the same rules. To rebuild both, run `node build.mjs` and `node server/build.mjs`. Run `node --test tests/seasons.test.mjs` for the lineups and rules, then `node tests/seasons.cjs` for the browser checks. Run `node tools/season-guide.mjs` to refresh these tables.','');
await writeFile(new URL('../guide/seasons.md',import.meta.url),lines.join('\n'));
