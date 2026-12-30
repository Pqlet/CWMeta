import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSeason} from './season-loader.mjs';
import {tacticalCases} from './bot-positions.mjs';

tacticalCases(test,loadSeason('kara'));

test('A masked deck preserves legal Prince targets, including in the worker',()=>{
  const {rules:R,bot}=loadSeason('kft');
  const g=R.create('kft19304','kft19985',1103314091,0);
  R.exchange(g);
  const [p,q]=g.players;
  const id=g.nextId++;
  p.hand=[{key:'princeTaldaram',id,createdBy:'frozenChampion'}];
  p.mana=p.maxMana=3;
  q.board=[{id:g.nextId++,key:'recruit',atk:1,hp:1,maxHp:1}];
  for(const key of ['princeTaldaram','coin']){
    p.deck=[{key,id:g.nextId++}];
    const legal=R.legal(g);
    const play=legal.find(a=>a.id===id);
    assert.ok(play);
    assert.equal(play.target,key==='coin'?q.board[0].id:undefined);
    const view=structuredClone(bot.observe(g));
    assert.deepEqual(view.players[0].deck,[{key:'coin',id:-1}]);
    assert.equal(view.players[1].taldaramBlocked,undefined);
    assert.deepEqual(R.legal(bot.observe(view)),legal);
    for(const state of [view,g])assert.ok(R.act(structuredClone(g),bot.choose(state)));
  }
});

const {rules:R,bot,data}=loadSeason('kara');
function druidOpening(deck,hand,{enemyHp=30,enemy}={}){
  const g=R.create('yogg',deck,710,0);
  const [q,p]=g.players;
  R.exchange(g);
  R.act(g,{type:'end'});
  p.hand=hand.map(key=>({key,id:g.nextId++}));
  q.hp=enemyHp;
  if(enemy){
    const {atk,hp}=data.cards[enemy];
    q.board.push({key:enemy,atk,hp,maxHp:hp,id:g.nextId++});
  }
  const actions=[];
  while(g.active===1&&g.phase==='play'){
    const a=bot.choose(g);
    actions.push(p.hand.find(c=>c.id===a.id)?.key||a.type);
    assert.ok(R.act(g,a));
    assert.ok(actions.length<16);
  }
  return {actions,g,q,p};
}

for(const deck of data.byHero.druid){
  test(deck+' saves temporary mana on an empty opening board',()=>{
    for(const hand of [['coin','wrath'],['innervate','rage'],['innervate','coin','roots']]){
      const {actions}=druidOpening(deck,hand);
      assert.deepEqual(actions,hand.includes('roots')?['roots','end']:['end']);
    }
    const ramp=druidOpening(deck,['innervate','growth','coin']);
    assert.deepEqual(ramp.actions,['coin','growth','end']);
    assert.equal(ramp.p.maxMana,2);
  });
  test(deck+' can still spend temporary mana to develop, trade or win',()=>{
    const wide=druidOpening(deck,['innervate','coin','mire']);
    assert.ok(wide.actions.includes('mire'));
    const trade=druidOpening(deck,['coin'],{enemy:'fieryBat'});
    assert.equal(trade.q.board.length,0);
    const win=druidOpening(deck,['coin'],{enemyHp:1});
    assert.equal(win.g.winner,1);
  });
}
