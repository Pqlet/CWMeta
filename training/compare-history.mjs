// Use a second set of deals to choose checkpoints. Play a third, untouched
// set with the chosen challenger for EVERY list, including rejected updates.
import {mkdir,writeFile} from 'node:fs/promises';
import {pool} from './season-arena.mjs';
import {point} from './train-seasons.mjs';
import {encode} from './compare-seasons.mjs';
import {baseline,byEra,config,dir,keys,load,previous,related,roster,save,seedFor,table,vector} from './train-history.mjs';

export const validation={start:200000,nodes:80};
export const holdout={start:300000,nodes:240};
export function schedule({start,nodes}){
  const rows=[];
  for(const [era,ids] of Object.entries(byEra)){
    for(const [i,a] of ids.entries())for(const b of roster[era]){
      const j=ids.indexOf(b);
      // One control game covers both new decks. The second starting
      // player is tested on a fresh shuffle, except in an identical mirror
      // where testing both seats already covers both starting positions.
      if(j>=0&&j<i)continue;
      for(let first=0;first<(a===b?1:2);first++){
        rows.push({era,a,b,first,seed:seedFor(start+rows.length),nodes,both:j>=0});
      }
    }
  }
  return rows;
}
export function candidates(rounds){
  if(rounds.length!==config.rounds)throw Error('Training is incomplete');
  function mean(start,end){
    const sample=rounds.slice(start-1,end);
    return table(k=>vector(f=>+(sample.reduce((s,r)=>s+r.weights[k][f],0)/sample.length).toFixed(5)));
  }
  return {early:mean(5,10),late:mean(15,20)};
}
export function match(row,proposals){
  const {a,b,both}=row;
  return {...row,minus:{[a]:previous[a],[b]:previous[b]},
    challengers:proposals.map(weights=>both?{[a]:weights[a],[b]:weights[b]}:{[a]:weights[a]})};
}
// Outcomes follow the order in pairedMatch. The control comes first,
// then a challenger on the left and, for two new lists, on the right.
const width=(row,n)=>1+n*(row.both?2:1);
export function unpack(rows,n,raw){
  if(!/^[01D]+$/.test(raw))throw Error('Invalid winners');
  let i=0;
  const results=rows.map(row=>{
    const len=width(row,n);
    const group=Array.from(raw.slice(i,i+len),c=>c==='D'?-1:Number(c));
    i+=len;
    return group;
  });
  if(i!==raw.length)throw Error('Incomplete comparison');
  return results;
}
const tally=()=>({wins:0,losses:0,draws:0});
const stats=()=>({candidate:tally(),previous:tally(),better:0,worse:0,same:0});
export const games=t=>t.wins+t.losses+t.draws;
export const score=t=>(t.wins+.5*t.draws)/games(t);
export const change=t=>score(t.candidate)-score(t.previous);
function add(t,winner,seat){
  t[winner===seat?'wins':winner===-1?'draws':'losses']++;
}
export function summarize(rows,results,proposal=0,labels=null){
  if(results.length!==rows.length)throw Error('Missing opening');
  const total=stats(),byDeck=table(stats),byPeriod=Object.fromEntries(Object.keys(byEra).map(era=>[era,stats()]));
  const net=[];
  for(const [i,{a,b,both,era}] of rows.entries()){
    const out=results[i],stride=both?2:1;
    const control=out[0];
    let diff=0;
    for(let seat=0;seat<stride;seat++){
      const k=seat?b:a;
      // All evaluation opponents are frozen. An unchanged policy can
      // therefore reuse its exact control result for the release score.
      const winner=labels?.[k]==='previous'?control:out[1+proposal*stride+seat];
      if(![-1,0,1].includes(winner))throw Error('Missing result for '+k);
      const delta=point(winner,seat)-point(control,seat);
      diff+=delta;
      for(const row of [total,byPeriod[era],byDeck[k]]){
        add(row.candidate,winner,seat);
        add(row.previous,control,seat);
        row[delta>0?'better':delta<0?'worse':'same']++;
      }
    }
    net.push([diff,stride]);
  }
  // Estimate uncertainty by deal. Two seats that share one control are
  // correlated. Keep those paired observations together in the variance.
  const mean=change(total),n=net.length;
  const se=Math.sqrt(n/(n-1)*net.reduce((s,[x,w])=>s+(x-w*mean)**2,0))/games(total.candidate);
  const interval=[mean-1.96*se,mean+1.96*se].map(v=>+v.toFixed(6));
  return {total,byPeriod,byDeck,interval};
}
export function choose(models,early,late){
  const ratings=[early,late].map(({byDeck})=>{
    const gain=table(k=>change(byDeck[k]));
    const average=ids=>ids.reduce((sum,k)=>sum+gain[k],0)/ids.length;
    return table(k=>.5*gain[k]+.3*average(related[k])+.2*average(keys));
  });
  const winner=table(k=>ratings[0][k]>=ratings[1][k]?'early':'late');
  const selected=table(k=>{
    const i=winner[k]==='early'?0:1;
    return ratings[i][k]>0&&change([early,late][i].byDeck[k])>=0?winner[k]:'previous';
  });
  return {winner,selected,challenger:table(k=>models[winner[k]][k]),
    weights:table(k=>selected[k]==='previous'?previous[k]:models[selected[k]][k])};
}
export function render(weights){
  return '// Selected by training/compare-history.mjs against '+baseline.slice(0,8)+'.\n'+
    'Object.assign(CWStrategy, {\n'+keys.map(k=>'  '+k+': '+JSON.stringify(weights[k])).join(',\n')+'\n});\n';
}
async function contest(team,stage,label,models){
  const rows=schedule(stage),start=Date.now();
  // Checkpoints include the exact weight tables so a stale run cannot be
  // resumed with a different set of candidates or a different schedule.
  const run={baseline,stage,roster,models};
  const file=label+'-progress.json';
  let results=[];
  if(process.argv.includes('--resume')){
    const progress=await load(file).catch(e=>{if(e.code!=='ENOENT')throw e;});
    if(progress){
      if(JSON.stringify(progress.run)!==JSON.stringify(run))throw Error('Incompatible '+label+' progress');
      results=progress.results;
    }
  }
  const total=rows.reduce((s,r)=>s+width(r,models.length),0);
  for(let i=results.length;i<rows.length;i+=160){
    const jobs=rows.slice(i,i+160).map(row=>match(row,models));
    results.push(...await team.play(jobs));
    await save(file,{run,results});
    console.log(label,results.flat().length,'of',total,'games',Math.round((Date.now()-start)/1000)+'s');
  }
  return {rows,results,raw:encode(results)};
}
async function select(team,history){
  const models=candidates(history);
  const {rows,results,raw}=await contest(team,validation,'validation',[models.early,models.late]);
  const early=summarize(rows,results,0),late=summarize(rows,results,1);
  const decision=choose(models,early,late);
  await save('validation.json',{raw,...decision});
  await writeFile(new URL('selected.js',dir),render(decision.weights));
  console.log('Validation',JSON.stringify({early:early.total,late:late.total}));
  for(const label of ['early','late','previous'])console.log(label,keys.filter(k=>decision.selected[k]===label).length);
  return {raw,...decision};
}
async function test(team,history,selection){
  const {rows,results,raw}=await contest(team,holdout,'test',[selection.challenger]);
  const all=summarize(rows,results),release=summarize(rows,results,0,selection.selected);
  const report={baseline,roster,byEra,
    training:{...config,results:history.map(r=>encode(r.results))},
    validation:{...validation,results:selection.raw,winner:selection.winner,selected:selection.selected},
    test:{...holdout,results:raw,total:all.total,interval:all.interval,release:release.total,releaseInterval:release.interval}};
  await writeFile(new URL('results.json',dir),JSON.stringify(report,null,2)+'\n');
  console.log('Challengers',JSON.stringify(all.total),all.interval);
  console.log('Selected',JSON.stringify(release.total),release.interval);
}
if(import.meta.main){
  await mkdir(dir,{recursive:true});
  const history=await load('rounds.json');
  if(history.length!==config.rounds)throw Error('Finish training first');
  const team=pool(Number(process.env.CWM_WORKERS||7));
  try{
    const selection=process.argv.includes('--test-only')?await load('validation.json'):await select(team,history);
    if(!process.argv.includes('--select-only'))await test(team,history,selection);
  }finally{await team.close();}
}
