import test from 'node:test';
import assert from 'node:assert/strict';
import {data,rules as R,bot} from './load.mjs';
import {simulate} from './matches.mjs';
const {cards,decks}=data;
function setup(a='warrior',b='hunter') {
  const g=R.create(a,b,144,0);
  R.exchange(g);
  const [p,q]=g.players;
  p.hand=[];q.hand=[];p.mana=p.maxMana=10;
  return {g,p,q};
}
function give(g,p,key) {
  let id=g.nextId++;
  p.hand.push({id,key});
  return id;
}
function cast(g,key,target) {
  const id=give(g,g.players[g.active],key);
  assert.ok(R.act(g,{type:'play',id,target}),key);
}
function end(g) { assert.ok(R.act(g,{type:'end'})); }

test('4 complete decks, 64 designs and one normal shuffled upgrade',()=>{
  let foundOpen=false,foundLate=false;
  for(const d of Object.values(decks)){
    assert.equal(d.list.length,30);
    assert.ok(d.list.every(k=>cards[k]));
    assert.equal(new Set(d.list).size,16);
  }
  for(let i=1;i<=120;i++){
    const g=R.create('warrior','hunter',997*i,0);
    const p=g.players[0];
    assert.equal(p.hand.concat(p.deck).filter(c=>c.key==='citadel').length,1);
    foundOpen ||= p.hand.some(c=>c.key==='citadel');
    foundLate ||= p.deck.slice(-5).some(c=>c.key==='citadel');
  }
  assert.ok(foundOpen && foundLate);
});
test('swaps replace copies before putting discards back, second player gets The Coin',()=>{
  const g=R.create('warrior','hunter',321,0),[p,q]=g.players;
  const old=p.hand.map(c=>c.id);
  R.exchange(g,[old,[]]);
  assert.ok(!p.hand.slice(0,3).some(c=>old.includes(c.id)));
  assert.equal(q.hand.length,5);
  assert.equal(q.hand.at(-1).key,'gift');
  assert.equal(cards[q.hand.at(-1).key].name,'The Coin');
  assert.equal(new Set([...p.hand,...p.deck].map(c=>c.id)).size,30);
  assert.equal(R.exchange(g),false);
});
test('ten-mana armor turn and permanent upgrade after Citadel dies',()=>{
  const {g,p,q}=setup();
  assert.equal(R.power(p).name,'Armor Up!');
  assert.ok(R.act(g,{type:'power'}));
  assert.equal(p.armor,2);
  assert.equal(R.act(g,{type:'power'}),false);
  cast(g,'citadel');
  assert.equal(R.power(p).name,'Tank Up!');
  assert.ok(R.act(g,{type:'power'}));
  assert.equal(p.armor,6);assert.equal(p.mana,0);
  end(g);
  q.mana=10;
  cast(g,'ray',p.board[0].id);cast(g,'ray',p.board[0].id);
  assert.equal(p.board.length,0);
  end(g);
  assert.ok(R.act(g,{type:'power'}));
  assert.equal(p.armor,10);
});
test('fatigue rises, consumes armor first and ends the match',()=>{
  const {g,q}=setup();
  q.deck=[];q.armor=2;q.hp=4;
  end(g);assert.equal(q.armor,1);assert.equal(q.hp,4);
  end(g);end(g);assert.equal(q.hp,3);
  end(g);end(g);assert.equal(g.winner,0);
  assert.equal(q.fatigue,3);assert.equal(R.legal(g).length,0);
});
test('secrets are hidden in the log and resolve once',()=>{
  const {g,p,q}=setup('hunter','warrior');
  cast(g,'ward');cast(g,'ambush'); cast(g,'briar');
  assert.equal(g.history[0].key,null);
  const again=give(g,p,'ward');
  assert.ok(!R.legal(g).some(a=>a.id===again));
  end(g);q.mana=10;
  cast(g,'smith'); assert.equal(q.board.length,0);
  cast(g,'ingot');assert.equal(p.board[0].key,'lynx');
  cast(g,'fox');assert.ok(R.act(g,{type:'hit',id:q.board[0].id,target:0}));
  assert.equal(q.board.length,0);assert.equal(p.hp,30);assert.equal(q.armor,4);
  assert.equal(p.traps.length,0);
});
test('attack rules enforce Taunt, rest, retaliation and no second hit',()=>{
  const {g,p,q}=setup('warrior','shaman');
  cast(g,'captain'); assert.ok(!R.legal(g).some(a=>a.type==='hit'));
  end(g);q.mana=10;cast(g,'ram');end(g);
  const id=p.board[0].id;
  assert.equal(R.act(g,{type:'hit',id,target:1}),false);
  assert.ok(R.act(g,{type:'hit',id,target:q.board[0].id}));
  assert.equal(q.board[0].hp,1);assert.equal(p.board[0].hp,1);
  assert.ok(!R.legal(g).some(a=>a.type==='hit'));
});
test('overload lasts one turn and the field caps at six',()=>{
  const {g,p}=setup('shaman','druid');
  cast(g,'pack');cast(g,'pack');cast(g,'pack');assert.equal(p.board.length,6);
  assert.ok(!R.legal(g).some(a=>a.type==='power'));
  end(g);end(g);assert.equal(p.mana,7);
  end(g);end(g);assert.equal(p.mana,10);
});
test('Druid can amplify damage and win from hand',()=>{
  const {g,q}=setup('druid','warrior');q.hp=10;
  cast(g,'wyrm');cast(g,'comet',1);assert.equal(q.hp,5);
  cast(g,'comet',1);assert.equal(g.winner,0);
});
test('invalid move does not mutate state and the bot cannot see secrets',()=>{
  const {g,q}=setup();const snapshot=JSON.stringify(g);
  assert.equal(R.act(g,{type:'play',id:666}),false);
  assert.equal(snapshot,JSON.stringify(g));
  q.traps=['ward'];const a=bot.choose(g);
  q.traps=['ambush'];q.hand=[{key:'ward'}];q.deck.reverse();
  assert.deepEqual(bot.choose(g),a);
});
test('all 16 matchups finish with legal actions from either starting seat',()=>{
  assert.equal(Object.keys(simulate(8)).length,4);
});
