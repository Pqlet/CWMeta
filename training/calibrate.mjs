import {tacticalCases} from '../tests/bot-positions.mjs';
import {gameFor} from './season-arena.mjs';
import {initial} from './train-seasons.mjs';
import {fields} from './parameters.mjs';

// Test known tactics before playing either validation or final matches.
// For a failed position, reduce the update for that deck only. If the
// incumbent also fails the case, stop and surface the original assertion.
export function calibrate(proposal){
  const {R,data,make}=gameFor('kara');
  const weights={...proposal},mix={};
  const policy=make(weights);
  let current;
  const cases=[];
  const bot={...policy,choose(g,...args){
    current=g.players[g.active].k;
    return policy.choose(g,...args);
  }};
  tacticalCases((name,run)=>cases.push({name,run}),{data,rules:R,bot});
  for(;;){
    let changed=false;
    for(const {run} of cases){
      current=null;
      try{run();}
      catch(error){
        if(!current||error.code!=='ERR_ASSERTION'||mix[current]===0)throw error;
        const ratio=mix[current]==null ? .5 : mix[current]===.5 ? .25 : 0;
        mix[current]=ratio;
        weights[current]=Object.fromEntries(fields.map(f=>{
          const before=initial[current][f],after=proposal[current][f];
          return [f,+(before+ratio*(after-before)).toFixed(5)];
        }));
        changed=true;
      }
    }
    if(!changed)return {weights,mix};
  }
}
