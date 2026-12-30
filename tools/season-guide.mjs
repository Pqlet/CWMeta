// Generate a reference from the actual playable arrays to avoid roster drift.
import {writeFile} from 'node:fs/promises';
import {loadSeason} from '../tests/season-loader.mjs';

const game='https://pqlet.github.io/CWMeta/';
const context={
  classic:'DreamHack Summer shows how Miracle Rogue, Control Shaman and Ramp Druid worked before the first adventure. Trump and Kolento supply additional Warlock and Paladin lineups.',
  naxx:'The 2014 World Championship featured Handlock, Midrange Shaman and Deathrattle Hunter. Undertaker still gains both Attack and Health.',
  gvg:'The ESL Grand Final lineups include Oil Rogue, Mech Mage and Hybrid Druid. Blade Flurry still hits the opposing hero.',
  brm:'The ESL Season 2 Finals feature Patron Warrior, Handlock and Midrange Druid. Kripp’s earlier Gang Up list adds a way to play Mill Rogue in the same card pool.',
  loe:'The North American Winter Championship featured Midrange Druid and Control Warrior alongside Reno Warlock. Warsong Commander has changed, but Force of Nature still works with Savage Roar.',
  og:'The Americas Spring Championship shows the first Standard rotation. Naxxramas and Goblins vs Gnomes have left the format. Aggro Shaman, Zoo and Tempo Warrior feature prominently.',
  tgt:'Patron Warrior could attack with fresh copies before the [October Warsong change](https://hearthstone.blizzard.com/en-us/news/19921310/hearthstone-patch-32010604-patch-notes-10-20-2015). This selection covers the ATLC finals and BlizzCon qualifiers. Constructed predates the Standard rotation.',
  kara:'Start with the [2016 World Championship group stage](https://www.hearthpwn.com/news/1810-blizzcon-2016-group-stage-decklists-groups). Specialist ladder lists from ShtanUdachi and SilverName add other ways to play Control Warrior. The September and November lists are shown with their original dates. Face Hunter uses Breath’s tournament lineup. The earlier ranked list remains in the source archive.',
  gangs:'The HCT Europe Winter lineups feature Reno Warlock, aggressive Shaman and Pirate Warrior. The [contemporary ladder report](https://www.vicioussyndicate.com/vs-data-reaper-report-36/) adds context. SilverName’s January stream and other January lists use the same pre-balance card pool.',
  ungoro:'DreamHack Austin and the HCT Spring playoffs cover the early Quest environment. Rage’s Quest Mage adds a documented Legend combo list. Quest Rogue still needs four plays before the [July change](https://hearthstone.blizzard.com/en-us/news/20904301).',
  kc:'The [December 28 ladder report](https://www.vicioussyndicate.com/vs-data-reaper-report-74/) shows the early Kobolds field. The lineups below come from December Legend finishes and SeatStory Cup VIII. They cover all nine classes. The sample does not provide a popularity share for each individual lineup. Fiery War Axe costs 3, Spreading Plague costs 6 and Innervate grants 1 mana.',
  kft:'HCT Europe Summer and early expansion ladder lists cover the period before the [September 18 balance patch](https://hearthstone.blizzard.com/en-us/news/21037556/hearthstone-update-september-18-9-18-2017). Fiery War Axe costs 2, Spreading Plague costs 5 and Innervate grants 2 mana. See the [period ladder report](https://www.vicioussyndicate.com/vs-data-reaper-report-62/).'
};
const lines=['# Historical decks','',
  '[Play on GitHub Pages]('+game+') · [Play on the room server](https://cwmeta-rooms.pqlet-cwmeta.workers.dev/play/) · [December matchups](https://cwmeta-rooms.pqlet-cwmeta.workers.dev/play/meta?scope=kc)','',
  'Select the date above **Choose Your Hero**. Pick a hero, select a deck and press **Battle**. Use **View deck** for the list and its source. A friend link carries the date too.','',
  'Each expansion or adventure has one representative rules period, starting with the base game. Each date offers at least 20 distinct 30-card lineups. See [tournament representation and the published lists](fields.md) for the selection method and gaps. Pro, stream and ladder lists add strategies outside the tournament samples.','',
  'For **Cubelock**, choose [posesi with Mountain Giants]('+game+'?meta=kc&list=kc25131) or [Sjow with N’Zoth]('+game+'?meta=kc&list=kc25071). Let Skull of the Man’ari summon Doomguard and attack. Play Carnivorous Cube on Doomguard, then use Dark Pact on the Cube to get two fresh attackers.','',
  'For **Mill Warrior**, play [Dog]('+game+'?list=kft19796) or [Cerwindhunt]('+game+'?list=kft20552). Hold both copies of Dead Man’s Hand. Play one while holding the other to shuffle a fresh copy along with Coldlight Oracle. The cards in your hand stay there. Force draws when the opposing hand is full or the deck is empty.','',
  'For **Mill Rogue**, try [Senfglas with Valeera]('+game+'?list=kft19030), [Kripp with Gang Up]('+game+'?list=brm2083) or [Ryzen]('+game+'?list=loe2903). Replay Coldlight Oracle and save Vanish for a crowded hand.','',
  'Dates label a rules period. The source column identifies the event, player or ladder result. The deck links open the corresponding list in the game.',''];
