// Compare each checkpoint against the same frozen opponent on a separate
// validation set. Test shuffles are reserved for the final comparison.
import {readFile,writeFile} from 'node:fs/promises';
import {keys,checkpoints,render} from './parameters.mjs';
import {contest} from '../tests/duel.mjs';
import assert from 'node:assert/strict';

const dir=new URL('../work/self-play/',import.meta.url);
const history=JSON.parse(await readFile(new URL('training.json',dir),'utf8'));
assert.equal(history.length,20,'Run node training/train.mjs to completion first');
const candidates=checkpoints(history);
const best={},result={};
for(const [label,weights] of Object.entries(candidates)){
  const {stats,wins,losses,draws,games}=await contest(16,3000,{weights});
  const points={};
  for(const k of keys){
    points[k]=Object.values(stats[k]).reduce((s,[w,,d])=>s+w+d/2,0);
    if(!best[k]||points[k]>best[k].points)best[k]={label,points:points[k]};
  }
  result[label]={games,wins,losses,draws,points};
  console.log(label,JSON.stringify(result[label]));
}
const weights=Object.fromEntries(keys.map(k=>[k,candidates[best[k].label][k]]));
await writeFile(new URL('validation.json',dir),JSON.stringify({result,best},null,2)+'\n');
await writeFile(new URL('selected.js',dir),render(weights));
console.log('Selected per deck',JSON.stringify(best));
