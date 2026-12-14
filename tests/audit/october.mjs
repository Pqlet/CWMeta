import {check,is,ok,keys,cards,attack} from './fixture.mjs';

check('arcaneIntellect','draws two in order',({p,play,deck})=>{
  deck(p,'frostbolt','iceLance','iceBarrier');play('arcaneIntellect');
  is(keys(p.hand),['frostbolt','iceLance']);is(keys(p.deck),['iceBarrier']);
});

check('forgottenTorch roaringTorch','shuffles exactly one upgraded copy and scales both hits',({p,q,put,play,deck,use})=>{
  put('thalnos');deck(p);play('forgottenTorch',q);
  is(q.hp,26);is(keys(p.deck),['roaringTorch']);
  is(cards.roaringTorch.cost,3);ok(cards.roaringTorch.token);
  play('arcaneIntellect');
  is(keys(p.hand),['roaringTorch']);
  is(p.hp,29);
  use(p.hand[0],q);is(q.hp,19);is(keys(p.deck),[]);
});

check('iceLance','first freeze, then damage with spell power, then thaw',({p,q,put,play,end,can})=>{
  put('evolvedKobold');
  const target=put('malygos',q);
  play('iceLance',target);ok(target.frozen);is(target.hp,12);
  play('iceLance',target);is(target.hp,6);
  play('frostbolt',q);play('iceLance',q);
  is(q.hp,19);ok(q.frozen);end();ok(!can(target,p));end();
  ok(!target.frozen&&!q.frozen);
});

check('frostNova','freezes hidden and untargetable enemies and enables Doomsayer',({p,q,put,play,end,can})=>{
  const hidden=put('panther',q),guard=put('soggoth',q);
  const own=play('doomsayer');play('frostNova');
  ok(hidden.frozen&&guard.frozen&&!own.frozen);
  end();ok(!can(guard,p));ok(!can(hidden,p));end();
  is(p.board.length+q.board.length,0);
});

check('blizzard','freezes shielded survivors and skips new Deathrattle minions',({q,play,put})=>{
  const own=put('thalnos'),enemy=put('malygos',q),shield=put('horserider',q);
  put('grandmother',q);play('blizzard');
  ok(!own.frozen);is(own.hp,1);
  is(enemy.hp,9);ok(enemy.frozen);ok(shield.frozen&&!shield.shield);
  ok(q.board.some(u=>u.key==='wolf'&&!u.frozen&&u.hp===2));
});

check('flamestrike','only the enemy board takes four plus spell damage',({p,q,put,play})=>{
  const own=put('evolvedKobold'),enemy=put('malygos',q);
  play('flamestrike');is(enemy.hp,6);is(own.hp,2);is([p.hp,q.hp],[30,30]);
});

check('iceBarrier','spells bypass Barrier and a minion attack grants armor before damage',({p,q,put,play,hit,end,g})=>{
  const enemy=put('malygos',q);
  play('iceBlock');play('iceBarrier');p.hp=5;
  ok(g.history.slice(-2).every(r=>r.hidden&&!r.key));end();
  play('fireball',p); // enemy Spell Damage makes this fatal, only Block reveals
  is([p.hp,p.armor],[5,0]);is([...p.traps],['iceBarrier']);
  end();end();hit(enemy,p);is([p.hp,p.armor],[5,4]);is(p.traps.length,0);
});
check('iceBarrier','protects from an attacking hero before Ice Block is needed',({p,q,play,end,hit})=>{
  p.hp=2;play('iceBlock');play('iceBarrier');end();
  play('axe');hit(q,p);is([p.hp,p.armor],[2,5]);is([...p.traps],['iceBlock']);
});

