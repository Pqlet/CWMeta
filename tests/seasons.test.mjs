import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSeason} from './season-loader.mjs';
import {roomRules} from '../server/room.mjs';

const sizes={classic:20,naxx:20,gvg:20,brm:21,tgt:20,loe:21,og:20,kara:21,gangs:21,ungoro:21,kft:25,kc:20};
const games=Object.fromEntries(Object.keys(sizes).map(id=>[id,loadSeason(id)]));
const keys=d=>Object.keys(d.decks);
const shape=deck=>deck.list.slice().sort().join(' ');
function game(meta,id){
  const {data,rules:R}=games[meta];
  const g=R.create(id||data.season.feature,keys(data)[1],417,0);
  R.exchange(g);
  const [p,q]=g.players;
  p.hand=[];q.hand=[];p.mana=p.maxMana=10;
  function play(key,target,mode,extra={}){
    assert.ok(data.cards[key],key);
    const c={key,id:g.nextId++,...extra};
    p.hand.push(c);p.mana=10;
    const a=R.legal(g).find(a=>a.type==='play'&&a.id===c.id&&(target==null||a.target===target.id)&&(!mode||a.mode===mode));
    assert.ok(a,key+' should be legal');
    assert.ok(R.act(g,a));
  }
  function take(i=0){assert.ok(R.act(g,R.legal(g).filter(a=>a.type==='take')[i]));}
  return {R,g,p,q,play,take,data};
}

