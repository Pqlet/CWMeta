import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSeason} from './season-loader.mjs';
const {data,rules:R,bot}=loadSeason('kc'), keys=list=>list.map(c=>c.key);

function setup(id='kc25131',rules=R){
  const g=rules.create(id,'kc25257',431,0);
  rules.exchange(g);
  const [p,q]=g.players;
  const card=(key,extra={})=>({id:g.nextId++,key,...extra});
  for(const side of g.players){
    side.hand=[];side.deck=Array.from({length:10},()=>card('wisp'));
    side.mana=side.maxMana=10;
  }
  function doMove(move){
    assert.ok(rules.act(g,move),JSON.stringify(move));
  }
  function play(key,target,flags={}){
    const c=card(key,flags);
    p.hand.push(c);p.mana=10;
    const move=rules.legal(g).find(a=>a.type==='play'&&a.id===c.id&&(target==null||a.target===target.id));
    assert.ok(move,key+' should be legal on '+(target?.key||target?.id||'board'));
    doMove(move);
    return p.board.at(-1);
  }
  const end=()=>doMove({type:'end'}), cycle=()=>{end();end();};
  const hit=(u,t=q)=>doMove({type:'hit',id:u.id,target:t.id});
  return {g,p,q,play,end,cycle,hit,card,doMove};
}

test('December has 20 lists across all 9 classes, including both 2017 Cubelocks',()=>{
  assert.equal(Object.keys(data.decks).length,20);
  assert.equal(Object.keys(data.byHero).length,9);
  assert.equal(data.season.feature,'kc25131');
  assert.equal(data.decks.kc25131.list.filter(k=>k==='mountainGiant').length,2);
  assert.ok(data.decks.kc25071.list.includes('nzothTheCorruptor'));
  assert.equal(data.pools.collectible.filter(c=>c.kobold).length,135);
  assert.equal(data.cards.corridorCreeper.atk,5);
  assert.equal(data.cards.possessedLackey.cost,5);
  assert.equal(data.cards.callToArms.cost,4);
  assert.equal(data.cards.lesserEmeraldSpellstone.cost,5);
});

for(const id of ['kc25131','kc25071'])test(id+' plays Skull → Doomguard → Cube → Dark Pact for 15 damage',()=>{
  const {p,q,play,hit,cycle,card,g}=setup(id);
  play('skullOfTheManari');
  p.hp=16;p.hand=['doomguard','carnivorousCube','darkPact'].map(k=>card(k));
  assert.equal(p.board.length,0);
  cycle();
  assert.deepEqual(keys(p.hand),['carnivorousCube','darkPact','wisp']);
  assert.deepEqual(keys(p.board),['doomguard']);
  hit(p.board[0]);
  const cube=p.hand[0],pact=p.hand[1];
  // Use real cards and mana for both plays. No spell can target the enemy here.
  assert.ok(R.act(g,{type:'play',id:cube.id,target:p.board[0].id}));
  assert.deepEqual(keys(p.board),['carnivorousCube']);
  assert.ok(R.act(g,{type:'play',id:pact.id,target:p.board[0].id}));
  assert.deepEqual(keys(p.board),['doomguard','doomguard']);
  p.board.forEach(v=>hit(v));
  assert.deepEqual([p.mana,p.hp,q.hp,p.hand.length],[4,24,15,1]);
  assert.equal(R.legal(g).some(v=>v.type==='hit'),false);
});

