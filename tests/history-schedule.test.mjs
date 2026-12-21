import assert from 'node:assert/strict';
import test from 'node:test';
import {gameFor,pairedMatch} from '../training/season-arena.mjs';
import {byEra,keys,roster,meta,initial,previous,config,table,batch} from '../training/train-history.mjs';
import {schedule,validation,holdout,match,summarize,unpack,choose} from '../training/compare-history.mjs';

test('Each of the 130 new lists trains from its live fallback in both seats with 160 paired openings',()=>{
  const counts=table(()=>[0,0]),seen=new Set();
  const track=({a,b,era,seed})=>{
    assert.equal(meta[a],era);assert.equal(meta[b],era);
    assert.ok(!seen.has(seed));seen.add(seed);
  };
  assert.equal(keys.length,130);
  assert.equal(Object.keys(byEra).length,10);
  for(let round=0;round<config.rounds;round++){
    const jobs=batch(round,initial);
    assert.equal(jobs.length,552);
    for(const job of jobs){
      track(job);
      const {b,first,trained,plus,minus}=job;
      for(const [seat,k] of trained.entries()){
        counts[k][seat^first]++;
        assert.notDeepEqual(plus[k],minus[k]);
      }
      if(trained.length===1){
        assert.deepEqual(plus[b],previous[b]);
        assert.deepEqual(minus[b],previous[b]);
      }
    }
  }
  for(const entry of Object.values(counts))assert.deepEqual(entry,[80,80]);
  for(const stage of [validation,holdout]){
    const rows=schedule(stage),vs=table(()=>new Set());
    assert.equal(rows.length,2830);
    for(const row of rows){
      track(row);
      const {a,b,both,first}=row;
      assert.equal(both,Object.hasOwn(initial,b));
      vs[a].add(b+'/'+first);
      if(both)vs[b].add(a+'/'+(1-first));
    }
    for(const k of keys)assert.deepEqual(vs[k],new Set(roster[meta[k]].flatMap(b=>[b+'/0',b+'/1'])));
  }
  assert.equal(seen.size,16700);
});

test('Control games stay fixed for two-sided, mirror and one-sided comparisons',()=>{
  const rows=schedule(validation);
  const examples=[rows.find(j=>j.both&&j.a!==j.b),rows.find(j=>j.a===j.b),rows.find(j=>!j.both)];
  for(const row of examples){
    const same=pairedMatch(match(row,[initial,initial]));
    assert.equal(same.length,row.both?5:3);
    assert.ok(same.every(x=>x===same[0]));
    const other=table(k=>({...previous[k],face:2.55,control:.68}));
    const prior=match(row,[other]);
    const [base,l,r]=pairedMatch(prior);
    const {R,make}=gameFor(row.era);
    // Compare each seat to an independent replay with complete policy tables.
    function play(left,right){
      const policies=[make(left),make(right)];
      const g=R.create(row.a,row.b,row.seed,row.first);
      R.exchange(g,g.players.map((p,i)=>policies[i].opening(p)));
      for(let n=0;g.phase==='play';n++){
        assert.ok(n<1000);
        assert.ok(R.act(g,policies[g.active].choose(g,{nodes:row.nodes})));
      }
      return g.winner;
    }
    assert.equal(base,play(previous,previous));
    assert.equal(l,play(other,previous));
    if(row.both)assert.equal(r,play(previous,other));
  }
});

test('Scores follow the evaluated seat. A tie awards half a point. Rejected changes preserve their controls',()=>{
  const rows=schedule(holdout);
  const raw=rows.map(({both})=>both?'D01':'D0').join('');
  const games=unpack(rows,1,raw);
  const report=summarize(rows,games);
  assert.equal(report.total.candidate.wins,5340);
  assert.equal(report.total.previous.draws,5340);
  assert.equal(report.total.better,5340);
  assert.deepEqual(report.interval,[.5,.5]);
  const keep=summarize(rows,games,0,table(()=>'previous'));
  assert.equal(keep.total.same,5340);
  assert.deepEqual(keep.total.candidate,keep.total.previous);
  const loss=summarize(rows,unpack(rows,1,rows.map(({both})=>both?'D10':'D1').join('')));
  assert.equal(loss.total.worse,5340);
  const options={early:initial,late:initial};
  assert.deepEqual(choose(options,report,loss).selected,table(()=>'early'));
  assert.deepEqual(choose(options,loss,report).selected,table(()=>'late'));
  assert.deepEqual(choose(options,loss,loss).selected,table(()=>'previous'));
  assert.throws(()=>unpack(rows,1,raw.slice(1)),/Incomplete/);
  assert.throws(()=>unpack(rows,1,'X'),/Invalid/);
});
