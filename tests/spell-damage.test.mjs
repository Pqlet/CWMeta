import test from 'node:test';
import {data,rules as R} from './load.mjs';
import {table,cards,is} from './audit/fixture.mjs';

test('spell values follow the owner and update after a Spell Damage source is silenced',()=>{
  const {p,q,put,play}=table(),drake=put('azure');
  put('malygos',q);
  const describe=(c,who)=>data.printed(cards[c].rules,R.spellPower(who).damage);
  is(R.spellPower(p).damage(3),4);is(R.spellPower(q).damage(3),8);
  is(describe('bash',p),'Deal 4 damage.\nGain 3 Armor.');
  play('ironbeakOwl',drake);is(R.spellPower(p).damage(3),3);
  is(cards.wrath.text,'Choose One - Deal 3 damage to a minion; or 1 damage and draw a card.');
});
test('a range, splash, conditional damage and missiles use one bonus per printed value',()=>{
  const {p,q,put,play}=table();
  put('malygos');put('prophetVelen');
  const power=R.spellPower(p);
  const display=key=>data.printed(cards[key].rules,power.damage);
  is(display('storm'),'Deal 14-16 damage to all enemy minions. <b>Overload:</b> (2)');
  is(display('kill'),'Deal 16 damage. If you have a Beast, deal 20 damage instead.');
  is(display('swipe'),'Deal 18 damage to an enemy and 12 damage to all other enemies.');
  play('missiles');is(q.hp,30-power.damage(3));
});
test('Snipe uses the Secret owner’s Spell Damage at reveal',()=>{
  for(const removed of [false,true]){
    const {q,put,play,end}=table(),drake=put('azure');
    play('snipe');end();
    if(removed)play('hex',drake);
    put('malygos',q);
    const target=play('brave');
    is(target.hp,removed?2:1);
  }
});
