import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {data,rules as R,bot,makeBot,strategy} from './load.mjs';
import {planner,scenario,scenarioSeed} from './baseline.mjs';
import {pool} from '../training/arena.mjs';
import {checkpoints,dimensions,fields,initial,keys,perturb,render} from '../training/parameters.mjs';

test('the offline policy contains one bounded, finite set of weights for each playable deck',()=>{
  assert.deepEqual(Object.keys(strategy).sort(),Object.keys(data.decks).sort());
  for(const k of keys){
    assert.deepEqual(Object.keys(strategy[k]),fields);
    for(const f of fields){
      const [,lo,hi]=dimensions[f],v=strategy[k][f];
      assert.ok(Number.isFinite(v)&&v>=lo&&v<=hi,k+' '+f);
    }
    assert.ok(fields.some(f=>strategy[k][f]!==initial()[k][f]),'Untrained deck '+k);
  }
  const source=readFileSync(new URL('../src/strategy.js',import.meta.url),'utf8').replaceAll('\r','');
  assert.equal(render(strategy).trimEnd(),source.trimEnd());
});

test('each deployed strategy is its best validation checkpoint, with disjoint test shuffles',()=>{
  const {training,validation,test:duel}=JSON.parse(readFileSync(new URL('../training/results.json',import.meta.url)));
  assert.equal(training.checkpoints.length,20);
  assert.equal(training.checkpoints.at(-1).played,training.games);
  const candidates=checkpoints(training.checkpoints);
  for(const k of keys){
    const points=label=>validation.result[label].points[k];
    const best=Object.keys(candidates).sort((a,b)=>points(b)-points(a))[0];
    assert.deepEqual(validation.best[k],{label:best,points:points(best)});
    assert.equal(JSON.stringify(strategy[k]),JSON.stringify(candidates[best][k]),k);
  }
  const seedSet=new Set();
  for(let i=0;i<training.games/2;i++)seedSet.add(training.initialSeed+i*training.seedStride);
  for(const {offset,n} of [validation,duel]){
    for(let i=offset;i<offset+n;i++){
      const id=scenarioSeed(i);
      assert.ok(!seedSet.has(id));
      seedSet.add(id);
    }
  }
});

test('mirrored perturbations and opening hands are independent of game randomness',()=>{
  const base=initial(),start=structuredClone(base);
  const direction=Object.fromEntries(fields.map((f,i)=>[f,i%2?1:-1]));
  for(const k of keys){
    const plus=perturb(base[k],direction,.25),minus=perturb(base[k],direction,-.25);
    for(const f of fields)assert.ok(Math.abs((plus[f]+minus[f])/2-base[k][f])<1e-8);
    const g=scenario(k,k,512);
    for(const p of g.players)assert.deepEqual([...bot.opening(p)],[...planner.opening(p)]);
  }
  assert.deepEqual(base,start);
});

test('initial weights only diverge from the frozen planner for the Hex win and early Druid ramp',()=>{
  const control=makeBot(initial());
  const alternatives=[];
  let changed=0;
  for(const k of keys){
    const g=scenario(k,k,801);
    R.exchange(g,g.players.map(planner.opening));
    for(let i=0;i<60&&g.phase==='play';i++){
      const move=planner.choose(g),current=control.choose(g);
      if(JSON.stringify(current)!==JSON.stringify(move)){
        const p=g.players[g.active],q=g.players[1-g.active];
        const key=a=>p.hand.find(c=>c.id===a.id)?.key||a.type;
        alternatives.push([k,g.turn,key(move),key(current),q.board.find(u=>u.id===current.target)?.key]);
        if(k==='druid'){
          // Both openings buy a permanent crystal. With two mana already
          // available the new search also keeps The Coin for a later turn.
          const copy=structuredClone(g),druid=copy.players[g.active],plays=[];
          for(let n=0;n<10&&copy.active===g.active&&copy.phase==='play';n++){
            const a=control.choose(copy);
            plays.push(key(a));
            assert.ok(R.act(copy,a));
          }
          assert.deepEqual(plays,g.turn===2?['coin','growth','end']:['growth','end']);
          assert.equal(druid.maxMana,p.maxMana+1);
        }else for(const policy of [planner,control]){
          // The original planner won with Azure Drake. The new search also
          // finds Hex followed by a 1/1 attack. Verify both on the same board.
          const copy=structuredClone(g);
          for(let n=0;n<10&&copy.active===g.active&&copy.phase==='play';n++)
            assert.ok(R.act(copy,policy.choose(copy)));
          assert.equal(copy.winner,g.active);
        }
      }
      // Compare learned and initial weights using the same search algorithm.
      if(JSON.stringify(bot.choose(g))!==JSON.stringify(current))changed++;
      assert.ok(R.act(g,move));
    }
  }
  assert.deepEqual(alternatives,[
    ['shaman',17,'azure','hex','below'],
    ['druid',2,'idol','coin',undefined],
    ['druid',4,'power','growth',undefined]
  ]);
  assert.ok(changed>0);
});

test('self-play cancels a shuffle win and reverses the score when policies swap',async()=>{
  const team=pool(2);
  try{
    const jobs=[1110,1111,1111].map((seed,i)=>{
      const signs=Object.fromEntries(fields.map((f,j)=>[f,(j+(i===2?1:0))%2?1:-1]));
      return {a:'hunter',b:'shaman',seed,first:0,da:signs,db:signs};
    });
    assert.deepEqual(await team.play(initial(),1,jobs),[0,1,-1]);
    assert.deepEqual(await team.play(initial(),0,jobs),[0,0,0]);
  }finally{await team.close();}
});
