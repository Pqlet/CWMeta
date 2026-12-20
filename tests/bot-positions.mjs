import assert from 'node:assert/strict';
import {missedPositions} from './missed.mjs';

// Keep the same tactical examples for pre-match calibration and release tests.
// They run on the current October rules. The matchup scores use fresh games.
export function tacticalCases(test,{data,rules:R,bot}){
  function position(deck,hand,mana=10,hp=30,enemy='hunter'){
    const g=R.create(deck,enemy,144,0);R.exchange(g);
    const [p,q]=g.players;
    p.hand=hand.map(key=>({key,id:g.nextId++}));
    q.hand=[];q.hp=hp;
    p.mana=p.maxMana=q.maxMana=mana;
    const unit=(side,key,extra={})=>{
      const {atk,hp,guard,shield}=data.cards[key];
      const u={key,atk,hp,maxHp:hp,guard,shield,id:g.nextId++,ready:side===p,fresh:false,...extra};
      side.board.push(u);
      return u;
    };
    return {g,p,q,unit};
  }
  function turn(g){
    const i=g.active,actions=[];
    while(g.phase==='play'&&g.active===i){
      const a=bot.choose(g);
      const key=g.players[i].hand.find(c=>c.id===a.id)?.key;
      assert.ok(R.act(g,a));
      actions.push(key||a.type);
      assert.ok(actions.length<50);
    }
    return actions;
  }

  test('the new bot finishes all 41 missed wins from the previous bot on the same turn',()=>{
    const cases=missedPositions();
    assert.equal(cases.length,41);
    for(const g of cases){
      const i=g.active,n=g.turn;
      const actions=turn(g);
      assert.equal(g.winner,i,'Turn '+n+' '+g.players[i].k+' '+actions);
    }
  });

  test('two Bashes win before Justicar, even against a Taunt',()=>{
    const {g,q,unit}=position('shtan',['justicar','bash','bash'],10,6);
    unit(q,'soggoth');
    assert.deepEqual(turn(g),['bash','bash']);
    assert.equal(g.winner,0);
  });
  test('a cold start still considers a two-card win and ordinary plays when time has run out',()=>{
    const {g,q}=position('shtan',['justicar','bash','bash'],10,6);
    q.traps=['freezing'];
    for(let i=0;i<2;i++){
      const a=bot.choose(g,{ms:0,nodes:80});
      assert.equal(g.players[0].hand.find(c=>c.id===a.id)?.key,'bash');
      assert.equal(a.target,q.id);
      assert.ok(R.act(g,a));
    }
    assert.equal(g.winner,0);
    const plain=position('shtan',[],2);
    assert.equal(bot.choose(plain.g,{ms:0,nodes:80}).type,'power');
  });
  test('in a safe position, Justicar fits between two hero powers',()=>{
    const {g,p}=position('shtan',['justicar']);
    p.upgraded=true;
    assert.deepEqual(turn(g),['power','justicar','power','end']);
    assert.equal(p.armor,8);
  });
  test('plans Armor Up before Shield Slam to prevent lethal',()=>{
    const {g,p,q,unit}=position('shtan',['reaper','slam'],5);
    p.hp=3;unit(q,'justicar',{hp:2});
    assert.deepEqual(turn(g).slice(0,2),['power','slam']);
    assert.equal(q.board.length,0);
  });
  test('the opposing hero power matters even if its minion alone is not lethal',()=>{
    const {g,p,q,unit}=position('hunter',['quick','lion'],6);
    p.hp=5;unit(q,'ghoul');
    assert.ok(turn(g).includes('quick'));
    assert.equal(q.board.length,0);
  });
  test('a trade through Taunt unlocks an attack on the hero',()=>{
    const {g,p,q,unit}=position('shtan',[],0,6);
    unit(q,'stone');unit(p,'justicar');const small=unit(p,'ghoul');
    assert.equal(bot.choose(g).id,small.id);
    turn(g);assert.equal(g.winner,0);
  });
  test('Shaman puts Flametongue between two ready minions before attacking',()=>{
    const {g,p,unit}=position('shaman',['flameTotem'],2,8);
    unit(p,'golem');unit(p,'keeper');
    assert.equal(bot.choose(g).position,1);
    turn(g);assert.equal(g.winner,0);
  });
  test('Shaman transforms Bloodhoof Brave before spending an attack or a board clear',()=>{
    for(const config of [{},{nodes:80},{ms:0,nodes:80}]){
      const {g,p,q,unit}=position('shaman',['maelstrom','hex'],8,30,'soggoth');
      p.maxMana=10;p.powerUsed=true;p.gear={key:'claws',atk:1,uses:2};q.armor=6;
      const trogg=unit(p,'trogg');
      unit(p,'heal',{fresh:true,ready:false});
      const guard=unit(q,'brave');
      const first=bot.choose(g,config);
      assert.equal(first.id,p.hand[1].id);
      assert.equal(first.target,guard.id);
      assert.ok(R.act(g,first));
      assert.equal(guard.key,'frog');
      turn(g);
      assert.equal(q.board.length,0);
      assert.equal(trogg.hp,3);
    }
  });
  test('even on a cold start Hex opens lethal and the smallest attacker kills the Frog',()=>{
    const {g,p,q,unit}=position('shaman',['bolt','hex','golem'],3,6,'soggoth');
    unit(p,'below');const small=unit(p,'fire');unit(p,'golem');
    const guard=unit(q,'brave');
    const step=()=>{
      const move=bot.choose(g,{ms:0,nodes:80});
      assert.ok(R.act(g,move));
      return move;
    };
    const hex=p.hand[1].id;
    assert.equal(step().id,hex);
    assert.equal(guard.key,'frog');
    assert.equal(step().id,small.id);
    step();step();
    assert.equal(g.winner,p.id);
  });
  test('Shaman keeps Hex when a normal attack already kills the target',()=>{
    const {g,p,q,unit}=position('shaman',['hex'],3,30,'soggoth');
    unit(p,'golem');unit(q,'acolyte');
    turn(g);
    assert.equal(q.board.length,0);
    assert.ok(p.hand.some(c=>c.key==='hex'));
  });
  test('a limited search can Hex Sylvanas before Lightning Storm and clear the Frog',()=>{
    const {g,p,q,unit}=position('shaman',['bolt','storm','hex'],7,30,'soggoth');
    p.maxMana=10;q.armor=6;unit(p,'trogg');
    unit(q,'geddon');unit(q,'monkey');const sylvanas=unit(q,'sylvanas');
    const move=()=>bot.choose(g,{nodes:80});
    const first=move();
    assert.equal(first.id,p.hand[2].id);
    assert.equal(first.target,sylvanas.id);
    assert.ok(R.act(g,first));
    assert.equal(sylvanas.key,'frog');
    const second=move();
    assert.equal(second.id,p.hand[1].id);
    assert.ok(R.act(g,second));
    assert.ok(!q.board.includes(sylvanas));
  });
  test('damage from a previous turn does not stop removal and Shaman does not buff the enemy',()=>{
    const {g,p,q,unit}=position('shaman',['bananas','hex'],4,30,'soggoth');
    const target=unit(q,'grom',{hp:5});
    p.powerUsed=true;
    const action=bot.choose(g);
    assert.equal(action.id,p.hand[1].id);
    assert.equal(action.target,target.id);
    assert.ok(R.act(g,action));
    assert.equal(bot.choose(g,{ms:0,nodes:80}).type,'end');
  });
  test('Druid saves Moonfire and can set up Malygos with The Coin',()=>{
    const {g,p,q,unit}=position('druid',['moonfire','malygos'],6);
    unit(q,'snakeToken');turn(g);
    assert.ok(p.hand.some(c=>c.key==='moonfire'));
    for(const deck of ['druid','yogg']){
      const burst=position(deck,['moonfire','malygos','coin'],8,6);
      assert.deepEqual(turn(burst.g),['coin','malygos','moonfire']);
      assert.equal(burst.g.winner,0);
    }
  });
  test('Hunter plays Huntress before the Secrets and preserves Kill Command for a Beast',()=>{
    const {g,p}=position('hunter',['cat','snake','huntress','snipe'],3);
    assert.equal(turn(g)[0],'huntress');assert.equal(p.traps.length,3);
    const other=position('hunter',['kill','lion'],5);
    assert.ok(!turn(other.g).includes('kill'));
  });
  test('ShtanUdachi saves the fatigue combo and can survive the doubled Oracle',()=>{
    const cards=['brann','oracle','violet'];
    const {g,p,q}=position('shtan',cards);
    assert.deepEqual(turn(structuredClone(g)),['power','end']);
    q.hp=10;p.hp=4;q.deck=[];p.deck=[];
    const plays=turn(g);
    assert.equal(plays.at(-1),'oracle');
    assert.equal(g.winner,0);assert.equal(p.hp,4);
  });
  test('Soggoth preserves Justicar before the Golden Monkey',()=>{
    const {g,p}=position('soggoth',['justicar','monkey'],6);
    assert.equal(turn(g)[0],'justicar');assert.ok(p.upgraded);
  });
  test('C’Thun crosses 10 before Shieldbearer, and Doomcaller waits for C’Thun to die',()=>{
    const {g,p}=position('cthun',['shieldbearer','beckoner','doomcaller','cthun'],9);
    p.cthunPower=8;
    assert.deepEqual(turn(g).slice(0,2),['beckoner','shieldbearer']);
    assert.equal(p.armor,10);
    const reserve=position('cthun',['doomcaller'],8);
    assert.ok(!turn(structuredClone(reserve.g)).includes('doomcaller'));
    reserve.p.cthunDied=true;
    assert.ok(turn(reserve.g).includes('doomcaller'));
  });
  test('test a possible Freezing Trap with the small minion, regardless of the actual Secret',()=>{
    for(const secret of ['cat','freezing','snake','snipe']){
      const {g,p,q,unit}=position('shtan',[],0,18);
      q.traps=[secret];unit(p,'arcaneGiant');const token=unit(p,'snakeToken');
      const before=JSON.stringify(g),a=bot.choose(g);
      assert.equal(JSON.stringify(g),before);
      assert.equal(a.id,token.id);
      assert.ok(R.act(g,a));turn(g);
      assert.ok(q.hp<=10);
    }
  });
  test('an uncertain Secret does not hide a win after the first attack',()=>{
    for(const key of ['cat','freezing','snipe','snake']){
      const {g,p,q,unit}=position('shaman',['bolt'],4,5);
      q.traps=[key];unit(p,'golem');unit(p,'keeper');
      turn(g);assert.equal(g.winner,0);
    }
  });
  test('samples several Brawl outcomes independently of the real seed and hidden cards',()=>{
    const {g,p,q,unit}=position('shtan',['justicar','brawl'],6,30,'shaman');
    p.hp=10;unit(q,'arcaneGiant');unit(q,'golem');q.hand=[{key:'bolt',id:g.nextId++}];
    const snapshot=JSON.stringify(g),outcomes=new Set(),normal=R.preview;
    R.preview=(t,a,...args)=>{
      const v=normal(t,a,...args);
      if(a.id===p.hand[1].id)outcomes.add(v.players[1].board[0].key);
      return v;
    };
    let a;
    try{a=bot.choose(g);}finally{R.preview=normal;}
    assert.equal(a.id,p.hand[1].id);assert.equal(outcomes.size,2);
    assert.equal(JSON.stringify(g),snapshot);
    const masked=bot.observe(g);
    assert.equal(masked.history.length,0);assert.equal(masked.events.length,0);
    assert.ok(masked.players[1].hand.every(c=>c.id<0));
    assert.ok(masked.players.every(v=>v.deck.every(c=>c.id<0)));
    q.hand[0].key='hex';q.deck.reverse();p.deck.reverse();g.seed+=117;
    assert.deepEqual(bot.observe(g),masked);
    assert.deepEqual(bot.choose(g),a);
  });
  test('a visible Tracking choice that wins immediately beats a larger card',()=>{
    const {g}=position('hunter',[],2,3);
    g.offers=[{key:'tracking',cards:['firelord','lion','quick'].map(key=>({id:g.nextId++,key}))}];
    turn(g);assert.equal(g.winner,0);
  });
}