test('250 distinct lineups. Each one has a citation, rationale and 30 legal cards',()=>{
  const all=new Set();
  for(const [meta,{data:d,history}] of Object.entries(games)){
    assert.equal(d.seasonId,meta);
    assert.deepEqual(Object.keys(games[meta].seasons),Object.keys(sizes));
    assert.equal(keys(d).length,sizes[meta]);
    assert.equal(d.season.deckCount,sizes[meta]);
    assert.equal(Object.keys(history).length,sizes[meta]);
    assert.ok(d.decks[d.season.feature]);
    const pool=new Set(d.pools.collectible.map(c=>c.key));
    for(const k of keys(d)){
      const deck=d.decks[k];
      assert.match(history[k].source,/^https:\/\//);
      assert.ok(history[k].by&&deck.tip&&deck.tagline&&deck.list.includes(deck.feature),k);
      assert.equal(deck.list.length,30);
      assert.ok(d.byHero[deck.heroClass].includes(k));
      assert.ok(!all.has(shape(deck)),k);all.add(shape(deck));
      for(const key of deck.list){
        assert.ok(pool.has(key),meta+' '+k+' '+key);
        const c=d.cards[key];
        assert.ok(!c.token&&!c.retired&&!c.generatedOnly);
        assert.ok(c.deck==='neutral'||c.deck===deck.heroClass||c.family?.includes(deck.heroClass),k+' '+key+' '+c.deck);
      }
    }
    for(const list of [...Object.values(d.pools.portals),...Object.values(d.pools.idol),d.pools.legendary])
      assert.ok(list.every(c=>pool.has(c.key)));
    for(let i=0;i<100;i++)assert.ok(d.decks[d.opponentDeck('random',()=>i/100)]);
  }
  assert.equal(all.size,250);
});

test('Time-specific costs, card rotation, and new cards stay in their own pools',()=>{
  const col=k=>['tgt','kara','gangs','ungoro','kft'].map(id=>games[id]).map(({data:d})=>d.pools.collectible.find(c=>c.key===k)?.cost??null);
  assert.deepEqual(col('execute'),[1,2,2,2,2]);
  assert.deepEqual(col('renoJackson'),[null,6,6,null,null]);
  assert.deepEqual(col('deathsBite'),[4,null,null,null,null]);
  assert.deepEqual(col('openTheWaygate'),[null,null,null,1,1]);
  assert.deepEqual(col('frostLichJaina'),[null,null,null,null,9]);
  assert.deepEqual(col('spreadingPlague'),[null,null,null,null,5]);
  assert.equal(games.kft.data.cards.axe.cost,2);
  assert.equal(games.kc.data.cards.axe.cost,3);
  assert.equal(games.kc.data.cards.spreadingPlague.cost,6);
  assert.equal(games.kc.data.cards.hex.cost,4);
  assert.equal(games.kft.data.pools.collectible.some(c=>c.key==='carnivorousCube'),false);
  assert.equal(games.kft.data.cards.azure.retired,true);
  assert.equal(games.tgt.data.pools.collectible.some(c=>c.key==='ironforge'),false);
});

test('September Warsong grants Charge on summon only, even if Attack grows later',()=>{
  const {R,g,p,q,play}=game('tgt');
  play('frothingBerserker');
  play('warsongCommander');
  play('frothingBerserker');
  const [early,commander,late]=p.board;
  const canHit=u=>R.legal(g).some(a=>a.type==='hit'&&a.id===u.id&&a.target===q.id);
  assert.deepEqual(p.board.map(canHit),[false,false,true]);
  play('whirlwind');
  assert.equal(R.attack(p,late),5);
  play('ironbeakOwl',commander);
  assert.equal(canHit(early),false);
  assert.ok(R.act(g,{type:'hit',id:late.id,target:q.id}));
  assert.equal(q.hp,25);
  assert.equal(canHit(late),false);
});

test('Warsong needs an active commander and at most 3 Attack at summon time',()=>{
  const {g,R,p,play}=game('tgt');
  play('warsongCommander');
  play('frothingBerserker',null,null,{boost:2});
  play('ironbeakOwl',p.board[0]);
  play('frothingBerserker');
  assert.equal(p.board[0].silenced,true);
  assert.deepEqual(R.legal(g).filter(a=>a.type==='hit').map(a=>a.id),[p.board[2].id]);
});

test('Later Warsong buffs Charge minions without giving Berserker Charge',()=>{
  const {R,p,play}=game('kara');
  play('warsongCommander');play('frothingBerserker');play('bluegillWarrior');
  assert.equal(p.board[1].ready,false);
  assert.equal(R.attack(p,p.board[2]),3);
});

test('A granted Charge works on a Deckhand even without a weapon',()=>{
  const {R,p,g,play}=game('tgt');
  play('warsongCommander');play('southseaDeckhand');
  const unit=p.board[1];
  assert.ok(unit.swift);
  assert.ok(R.legal(g).some(a=>a.type==='hit'&&a.id===unit.id));
  play('ironbeakOwl',unit);
  assert.ok(!R.legal(g).some(a=>a.type==='hit'&&a.id===unit.id));
});

for(const meta of ['og','kara','gangs','ungoro','kft']){
  const split=meta==='kft';
  test(meta+' Fandral, Divine Shield and Spell Damage respect the August 2017 change',()=>{
    for(const key of ['starfall','wrath'])for(const shield of [true,false]){
      const {g,p,q,play}=game(meta);
      play('fandral');play('thalnos');
      const target={key:'mountainGiant',atk:8,hp:12,maxHp:12,shield,id:g.nextId++};
      const other={...target,shield:false,id:g.nextId++};
      q.board.push(target,other);
      const hand=p.hand.length;
      play(key,target);
      const row=g.history.findLast(r=>r.key===key);
      const hits=row.results.filter(r=>r.id===target.id).map(r=>r.type==='shield'?'shield':r.amount);
      const expected=key==='starfall'?(split?[6,3]:[8]):(split?[4,2]:[5]);
      if(shield)expected[0]='shield';
      assert.deepEqual(hits,expected,key);
      assert.equal(target.hp,12-expected.reduce((n,x)=>n+(Number(x)||0),0));
      assert.equal(other.hp,key==='starfall'?9:12);
      assert.equal(p.hand.length,hand+Number(key==='wrath'));
    }
  });
  test(meta+' Fandral targeting a friendly minion with Starfall',()=>{
    const {p,q,g,play}=game(meta);
    play('fandral');play('mountainGiant',null,null,{delta:-2});
    q.board.push({key:'mountainGiant',atk:8,hp:8,maxHp:8,id:g.nextId++});
    play('starfall',p.board[1]);
    assert.deepEqual([p.board[1].hp,q.board[0].hp],[split?3:1,6]);
  });
}

test('Frozen Throne Fandral hits twice before resolving deaths',()=>{
  const {q,g,play}=game('kft');
  play('fandral');
  const before=q.hand.length;
  const acolyte={key:'acolyte',atk:1,hp:3,maxHp:3,id:g.nextId++};
  q.board.push(acolyte);
  play('wrath',acolyte);
  assert.equal(q.hand.length,before+2);
  assert.equal(q.board.length,0);
  const tauren={key:'infestedTauren',atk:2,hp:3,maxHp:3,id:g.nextId++};
  q.board.push(tauren);
  play('starfall',tauren);
  assert.deepEqual(q.board.map(u=>u.hp),[2]);
});

test('Both old Warsong and fresh Patron copies can participate in the combo',()=>{
  const {R,g,p,q,play}=game('tgt');
  play('warsongCommander');play('grimPatron');play('whirlwind');
  assert.deepEqual(p.board.map(u=>u.hp),[2,2,3]);
  const hits=R.legal(g).filter(a=>a.type==='hit'&&a.target===q.id);
  assert.deepEqual(hits.map(a=>a.id),p.board.slice(1).map(u=>u.id));
  for(const a of hits)assert.ok(R.act(g,a));
  assert.equal(q.hp,24);
  play('deathsBite');p.gear.uses=1;
  assert.ok(R.act(g,{type:'hit',id:p.id,target:q.id}));
  assert.equal(p.board.filter(u=>u.key==='grimPatron').length,4);
  assert.equal(p.gear,null);
});

test('2015 Ramp Druid accelerates, draws two from Lore and gets the original temporary Treants',()=>{
  const {R,g,p,play}=game('tgt','tgt2788');
  p.maxMana=4;play('growth');assert.equal(p.maxMana,5);
  play('ancientOfLore',null,'draw');assert.equal(p.hand.length,2);
  play('forceOfNature');assert.equal(p.board.filter(v=>v.ready).length,3);
  assert.ok(R.act(g,{type:'end'}));
  assert.deepEqual(p.board.map(v=>v.key),['ancientOfLore']);
});

test('Reno checks the remaining deck. Kazakus offers cost and two different ingredients',()=>{
  const {g,p,play,take}=game('gangs');
  p.hp=4;play('renoJackson');assert.equal(p.hp,30);
  p.hp=6;p.deck.push({...p.deck[0],id:g.nextId++});play('renoJackson');assert.equal(p.hp,6);
  p.deck.pop();play('kazakus');take(1);const first=g.offers[0].cards[0].key;
  take();assert.ok(!g.offers[0].cards.some(c=>c.key===first));take();
  assert.match(p.hand[0].key,/^potion1/);
  assert.equal(g.offers.length,0);
});

test('Quest Mage starts with its quest, counts only generated spells and takes the extra turn',()=>{
  const {data,R,g,p,play,take}=game('ungoro');
  for(let i=0;i<12;i++){
    const first=R.create(data.season.feature,data.season.feature,i);
    assert.ok(first.players.every(v=>v.hand.some(c=>c.key==='openTheWaygate')));
  }
  play('openTheWaygate');play('mirrorImage');assert.equal(p.quest.n,0);
  play('primordialGlyph');take();
  assert.equal(p.hand[0].createdBy,'primordialGlyph');assert.equal(p.hand[0].delta,-2);
  for(let i=0;i<6;i++)play('coin',null,null,{createdBy:'burglyBully'});
  assert.equal(p.quest,undefined);assert.equal(p.hand.at(-1).key,'timeWarp');
  p.hand.pop();play('timeWarp');assert.ok(R.act(g,{type:'end'}));
  assert.equal(g.active,0);assert.equal(g.turn,2);
  assert.ok(R.act(g,{type:'end'}));assert.equal(g.active,1);
});

test('Quest Rogue needs four plays in May and five in September. Previews never advance the real quest',()=>{
  for(const [meta,goal] of [['ungoro',4],['kft',5]]){
    const {R,g,p,play}=game(meta);
    play('theCavernsBelow');
    for(let i=0;i<goal;i++){
      assert.equal(p.quest.n,i);
      const c={key:'fireFly',id:g.nextId++};p.hand=[c];
      R.preview(g,{type:'play',id:c.id});
      assert.equal(p.quest.n,i);p.hand=[];play('fireFly');
    }
    assert.equal(p.hand.at(-1).key,'crystalCore');play('crystalCore');play('flameElemental');
    assert.ok(p.board.every(v=>v.atk===5&&v.hp===5));
  }
});

test('Control Mage changes powers and steals health with Elementals',()=>{
  const {R,g,p,q,play}=game('kft');
  play('frostLichJaina');assert.equal(p.armor,5);
  assert.equal(R.power(p).name,'Icy Touch');
  play('fireFly');const fly=p.board.at(-1);fly.hp=1;
  assert.ok(R.act(g,{type:'power',target:fly.id}));
  assert.deepEqual(p.board.map(v=>v.key),['waterElemental','waterElemental']);
  p.hp=20;p.board[0].ready=true;assert.ok(R.act(g,{type:'hit',id:p.board[0].id,target:q.id}));
  assert.equal(p.hp,23);assert.equal(q.hp,27);assert.ok(q.frozen);
});

test('Room keys are scoped to one date. Joining from a different card pool is rejected',()=>{
  for(const {data:d,rules:R} of Object.values(games)){
    const logic=roomRules(R,d.decks);
    const {room}=logic.enter(null,{token:'a'.repeat(64),deck:d.season.feature,mode:'create'},0);
    const hello={token:'b'.repeat(64),mode:'join'};
    assert.equal(logic.enter(room,{...hello,deck:d.seasonId==='tgt'?'shtan':'tgt2778'},1).error,'invalid');
    assert.equal(logic.enter(room,{...hello,deck:keys(d)[1]},1).seat,1);
    for(const seat of [0,1]){
      const enemy=logic.snapshot(room,seat).game.players[1];
      assert.equal(enemy.k,undefined);assert.ok(enemy.hand.every(c=>c===null));
    }
  }
});

test('One complete seeded bot match per historical deck',()=>{
  for(const {data,rules:R,bot} of Object.values(games)){
    const roster=keys(data);
    for(const [i,key] of roster.entries()){
      const g=R.create(key,roster[(i+7)%roster.length],82429+i,0);
      R.exchange(g,g.players.map(p=>bot.opening(p)));
      let steps=0;
      while(g.phase==='play'&&steps++<700){
        const move=bot.choose(g,{nodes:10});
        assert.ok(R.act(g,move),key+' '+JSON.stringify(move));
        for(const p of g.players){
          assert.ok(Number.isFinite(p.hp+p.mana)&&p.board.length<=7&&p.hand.length<=10);
          assert.ok(p.board.every(v=>Number.isFinite(v.hp+v.atk)));
          assert.ok(p.hand.every(c=>data.cards[c.key]));
        }
      }
      assert.equal(g.phase,'over',key);
    }
  }
});

test('Play every additional print in each legal era and exercise preview, choices, death and expiry',()=>{
  const keys=new Set();
  for(const [meta,{data}] of Object.entries(games)){
    for(const c of data.pools.collectible.filter(c=>c.period)){
      for(const mode of Object.keys(c.choices||{normal:true})){
        const {R,g,p,q}=game(meta);
        const unit=(side,key,n)=>side.board.push({key,id:g.nextId++,atk:n,hp:3,maxHp:5,ready:true,frozen:true});
        unit(q,'bloodfenRaptor',2);unit(q,'chillwindYeti',5);unit(p,'bloodfenRaptor',2);
        unit(p,'lootHoarder',2);unit(p,'voidwalker',2);
        if(c.key==='freeFromAmber'||c.key==='resurrect')p.fallen.push('bloodfenRaptor');
        p.played=1;p.lastElemental=true;p.fallen.push('bloodfenRaptor');
        p.gear={key:'axe',atk:3,uses:1};p.deck=[{key:'iceBlock',id:g.nextId++}];
        p.hand=[{key:c.key,id:g.nextId++,delta:-40}];
        const move=R.legal(g).find(a=>a.type==='play'&&(!a.mode||a.mode===mode));
        assert.ok(move,meta+' '+c.key);
        try{
          const before=JSON.stringify(g);
          R.preview(g,move);
          assert.equal(JSON.stringify(g),before,'An action preview changed the game');
          assert.ok(R.act(g,move));
          while(g.phase==='play'&&g.offers.length)R.act(g,R.legal(g)[0]);
          if(c.deathrattle&&c.type==='Unit')for(const v of p.board)if(v.key===c.key)v.hp=0;
          for(let i=0;i<2&&g.phase==='play';i++)assert.ok(R.act(g,{type:'end'}));
          for(const hero of g.players){
            assert.ok(Number.isFinite(hero.mana+hero.hp+hero.armor)&&hero.board.length<=7);
            assert.ok(hero.board.every(v=>Number.isFinite(v.hp+v.atk)&&data.cards[v.key]));
            assert.ok(hero.hand.every(v=>data.cards[v.key]));
          }
          keys.add(c.key);
        }catch(e){throw Error(meta+' '+c.key+' '+mode,{cause:e});}
      }
    }
  }
  assert.equal(keys.size,887);
});

test('Quest Warrior equips the reward and swaps Armor Up for damage',()=>{
  const {p,q,R,g,play}=game('ungoro','ungoro14981');
  play('firePlumesHeart');
  for(let i=0;i<7;i++)play('tarCreeper');
  assert.equal(p.hand.at(-1).key,'sulfuras');
  p.hand=[];play('sulfuras');
  assert.deepEqual([p.gear.atk,p.gear.uses],[4,2]);
  assert.ok(R.act(g,{type:'power'}));assert.equal(q.hp,22);
});

test('Frozen Throne Priest gets a zero-cost power and refreshes it with each card',()=>{
  const {R,g,p,q,play}=game('kft','kft20326');
  play('razaTheChained');
  assert.equal(R.powerCost(p),0);
  play('shadowreaperAnduin');
  assert.equal(R.power(p).name,'Voidform');
  assert.ok(R.act(g,{type:'power',target:q.id}));
  assert.equal(R.act(g,{type:'power',target:q.id}),false);
  play('coin');
  assert.ok(R.act(g,{type:'power',target:q.id}));assert.equal(q.hp,26);
});

test('Ramp Druid grows successively larger Jades and can shuffle another three Idols',()=>{
  const {p,play}=game('gangs','gangs11012');
  p.maxMana=4;
  play('jadeBlossom');play('jadeIdol',null,'jade');
  const before=p.deck.length;
  play('jadeIdol',null,'shuffle');
  assert.equal(p.maxMana,5);assert.equal(p.deck.length,before+3);
  assert.deepEqual(p.board.map(u=>[u.atk,u.hp]),[[1,1],[2,2]]);
});

test('Build-A-Beast resolves two choices and combines their stats and costs',()=>{
  const {g,p,R,play,take,data}=game('kft','kft19905');
  play('deathstalkerRexxar');
  assert.ok(R.act(g,{type:'power'}));
  const a=data.cards[g.offers[0].cards[0].key];take();
  const b=data.cards[g.offers[0].cards[0].key];take();
  const c=p.hand.at(-1);p.mana=10;
  assert.equal(R.cost(p,c),a.cost+b.cost);
  assert.ok(R.act(g,R.legal(g).find(v=>v.type==='play'&&v.id===c.id)));
  assert.equal(p.board[0].atk,a.atk+b.atk);
  assert.equal(p.board[0].maxHp,a.hp+b.hp);
});

test('No enemy deck lookup during a Curious Glimmerroot preview',()=>{
  const {R,g,p,q}=game('ungoro','ungoro14982');
  p.hand=[{key:'curiousGlimmerroot',id:g.nextId++}];
  const move=R.legal(g).find(v=>v.type==='play');
  const first=R.preview(g,move);q.k='unknown';
  const second=R.preview(g,move);
  assert.deepEqual(first.offers,[]);assert.deepEqual(second.offers,[]);
});
