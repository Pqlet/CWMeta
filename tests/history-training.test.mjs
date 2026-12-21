import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadSeason} from './season-loader.mjs';
import {releasePolicy,finalDeals} from '../training/compare-release.mjs';
import {renderPage} from '../tools/history-bot-report.mjs';
import {dimensions,fields} from '../training/parameters.mjs';
import {decode} from '../training/compare-seasons.mjs';
import {pairedMatch} from '../training/season-arena.mjs';
import {baseline,batch,byEra,config,initial,keys,previous,roster,table,update,vector} from '../training/train-history.mjs';
import {candidates,choose,holdout,match,render,schedule,summarize,unpack,validation} from '../training/compare-history.mjs';

const read=async f=>(await readFile(new URL('../'+f,import.meta.url),'utf8')).replaceAll('\r','');
const report=JSON.parse(await read('training/history-results.json'));
const deployed=loadSeason('kara').strategy;
const before=await read('src/season-strategy.js');
const archive=new Function(before+'\nreturn CWStrategy;')();

test('The original 100 settings and the exact pre-training fallback of every new list are frozen',()=>{
  const hash=createHash('sha1').update('blob '+Buffer.byteLength(before)+'\0'+before).digest('hex');
  assert.equal(hash,'422f77779eac5ca77abfb42d7dbe1ca914ee469a');
  assert.equal(report.baseline,baseline);
  assert.deepEqual(report.roster,roster);
  assert.deepEqual(report.byEra,byEra);
  assert.deepEqual(Object.keys(deployed).sort(),[...Object.keys(archive),...keys].sort());
  assert.equal(Object.keys(deployed).length,230);
  for(const [id,ids] of Object.entries(roster)){
    const {data,strategy}=loadSeason(id);
    for(const k of ids){
      assert.deepEqual(previous[k],archive[k]||archive[data.decks[k].profile]||archive.shtan);
      if(archive[k])assert.deepEqual(strategy[k],archive[k]);
      assert.deepEqual(strategy[k],deployed[k]);
      assert.deepEqual(Object.keys(strategy[k]),fields);
      for(const f of fields){
        const [,lo,hi]=dimensions[f],v=strategy[k][f];
        assert.ok(Number.isFinite(v)&&v>=lo&&v<=hi,k+' '+f);
      }
    }
  }
});

function recover(){
  const {results,...settings}=report.training;
  assert.deepEqual(settings,config);
  assert.equal(results.length,config.rounds);
  let weights=initial,velocity=table(()=>vector(()=>0));
  const history=results.map((raw,i)=>{
    const step=update(i,weights,velocity,batch(i,weights),decode(raw));
    weights=step.weights;velocity=step.velocity;
    return step;
  });
  const {results:raw,winner,selected,...settingsV}=report.validation;
  assert.deepEqual(settingsV,validation);
  const rows=schedule(validation),scores=unpack(rows,2,raw);
  const decision=choose(candidates(history),summarize(rows,scores,0),summarize(rows,scores,1));
  assert.deepEqual(decision.winner,winner);
  assert.deepEqual(decision.selected,selected);
  return decision;
}
const decision=recover();
const followUp=JSON.parse(await read('training/mill-results.json'));
const locked=releasePolicy(decision,followUp);
const last=JSON.parse(await read('training/release-results.json'));

test('Recreate the original selection and the deployed policy before scoring their independent tests',async()=>{
  assert.equal(last.baseline,baseline);
  assert.deepEqual(last.selected,locked.selected);
  assert.equal(render(locked.weights),await read('src/history-strategy.js'));
  for(const k of keys)assert.deepEqual(deployed[k],locked.weights[k]);
  const page=await read('docs/bots.html');
  assert.ok(page===renderPage(page,last),'Published deck table is stale');
  recount(report.test,holdout,decision.selected);
  recount(last.test,finalDeals,locked.selected);
});

function recount(testData,stage,labels){
  const {results,total,interval,release,releaseInterval,...settings}=testData;
  assert.deepEqual(settings,stage);
  const rows=schedule(stage),games=unpack(rows,1,results);
  const challengers=summarize(rows,games),published=summarize(rows,games,0,labels);
  assert.deepEqual(challengers.total,total);assert.deepEqual(challengers.interval,interval);
  assert.deepEqual(published.total,release);assert.deepEqual(published.interval,releaseInterval);
  assert.deepEqual(challengers.total.previous,published.total.previous);
  for(const k of keys){
    const row=published.byDeck[k];
    if(labels[k]==='previous')assert.deepEqual(row.candidate,row.previous);
    else assert.deepEqual(row,challengers.byDeck[k]);
  }
}

test('Replay full-strength controls and candidates in every participating era',()=>{
  const rows=schedule(finalDeals),games=unpack(rows,1,last.test.results);
  for(const era of Object.keys(byEra)){
    let i=rows.findIndex((r,i)=>r.era===era&&new Set(games[i]).size>1);
    if(i===-1)i=rows.findIndex(r=>r.era===era);
    const row=rows[i];
    assert.deepEqual(pairedMatch(match(row,[decision.challenger])),games[i]);
    const release=pairedMatch(match(row,[deployed]));
    const [old,a,b]=games[i];
    assert.equal(release[0],old);
    assert.equal(release[1],locked.selected[row.a]==='previous'?old:a);
    if(row.both)assert.equal(release[2],locked.selected[row.b]==='previous'?old:b);
  }
});

test('The five Mill lists use locked checkpoints and 936 extra deals outside all other stages',async()=>{
  const {extraMatches,mill,settings}=await import('../training/compare-mill.mjs');
  const {results,total,decks,...spec}=followUp;
  assert.deepEqual(spec,settings);
  const rows=extraMatches();
  assert.equal(rows.length,936);
  assert.equal(mill.length,5);
  const seen=new Set();
  for(let i=0;i<config.rounds;i++)for(const r of batch(i,initial))seen.add(r.seed);
  for(const s of [validation,holdout,finalDeals])for(const r of schedule(s)){
    assert.ok(!seen.has(r.seed));seen.add(r.seed);
  }
  for(const row of rows){
    assert.ok(!seen.has(row.seed));seen.add(row.seed);
    assert.ok(mill.includes(row.a));
    assert.equal(row.both,false);
  }
  const scores=unpack(rows,1,results),actual=summarize(rows,scores);
  assert.deepEqual(total,actual.total);
  for(const k of mill){
    assert.deepEqual(decks[k],actual.byDeck[k]);
    const i=rows.findIndex(r=>r.a===k);
    assert.deepEqual(pairedMatch(match(rows[i],[decision.challenger])),scores[i]);
  }
});
