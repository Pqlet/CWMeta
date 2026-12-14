// October 2016, build 15181. These fingerprints come from the archived
// collectables in CORE, EXPERT1, BRM, TGT, LOE, OG and KARA. Hash sorted
// id/cost/attack/health tuples joined by commas, with empty spell stats.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {data,rules as R} from './load.mjs';
const {cards,pools,decks}=data;
const groups=[pools.portals[1],pools.portals[4],pools.portals[6],pools.legendary,pools.idol.spell,pools.idol.minion,pools.portals[2],pools.portals[5]];
const expected=[
  [55,"a9acaca5aeb0463b2fe8da8f5269f500249da65cdd7f173decd7f2c44f5c0e4c"],
  [90,"124ce7fc5c3b7a7634fe68524b0395dc07c2f8bbb84ff3ed4a21de8f91464c3e"],
  [55,"ea7c6ea15e2c0d9469c3780f3ac315e336eb2ddacc57d3191ee60e478a218405"],
  [89,"032245d41e280dacc232863ea060edf43f62a220bfa23c2473afdc498517bb78"],
  [27,"85a2dc53c4d13183b00139084a0d97206cb11979a90ef324e561dd9eda818121"],
  [329,"19c0915164bcf3c9b0e2a55a1f5a47c5851c543ca73a879062d3333177f36430"],
  [74,"fe64746006f083739c8dc2a38e905deb9db7fff06475e190dec21d9a3b1450e0"],
  [61,"e18e4c8f6c4353f8ca91b6bc5664c29fce88341f98a5ceeb63abb6978613a799"]
];
function table(deck='druid'){
  const g=R.create(deck,'warrior',5,0);
  R.exchange(g);
  const [p,q]=g.players;
  for(const hero of g.players){hero.hand=[];hero.mana=hero.maxMana=10;}
  const card=(key,delta=0)=>({key,id:g.nextId++,delta});
  const hand=(key,delta)=>{const c=card(key,delta);g.players[g.active].hand.push(c);return c.id;};
  const move=a=>assert.ok(R.act(g,a),JSON.stringify(a));
  const play=(key,target,mode)=>move({type:'play',id:hand(key),target,mode});
  function put(hero,key){
    const c=cards[key],u={key,id:g.nextId++,hp:c.hp,maxHp:c.hp,atk:c.atk,shield:!!c.shield,guard:!!c.guard,hidden:!!c.hidden,ready:true};
    hero.board.push(u);return u;
  }
  return {g,p,q,hand,move,play,put};
}
test('all eight October pools match the archived IDs and printed stats',()=>{
  groups.forEach((pool,i)=>{
    const rows=pool.map(c=>[c.id,c.cost,c.atk,c.hp].join('/')).sort().join(',');
    assert.equal(new Set(pool.map(c=>c.id)).size,expected[i][0]);
    assert.equal(createHash('sha256').update(rows).digest('hex'),expected[i][1]);
    assert.ok(pool.every(c=>!c.token && Number.isInteger(c.art)));
  });
  assert.equal(new Set(groups.flat().map(c=>c.id)).size,497);
  assert.equal(new Set(Object.values(decks).flatMap(d=>d.list)).size,82);
});

