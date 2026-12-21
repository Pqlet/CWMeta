import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSeason} from './season-loader.mjs';

const games=new Map();
function setup(meta,key){
  if(!games.has(meta))games.set(meta,loadSeason(meta));
  const {data,rules:R,bot}=games.get(meta);
  const own=key||data.season.feature;
  const g=R.create(own,own,18417,0);
  R.exchange(g);
  const [p,q]=g.players;
  const card=key=>({key,id:g.nextId++});
  p.hand=[];q.hand=[];p.mana=p.maxMana=10;
  const give=(side,...keys)=>side.hand.push(...keys.map(card));
  const fill=(side,n)=>give(side,...Array(n).fill('coin'));
  const play=(key,target,mode)=>{
    const side=g.players[g.active],c=side.hand.find(c=>c.key===key);
    assert.ok(c,'Hold '+key);
    const move=R.legal(g).find(a=>a.type==='play'&&a.id===c.id&&a.target===target?.id&&a.mode===mode);
    assert.ok(move,'Play '+key+' in '+meta);
    assert.ok(R.act(g,move));
  };
  const end=()=>assert.ok(R.act(g,{type:'end'}));
  const next=()=>{end();end();};
  const choose=()=>{const a=bot.choose(g);return p.hand.find(c=>c.id===a.id)?.key||a.type;};
  return {data,R,g,p,q,card,give,fill,play,end,next,choose};
}
const keys=list=>list.map(c=>c.key).sort();

test('Count each archetype once, including events with multiple published versions per player class',()=>{
  const sizes={classic:[41,43],naxx:[61,64],gvg:[23,24],brm:[47,48],tgt:[33,33],loe:[32,32],og:[40,40],kara:[76,80],gangs:[95,97],ungoro:[32,32],kft:[303,308]};
  for(const [id,[represented,total]] of Object.entries(sizes)){
    const {data}=setup(id);
    const counts=new Map();
    for(const d of Object.values(data.decks)){
      if(!d.entriesInField)continue;
      assert.ok(d.familyName);
      if(counts.has(d.familyName))assert.equal(counts.get(d.familyName),d.entriesInField);
      counts.set(d.familyName,d.entriesInField);
    }
    assert.equal(data.season.sample,total);
    assert.equal([...counts.values()].reduce((a,b)=>a+b),represented);
    assert.ok(represented/total>=.95);
  }
});

test('Classic and Naxxramas have different Beast and Miracle breakpoints',()=>{
  const {data:{cards:c}}=setup('classic');
  const {data:{cards:n}}=setup('naxx');
  assert.deepEqual([c.starvingBuzzard.cost,c.starvingBuzzard.hp,c.leeroyJenkins.cost,c.auctioneer.cost,c.soulfire.cost],[2,1,4,5,0]);
  assert.deepEqual([n.starvingBuzzard.cost,n.starvingBuzzard.hp,n.leeroyJenkins.cost,n.auctioneer.cost,n.soulfire.cost],[5,2,5,5,0]);
  const {data:{cards:v}}=setup('gvg');
  assert.deepEqual([v.auctioneer.cost,v.soulfire.cost],[6,1]);
});

test('Classic Eaglehorn Bow also gains a charge when the other side reveals a Secret',()=>{
  for(const meta of ['classic','naxx']){
    const {p,q,g,give,play,R}=setup(meta);
    q.traps=['iceBarrier'];
    give(p,'bow');play('bow');
    assert.ok(R.act(g,{type:'hit',id:p.id,target:q.id}));
    assert.equal(q.armor,5);
    assert.equal(p.gear.uses,meta==='classic'?2:1);
  }
});

test('Only the pre-nerf Undertaker gains Health',()=>{
  for(const meta of ['naxx','gvg']){
    const {p,give,play}=setup(meta);
    give(p,'undertaker','leperGnome','hauntedCreeper');
    play('undertaker');play('leperGnome');play('hauntedCreeper');
    const [u]=p.board;
    assert.deepEqual([u.atk,u.hp,u.maxHp],meta==='naxx'?[3,4,4]:[3,2,2]);
  }
});

test('Blackrock has Warsong Charge. Explorers still has the old Druid finish and Blade Flurry',()=>{
  for(const meta of ['brm','tgt','loe','og']){
    const {R,g,p,q,play,give,next}=setup(meta);
    give(p,'warsongCommander','frothingBerserker');
    play('warsongCommander');play('frothingBerserker');
    assert.equal(p.board[1].ready,['brm','tgt'].includes(meta));
    next();give(p,'forceOfNature','savageRoar');
    play('forceOfNature');play('savageRoar');
    const rush=p.board.filter(v=>v.key==='treant'&&v.ready);
    assert.equal(rush.length,meta==='og'?0:3);
    if(rush.length)assert.equal(rush.reduce((n,v)=>n+R.attack(p,v),R.heroAttack(p)),14);
    next();assert.equal(p.board.filter(v=>v.key==='treant').length,meta==='og'?3:0);
    give(p,'axe','bladeFlurry');play('axe');play('bladeFlurry');
    assert.equal(p.gear,null);
    assert.equal(q.hp,meta==='og'?30:27);
    assert.equal(g.phase,'play');
  }
});