check('iceBlock','prevents the entire lethal hit, locks out enemy targeting, expires before draw',({p,q,play,legal,give,end,deck,put,can,g})=>{
  q.heroClass='mage';p.hp=4;p.armor=2;play('iceBlock');
  const duplicate=give('iceBlock');is(legal('play',duplicate).length,0);
  const enemy=put('boar',q);
  end();play('fireball',p);
  is([p.hp,p.armor],[4,2]);ok(p.iceImmune);ok(!can(enemy,p));
  ok(!legal('power').some(a=>a.target===p.id));
  const spell=give('fireball',q);ok(!legal('play',spell).some(a=>a.target===p.id));
  put('firelord',q);deck(p);end();
  is(g.phase,'play');ok(!p.iceImmune);is([p.hp,p.armor],[4,1]);
  ok(g.history.some(r=>r.key==='firelord'&&r.results.some(x=>x.type==='immune')));
});
check('iceBlock','does not stop own-turn fatigue',({p,g,deck,play})=>{
  p.hp=1;deck(p);play('iceBlock');play('arcaneIntellect');
  is(g.winner,1);is([...p.traps],['iceBlock']);
});
check('iceBlock','can prevent fatigue forced by an opponent',({p,g,deck,play,end})=>{
  p.hp=1;deck(p);play('iceBlock');end();play('oracle');
  ok(p.iceImmune);is([g.phase,p.hp,p.fatigue],['play',1,2]);
  end();is(g.winner,1);
});

