import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadSeason} from './season-loader.mjs';
import {dimensions,fields} from '../training/parameters.mjs';
import {pairedMatch} from '../training/season-arena.mjs';
import {config,eras,initial,keys,rosters,table,batch,update} from '../training/train-seasons.mjs';
import {candidates,choose,decode,encode,holdout,matches,render,summarize,validation} from '../training/compare-seasons.mjs';

const read=async name=>(await readFile(new URL('../'+name,import.meta.url),'utf8')).replaceAll('\r','');
const [results,source,previous]=await Promise.all([
  read('training/season-results.json'),read('src/season-strategy.js'),read('src/strategy.js')
]);
const report=JSON.parse(results);
// Replay this experiment with its original table. Also check each archived
// entry below against the combined policy in the current client.
const strategy=new Function(source+'\nreturn CWStrategy;')();

test('The first policy table covers exactly its 100 lists and the reference weights remain frozen',()=>{
  const hash=createHash('sha1').update('blob '+Buffer.byteLength(previous)+'\0'+previous).digest('hex');
  assert.equal(hash,'a383fd75f2f20d66f1b185df95ffbecbfca514e9');
  assert.deepEqual(report.rosters,rosters);
  assert.deepEqual(Object.keys(strategy).sort(),[...keys].sort());
  assert.equal(keys.length,100);
  for(const id of eras){
    const game=loadSeason(id);
    assert.deepEqual(Object.keys(game.data.decks).filter(k=>Object.hasOwn(strategy,k)),rosters[id]);
    for(const k of rosters[id]){
      assert.deepEqual(game.strategy[k],strategy[k]);
      assert.deepEqual(Object.keys(strategy[k]),fields);
      for(const field of fields){
        const [,lo,hi]=dimensions[field],v=strategy[k][field];
        assert.ok(Number.isFinite(v)&&v>=lo&&v<=hi,k+' '+field);
      }
    }
  }
});

test('Training, validation and final matchups have separate shuffles and balanced seats',()=>{
  const seen=new Set(),counts=table(()=>[0,0]);
  function check(rows){
    for(const {a,b,era,first,seed} of rows){
      assert.ok(!seen.has(seed));seen.add(seed);
      assert.ok(rosters[era].includes(a)&&rosters[era].includes(b));
      counts[a][first]++;counts[b][1-first]++;
    }
  }
  for(let i=0;i<config.rounds;i++)check(batch(i,initial));
  for(const stage of [validation,holdout]){
    const rows=matches(stage);
    check(rows);
    assert.equal(new Set(rows.map(({a,b})=>a+'/'+b)).size,2000);
  }
  assert.equal(seen.size,12000);
  for(const row of Object.values(counts))assert.deepEqual(row,[120,120]);
});

test('Recompute the live policy from training and validation alone, then verify every final tally',()=>{
  const {results,...settings}=report.training;
  assert.deepEqual(settings,config);assert.equal(results.length,config.rounds);
  let weights=initial,velocity=table(()=>Object.fromEntries(fields.map(f=>[f,0])));
  const history=results.map((str,round)=>{
    const jobs=batch(round,weights),pairs=decode(str);
    assert.equal(encode(pairs),str);assert.equal(pairs.length,jobs.length);
    const next=update(round,weights,velocity,jobs,pairs);
    weights=next.weights;velocity=next.velocity;
    return next;
  });
  const models=candidates(history);
  const {early,late,mix,selected,...settingsV}=report.validation;
  assert.deepEqual(settingsV,validation);
  assert.deepEqual(models.mix,mix);
  const assess=s=>summarize(matches(validation),decode(s));
  const chosen=choose(models,{early:assess(early),late:assess(late)});
  assert.deepEqual(chosen.labels,selected);
  assert.equal(render(chosen.weights),source);
  const {results:held,...details}=report.test;
  assert.deepEqual(details,{...holdout,...summarize(matches(holdout),decode(held))});
});

test('Replay one full-strength held-out pair per era and reverse the policy seats',()=>{
  const rows=matches(holdout),pairs=decode(report.test.results);
  for(const id of eras){
    const index=rows.findIndex(({era},i)=>era===id&&pairs[i][0]!==pairs[i][1]);
    assert.ok(index>=0);
    const params={...rows[index],nodes:holdout.nodes};
    assert.deepEqual(pairedMatch({...params,plus:strategy,minus:initial}),pairs[index]);
    assert.deepEqual(pairedMatch({...params,plus:initial,minus:strategy}),[...pairs[index]].reverse());
  }
});

test('All live deck policies choose legal actions using masked hands and draws',()=>{
  for(const id of Object.keys(loadSeason().seasons)){
    const {bot,rules:R,data}=loadSeason(id),ids=Object.keys(data.decks);
    for(const [i,k] of ids.entries()){
      const g=R.create(k,ids[(i+7)%ids.length],15281+i,0);
      R.exchange(g,g.players.map(bot.opening));
      const [p,q]=g.players;p.mana=p.maxMana=6;
      const before=bot.observe(g),move=bot.choose(g);
      assert.ok(before.players[1].hand.every(c=>c.id===-1));
      assert.ok(before.players.every(side=>side.deck.every(c=>c.id===-1)));
      q.hand.forEach(c=>c.key='coin');q.deck.reverse();p.deck.reverse();g.seed+=50;
      assert.deepEqual(bot.observe(g),before);
      assert.deepEqual(bot.choose(g),move);
      assert.ok(R.act(g,move),k);
    }
  }
});
