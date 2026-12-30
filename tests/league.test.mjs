import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,eras,crossPairs,localPairs,deal,game,exhibition,play,pool,limit,revision} from '../simulation/league.mjs';
import {league} from '../simulation/stats.mjs';
import {readReport,validate,pairsForFinal,finalStart} from '../simulation/report.mjs';
const decks=catalog(),native=localPairs(decks),mixed=crossPairs(decks);

test('December has 190 balanced pairings with its own card pool and repeatable results',async()=>{
  const {check,replay}=await import('../simulation/kobolds.mjs');
  const data=await readReport();
  check(data.december);
  const {sorted,total}=league(data,'kc');
  assert.equal(sorted.length,20);
  assert.equal(total.games,7600);
  assert.equal(total.firstWins+total.secondWins+total.draws,total.games);
  assert.ok(sorted.every(r=>r.games===760&&r.matchups.length===19&&r.matchups.every(v=>v.games===40)));
  assert.equal(sorted.filter(r=>r.name.endsWith('Cubelock')).length,2);
  assert.equal(league(data).sorted.length,230);
  for(const [k,n] of [[0,0],[0,3],[8,21],[70,38],[97,22],[189,39]])
    assert.equal(replay(k,n),data.december.results[k][n]);
});

test('The schedule covers every unordered pair once, alternates the Coin and uses distinct seeds',()=>{
  assert.equal(eras.length,11);
  assert.equal(decks.length,230);
  assert.equal(new Set(decks.map(d=>d.id)).size,230);
  assert.equal(native.length,2300);
  assert.equal(mixed.length,24035);
  const pairs=[...native,...mixed],ids=new Set(),seeds=new Set();
  for(const {a,b,i,j,era,away} of pairs){
    assert.ok(i<j);
    assert.equal(decks[i].id,a);
    assert.equal(decks[j].id,b);
    assert.equal(decks[i].era,era);
    assert.equal(decks[j].era,away||era);
    ids.add(i*256+j);
    for(let n=0;n<4;n++){
      const {seed,first,swap}=deal(i,j,n);
      assert.equal(first^swap,n%2);
      assert.equal(swap,n>>1);
      seeds.add(seed);
    }
  }
  assert.equal(ids.size,pairs.length);
  assert.equal(seeds.size,4*pairs.length);
});
test('Exhibition games preserve local card values, classes and random generation',()=>{
  const sizes=[382,953];
  const home=game('classic');
  const [a,b]=exhibition('classic','kft');
  assert.equal(a.data.cards.auctioneer.cost,5);
  assert.equal(b.data.cards.auctioneer.cost,6);
  assert.equal(Object.keys(home.data.decks).length,20);
  assert.ok(!home.data.decks.kft19796);
  for(const [i,engine] of [a,b].entries()){
    const {cards,pools,decks:lists}=engine.data;
    assert.equal(pools.collectible.length,sizes[i]);
    assert.equal(pools.spells.some(c=>c.key==='deadMansHand'),i===1);
    assert.equal(cards.deadMansHand.cost,2);
    assert.equal(lists.kft19796.list.filter(k=>k==='deadMansHand').length,2);
    for(const d of Object.values(lists)){
      assert.equal(d.list.length,30);
      for(const key of d.list)assert.ok(cards[key]&&!cards[key].retired,key);
    }
  }
  const [kara,early]=exhibition('kara','classic');
  assert.ok(kara.data.classes.priest&&early.data.classes.priest);
  assert.ok(!game('kara').data.classes.priest);
  assert.ok(game('tgt').data.season.warsongCharge&&!game('loe').data.season.warsongCharge);
});
test('A draw is not a win and reversing the perspective reverses the result, including initiative',()=>{
  const input={decks:[{id:'one',era:'x'},{id:'two',era:'x'}],results:['WDLW'],worldGames:2};
  const {sorted:[one,two],total}=league(input,'x');
  assert.deepEqual([one.games,one.wins,one.losses,one.draws,one.rate],[4,2,1,1,.5]);
  assert.deepEqual([one.firstWins,one.secondWins,two.firstWins,two.secondWins],[1,1,0,1]);
  assert.equal(total.firstWins,1);
  assert.equal(total.secondWins,2);
  assert.equal(total.draws,1);
  assert.equal(league(input).sorted[0].games,2);
});
test('Local and cross-era worker outcomes match serial replays',async()=>{
  const sample=[native[1],mixed[0],mixed.at(-1)];
  const workers=pool(2);
  try{
    const actual=await workers.run(sample.map(p=>({...p,start:0,nodes:32})));
    const expected=sample.map(({i,j,era,away,a,b})=>{
      const [x,y]=away?exhibition(era,away):[game(era)];
      return [0,1].map(n=>play(x,a,b,n,i,j,32,y)).join('');
    });
    assert.deepEqual(actual,expected);
  }finally{await workers.close();}
});
test('Published results balance each group and replay actual deals from every era, exhibitions and the final',async()=>{
  const data=await readReport();
  validate(data);
  assert.equal(data.revision,revision);
  assert.equal(data.nodes,limit);
  assert.deepEqual(data.decks,decks);
  assert.equal(data.finalStart,finalStart);
  const all=league(data);
  assert.equal(all.sorted.length,230);
  assert.equal(all.total.games,26335*data.worldGames);
  for(const r of all.sorted){
    for(const group of ['deck','hero','era']){
      const rows=all.group(r,group);
      assert.equal(rows.reduce((n,x)=>n+x.wins,0),r.wins);
      assert.equal(rows.reduce((n,x)=>n+x.games,0),r.games);
    }
    assert.equal(r.matchups.length,229);
    for(const m of r.matchups){
      const other=all.sorted.find(t=>t.i===m.i).matchups.find(t=>t.i===r.i);
      assert.equal(other.losses,m.wins);
      assert.equal(other.draws,m.draws);
    }
  }
  const replay=(p,n)=>{
    const [x,y]=p.away?exhibition(p.era,p.away):[game(p.era)];
    return play(x,p.a,p.b,n,p.i,p.j,limit,y);
  };
  const sample=[...eras.map(e=>native.find(p=>p.era===e)),mixed[0],mixed[2345],mixed.at(-1)];
  for(const [k,p] of sample.entries()){
    const {i,j}=p;
    const series=data.results[i*(2*decks.length-i-1)/2+j-i-1];
    const n=k%series.length;
    assert.equal(replay(p,n),series[n]);
  }
  const last=pairsForFinal(data).at(-1);
  assert.equal(replay(last,finalStart+1),data.finals.at(-1)[2][1]);
});