check('polymorph','replace the minion without triggering its death',({p,q,put,play})=>{
  const enemy=put('sylvanas',q);put('wisp');play('polymorph',enemy);
  is([enemy.key,enemy.atk,enemy.hp,enemy.maxHp],['sheep',1,1,1]);
  is([q.grave.length,p.board.length],[0,1]);
});
check('arcaneBlast','double only the damage bonus',({q,play,put})=>{
  put('thalnos');const target=put('malygos',q);play('arcaneBlast',target);is(target.hp,8);
});
check('flamewaker','two independent hits per spell, including a Secret, with no spell bonus',({q,play,put})=>{
  put('malygos');play('flamewaker');play('iceBarrier');is(q.hp,28);
  play('missiles');is(q.hp,18);
});
check('preparation','discount one spell and expire on turn change',({p,q,play,use,give,turn})=>{
  play('preparation');play('wisp');const c=give('fireball');use(c,q);
  is(p.mana,9);play('fireball',q);is(p.mana,5);
  play('preparation');turn();play('fireball',q);is(p.mana,6);
});
check('backstab shadowStrike','only undamaged targets, including your own characters',({p,q,put,give,legal,use})=>{
  const foe=put('malygos',q),ally=put('acolyte');
  const back=give('backstab');
  is(Array.from(legal('play',back),a=>a.target),[foe.id,ally.id]);
  use(back,foe);is(foe.hp,10);
  const c=give('shadowStrike');
  is(Array.from(legal('play',c),a=>a.target),[q.id,ally.id,p.id]);
  use(c,q);is(q.hp,25);
});
check('sinisterStrike eviscerate','a prior card triggers Combo and Malygos boosts spell hits',({q,put,play})=>{
  put('malygos');play('eviscerate',q);is(q.hp,23);
  play('sinisterStrike');is(q.hp,15);play('eviscerate',q);is(q.hp,6);
});
check('fanOfKnives shiv','hit enemy minions and draw, then target and draw',({p,q,put,play,deck})=>{
  const own=put('thalnos');put('wisp',q);const foe=put('malygos',q);
  deck(p,'backstab','edwinVanCleef');play('fanOfKnives');
  is([own.hp,q.board.length,q.hp,foe.hp],[1,1,30,10]);
  play('shiv',q);is(q.hp,28);is(keys(p.hand),['backstab','edwinVanCleef']);
});
check('sap','only an enemy minion can be returned',({q,put,give,use,legal})=>{
  const foe=put('sylvanas',q);put('acolyte');const c=give('sap');
  is(Array.from(legal('play',c),a=>a.target),[foe.id]);
  use(c,foe);is(keys(q.hand),['sylvanas']);is(q.grave.length,0);
});
check('si7Agent','requires a prior card for the targeted effect and resets between turns',({q,play,put,turn})=>{
  put('brann');play('si7Agent');is(q.hp,30);play('si7Agent',q);is(q.hp,28);
  turn();play('si7Agent');is(q.hp,28);
});
check('soulfire silverwareGolem darkshireCouncilman','discarded Golem enters play and triggers draw and attack',({p,q,give,put,play,deck})=>{
  const v=put('darkshireCouncilman');put('malchezaarsImp');give('silverwareGolem');deck(p,'doomguard');
  play('soulfire',q);is(q.hp,26);is(keys(p.hand),['doomguard']);is(v.atk,2);
  is(p.board.at(-1).key,'silverwareGolem');
});
check('silverwareGolem','a full row blocks the discarded minion',({p,q,give,play,put})=>{
  for(let i=0;i<7;i++)put('wisp');give('silverwareGolem');play('soulfire',q);
  is([p.hand.length,p.board.length],[0,7]);
});
check('demonfire impGangBoss','buff friendly Demons, damage enemies and summon even on lethal hits',({p,q,put,play})=>{
  const ally=put('impGangBoss'),foe=put('impGangBoss',q);
  play('demonfire',ally);is([ally.atk,ally.hp,p.board.length],[4,6,1]);
  play('demonfire',foe);is([foe.hp,q.board[1].key],[2,'littleImp']);
  play('demonfire',foe);is(keys(q.board),['littleImp','littleImp']);
});
check('forbiddenHealing','spend the remaining mana and heal at twice its value',({p,play})=>{
  p.hp=10;p.mana=7;play('forbiddenHealing',p);is([p.mana,p.hp],[0,24]);
});
check('equality consecration solemnVigil','clear both sides with Pyromancer and discount the draw',({q,p,put,play,turn})=>{
  put('wildPyromancer');put('malygos',q);put('acolyte',q);play('equality');
  is([p.board.length,q.board.length],[0,0]);play('solemnVigil');
  is([p.mana,p.hand.length],[6,2]);put('thalnos');put('acolyte',q);play('consecration');
  is([q.hp,q.board.length,p.board.length],[27,0,1]);turn();play('solemnVigil');is(p.mana,5);
});
check('truesilver','heal on attack before counterattack and lose durability',({p,q,put,hit,play})=>{
  const m=put('azure',q);p.hp=3;play('truesilver');hit(p,m);
  is([p.hp,p.gear.uses,q.board.length],[1,1,0]);
});
check('anyfin','use both graveyards with one ticket per Murloc death, repeat up to the board limit',({p,q,put,play,can})=>{
  put('bluegillWarrior');put('bluegillWarrior',q);put('murlocWarleader');put('murlocWarleader',q);
  p.hp=12;play('equality');play('revenge');is(p.board.length+q.board.length,0);
  p.mana=10;play('anyfin');is(p.board.length,4);
  const fish=p.board.filter(u=>u.key==='bluegillWarrior');
  is(fish.length,2);ok(fish.every(u=>can(u)&&attack(p,u)===6&&u.hp===3));
  p.mana=10;play('anyfin');is(p.board.length,7);
});
check('frothingBerserker','count each damaged minion on both sides, excluding Divine Shield',({q,put,play})=>{
  const u=put('frothingBerserker');put('wisp');put('wisp',q);put('argentSquire',q);play('revenge');
  is([u.atk,u.hp],[5,3]);
});
check('huntersMark','reduce max health without damaging or stripping a shield',({q,put,play})=>{
  const u=put('argentCommander',q);play('huntersMark',u);is([u.maxHp,u.hp,u.shield],[1,1,true]);
});
check('explosiveTrap','damage the opposing side and stop a dead attacker before the attack',({p,q,put,play,hit,end})=>{
  const u=put('azure',q),weak=put('bluegillWarrior',q);play('explosiveTrap');end();hit(weak,p);
  is([p.hp,q.hp,q.board.length,u.hp,p.traps.length],[30,28,1,2,0]);
});
check('unleash','one charging Beast per enemy minion up to seven',({p,q,put,play,can})=>{
  for(let i=0;i<5;i++)put('wisp');for(let i=0;i<4;i++)put('wisp',q);
  play('unleash');is(p.board.length,7);ok(p.board.slice(5).every(u=>u.key==='hound'&&can(u)));
});
