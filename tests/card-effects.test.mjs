import test from 'node:test';
import {cards,cases,is} from './audit/fixture.mjs';
import './audit/basic.mjs';
import './audit/spells.mjs';
import './audit/battlecries.mjs';
import './audit/triggers.mjs';
import './audit/deaths.mjs';
import './audit/interactions.mjs';
import './audit/october.mjs';

const all=Object.values(cards);
test('Every card has an effect scenario',()=>{
  is(all.length,665);
  is(all.filter(c=>!cases.has(c.key)).map(c=>c.key),[]);
});
for(const c of all){
  if(cases.has(c.key))test(c.id+' '+c.name,()=>{
    for(const entry of cases.get(c.key))entry.run();
  });
}
