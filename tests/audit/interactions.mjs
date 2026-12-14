import {rules as R} from '../load.mjs';
import {cards,pools,table,check,ok,is,keys,stats,cost,attack} from './fixture.mjs';

check('quick','Earlier draw triggers prevent an extra empty-hand draw',(_,k)=>{
  for(const key of ['auctioneer','acolyte']){
    const {q,p,put,play}=table(),u=put(key);
    play(k,key==='auctioneer'?q:u);
    is([p.hand.length,p.deck.length],[1,11]);
  }
});
check('questingAdventurer','A play trigger can save its source from the played spell',({p,put,play})=>{
  const u=put('questingAdventurer',p,{hp:1});
  play('revenge');ok(p.board.includes(u));is(u.hp,1);
});
check('illidanStormrage','Summoned Flame participates in the played Brawl',({p,put,play})=>{
  put('illidanStormrage');put('wisp');play('brawl');is(p.board.length,1);
});
check('knifeJuggler','A minion destroyed by the Battlecry cannot fire afterward',({q,put,play})=>{
  put('knifeJuggler');play('deathwing');is(q.hp,30);
});
check('addledGrizzly','After-summon bonuses apply to the final copied body',({p,put,play})=>{
  put('addledGrizzly');const a=put('wisp');play('facelessManipulator',a);is(stats(p.board[2]),[2,2]);
});
check('waterElemental','Damage prevention blocks the retaliating Freeze',({p,q,put,play,hit})=>{
  put('violet');const u=put('waterElemental',q);play('axe');hit(p,u);
  is(p.hp,30);ok(!p.frozen);
});
check('armorsmith','Simultaneous lethal damage counts every affected friendly minion',({p,put,play})=>{
  put('armorsmith',p,{hp:1});put('wisp');play('revenge');is(p.armor,2);
});
check('mirror','Cannot cast a summon-only spell on a full board',({put,give,legal},k)=>{
  for(let i=0;i<7;i++)put('wisp');
  is(legal('play',give(k)).length,0);
});
check('masterOfEvolution','A transformed minion does not inherit innate Charge from the original',(_,k)=>{
  for(const seed of [123,55555,4444,21]){
    const {play,can}=table(seed);const a=play('boar');play(k,a);
    if(!cards[a.key].swift)ok(!can(a),a.key);
  }
});
check('facelessManipulator','Copying a silenced Charge minion does not grant Charge',({p,q,put,play,can})=>{
  const a=put('boar',q);play('spellbreaker',a);play('facelessManipulator',a);
  ok(!can(p.board.at(-1)));
});
check('bloodthistle','Spell protection also applies to friendly-only spells',({put,give,legal},k)=>{
  put('soggoth');is(legal('play',give(k)).length,0);
});
check('hpShaman','Silencing a Totem does not remove its identity',({p,put,legal})=>{
  p.powerClass='shaman';
  for(const k of ['air','heal','stone','fire'])put(k,p,{silenced:true});
  is(legal('power').length,0);
});
check('hallazealTheAscended','Multiple listeners heal separately and a shield prevents healing',({p,q,put,play})=>{
  p.hp=10;put('hallazealTheAscended');put('hallazealTheAscended');
  play('moonfire',put('argentSquire',q));is(p.hp,10);
  play('missiles');is(p.hp,16);
});
check('masterOfDisguise','Temporary Stealth expires even on a previously hidden target',({put,play,turn})=>{
  const u=put('junglePanther');play('masterOfDisguise',u);turn();ok(!u.hidden);
});
check('keeperOfUldaman','Setting stats cancels an earlier temporary attack modifier',({put,play,end})=>{
  const u=put('wisp');play('abusiveSergeant',u);play('keeperOfUldaman',u);end();is(stats(u),[3,3]);
});
check('frostElemental','A frozen enemy cannot attack its opposing hero',({p,q,put,play,end,can})=>{
  const u=put('wisp',q);play('frostElemental',u);end();ok(!can(u,p));end();end();ok(can(u,p));
});
check('bow','Enemy spell can trigger a Secret and durability gain even if it is also a Secret',({p,play,end})=>{
  play('bow');play('cat');end();play('snake');is(p.gear.uses,3);is(keys(p.board),['panther']);
});
check('vilefinInquisitor','A replacement power clears the Murloc effect',({p,give,play,power,turn})=>{
  play('vilefinInquisitor');power();turn();play('lordJaraxxus');ok(!p.fishPower);
});
check('mysteriousChallenger','An active Secret is skipped and stays in the deck',({p,play,deck})=>{
  p.traps.push('snipe');deck(p,'snipe','cat');play('mysteriousChallenger');
  is(keys(p.deck),['snipe']);is([...p.traps],['snipe','cat']);
});
check('hpWarlock','Life Tap resolves its draw before damage',({p,deck,power,g})=>{
  p.powerClass='warlock';deck(p,'curse','wisp');power();
  is(p.hp,21);is(keys(p.hand),['wisp']);
  is(g.events.filter(e=>e.type==='hp').map(e=>e.n).join(','),'-7,-2');
});
check('auctioneer','A nested fatigue entry keeps final armor after the spell resolves',({g,p,q,deck,put,play})=>{
  deck(p);p.fatigue=2;q.armor=1;put('auctioneer');play('moonfire',q);
  is([p.hp,q.armor],[27,0]);
  is(g.events.filter(e=>['hp','armor'].includes(e.type)).map(e=>e.type).join(','),'hp,armor');
  const latest=g.history.at(-1);
  is([latest.heroes[p.id].hp,latest.heroes[q.id].armor],[27,0]);
});

