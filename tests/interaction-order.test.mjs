import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSeason} from './season-loader.mjs';
import {view} from '../server/room.mjs';

const eras=new Map();
function setup(era,deck){
  if(!eras.has(era))eras.set(era,loadSeason(era));
  const {data,rules:R,bot}=eras.get(era);
  const g=R.create(deck||data.season.feature,data.season.feature,1801,0);
  R.exchange(g);
  const [p,q]=g.players;
  p.hand=[];q.hand=[];p.maxMana=p.mana=10;
  const give=key=>{const c={key,id:g.nextId++};p.hand.push(c);return c;};
  function play(key,target,mode){
    p.mana=10;
    const c=p.hand.find(c=>c.key===key)||give(key);
    const action=R.legal(g).find(a=>a.type==='play'&&a.id===c.id&&(!target||target.id===a.target)&&(!mode||a.mode===mode));
    assert.ok(action&&R.act(g,action),key);
  }
  function body(owner,key){
    const {atk,hp}=data.cards[key];
    const u={key,atk,hp,maxHp:hp,id:g.nextId++};
    owner.board.push(u);
    return u;
  }
  return {R,bot,g,p,q,give,play,body,data};
}

for(const first of ['deathsBite','hauntedCreeper']){
  test('Last charge and Creeper resolve in entry order, first '+first,()=>{
    const {p,q,g,play,R,body}=setup('tgt');
    if(first==='deathsBite')play('deathsBite');
    const spider=body(q,'hauntedCreeper');
    if(first==='hauntedCreeper')play('deathsBite');
    p.gear.uses=1;
    assert.ok(R.act(g,{type:'hit',id:p.id,target:spider.id}));
    assert.equal(p.gear,null);
    assert.deepEqual(q.board.map(u=>u.key),first==='deathsBite'?['spider','spider']:[]);
    const rows=g.history.slice(-2);
    assert.equal(rows[0].key,first);
    assert.ok(rows.every(r=>r.msg.includes('Deathrattle')));
    assert.equal(new Set(rows.map(r=>r.key)).size,2);
    assert.equal(rows.find(r=>r.key==='deathsBite').results.length,first==='deathsBite'?0:2);
  });
}

test('Jade stats are intrinsic through silence, damage, buffs, copying and return',()=>{
  const {p,q,play,data}=setup('kft','kft20001');
  p.jade=6;
  play('jadeIdol',null,'jade');
  const u=p.board[0];
  assert.equal(data.cards[u.key].cost,7);
  play('moonfire',u);
  play('silence',u);
  assert.deepEqual([u.atk,u.hp,u.maxHp],[7,6,7]);
  play('moltenReflection',u);
  const copy=p.board[1];
  assert.deepEqual([copy.key,copy.hp,p.jade],[u.key,6,7]);
  play('markOfTheWild',copy);
  play('silence',copy);
  assert.deepEqual([copy.atk,copy.maxHp,copy.guard],[7,7,false]);
  play('youthfulBrewmaster',u);
  assert.equal(p.hand[0].key,u.key);
  play(u.key);
  assert.deepEqual([p.board.at(-1).hp,p.jade,q.jade],[7,7,undefined]);
  play('jadeBlossom');
  assert.equal(p.board.at(-1).atk,8);
});

test('All 30 Jade sizes have distinct tokens. Full boards, both deathrattles and the cap',()=>{
  const {p,play,data}=setup('gangs');
  const tokens=new Set();
  for(let n=1;n<=31;n++){
    p.board=[];
    play('jadeIdol',null,'jade');
    const u=p.board[0],printed=data.cards[u.key];
    tokens.add(u.key);
    assert.equal(printed.name,'Jade Golem');
    assert.ok(printed.token);
    assert.deepEqual([u.atk,printed.hp,printed.cost],[Math.min(n,30),Math.min(n,30),Math.min(n,10)]);
  }
  assert.equal(tokens.size,30);
  p.jade=0;p.board=[];
  play('ayaBlackpaw');play('jadeSwarmer');
  play('brawl');
  assert.ok(p.jade>=2);
  p.board=[];p.jade=0;
  play('ayaBlackpaw');play('jadeSwarmer');play('twistingNether');
  assert.deepEqual(p.board.map(u=>u.atk),[2,3]);
  while(p.board.length<7)play('jadeIdol',null,'jade');
  play('jadeIdol',null,'jade');
  assert.equal(p.jade,8);
});

