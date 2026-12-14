// The October recording and the companion rules audit. Only the initial position
// is staged. All subsequent actions pass through the real move validator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data,rules as R,bot} from './load.mjs';
const {cards,decks,pools}=data;
function setup(deck='soggoth',rival='cthun',seed=129){
  const g=R.create(deck,rival,seed,0);
  R.exchange(g);
  const [p,q]=g.players;
  for(const hero of g.players){hero.hand=[];hero.mana=hero.maxMana=10;}
  const give=key=>{
    const card={key,id:g.nextId++};
    g.players[g.active].hand.push(card);
    return card.id;
  };
  const act=move=>assert.ok(R.act(g,move),JSON.stringify(move));
  const play=(key,target,mode)=>act({type:'play',id:give(key),target,mode});
  const end=()=>act({type:'end'});
  const power=()=>act({type:'power'});
  return {g,p,q,give,act,play,end,power};
}

test('SilverName turn: 9 armor, own Sylvanas, stolen 16/16, then Tank Up!',()=>{
  const {g,p,q,give,act,play,end,power}=setup();
  p.upgraded=true;p.armor=25;
  p.deck=[{id:g.nextId++,key:'sylvanas'}];
  const slam=give('slam');
  end();
  q.cthunPower=16;
  // The 16-point Battlecry leaves the same 9 armor as the recorded attack.
  play('cthun');
  assert.equal(p.armor,9);
  end();
  assert.equal(p.fatigue,0);
  act({type:'play',id:p.hand.find(c=>c.key==='sylvanas').id});
  const syl=p.board[0],victim=q.board[0];
  const shot={type:'play',id:slam,target:syl.id};
  assert.ok(R.legal(g).some(a=>a.id===slam && a.target===syl.id));
  assert.equal(bot.choose(g).target,syl.id);
  const view=R.preview(g,shot);
  assert.equal(view.players[0].board[0].id,victim.id);
  assert.equal(p.board[0].id,syl.id);
  act(shot);
  assert.equal(p.armor,9);
  assert.equal(p.board[0],victim);
  assert.equal(q.board.length,0);
  assert.deepEqual([victim.atk,victim.hp,victim.ready],[16,16,false]);
  assert.ok(!R.act(g,{type:'hit',id:victim.id,target:q.id}));
  const steal=g.history.at(-1).results[0];
  assert.deepEqual([steal.type,steal.key,steal.side],['stolen','cthun',0]);
  power();
  assert.deepEqual([p.mana,p.armor,p.hp],[1,13,30]);
});

for(const [key,deck,mode,damage] of [
  ['slam','warrior',undefined,2],['hex','shaman'],['wrath','druid','damage',3],
  ['bash','warrior',undefined,3],['bolt','shaman',undefined,3],['moonfire','druid',undefined,1],
  ['roots','druid','damage',2],['quick','hunter',undefined,3],['kill','hunter',undefined,3]
]){
  test(cards[key].name+' can select and resolve against an ally',()=>{
    const {g,p,q,play,end,give,act}=setup(deck);
    play('soggoth');end();play('soggoth');end();
    play('brann');p.armor=2;
    const ally=p.board[1],id=give(key);
    const targets=R.legal(g).filter(a=>a.id===id && a.mode===mode).map(a=>a.target);
    assert.ok(targets.includes(ally.id));
    const character=!['slam','hex','wrath'].includes(key);
    for(const hero of [p,q]){
      assert.equal(targets.includes(hero.id),character);
      assert.ok(!targets.includes(hero.board[0].id),'Soggoth is protected on either side');
    }
    act({type:'play',id,target:ally.id,mode});
    if(key==='hex')assert.deepEqual([ally.key,ally.atk,ally.hp,ally.guard],['frog',0,1,true]);
    else assert.equal(ally.hp,4-damage);
    if(key==='bash')assert.equal(p.armor,5);
    if(key==='bolt')assert.equal(p.nextLock,1);
    if(key==='quick')assert.equal(p.hand.length,1);
    if(key==='roots')assert.equal(p.board.length,2);
  });
}

test('friendly spells respect Stealth, Taunt and enemy-only text',()=>{
  const {g,p,q,give,play,end}=setup();
  play('panther');end();play('panther');play('stone');end();
  p.board[0].hp=1;
  for(const key of ['execute','swipe','slam','moonfire']){
    const id=give(key),options=R.legal(g).filter(a=>a.id===id);
    assert.equal(options.some(a=>a.target===p.board[0].id),['slam','moonfire'].includes(key));
    assert.ok(!options.some(a=>a.target===q.board[0].id));
  }
  play('moonfire',p.id);assert.equal(p.hp,29);
  assert.equal(R.act(g,{type:'hit',id:p.board[0].id,target:p.id}),false);
});

for(const [key,deck] of [['ironforge','warrior'],['maelstrom','shaman']]){
  test(cards[key].name+' resolves on a full row without rolling a summon',()=>{
    const {g,p,q,play,end}=setup(deck);
    end();play('chosen');end();
    for(let i=0;i<7;i++)play('keeper');
    const before=p.board.map(u=>u.id),seed=g.seed;
    p.mana=10;
    assert.ok(R.blocked(p,q,'wolves'));
    play(key);
    assert.deepEqual(p.board.map(u=>u.id),before);
    assert.deepEqual([p.armor,q.board[0].shield],key==='ironforge'?[4,true]:[0,false]);
    assert.deepEqual([g.seed,p.spells,p.mana],[seed,1,10-cards[key].cost]);
    assert.match(g.history.at(-1).msg,/no summon/);
  });
}