const games=Object.entries(loadSeason().seasons).map(([id])=>[id,loadSeason(id)]);
lines.push('**'+games.length+' periods · '+games.reduce((n,[,{data}])=>n+data.season.deckCount,0)+' playable lineups**','','## Random cards','',
  'Open **Card pools**. Select an effect, then a class for effects that use it. Search by card name, set, type, class, tribe or ID. Select a card for its full text and painting.','',
  'Every date uses the collectible cards from its own patch and format. The total includes playable hero cards and Quests. Starting portraits and generated tokens are outside the collectible pool. A card that names a particular token can still make it.','',
  '| Date | Collectible | Minions | Spells and Secrets eligible for random casts | Weapons | Hero cards | Quests |',
  '|---|---:|---:|---:|---:|---:|---:|');
for(const [id,{data:{season,pools:p}}] of games){
  const count=fn=>p.collectible.filter(fn).length;
  lines.push('| ['+season.label+']('+game+'?meta='+id+'&pool=catalog) | '+[p.collectible.length,p.minions.length,p.spells.length,p.weapons.length,count(c=>c.type==='Hero'),count(c=>c.quest)].join(' | ')+' |');
}
lines.push('',
  '- A Portal can summon a minion of the printed cost from any class. Summons skip Battlecries. The 2015 Unstable Portal puts a discounted minion into your hand instead.',
  '- [Discover](https://hearthstone.wiki.gg/wiki/Discover) normally offers three different cards. A class card has four times the weight of a neutral card in the historical rules. A [tri-class card](https://hearthstone.wiki.gg/wiki/Lotus_Agents) belongs to its three classes.',
  '- Ordinary random rolls exclude [Quests](https://hearthstone.wiki.gg/wiki/Quest_%28ability%29). Effects that copy actual cards use the specified hand, deck or history. [Elise’s pack](https://hearthstone.wiki.gg/wiki/Elise_the_Trailblazer) gives five non-Quest cards, including at least one Epic or Legendary. Its exact rarity distribution is an approximation.',
  '- Each card has its own illustration. See the [historical artwork](art-direction/production/history.md) and [Kobolds paintings and prompts](art-direction/production/kobolds.md).','');
for(const [id,{data,history}] of games){
  const s=data.season;
  lines.push('## ['+s.label+' · '+s.title+']('+game+'?meta='+id+') · '+s.deckCount+' decks','',context[id],'',
    '[Browse the '+data.pools.collectible.length+' collectible cards]('+game+'?meta='+id+'&pool=catalog) · [Dated card data, build '+s.patch+'](https://api.hearthstonejson.com/v1/'+s.patch+'/enUS/cards.collectible.json)','','| Deck | Source | Why this list |','|---|---|---|');
  for(const [key,d] of Object.entries(data.decks)){
    const h=history[key];
    const by=h.by+(h.date?' · '+h.date:'');
    lines.push('| ['+h.name+']('+game+'?meta='+id+'&list='+key+') | ['+by+']('+h.source+') | '+d.tip+' |');
  }
  lines.push('');
}
lines.push('## Scope','',
  'The catalog tests check the full set of card IDs for each date and exercise every eligible Portal summon. These tests do not establish that every interaction or hidden probability matches the original client. [The computer opponent](bot.md) has been trained and evaluated on the first 230 lists. The 20 December lists use existing bot profiles. The [comparison for the 130 additions](https://pqlet.github.io/CWMeta/bots.html) shows which lists kept their previous settings.','',
  'To refresh the card data, save the twelve linked HearthstoneJSON snapshots under the filenames in `tools/import-pools.mjs`. Run `node tools/import-pools.mjs work/eras` and `node --test tests/random-pools.test.mjs`.','',
  'The browser and room server use the same rules. To rebuild both, run `node build.mjs` and `node server/build.mjs`. Run `node --test tests/seasons.test.mjs` for the lineups and rules, then `node tests/seasons.cjs` for the browser checks. Run `node tools/season-guide.mjs` to refresh these tables.','');
await writeFile(new URL('../guide/seasons.md',import.meta.url),lines.join('\n'));
