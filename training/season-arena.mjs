// One copy of the playable season rules per worker. No browser clock, so a
// slower machine sees exactly the same search tree and keeps the same results.
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {readRules} from '../tools/game-sources.mjs';

const source=(await readRules({bot:true,baseline:true})).join('\n');
const boot=new Function('CWSeasonOverride','"use strict";\n'+source+
  '\nreturn {data:CWData,R:CWRules,make:createCWBot,base:CWStrategy,seasons};');
const games=new Map();
export function gameFor(id){
  if(!games.has(id))games.set(id,boot(id));
  return games.get(id);
}

export function pairedMatch({era,a,b,first,seed,plus,minus,nodes,challengers,both}){
  const {R,make}=gameFor(era);
  function play(left,right){
    const policies=[left,right];
    const g=R.create(a,b,seed,first);
    R.exchange(g,g.players.map((p,i)=>policies[i].opening(p)));
    for(let n=0;g.phase==='play';n++){
      if(n>=1000)throw Error('Move limit reached');
      const action=policies[g.active].choose(g,{nodes});
      if(!R.act(g,action))throw Error('Illegal action '+JSON.stringify(action));
    }
    if(![-1,0,1].includes(g.winner))throw Error('No result');
    return g.winner;
  }
  // 0 and 1 are winning seats, -1 is a draw. Every run gets the same deal.
  try{
    const incumbent=make(minus);
    if(challengers){
      // Share a control game between the two seats. Change only the
      // evaluated seat, even when both seats use the same deck.
      const results=[play(incumbent,incumbent)];
      for(const proposal of challengers){
        const candidate=make(proposal);
        results.push(play(candidate,incumbent));
        if(both)results.push(play(incumbent,candidate));
      }
      return results;
    }
    const candidate=make(plus);
    return [play(candidate,incumbent),play(incumbent,candidate)];
  }
  catch(e){throw Error(JSON.stringify({era,a,b,seed,first})+' '+e.stack);}
}

if(!isMainThread){
  parentPort.on('message',jobs=>parentPort.postMessage(jobs.map(pairedMatch)));
}

export function pool(limit=6){
  if(!Number.isInteger(limit)||limit<1)throw Error('Provide a positive worker count');
  const threads=Array.from({length:Math.max(1,Math.min(limit,availableParallelism()-1))},
    ()=>new Worker(new URL(import.meta.url),{execArgv:[]}));
  return {
    async play(jobs){
      // Small batches let quick games and long control matchups share the
      // available workers. Reduce in schedule order, never completion order.
      const out=new Array(jobs.length);
      let cursor=0;
      await Promise.all(threads.map(async thread=>{
        while(cursor<jobs.length){
          const offset=cursor;cursor+=5;
          const part=await new Promise((resolve,reject)=>{
            const failed=e=>reject(e);
            thread.once('error',failed);
            thread.once('message',result=>{thread.off('error',failed);resolve(result);});
            thread.postMessage(jobs.slice(offset,offset+5));
          });
          part.forEach((v,i)=>{out[offset+i]=v;});
        }
      }));
      return out;
    },
    close:()=>Promise.all(threads.map(t=>t.terminate()))
  };
}