test('October Wrath with Fandral deals one hit, one spell bonus and one draw',()=>{
  for(const shield of [true,false]){
    const {p,q,g,play,end}=setup('druid');
    end();play(shield?'chosen':'doomcaller');end();
    play('fandral');play('thalnos');play('wrath',q.board[0].id);
    const row=g.history.at(-1),v=q.board[0];
    assert.equal(row.results.length,1);
    assert.deepEqual([row.results[0].type,v.shield,v.maxHp-v.hp],shield?['shield',false,0]:['damage',false,5]);
    assert.equal(p.hand.length,2); // One natural draw and one Wrath draw.
  }
});

for(const key of ['coin','innervate']){
  test(cards[key].name+' still draws and discounts at the 10-mana cap',()=>{
    const {p,play,give}=setup('druid');
    play('auctioneer');p.mana=10;give('arcaneGiant');
    const next=p.deck[0];
    play(key);
    assert.deepEqual([p.mana,p.spells,p.hand.length,R.cost(p,p.hand[0])],[10,1,2,11]);
    assert.equal(p.hand[1],next);
  });
}

test('every Warrior can spend 2, replay Justicar for 6, and spend 2 again for 8 total armor',()=>{
  for(const key of ['warrior','shtan','soggoth','cthun']){
    const {p,g,power,play,end}=setup(key);
    play('justicar');end();end();
    power();play('justicar');
    assert.deepEqual([p.upgraded,p.powerUsed,p.powerUses,p.armor,p.mana],[true,false,1,4,2]);
    assert.equal(R.power(p).name,'Tank Up!');
    assert.ok(g.events.some(e=>e.type==='upgrade'&&e.id===p.id));
    power();assert.deepEqual([p.armor,p.powerUses,p.mana],[8,2,0]);
    assert.equal(R.act(g,{type:'power'}),false);
  }
});

test('Justicar returned by Freezing Trap resets the power even with zero mana left',()=>{
  const {g,p,q,play,end,act,power}=setup('warrior','hunter');
  play('justicar');end();play('freezing');end();
  act({type:'hit',id:p.board[0].id,target:q.id});
  const replay=p.hand.find(c=>c.key==='justicar');
  assert.equal(R.cost(p,replay),8);
  power();act({type:'play',id:replay.id});
  assert.equal(p.powerUsed,false);assert.equal(p.mana,0);
  assert.equal(R.act(g,{type:'power'}),false);
  play('innervate');power();assert.equal(p.armor,8);
});

test('Portal rolls both 1/1s, skips Battlecry, preserves Charge and appends on the right',()=>{
  for(const [seed,key] of [[0,'archer'],[23,'boar']]){
    const {p,q,play}=setup('shaman','hunter',seed);
    play('trogg');play('maelstrom');
    const u=p.board[1];
    assert.deepEqual([u.key,u.atk,u.hp,u.ready],[key,1,1,key==='boar']);
    assert.equal(q.hp,30);
    play('archer',q.id);assert.equal(q.hp,29);
  }
});

test('Golden Monkey can actually roll King Mukla. His two Bananas are playable',()=>{
  const {g,p,q,play,give,act,end}=setup('soggoth','hunter',354);
  give('bash');play('monkey');
  assert.equal(p.hand[0].key,'mukla');
  act({type:'play',id:p.hand[0].id});
  const mukla=p.board[1];
  assert.deepEqual([mukla.atk,mukla.hp],[5,5]);
  assert.deepEqual(Array.from(q.hand,c=>c.key),['bananas','bananas']);
  end();act({type:'play',id:q.hand[0].id,target:mukla.id});
  assert.deepEqual([mukla.atk,mukla.hp,mukla.maxHp],[6,6,6]);
  assert.equal(q.mana,9);
  assert.equal(pools.legendary.some(c=>c.key==='monkey'),false);
  assert.ok(!Object.values(decks).some(d=>d.list.some(k=>cards[k].generatedOnly)));
});

test('Brann doubles Mukla, respects the hand cap and cannot create extra power uses',()=>{
  const {p,q,play,power}=setup();
  q.hand=q.deck.splice(0,7);play('brann');play('mukla');
  assert.equal(q.hand.length,10);
  assert.equal(q.hand.filter(c=>c.key==='bananas').length,3);
  p.mana=10;p.upgraded=true;power();play('justicar');power();
  assert.deepEqual([p.armor,p.powerUses,p.powerUsed],[8,2,true]);
});

test('Raven Idol draws distinct, playable options from the correct group',()=>{
  for(const mode of ['minion','spell']){
    const {g,play}=setup('druid');
    play('idol',undefined,mode);
    const choices=g.offers[0].cards;
    assert.equal(new Set(choices.map(c=>c.key)).size,3);
    assert.ok(choices.every(c=>pools.idol[mode].includes(cards[c.key]) && !cards[c.key].token));
  }
});