test('Mill Warrior keeps its hand and can recycle the second copy more than once',()=>{
  for(const key of ['kft19796','kft20552']){
    const {p,q,g,R,data,card,give,play,next}=setup('kft',key);
    for(const k of ['deadMansHand','oracle'])assert.equal(data.decks[key].list.filter(x=>x===k).length,2);
    p.deck=[];give(p,'deadMansHand','deadMansHand','oracle');
    const hand=p.hand.slice(1);
    play('deadMansHand');
    assert.deepEqual(p.hand,hand);
    assert.deepEqual(keys(p.deck),['deadMansHand','oracle']);
    assert.ok(p.deck.every(c=>c.createdBy==='deadMansHand'&&!hand.some(h=>c.id===h.id)));
    q.deck=[card('coin')];q.hand=Array.from({length:10},()=>card('coin'));q.armor=2;
    play('oracle');
    assert.deepEqual(keys(p.hand),['deadMansHand','deadMansHand','oracle']);
    assert.equal(q.hand.length,10);assert.equal(q.deck.length,0);
    assert.deepEqual([q.fatigue,q.armor,q.hp],[1,1,30]);
    assert.ok(g.history.some(h=>h.side===1&&h.msg.includes('Hand full')));
    play('deadMansHand');next();assert.equal(p.fatigue,0);
    assert.equal(q.hp,29);q.hp=7;
    play('oracle');
    assert.equal(q.hp,0);assert.equal(g.winner,0);
    assert.equal(R.legal(g).length,0);
  }
});

test('Gang Up puts three fresh Oracles in the deck. Shadowstep brings the original back for one mana',()=>{
  const {p,q,give,play,R}=setup('brm','brm2083');
  const n=p.deck.length;
  give(p,'oracle','gangUp','shadowstep');play('oracle');
  play('gangUp',p.board[0]);play('shadowstep',p.board[0]);
  assert.equal(p.deck.length,n+1);
  assert.equal(p.deck.filter(c=>c.key==='oracle'&&c.createdBy==='gangUp').length,3);
  assert.equal(R.cost(p,p.hand.find(c=>c.key==='oracle')),1);
  play('oracle');assert.equal(q.hand.length,4);
});

test('Brann plus Oracle burns three draws against a nine-card hand',()=>{
  const {p,q,g,give,fill,play}=setup('loe','loe2903');
  const n=q.deck.length;
  fill(q,9);give(p,'brann','oracle');play('brann');play('oracle');
  assert.equal(q.deck.length,n-4);assert.equal(q.hand.length,10);assert.equal(p.hand.length,4);
  assert.equal(g.history.filter(h=>h.side===1&&h.msg.includes('Hand full')).length,3);
});

test('Vanish fills the last slot in summon order and destroys overflow',()=>{
  const {p,q,card,give,fill,play}=setup('kft','kft19030');
  fill(q,9);
  const first=card('chillwindYeti'),last=card('lootHoarder');
  q.board=[last,first].map(c=>({...c,atk:2,hp:3,maxHp:3}));
  const n=q.deck.length;
  give(p,'vanish');play('vanish');
  assert.equal(q.hand.at(-1).key,'chillwindYeti');assert.equal(q.board.length,0);
  assert.equal(q.deck.length,n-1,'Loot Hoarder still triggers');
});

test('Valeera hides the hero and supplies a temporary, playable copy of Oracle',()=>{
  const {g,p,q,R,give,play,end}=setup('kft','kft19030');
  give(p,'valeeraTheHollow','oracle','coin');play('valeeraTheHollow');
  assert.equal(p.veiled,true);assert.equal(p.armor,5);
  assert.ok(p.hand.some(c=>c.reflection));assert.ok(!R.legal(g).some(a=>a.type==='power'));
  q.gear={key:'axe',atk:3,uses:2};end();
  assert.ok(!p.hand.some(c=>c.reflection));assert.ok(!R.legal(g).some(a=>a.type==='hit'&&a.target===p.id));
  end();assert.equal(p.veiled,false);play('oracle');
  assert.ok(p.hand.some(c=>c.reflection&&c.key==='oracle'));
  play('oracle');assert.equal(q.hand.length,5);assert.ok(!p.hand.some(c=>c.reflection));
});

for(const id of ['kft19796','kft20552']){
  test(id+' conserves a lone copy, shuffles a late pair and sees a fatigue finish',()=>{
    const {p,q,give,choose}=setup('kft',id);
    give(p,'deadMansHand');assert.notEqual(choose(),'deadMansHand');
    p.deck.length=1;give(p,'deadMansHand','oracle');assert.equal(choose(),'deadMansHand');
    q.deck.length=0;q.hp=3;assert.equal(choose(),'oracle');
  });
}
for(const [meta,id] of [['brm','brm2083'],['loe','loe2903'],['kft','kft19030']]){
  test(id+' sees a lethal Coldlight Oracle without seeing the opposing hand',()=>{
    const {p,q,give,choose,play,g}=setup(meta,id);
    give(p,'vanish','oracle','shadowstep');
    q.deck.length=0;q.hp=3;
    assert.equal(choose(),'oracle');
    play('oracle');
    assert.equal(g.winner,0);
  });
}