test('Kazakus clears before summons and resurrection, buffs after summons at each tier',()=>{
  for(const [i,hp] of [2,5,8].entries()){
    const {p,q,play,body,data}=setup('gangs');
    body(q,'recruit');
    play('potion'+i+'37');
    assert.equal(q.board.length,0);
    assert.equal(p.board[0].hp,hp);
    const text=data.cards['potion'+i+'37'].text;
    assert.ok(text.indexOf('all minions')<text.indexOf('Summon'));
    p.board=[];p.fallen=['recruit'];
    play('potion'+i+'47');
    assert.deepEqual(p.board.map(u=>u.hp),[1]);
    p.board=[];
    play('potion'+i+'36');
    assert.equal(p.board[0].hp,hp+2*(i+1));
  }
});

test('Kazakus resolves both parts before deaths and never transforms its new demon',()=>{
  const {p,q,g,play,body}=setup('gangs');
  body(q,'recruit');
  play('potion239');
  assert.deepEqual([q.board[0].key,p.board[0].key,p.board[0].hp],['sheep','demonPotion',8]);
  const small=body(p,'recruit');
  play('potion267');
  assert.equal(small.hp,1);
  assert.ok(p.board.includes(small));
  assert.equal(g.history.at(-1).results.find(r=>r.id===small.id).hp,1);
});

test('All 126 Kazakus recipes cast and have the same outcome in both ingredient orders',()=>{
  let tested=0;
  for(let tier=0;tier<3;tier++){
    const count=tier?10:9;
    for(let a=0;a<count;a++)for(let b=a+1;b<count;b++){
      const outcomes=[];
      for(const [first,last] of [[a,b],[b,a]]){
        const {p,q,g,body,play,R,data}=setup('gangs','gangs11030');
        body(p,'recruit');body(q,'recruit');body(q,'recruit');
        p.fallen=['recruit','recruit','recruit'];
        // Fix only the offered tiles. Route both choices through the same
        // validation, recipe constructor and cast as a regular match.
        const choose=(slot,ingredient)=>{
          const c={id:g.nextId++,key:'ing'+tier+slot,ingredient};
          g.offers=[{key:'kazakus',cards:[c]}];
          assert.ok(R.act(g,{type:'take',id:c.id}));
        };
        choose(first);
        const step=g.offers[0].cards[0].ingredient;
        assert.equal(step,String(first));
        choose(last,step);
        const key='potion'+tier+a+b;
        assert.equal(p.hand[0].key,key);
        assert.equal(data.cards[key].cost,[1,5,10][tier]);
        play(key,a===0?q:null);
        assert.equal(g.offers.length,0);
        outcomes.push(g.players);
      }
      assert.deepEqual(...outcomes);
      tested++;
    }
  }
  assert.equal(tested,126);
});

test('Lesser potions have nine possible ingredients and never offer Mystic Wool',()=>{
  for(let seed=0;seed<25;seed++){
    const {g,play,R}=setup('gangs','gangs11030');
    g.seed=seed;
    play('kazakus');
    for(let i=0;i<3;i++){
      const offer=g.offers[0].cards;
      assert.ok(!offer.some(c=>c.key==='ing09'));
      assert.ok(R.act(g,{type:'take',id:offer[0].id}));
    }
  }
});

