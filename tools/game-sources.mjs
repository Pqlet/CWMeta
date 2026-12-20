import {readFile} from 'node:fs/promises';

// Keep the standalone page, room server and test harness on the same rules in the same order.
const rules=['archive','records','season-data','seasons','season-cards','random-pools','extra-cards','pool-cards','cards','pool-rules','extra-rules','season-rules','engine'];
export function readRules({bot=false,baseline=false}={}){
  // Training can replay the previous policy. Only one weight table is shipped.
  const names=bot?[...rules,baseline?'strategy':'season-strategy','cpu']:rules;
  return Promise.all(names.map(name=>readFile(new URL('../src/'+name+'.js',import.meta.url),'utf8')));
}
