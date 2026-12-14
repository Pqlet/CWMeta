import {rules as R} from '../load.mjs';
import {cards,pools,table,check,ok,is,keys,stats,cost,attack} from './fixture.mjs';

const tokens={
  infested:'spider spider',grandmother:'wolf',lion:'hyena hyena',possessedVillager:'shadowbeast',
  harvestGolem:'brokenGolem',dreadsteed:'dreadsteed',infestedTauren:'slime',twilightSummoner:'destroyer',
  cairneBloodhoof:'baine',wobblingRunts:'runt1 runt2 runt3',anubarak:'nerubian',mountedRaptor:null
};
check(Object.keys(tokens).join(' '),'Deathrattle summons in the vacated position',({p,kill,put},k)=>{
  put('boar');const u=put(k);put('wisp');kill(u);
  const mid=tokens[k]?.split(' ')||[p.board[1].key];
  is(keys(p.board),['boar',...mid,'wisp']);ok(!p.board.includes(u));
  if(k==='mountedRaptor')is(cards[mid[0]].cost,1);
  if(k==='anubarak')is(keys(p.hand),[k]);
});
check('thalnos runicEgg lootHoarder pollutedHoarder darkshireLibrarian','Death draws exactly once',({p,kill,put},k)=>{
  const u=put(k);if(k==='thalnos')is(R.magic(p),1);
  kill(u);is(keys(p.hand),['wisp']);is([R.magic(p),p.deck.length],[0,11]);
});
check('fieryBat hugeToad leperGnome corruptedHealbot','Enemy hero damage or healing',({q,kill,put},k)=>{
  q.hp=10;kill(put(k));is(q.hp,k==='corruptedHealbot'?18:k==='leperGnome'?8:9);
});
check('tentacleOfNZoth abomination chillmaw anomalus','Area Deathrattle, both boards and heroes',({q,p,kill,put,give},k)=>{
  const a=put('facelessBehemoth'),b=put('facelessBehemoth',q);
  if(k==='chillmaw'){kill(put(k));is(a.hp,10);give('ysera');}
  kill(put(k));
  const n={tentacleOfNZoth:1,abomination:2,chillmaw:3,anomalus:8}[k];
  is([a.hp,b.hp,q.hp,p.armor],[10-n,10-n,k==='abomination'?28:30,k==='abomination'?38:40]);
});
check('selflessHero zealousInitiate spawnOfNZoth anubisathSentinel','Grant friendly shield or stat bonus on death',({put,kill},k)=>{
  const a=put('wisp'),b=k==='spawnOfNZoth'?put('wisp'):a;
  kill(put(k));
  const n=k==='anubisathSentinel'?4:k==='selflessHero'?1:2;
  is([...stats(a),a.shield,...stats(b)],[n,n,k==='selflessHero',n,n]);
});
check('theBeast sylvanas','Correct owner after death',({p,q,put,kill},k)=>{
  if(k==='sylvanas')put('boar',q);
  kill(put(k));
  is(keys(q.board),k==='theBeast'?['finkle']:[]);is(keys(p.board),k==='sylvanas'?['boar']:[]);
});
check('shiftingShade tombPillager theSkeletonKnight rhonin undercityHuckster','Correct generated, copied or returned cards on death',({p,q,kill,put,deck},k)=>{
  deck(p,'facelessBehemoth');deck(q,'boar');kill(put(k));
  if(k==='undercityHuckster')is(cards[p.hand[0].key].deck,q.heroClass);
  else is(keys(p.hand),k==='rhonin'?Array(3).fill('missiles'):[{shiftingShade:'boar',theSkeletonKnight:k,tombPillager:'coin'}[k]]);
  is(q.deck.length,1);
});
check('tirionFordring southseaSquidface','Death equips or improves the weapon',({p,play,put,kill},k)=>{
  play('axe');const u=put(k);if(u.shield)play('moonfire',u);kill(u);
  is([p.gear.key,p.gear.atk,p.gear.uses],k==='tirionFordring'?['ash',5,3]:['axe',5,2]);
});
check('majordomoExecutus','Death replaces hero, health and power',({p,kill,put})=>{
  kill(put('majordomoExecutus'));is([p.hp,p.maxHp,p.armor,R.powerKind(p)],[8,8,0,'fire']);
});
check('deathwingDragonlord','Deploy only held Dragons with hand buffs, skip Battlecries',({p,give,kill,put})=>{
  give('azure').boost=1;give('wisp');give('ysera');kill(put('deathwingDragonlord'));
  is(keys(p.hand),['wisp']);is(keys(p.board),['azure','ysera']);is(stats(p.board[0]),[5,5]);
});
