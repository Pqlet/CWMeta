// Old self-play missed a direct win on each of these turns. Rebuild the
// exact decision point with the original bot. Only the tests see the seed.
// [first deck, second deck, shuffle index, turn, actions left including End]
import {old,scenario} from './baseline.mjs';
import {rules as R} from './load.mjs';
import assert from 'node:assert/strict';
const misses=[
  ['shaman','warrior',7,14,6],
  ['shaman','shaman',2,15,6],
  ['shaman','hunter',4,14,8],
  ['shaman','soggoth',2,26,6],
  ['shaman','cthun',1,41,4],
  ['druid','warrior',1,25,4],
  ['druid','shaman',7,15,5],
  ['druid','druid',0,16,6],
  ['druid','druid',5,22,7],
  ['druid','druid',7,17,5],
  ['druid','shtan',0,20,5],
  ['hunter','warrior',1,14,4],
  ['hunter','warrior',4,11,5],
  ['hunter','druid',4,15,4],
  ['hunter','hunter',0,16,3],
  ['hunter','hunter',2,15,7],
  ['hunter','hunter',2,16,4],
  ['hunter','hunter',3,15,5],
  ['hunter','hunter',6,15,6],
  ['hunter','hunter',7,14,7],
  ['hunter','shtan',3,14,4],
  ['hunter','shtan',3,26,5],
  ['hunter','shtan',5,19,5],
  ['hunter','soggoth',4,15,5],
  ['hunter','cthun',4,13,4],
  ['hunter','cthun',6,13,7],
  ['shtan','shaman',2,38,3],
  ['shtan','druid',0,26,11],
  ['shtan','hunter',2,22,4],
  ['shtan','hunter',3,22,6],
  ['shtan','hunter',3,24,4],
  ['shtan','hunter',7,25,4],
  ['shtan','cthun',0,30,6],
  ['soggoth','shaman',1,21,6],
  ['soggoth','shaman',1,27,5],
  ['soggoth','shaman',1,31,6],
  ['soggoth','shaman',7,23,5],
  ['soggoth','druid',2,19,5],
  ['soggoth','cthun',4,41,6],
  ['cthun','shaman',3,24,9],
  ['cthun','cthun',7,31,7]
];
export function missedPositions(){
  return misses.map(([a,b,k,turn,remaining])=>{
    const g=scenario(a,b,k);
    R.exchange(g,g.players.map(old.opening));
    const states=[];
    while(g.phase==='play'&&g.turn<=turn){
      if(g.turn===turn)states.push(structuredClone({...g,history:g.history.slice()}));
      assert.ok(R.act(g,old.choose(g)));
    }
    const position=states.at(-remaining);
    assert.ok(position&&g.winner!==position.active);
    return position;
  });
}