// Find initial states which cover every possible first ticket, without
// replacing the RNG or changing the sampler in production.
function seeds(n){
  const found=new Map();
  for(let seed=0;found.size<n&&seed<10000;seed++){
    const idx=Math.floor(((Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*n);
    if(!found.has(idx))found.set(idx,seed);
  }
  assert.equal(found.size,n);return found;
}
for(const [key,cost] of [['maelstrom',1],['silvermoonPortal',2],['ironforge',4],['firelandsPortal',5],['moongladePortal',6]]){
  test(key+' can summon every eligible minion on the right without a Battlecry',()=>{
    const pool=pools.portals[cost];
    for(const [i,seed] of seeds(pool.length)){
      const {g,p,q,play,put}=table();const existing=put(p,'wisp');
      p.hp=14;g.seed=seed;play(key,cost===6?p.id:cost===2?existing.id:cost===5?q.id:undefined);
      assert.equal(p.board.length,2,pool[i].name);
      assert.equal(p.board[0],existing);
      assert.equal(p.board[1].key,pool[i].key);
      assert.equal(p.hp,cost===6?20:14);
      assert.equal(p.armor,cost===4?4:0);assert.equal(q.hp,cost===5?25:30);
      if(cost===2)assert.equal(existing.atk,3);
      assert.ok(g.events.every(e=>e.type!=='battlecry'));
      assert.equal(p.hand.length,0);
    }
  });
}
test('Golden Monkey can roll every legendary, changing hand and deck independently',()=>{
  for(const [i,seed] of seeds(pools.legendary.length)){
    const {g,p,hand,play}=table('soggoth');
    const before=p.deck.length;hand('block');hand('axe');g.seed=seed;
    play('monkey');
    assert.equal(p.hand[0].key,pools.legendary[i].key);
    assert.equal(p.hand.length,2);assert.equal(p.deck.length,before);
    assert.ok([...p.hand,...p.deck].every(c=>pools.legendary.includes(cards[c.key])));
  }
});
test('Raven Idol can offer every historical card with 4:1 class weighting and no duplicate in one offer',()=>{
  for(const mode of ['minion','spell']){
    const tickets=pools.idol[mode].flatMap(c=>Array(c.deck==='neutral'?1:4).fill(c.key));
    for(const [i,seed] of seeds(tickets.length)){
      const {g,p,play,move}=table();g.seed=seed;play('idol',undefined,mode);
      const opts=g.offers[0].cards;
      assert.equal(opts[0].key,tickets[i]);
      assert.equal(new Set(opts.map(c=>c.key)).size,3);
      move({type:'take',id:opts[0].id});assert.equal(p.hand[0].key,tickets[i]);
    }
  }
});
test('Fandral gives both Idol offers, including a playable healing Portal',()=>{
  const {g,p,put,play,move}=table();
  put(p,'fandral');play('idol');assert.equal(g.offers.length,2);
  for(const group of [pools.idol.minion,pools.idol.spell]){
    const c=g.offers[0].cards[0];assert.ok(group.includes(cards[c.key]));move({type:'take',id:c.id});
  }
  assert.equal(p.hand.length,2);p.hp=13;while(p.board.length<7)put(p,'wisp');
  play('moongladePortal',p.id);assert.equal(p.hp,19);assert.equal(p.board.length,7);
});
test('every pooled card can enter play, resolve a legal choice, and finish a round',()=>{
  for(const c of new Set(groups.flat())){
    for(const mode of Object.keys(c.choices||{normal:1})){
      const {g,p,q,put,hand,move}=table();
      put(p,'bloodfenRaptor');put(q,'chillwindYeti');
      p.spells=4;p.armor=8;p.hp=24;
      const id=hand(c.key,-25);
      const actions=R.legal(g).filter(a=>a.id===id && (!a.mode||a.mode===mode));
      const a=actions.find(a=>a.target===q.board[0].id)||actions[0];
      try{
        assert.ok(a,c.key);
        const snapshot=JSON.stringify(g);
        R.preview(g,a);assert.equal(JSON.stringify(g),snapshot,'Preview changed live state');
        move(a);
        while(g.phase==='play'&&g.offers.length)move(R.legal(g)[0]);
        for(let i=0;i<2&&g.phase==='play';i++)move({type:'end'});
        for(const hero of g.players){
          assert.ok(hero.board.length<=7&&hero.hand.length<=10&&Number.isFinite(hero.hp));
          for(const u of hero.board)assert.ok(u.hp>0&&Number.isFinite(R.attack(hero,u))&&cards[u.key].type==='Unit');
        }
      }catch(err){throw new Error(c.name+' / '+mode+' '+err.message.slice(0,200),{cause:err});}
    }
  }
});
test('Justicar from a random effect upgrades the active power, including a totem choice',()=>{
  const {p,move,play}=table('druid');
  move({type:'power'});play('justicar');move({type:'power'});
  assert.equal(p.armor,3);assert.equal(R.heroAttack(p),3);
  assert.equal(R.power(p).name,'Dire Shapeshift');
  const s=table('shaman');
  s.put(s.p,'stone');s.put(s.p,'valiant');
  s.play('justicar');s.move({type:'power'});
  const options=s.g.offers[0].cards;
  assert.equal(options.length,4);
  s.move({type:'take',id:options.find(c=>c.key==='stone').id});
  assert.equal(s.p.board.at(-1).key,'stone');
  assert.equal(s.p.board.at(-1).atk,2);
  assert.equal(s.p.hand.length,0);
});
test('Nozdormu limits both turns and silence removes the limit',()=>{
  const {g,q,play,put}=table();
  assert.equal(R.turnLimit(g),0);
  const u=put(q,'nozdormu');assert.equal(R.turnLimit(g),15);
  play('ironbeakOwl',u.id);assert.equal(R.turnLimit(g),0);
});
test('new Portal passives apply to later plays and disappear when their source dies',()=>{
  const {g,p,q,play,put,hand,move}=table();
  const rhino=put(p,'tundraRhino');play('bloodfenRaptor');
  const beast=p.board.at(-1),canAttack=()=>R.legal(g).some(a=>a.type==='hit'&&a.id===beast.id);
  assert.ok(canAttack());play('naturalize',rhino.id);assert.ok(!canAttack());
  const apprentice=put(p,'sorcerersApprentice');
  hand('healingTouch');assert.equal(R.cost(p,p.hand.at(-1)),2);
  const smith=put(p,'armorsmith');play('moonfire',smith.id);assert.equal(p.armor,1);
  play('naturalize',apprentice.id);assert.equal(R.cost(p,p.hand.at(-1)),3);
  const guard=put(q,'wrathguard');play('moonfire',guard.id);assert.equal(q.hp,29);
  move({type:'end'});
});
test('Windfury, Poisonous, stealth, spell protection and Icehowl limits',()=>{
  const {g,p,q,put,move,hand}=table();
  const hawk=put(p,'youngDragonhawk'),snake=put(p,'pitSnake'),ice=put(p,'icehowl');
  const big=put(q,'chillwindYeti'),dragon=put(q,'faerieDragon'),hidden=put(q,'worgenInfiltrator');
  move({type:'hit',id:hawk.id,target:q.id});move({type:'hit',id:hawk.id,target:q.id});
  assert.equal(q.hp,28);
  assert.equal(R.act(g,{type:'hit',id:hawk.id,target:q.id}),false);
  assert.equal(R.act(g,{type:'hit',id:ice.id,target:q.id}),false);
  const id=hand('moonfire');
  for(const t of [dragon,hidden])assert.equal(R.act(g,{type:'play',id,target:t.id}),false);
  move({type:'hit',id:snake.id,target:big.id});assert.ok(!q.board.includes(big));
});
test('Golden Monkey and Idol legendaries change the game beyond their printed stats',()=>{
  const {g,p,q,put,move,play}=table();p.hp=1;p.deck=[];
  play('renoJackson');assert.equal(p.hp,30);
  p.mana=10;play('alexstrasza',q.id);assert.equal(q.hp,15);
  p.mana=10;const victim=put(p,'cairneBloodhoof');play('naturalize',victim.id);
  assert.ok(p.board.some(u=>u.key==='baine'));
  p.mana=10;play('nzothTheCorruptor');assert.ok(p.board.some(u=>u.key==='cairneBloodhoof'));
  p.mana=10;play('sirFinleyMrrgglton');
  const choice=g.offers[0].cards[0];move({type:'take',id:choice.id});assert.equal(R.powerKind(p),choice.power);
});
