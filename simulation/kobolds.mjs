// A separate round robin for the new era, with the same search budget and
// deal function as the original 230. Keep its results out of the earlier final.
import {availableParallelism} from 'node:os';
import {isMainThread,workerData,parentPort,Worker} from 'node:worker_threads';
import {loadSnapshot,play,localPairs,limit} from './league.mjs';
import {publish,readReport} from './report.mjs';

export const revision='699efa3ba556b42029d746b5f959e4f5f25be7f2';
export const matches=40;
const {load}=await loadSnapshot(revision,true);
const game=load('kc');
export const decks=Object.entries(game.data.decks).map(([id,d])=>({
  era:'kc',id,name:d.name,player:d.player,hero:d.heroClass,source:game.history[id].source
}));
export const pairs=localPairs(decks);
export function replay(k,n){
  const {a,b,i,j}=pairs[k];
  return play(game,a,b,n,i+230,j+230,limit);
}
export function check(data){
  if(data.revision!==revision||data.nodes!==limit||data.worldGames!==matches||
    JSON.stringify(data.decks)!==JSON.stringify(decks)||data.results.length!==pairs.length||
    data.results.some(s=>typeof s!=='string'||s.length!==matches||/[^WLD]/.test(s)))throw Error('Incomplete December tournament');
}
export async function save(results){
  const data=await readReport();
  data.december={decks,results,worldGames:matches,revision,nodes:limit};
  check(data.december);
  await publish(data);
}
if(!isMainThread){
  const batch=[];
  for(let k=workerData.id;k<pairs.length;k+=workerData.count){
    let series='';
    for(let n=0;n<matches;n++)series+=replay(k,n);
    batch.push([k,series]);
  }
  parentPort.postMessage(batch);
}else if(import.meta.main){
  const count=Math.max(1,Math.min(6,availableParallelism()-1));
  const results=Array(pairs.length).fill('');
  await Promise.all(Array.from({length:count},(_,id)=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{id,count}});
    worker.on('error',reject);
    worker.on('message',batch=>{for(const [k,s] of batch)results[k]=s;});
    worker.on('exit',code=>code?reject(Error('Worker exited with '+code)):resolve());
  })));
  await save(results);
  console.log('Verified',matches*pairs.length,'games in December 2017.');
}