test('Umbra triggers the filled Cube once on play and copies keep its meal',()=>{
  const {p,play}=setup();
  const demon=play('doomguard');
  play('spiritsingerUmbra');
  play('carnivorousCube',demon);
  assert.deepEqual(keys(p.board),['spiritsingerUmbra','carnivorousCube','doomguard','doomguard']);
  play('facelessManipulator',p.board[1]);
  const copy=p.board.findLast(u=>u.key==='carnivorousCube');
  assert.equal(copy.feast,'doomguard');
  play('darkPact',copy);
  assert.equal(p.board.filter(u=>u.key==='doomguard').length,4);
});
test('Lackey recruits a Demon, Voidlord leaves three Taunts and a silenced Cube has no replacements',()=>{
  const {p,play,card}=setup();
  p.deck=[card('wisp'),card('voidlord')];
  play('darkPact',play('possessedLackey'));
  assert.deepEqual(keys(p.board),['voidlord']);
  assert.deepEqual(keys(p.deck),['wisp']);
  const cube=play('carnivorousCube',p.board[0]);
  assert.equal(p.board.filter(u=>u.key==='voidwalker'&&u.guard&&u.hp===3).length,3);
  assert.equal(cube.key,'carnivorousCube');
  play('spellbreaker',cube);
  play('darkPact',cube);
  assert.equal(p.board.filter(u=>u.key==='voidlord').length,0);
});
test('Amethyst improves on own card damage only, drains seven and heals through overkill',()=>{
  const {p,q,play,card,doMove}=setup();
  const stone=card('lesserAmethystSpellstone');p.hand=[stone];p.hp=15;
  doMove({type:'power'});
  assert.equal(stone.tier,undefined);
  play('koboldLibrarian');assert.equal(stone.tier,1);
  play('vulgarHomunculus');assert.equal(stone.tier,2);
  const v={...card('chillwindYeti'),atk:4,hp:5,maxHp:5};q.board.push(v);
  p.mana=10;
  doMove({type:'play',id:stone.id,target:v.id});
  assert.equal(q.board.length,0);
  assert.equal(p.hp,16);
});
test('Psychic Scream records both sides before removing them, with no Deathrattles',()=>{
  const {p,q,play,card,g}=setup();
  play('voidlord');q.board.push({...card('lootHoarder'),hp:1,atk:2});
  play('psychicScream');
  assert.deepEqual([p.board.length,q.board.length,q.deck.length,q.hand.length],[0,0,12,0]);
  assert.equal(g.history.at(-1).results.filter(v=>v.type==='returned').length,2);
  assert.ok(keys(q.deck).includes('voidlord'));
});
test('Call to Arms recruits three small minions and skips their Battlecries',()=>{
  const {p,play,card}=setup();
  p.deck=['vulgarHomunculus','voidwalker','koboldLibrarian','voidlord'].map(k=>card(k));
  play('callToArms');
  assert.deepEqual([p.board.length,p.hand.length,p.hp],[3,0,30]);
  assert.deepEqual(keys(p.deck),['voidlord']);
});
test('Kingsbane keeps permanent enchantments and restores its full durability after breaking',()=>{
  const {p,play,hit,cycle,doMove}=setup();
  play('kingsbane');play('deadlyPoison');play('leechingPoison');play('captainGreenskin');
  assert.deepEqual([p.gear.atk,p.gear.uses],[4,4]);
  p.hp=10;
  for(let n=0;n<4;n++){if(n)cycle();hit(p);}
  assert.deepEqual([p.gear,p.hp],[null,26]);
  const weapon=p.deck.find(c=>c.key==='kingsbane');
  assert.ok(weapon);
  play('cavernShinyfinder');
  doMove({type:'play',id:weapon.id});
  assert.deepEqual([p.gear.atk,p.gear.uses,p.gear.lifesteal],[4,4,true]);
});
test('Branching Paths permits a repeated option. Temporus grants the opponent two turns first',()=>{
  const {p,g,play,end,doMove}=setup();
  play('branchingPaths');
  for(let i=0;i<2;i++)doMove({type:'take',id:g.offers[0].cards.find(c=>c.key==='kcGuard').id});
  assert.equal(p.armor,12);
  play('temporus');
  for(const side of [1,1,0,0,1]){end();assert.equal(g.active,side);}
});
test('Serrated Shield chooses a single character and the other variants need no target',()=>{
  const {p,q,play}=setup();
  play('unidentifiedShield',q,{variant:2});
  assert.deepEqual([q.hp,p.armor],[25,5]);
  play('unidentifiedShield',null,{variant:0});
  assert.equal(p.armor,20);
});
test('Both bot profiles find lethal with a six-mana Cube and Pact sequence',()=>{
  for(const id of ['kc25131','kc25071']){
    const {p,q,g,card,play,doMove}=setup(id);
    play('doomguard');p.mana=6;p.hp=q.hp=15;
    p.hand=[card('carnivorousCube'),card('darkPact')];
    for(let i=0;i<5&&g.phase==='play'&&g.active===0;i++)doMove(bot.choose(g));
    assert.deepEqual([g.phase,g.winner,q.hp],['over',0,0]);
  }
});

test('A Secret and a death update held cards, including across turn boundaries',()=>{
  const {p,q,card,play,doMove}=setup();
  const stone=card('lesserEmeraldSpellstone'),creeper=card('corridorCreeper');
  p.hand=[stone,creeper];
  play('explosiveRunes');assert.equal(stone.tier,1);
  // Opponent plays a 1/1. Five points spill onto the hero.
  q.hand=[card('wisp')];doMove({type:'end'});
  doMove({type:'play',id:q.hand[0].id});
  assert.deepEqual([q.hp,q.board.length,R.cost(p,creeper)],[25,0,6]);
  doMove({type:'end'});
  doMove({type:'play',id:stone.id});
  assert.deepEqual(keys(p.board),Array(3).fill('kcWolf'));
});
