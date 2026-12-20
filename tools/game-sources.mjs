import {readFile} from 'node:fs/promises';

// Keep the standalone page, room server and test harness on the same rules in the same order.
const rules=['archive','records','season-data','seasons','season-cards','pool-cards','cards','pool-rules','season-rules','engine'];
export function readRules({bot=false}={}){
  const names=bot?[...rules,'strategy','cpu']:rules;
  return Promise.all(names.map(name=>readFile(new URL('../src/'+name+'.js',import.meta.url),'utf8')));
}
