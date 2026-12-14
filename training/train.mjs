// Paired evolutionary self-play. Only game results affect training.
// The output directory is ignored. Publishing a model is a separate step.
import {writeFile,mkdir} from 'node:fs/promises';
import {keys,fields,initial,perturb,render} from './parameters.mjs';
import {pool} from './arena.mjs';

const rounds=20,shuffles=8,baseSeed=0x23500000;
const dir=new URL('../work/self-play/',import.meta.url);
await mkdir(dir,{recursive:true});
let random=0x35fe53b2;
function sign(){
  random^=random<<13;random^=random>>>17;random^=random<<5;
  return random<0?-1:1;
}
const vector=fn=>Object.fromEntries(fields.map(f=>[f,fn(f)]));
const table=fn=>Object.fromEntries(keys.map(k=>[k,vector(f=>fn(k,f))]));
function schedule(round){
  const batch=[];
  for(let k=0;k<shuffles;k++)for(const a of keys)for(const b of keys){
    const da=vector(sign),db=a===b?da:vector(sign);
    const index=round*shuffles*keys.length**2+batch.length;
    batch.push({a,b,seed:baseSeed+index*7919,first:k%2,da,db});
  }
  return batch;
}
const team=pool(),velocity=table(()=>0);
let center=initial(),played=0;
const log=[];
try{
  for(let round=0;round<rounds;round++){
    const jobs=schedule(round),progress=round/(rounds-1);
    const outcomes=await team.play(center,1-.48*progress,jobs);
    const gradient=table(()=>0);
    for(const [idx,diff] of outcomes.entries()){
      const {a,b,da,db}=jobs[idx];
      for(const field of fields){
        gradient[a][field]+=diff*da[field];
        gradient[b][field]+=diff*db[field];
      }
    }
    const scale=2*shuffles*keys.length;
    const shared=vector(f=>keys.reduce((s,k)=>s+gradient[k][f],0)/(scale*keys.length));
    for(const k of keys){
      for(const f of fields){
        // Share some evidence across decks, while learning distinct styles.
        const gain=.68*gradient[k][f]/scale+.32*shared[f];
        velocity[k][f]=.4*velocity[k][f]+.6*gain;
      }
      center[k]=perturb(center[k],velocity[k],4.6-2.4*progress);
    }
    played+=outcomes.length*2;
    const info={round:round+1,played,changed:outcomes.filter(Boolean).length,weights:center};
    log.push(structuredClone(info));
    await writeFile(new URL('round-'+(round+1)+'.js',dir),render(center));
    await writeFile(new URL('training.json',dir),JSON.stringify(log,null,2)+'\n');
    console.log('Round',round+1,'games',played,'pairs with a changed outcome',info.changed);
  }
  console.log('Training complete. Run node training/select.mjs to validate the checkpoints.');
}finally{await team.close();}
