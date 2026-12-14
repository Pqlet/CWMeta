import test from 'node:test';
import assert from 'node:assert/strict';
import {rules as R,data,bot} from './load.mjs';
import {view} from '../server/room.mjs';

function setup(deck='druid'){
  const g=R.create(deck,'hunter',144,0);
  R.exchange(g);
  const [p,q]=g.players;
  p.hand=[];q.hand=[];p.mana=p.maxMana=10;
  const give=(key,createdBy)=>({key,id:g.nextId++,...(createdBy?{createdBy}:{})});
  function play(card,extra={}){
    if(typeof card==='string'){card=give(card);p.hand.push(card);}
    p.mana=10;
    assert.ok(R.act(g,{type:'play',id:card.id,...extra}),card.key);
  }
  return {g,p,q,give,play};
}

test('Discover attaches the creator to one instance, its play, its history and the public minion',()=>{
  const {g,p,give,play}=setup();
  play('idol',{mode:'minion'});
  const selected=g.offers[0].cards.find(({key})=>{
    const c=data.cards[key];
    return c.cost<=10&&!c.target&&!c.choices;
  });
  assert.ok(selected);
  assert.ok(R.act(g,{type:'take',id:selected.id}));
  const original=give(selected.key);
  p.hand.push(original);
  assert.equal(p.hand[0].createdBy,'idol');
  assert.equal(original.createdBy,undefined);
  assert.deepEqual(Array.from(view(g,1).players[1].hand),[null,null]);
  assert.equal(view(g,0).players[0].hand[0].createdBy,'idol');
  play(selected);
  assert.equal(p.board[0].createdBy,'idol');
  assert.equal(view(g,1).players[1].board[0].createdBy,'idol');
  assert.equal(g.history.find(row=>row.key===selected.key).createdBy,'idol');
  play(original);
  assert.equal(p.board.at(-1).createdBy,undefined);
  assert.equal(data.cards[selected.key].createdBy,undefined);
});

test('Tracking keeps original provenance, ordinary draws have none and the Monkey replaces both zones',()=>{
  const {g,p,give,play}=setup('hunter');
  p.deck=[give('brave'),give('lion','idol'),give('brann'),give('brave'),give('ghoul')];
  play('tracking');
  const choices=g.offers[0].cards;
  assert.equal(choices[0].createdBy,undefined);
  assert.equal(choices[1].createdBy,'idol');
  assert.ok(R.act(g,{type:'take',id:choices[1].id}));
  play('block');
  assert.equal(p.hand.at(-1).createdBy,undefined);
  play('monkey');
  assert.ok([...p.hand,...p.deck].every(c=>c.createdBy==='monkey'));
  assert.equal(p.board.at(-1).createdBy,undefined);
});

test('Spell summons, Deathrattles and card generators name the immediate effect',()=>{
  const {p,q,play}=setup();
  play('ironforge');
  assert.equal(p.board[0].createdBy,'ironforge');
  play('mukla');
  assert.equal(q.hand.length,2);
  assert.ok(q.hand.every(c=>c.createdBy==='mukla'));
  play('lion');
  play('naturalize',{target:p.board.at(-1).id});
  assert.equal(p.board.filter(u=>u.key==='hyena'&&u.createdBy==='lion').length,2);
  play('babblingBook');
  assert.equal(p.hand.at(-1).createdBy,'babblingBook');
});

test('A later transformation changes the source. Silence, return to hand and replay retain it',()=>{
  const {p,play}=setup();
  play('brave');
  const target=p.board[0].id;
  play('hex',{target});
  assert.equal(p.board[0].createdBy,'hex');
  play('spellbreaker',{target});
  assert.equal(p.board[0].createdBy,'hex');
  play('youthfulBrewmaster',{target});
  assert.equal(p.hand.at(-1).createdBy,'hex');
  play(p.hand.at(-1));
  assert.equal(p.board.at(-1).createdBy,'hex');
});

test('Trigger summons and cloned units use their own creator, including in previews',()=>{
  const {g,p,play,give}=setup();
  play('violetTeacher');
  play('roots',{mode:'saplings'});
  assert.equal(p.board[1].createdBy,'violetTeacher');
  assert.equal(p.board[2].createdBy,'roots');
  play('facelessManipulator',{target:p.board[2].id});
  assert.equal(p.board.at(-1).createdBy,'facelessManipulator');
  const item=give('brave','monkey');
  p.hand.push(item);
  const sim=R.preview(g,{type:'play',id:item.id});
  assert.equal(sim.players[0].board.at(-1).createdBy,'monkey');
  assert.ok(p.hand.includes(item));
});

test('Hidden Secret creators stay out of public views and bot observations until reveal',()=>{
  const {g,p,q,play,give}=setup('hunter');
  const secret=give('cat','babblingBook');
  p.hand.push(secret);play(secret);
  assert.equal(view(g,0).players[0].trapOrigins.cat,'babblingBook');
  const rival=view(g,1);
  assert.equal(rival.players[1].trapOrigins,undefined);
  assert.equal(rival.history.at(-1).createdBy,undefined);
  assert.equal(R.act(g,{type:'end'}),true);
  assert.equal(bot.observe(g).players[0].trapOrigins,undefined);
  const coin=give('coin');q.hand.push(coin);
  assert.ok(R.act(g,{type:'play',id:coin.id}));
  assert.equal(p.board[0].createdBy,'cat');
  assert.equal(p.trapOrigins.cat,undefined);
  assert.equal(view(g,1).history.find(r=>r.key==='cat').createdBy,'babblingBook');
});

test('Weapons and cards shuffled into the draw pile retain their source',()=>{
  const {p,play}=setup();
  play('arathiWeaponsmith');
  assert.equal(p.gear.createdBy,'arathiWeaponsmith');
  play('elise');
  assert.equal(p.deck.find(c=>c.key==='map').createdBy,'elise');
});