test('Every hero card changes both seats’ public identity while other power changes do not replace the portrait',()=>{
  const {data}=setup('kft');
  const heroes=Object.values(data.cards).filter(c=>c.type==='Hero');
  assert.equal(heroes.length,9);
  for(const c of heroes){
    const {p,g,play}=setup('kft',data.byHero[c.deck][0]);
    play(c.key);
    assert.equal(p.heroCard,c.key);
    assert.equal(view(g,1).players[1].heroCard,c.key);
    assert.equal(view(g,1).players[1].k,undefined);
    assert.equal(view(g,0).players[0].heroCard,c.key);
  }
  const {p,play}=setup('kft');
  play('shadowform');assert.equal(p.heroCard,undefined);
  play('frostLichJaina');play('shadowform');
  assert.deepEqual([p.heroCard,p.dk],['frostLichJaina','shadowform']);
  play('lordJaraxxus');assert.equal(p.heroCard,'lordJaraxxus');
});

test('Temporary mana respects the old ceiling, then works after spending, including after the balance change',()=>{
  for(const era of ['kft','kc']){
    const {g,p,give,R}=setup(era);
    for(const n of [10,9,7]){
      p.mana=n;
      const c=give('innervate');
      assert.ok(R.act(g,{type:'play',id:c.id}));
      assert.equal(p.mana,Math.min(10,n+(era==='kft'?2:1)));
    }
  }
});

function plan({bot,g,p},budget){
  const a=bot.choose(g,budget);
  return a.type==='play'?p.hand.find(c=>c.id===a.id).key:a.type;
}
test('A Rogue keeps the opening Coin instead of making a dagger for one face damage',()=>{
  for(const k of ['brm2500','brm2083']){
    const s=setup('brm',k);
    s.p.mana=s.p.maxMana=1;
    ['coin','sprint','azure','deadlyPoison'].forEach(s.give);
    assert.equal(plan(s),'end');
    s.q.hp=1;
    assert.equal(plan(s),'coin');
  }
});
test('A Rogue can still buy a useful trade or a two-drop with the Coin',()=>{
  const s=setup('brm','brm2500');
  s.p.mana=s.p.maxMana=1;
  s.give('coin');s.body(s.q,'leperGnome');
  s.q.board[0].hp=1;
  assert.equal(plan(s),'coin');
  s.q.board=[];s.give('thalnos');
  assert.equal(plan(s),'coin');
});
test('A Priest saves the last Dragon when it enables a Battlecry next turn',()=>{
  for(const key of ['netherspiteHistorian','wyrmrestAgent','blackwingTechnician']){
    const s=setup('gangs','gangs10968');
    s.p.mana=s.p.maxMana=s.data.cards[key].cost-1;
    s.give('twilightWhelp');s.give(key);
    assert.notEqual(plan(s),'twilightWhelp');
  }
});

test('Both seats can see a double Discover without seeing the private choices',()=>{
  const {p,q,g,give,body,play}=setup('gangs','gangs10968');
  body(p,'brann');
  give('twilightWhelp');give('azure');
  play('twilightWhelp');play('netherspiteHistorian');
  assert.equal(g.offers.length,2);
  const enemy=view(g,q.id);
  assert.match(enemy.history.at(-1).msg,/Discover ×2/);
  assert.deepEqual(enemy.offers,[]);
  assert.ok(enemy.players[1].hand.every(c=>c===null));
  const s=setup('gangs','gangs10968');
  s.play('netherspiteHistorian');
  assert.match(s.g.history.at(-1).msg,/No Discover/);
});

test('A Priest uses the last Dragon to enable the Historian, even with Brann and a trade on board',()=>{
  for(const order of [['twilightWhelp','netherspiteHistorian'],['netherspiteHistorian','twilightWhelp']]){
    const s=setup('gangs','gangs10968');
    const {p,q,g,body,give,bot,R}=s;
    p.mana=p.maxMana=3;
    body(p,'brann').ready=true;
    body(p,'wyrmrestAgent').ready=true;
    body(q,'dirtyRat').guard=true;
    order.forEach(give);
    for(let i=0;i<4;i++){
      const a=bot.choose(g);
      assert.ok(R.act(g,a));
      if(a.type==='hit')continue;
      assert.equal(g.offers.length,2);
      assert.equal(g.offers[0].key,'netherspiteHistorian');
      assert.ok(p.hand.some(c=>c.key==='twilightWhelp'));
      break;
    }
    assert.equal(g.offers.length,2);
  }
});
