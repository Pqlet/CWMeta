import {readFile} from 'node:fs/promises';

// Keep the standalone page, room server and test harness on the same rules in the same order.
const rules=['archive','records','season-data','seasons','season-cards','random-pools','extra-cards','pool-cards','cards','pool-rules','extra-rules','season-rules','engine'];
export function readRules({bot=false,baseline=false,source,kobolds=true}={}){
  // The client loads the 100 and 130 disjoint parts of the active policy.
  // Keep the original planner available for replaying earlier experiments.
  const weights=baseline?['strategy']:['season-strategy','history-strategy'];
  const live=kobolds?[...rules,'kobolds']:rules;
  const names=bot?[...live,...weights,'cpu']:live;
  return Promise.all(names.map(name=>source?source(name):readFile(new URL('../src/'+name+'.js',import.meta.url),'utf8')));
}