check('below twins twilightGeomancer cyclopianHorror dreadCorsair facelessShambler infestedTauren abomination crazedWorshipper darkArakkoa chillmaw theCurator tirionFordring volcanicLumberer sparringPartner monkey','Taunt still blocks attacks on cards with additional effects',({p,q,put,play,can,end,deck},k)=>{
  if(k==='theCurator')deck(p,'wisp');
  const u=play(k);ok(u.guard);end();
  const foe=put('boar',q);
  ok(!can(foe,p));ok(can(foe,u));
});
check('idol','A copied Idol discovers for the player who cast it',({p,g,play,take})=>{
  play('idol',undefined,'spell');
  const choices=keys(g.offers[0].cards);is(choices.length,3);
  ok(choices.every(key=>cards[key].deck===p.heroClass));take();
});
check('northshireCleric','A healing draw is logged under its actual source',({g,put,play})=>{
  put('northshireCleric');const a=put('chillwindYeti');play('moonfire',a);play('holyLight',a);
  is(g.history.at(-1).key,'northshireCleric');
});
check('bloodImp','Stealth prevents both opposing attacks and targeted spells',({q,play,put,end,can,legal,give},k)=>{
  const u=play(k);end();ok(!can(put('boar',q),u));ok(!legal('play',give('moonfire',q)).some(a=>a.target===u.id));
});
check('armorsmith','A surviving Armorsmith counts its own hit and ignores shielded damage',({p,put,play})=>{
  put('armorsmith');put('argentSquire');play('revenge');is(p.armor,1);
});
check('deathwingDragonlord','A minion summoned from hand keeps its 1/1 copy modifier',({p,put,give,kill})=>{
  give('azure').small=true;kill(put('deathwingDragonlord'));is(stats(p.board[0]),[1,1]);
});
check('tirionFordring','Shield absorbs one hit before the weapon appears',({p,play,kill})=>{
  const u=play('tirionFordring');play('moonfire',u);is([u.shield,u.hp,p.gear],[false,6,null]);kill(u);is(p.gear.key,'ash');
});
check('chogall','Health costs check survivability, apply once and expire',({p,play,give,legal,turn})=>{
  p.hp=3;play('chogall');const c=give('bash');is(legal('play',c).length,0);
  p.armor=1;ok(legal('play',c).length>0);turn();ok(!p.bloodSpell);
});
check('soulOfTheForest','Granted Deathrattle can be triggered on a previously silenced body',({p,put,play})=>{
  const a=put('wisp',p,{silenced:true});play('soulOfTheForest');play('princessHuhuran',a);is(keys(p.board),['wisp','treant','princessHuhuran']);
});
check('wildPyromancer','Secret damages all minions after casting',({p,q,put,play})=>{
  put('wildPyromancer');put('wisp');put('wisp',q);play('snake');is(keys(p.board),['wildPyromancer']);is(q.board.length,0);
});
