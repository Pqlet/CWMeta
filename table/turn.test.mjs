import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {data as CWData,rules as CWRules} from '../tests/load.mjs';
const code=await readFile(new URL('turn.js',import.meta.url),'utf8');
const start=Function('CWData','CWRules',code+'\nreturn startingTurn;')(CWData,CWRules);

test('Identical openings preserve both deck lists and all entity IDs',()=>{
  const g=start();
  assert.deepEqual(g,start());
  const ids=[];
  for(const p of g.players){
    assert.equal(p.board.length,7);
    const all=[...p.deck,...p.hand,...p.board];
    assert.deepEqual(all.map(c=>c.key).sort(),Array.from(CWData.decks[p.k].list).sort());
    ids.push(...all.map(c=>c.id));
  }
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(g.players[0].hand.length,10);
  assert.equal(g.players[0].mana,10);
});

test('Full row, forced attack, damage, armor refresh and replay',()=>{
  const g=start(),[me,enemy]=g.players;
  const id=key=>me.hand.find(c=>c.key===key).id;
  const attack={type:'hit',id:me.board[2].id,target:enemy.id};
  const ghoul={type:'play',id:id('ghoul'),position:2};
  assert.equal(CWRules.act(g,ghoul),false);
  assert.equal(CWRules.act(g,attack),false);
  assert.equal(CWRules.act(g,{...attack,target:enemy.board[0].id}),true);
  assert.equal(CWRules.act(g,ghoul),true);
  assert.equal(enemy.board.length,6);
  assert.equal(me.board[2].key,'ghoul');
  assert.equal(enemy.board[0].shield,false);
  const other=start();
  const p=other.players[0];
  const justicar=p.hand.find(c=>c.key==='justicar');
  const power={type:'power'};
  assert.ok(CWRules.act(other,{...attack,target:other.players[1].board[0].id}));
  assert.ok(CWRules.act(other,power));
  assert.ok(CWRules.act(other,{type:'play',id:justicar.id,position:0}));
  assert.ok(CWRules.act(other,power));
  assert.equal(p.armor,12);
  assert.equal(p.mana,0);
  assert.equal(start().players[0].armor,6);
});

test('First turn uses the same validation for hero attacks and spells',()=>{
  const g=start(),[p,q]=g.players;
  const use=(k,target)=>CWRules.act(g,{type:'play',id:p.hand.find(c=>c.key===k).id,target});
  assert.ok(use('slam',p.board[2].id));
  assert.ok(use('axe'));
  assert.equal(p.gear.uses,2);
  assert.ok(CWRules.act(g,{type:'hit',id:0,target:q.board[0].id}));
  assert.equal(p.gear.uses,1);
  assert.equal(q.board[0].hp,2);
  assert.ok(use('bash',1));
  assert.equal(q.hp,24);
  assert.ok(CWRules.act(g,{type:'end'}));
  assert.equal(g.active,1);
});
