import {readFile} from 'node:fs/promises';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import vm from 'node:vm';
import {perturb} from './parameters.mjs';

// Compile the local source once per thread. Reuse the game's actual engine,
// move validator, opening policy and bounded search, without any UI or timers.
async function player(){
  const src=await Promise.all(['archive','records','pool-cards','cards','pool-rules','engine','strategy','cpu'].map(
    name=>readFile(new URL('../src/'+name+'.js',import.meta.url),'utf8')));
  const {rules,make}=vm.compileFunction('"use strict";\n'+src.join('\n')+
    '\nreturn {rules:CWRules,make:createCWBot};')();
  const plus={},minus={};
  const policies=[make(plus),make(minus)];
  function game(a,b,seed,first,swap){
    const g=rules.create(a,b,seed,first);
    rules.exchange(g,g.players.map((p,i)=>policies[i^swap].opening(p)));
    for(let n=0;g.phase==='play';n++){
      if(n>=1000)throw Error('Loop in '+[a,b,seed,first]);
      const move=policies[g.active^swap].choose(g);
      if(!rules.act(g,move))throw Error('Illegal action '+JSON.stringify(move));
    }
    return g.winner===-1 ? .5 : g.winner===0?1:0;
  }
  return ({center,size,jobs})=>jobs.map(({a,b,seed,first,da,db})=>{
    plus[a]=perturb(center[a],da,size);
    minus[a]=perturb(center[a],da,-size);
    if(a!==b){
      plus[b]=perturb(center[b],db,size);
      minus[b]=perturb(center[b],db,-size);
    }
    // Both variants face their mirror perturbation. Reverse the policies
    // but leave the shuffled decks, seats and starting player fixed.
    return game(a,b,seed,first,0)-game(a,b,seed,first,1);
  });
}
if(!isMainThread){
  const run=await player();
  parentPort.on('message',batch=>parentPort.postMessage(run(batch)));
}

export function pool(maxThreads=6){
  const n=Math.max(1,Math.min(maxThreads,availableParallelism()-1));
  const threads=Array.from({length:n},()=>new Worker(new URL(import.meta.url)));
  return {
    async play(center,size,jobs){
      // A fixed reduction order keeps results independent of worker count.
      const groups=await Promise.all(threads.map((thread,i)=>new Promise((resolve,reject)=>{
        const error=e=>reject(e);
        thread.once('error',error);
        thread.once('message',result=>{thread.off('error',error);resolve(result);});
        thread.postMessage({center,size,jobs:jobs.filter((_,idx)=>idx%n===i)});
      })));
      return jobs.map((_,idx)=>groups[idx%n][Math.floor(idx/n)]);
    },
    close:()=>Promise.all(threads.map(t=>t.terminate()))
  };
}
