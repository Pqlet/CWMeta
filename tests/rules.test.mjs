import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {data,rules as R,bot,history} from './load.mjs';
import {simulate} from './matches.mjs';
const {cards,decks}=data;
function setup(a='shtan',b='hunter') {
  const g=R.create(a,b,144,0);
  R.exchange(g);
  const [p,q]=g.players;
  p.hand=[];q.hand=[];p.mana=p.maxMana=10;
  return {g,p,q};
}
function give(g,p,key) {
  const id=g.nextId++;
  p.hand.push({id,key});
  return id;
}
function cast(g,key,target,position) {
  const id=give(g,g.players[g.active],key);
  assert.ok(R.act(g,{type:'play',id,target,position}),key);
}
function end(g) { assert.ok(R.act(g,{type:'end'})); }

test('Random draws a hero first and then one of its decks with an independent roll',()=>{
  const groups={"warrior":["shtan","soggoth","cthun","nzoth","dragon"],"shaman":["shaman"],"druid":["druid","token","yogg"],"hunter":["hunter","face"],"mage":["freeze","tempo"],"rogue":["rogue"],"warlock":["warlock"],"paladin":["paladin"]};
  assert.deepEqual(Object.keys(data.classes),Object.keys(groups));
  for(const [i,[hero,lists]] of Object.entries(groups).entries()){
    for(const [j,key] of lists.entries()){
      const listRoll=(j+.5)/lists.length;
      const rolls=[(i+.5)/8,listRoll];
      assert.equal(data.opponentDeck('random',()=>rolls.shift()),key);
      assert.equal(data.opponentDeck(hero,()=>listRoll),key);
      assert.equal(decks[key].heroClass,hero);
    }
  }
});

test('the gallery and both shuffled decks contain exactly the sixteen autumn lists',()=>{
  assert.deepEqual(Object.keys(decks),["shaman","druid","hunter","shtan","soggoth","cthun","freeze","tempo","rogue","warlock","nzoth","paladin","dragon","token","face","yogg"]);
  assert.deepEqual(Object.keys(decks).sort(),Object.keys(history).sort());
  const keys=new Set();
  for(const [k,n] of Object.entries({"shaman":17,"druid":18,"hunter":18,"shtan":19,"soggoth":20,"cthun":20,"freeze":18,"tempo":17,"rogue":18,"warlock":16,"nzoth":21,"paladin":20,"dragon":20,"token":19,"face":17,"yogg":19})){
    const expected=history[k].cards.flatMap(([name,copies])=>Array(copies).fill(name)).sort();
    assert.equal(expected.length,30);
    assert.equal(new Set(expected).size,n);
    const names=list=>list.map(key=>cards[key].name).sort();
    assert.deepEqual(names(decks[k].list),expected);
    for(const p of R.create(k,k,8442).players){
      assert.deepEqual(names(p.hand.concat(p.deck).map(c=>c.key)),expected);
    }
    for(const key of decks[k].list)keys.add(key);
  }
  assert.equal(keys.size,173);
  // The combat archive still covers two weapons from the retired list.
  assert.deepEqual([...keys,'reaper','bane'].sort(),Object.keys(cards).filter(k=>!cards[k].token && !cards[k].generatedOnly).sort());
  assert.equal(Object.values(cards).filter(c=>c.generatedOnly).length,395);
  assert.equal(new Set(Array.from(keys,k=>cards[k].art)).size,173);
  assert.equal(new Set(Object.values(cards).map(c=>c.id)).size,Object.keys(cards).length);
  for(const key of keys){
    const c=cards[key];
    assert.ok(c.id && c.set && c.rarity && c.cls,c.name);
    assert.equal(c.text==='',key==='axe'||key==='reaper',c.name);
  }
  for(const [key,id,mana,atk,hp] of [
    ['justicar','AT_132',6,6,3],['brann','LOE_077',3,2,4],
    ['axe','CS2_106',2,3,2],['execute','CS2_108',2,null,null]
  ]){
    const d=cards[key];
    assert.deepEqual([d.id,d.cost,d.atk,d.hp],[id,mana,atk,hp]);
  }
});

test("SilverName's October Yogg Maly list includes both finishers and 18 spells",()=>{
  const pairs=['innervate','moonfire','roots','idol','growth','wrath','swipe','mire','nourish','azure','arcaneGiant'];
  const singles=['rage','mulch','fandral','ancient','emperor','firelord','malygos','yoggsaronHopesEnd'];
  assert.deepEqual([...decks.yogg.list].sort(),[...pairs,...pairs,...singles].sort());
  assert.equal(decks.yogg.list.filter(key=>cards[key].type==='Spell').length,18);
  const {g,p,q}=setup('yogg','hunter');
  cast(g,'malygos');cast(g,'moonfire',q.id);
  assert.equal(q.hp,24);
  assert.equal(p.spells,1);
  p.mana=10;cast(g,'yoggsaronHopesEnd');
  assert.equal(g.history.filter(row=>row.createdBy==='yoggsaronHopesEnd').length,1);
});

// Fingerprints from HearthstoneJSON build 15181, enUS. The printed field
// includes punctuation, markup, nonbreaking spaces and explicit line breaks.
test('card rules and Choose One options match the October 2016 records by ID',()=>{
  const texts=new Map();
  const reversed=new Set(['ancient','mire','idol','powerOfTheWild','starfall']);
  for(const c of Object.values(cards)){
    assert.equal(c.text,c.reference,c.name);
    assert.equal(c.text,c.rules.replace(/<\/?[bi]>|\[x\]|[$#](?=\d)/g,''),c.id);
    texts.set(c.id,c.rules);
    if(c.choices){
      const ids=reversed.has(c.key)?['b','a']:['a','b'];
      for(const [i,mode] of Object.keys(c.choices).entries()){
        const raw=c.choiceRules[mode];
        assert.equal(c.choices[mode],data.plain(raw));
        texts.set(c.id+ids[i],raw);
      }
    }
  }
  const newIds=["AT_004","BRM_001","BRM_002","BRM_006","CS2_022","CS2_023","CS2_026","CS2_028","CS2_031","CS2_032","CS2_072","CS2_075","CS2_084","CS2_093","CS2_097","CS2_tk1","EX1_124","EX1_129","EX1_134","EX1_145","EX1_278","EX1_289","EX1_295","EX1_308","EX1_538","EX1_538t","EX1_581","EX1_596","EX1_604","EX1_610","EX1_619","KAR_205","LOE_002","LOE_002t","LOE_022","LOE_026","OG_113","OG_176","OG_198"];
  const additions=newIds.map(id=>[id,texts.get(id)]);
  assert.equal(createHash('sha256').update(JSON.stringify(additions)).digest('hex'),
    'd26fb150d8582667cfb555687c219cb99269b5e8c906fdbe8854c1849afc5e9b');
  for(const id of newIds)texts.delete(id);
  assert.equal(texts.size,660);
  assert.equal(createHash('sha256').update(JSON.stringify([...texts].sort())).digest('hex'),
    '47f85b5f6558c6f08a12c1de51f19515f0a15be0174f60ea296d4ff51d1a8379');
});

test('all nine Justicar upgrades use the archived power names and effect lines',()=>{
  const powers=['warrior','hunter','druid','shaman','paladin','priest','warlock','mage','rogue'].map(heroClass=>{
    const {name,text}=R.power({heroClass,upgraded:true});
    return ['AT_132_'+heroClass.toUpperCase(),name,text];
  });
  assert.equal(createHash('sha256').update(JSON.stringify(powers.sort())).digest('hex'),
    'e3660ce8c8e19bbe2eb55e413e11b7472bca3d5ac5fd327d4f076257f4c4cebb');
});

test('Justicar is one normally shuffled card, sometimes early and sometimes late',()=>{
  let foundOpen=false,foundLate=false;
  for(let i=1;i<=120;i++){
    const p=R.create('shtan','hunter',997*i,0).players[0];
    assert.equal(p.hand.concat(p.deck).filter(c=>c.key==='justicar').length,1);
    foundOpen ||= p.hand.some(c=>c.key==='justicar');
    foundLate ||= p.deck.slice(-5).some(c=>c.key==='justicar');
  }
  assert.ok(foundOpen && foundLate);
});

test('swap before returning discards and give the second player The Coin',()=>{
  const g=R.create('shtan','hunter',321,0),[p,q]=g.players;
  const old=p.hand.map(c=>c.id);
  R.exchange(g,[old,[]]);
  assert.ok(!p.hand.slice(0,3).some(c=>old.includes(c.id)));
  assert.equal(q.hand.length,5);
  assert.equal(q.hand.at(-1).key,'coin');
  assert.equal(cards[q.hand.at(-1).key].name,'The Coin');
  assert.equal(new Set([...p.hand,...p.deck].map(c=>c.id)).size,30);
  assert.equal(R.exchange(g),false);
});

test('Armor Up! → Justicar Trueheart → Tank Up! costs ten and the upgrade survives removal',()=>{
  const {g,p,q}=setup('shtan','shtan');
  assert.equal(R.power(p).name,'Armor Up!');
  assert.ok(R.act(g,{type:'power'}));
  assert.equal(p.armor,2);
  assert.equal(R.act(g,{type:'power'}),false);
  cast(g,'justicar');
  assert.equal(p.powerUses,1);
  assert.equal(p.powerUsed,false);
  assert.equal(R.power(p).name,'Tank Up!');
  assert.ok(R.act(g,{type:'power'}));
  assert.equal(p.armor,6);assert.equal(p.mana,0);
  assert.equal(p.powerUses,2);
  end(g);
  assert.equal(p.powerUses,2);assert.equal(q.powerUses,0);
  q.mana=10;
  cast(g,'bash',p.board[0].id);
  assert.equal(p.board.length,0);
  assert.equal(R.power(q).name,'Armor Up!');
  end(g);
  assert.equal(p.powerUses,0);
  assert.ok(R.act(g,{type:'power'}));
  assert.equal(p.armor,10);
});

test('fatigue rises, consumes armor first and ends the match',()=>{
  const {g,q}=setup();
  q.deck=[];q.armor=2;q.hp=4;
  end(g);assert.equal(q.armor,1);assert.equal(q.hp,4);
  end(g);end(g);assert.equal(q.hp,3);
  end(g);end(g);assert.equal(g.winner,0);
  assert.equal(q.fatigue,3);assert.equal(R.legal(g).length,0);
});

test('Brann doubles Coldlight Oracle on either side. Fatigue can end both sides together',()=>{
  const {g,p,q}=setup();
  p.deck=[];q.deck=[];p.hp=q.hp=10;
  cast(g,'brann');cast(g,'oracle',undefined,0);
  assert.equal(p.fatigue,4);assert.equal(q.fatigue,4);
  assert.equal(g.phase,'over');assert.equal(g.winner,-1);
});

test('secrets stay hidden, trigger once, and return a more expensive attacker',()=>{
  const {g,p,q}=setup('hunter','shaman');
  cast(g,'huntress');cast(g,'snipe');cast(g,'cat');cast(g,'freezing');
  assert.equal(p.mana,7);
  assert.equal(g.history[1].key,null);
  const again=give(g,p,'cat');
  assert.ok(!R.legal(g).some(a=>a.id===again));
  end(g);q.mana=10;
  cast(g,'trogg');assert.equal(q.board.length,0);
  cast(g,'bolt',p.id);assert.equal(p.board[1].key,'panther');
  assert.ok(p.board[1].hidden);
  cast(g,'horserider');
  assert.ok(R.act(g,{type:'hit',id:q.board[0].id,target:0}));
  assert.equal(q.board.length,0);assert.equal(p.hp,27);
  assert.equal(q.hand.at(-1).key,'horserider');assert.equal(R.cost(q,q.hand.at(-1)),5);
  assert.equal(p.traps.length,0);
});

test('Snake Trap, Secretkeeper, and a friendly Beast target resolve in battle',()=>{
  const {g,p,q}=setup('hunter','shaman');
  cast(g,'keeper');cast(g,'snake');
  assert.equal(p.board[0].hp,3);
  end(g);q.mana=10;
  cast(g,'horserider');
  assert.ok(R.act(g,{type:'hit',id:q.board[0].id,target:p.board[0].id}));
  assert.equal(p.board.filter(u=>u.key==='snakeToken').length,3);
  assert.equal(q.board[0].shield,false);
  end(g);
  const beast=p.board[1];
  cast(g,'houndmaster',beast.id);
  assert.ok(beast.guard);assert.equal(beast.atk,3);assert.equal(beast.hp,3);
});

test('attack rules enforce Taunt across the board, rest, retaliation and no second hit',()=>{
  const {g,p,q}=setup('shtan','shaman');
  cast(g,'brann');
  assert.ok(!R.legal(g).some(a=>a.type==='hit'));
  end(g);q.mana=10;
  cast(g,'trogg');cast(g,'wolves');end(g);
  const id=p.board[0].id;
  assert.equal(R.act(g,{type:'hit',id,target:1}),false);
  assert.equal(R.act(g,{type:'hit',id,target:q.board[0].id}),false);
  assert.ok(R.act(g,{type:'hit',id,target:q.board[1].id}));
  assert.equal(q.board[1].hp,1);assert.equal(p.board[0].hp,2);
  assert.ok(!R.legal(g).some(a=>a.type==='hit'));
});

test('one Brawl survivor across the board, then two manual attacks on the survivor',()=>{
  const {g,p,q}=setup('shtan','shaman');
  end(g);q.mana=10;
  for(let i=0;i<3;i++)cast(g,'golem');
  end(g);
  cast(g,'brawl');assert.equal(q.board.length,1);
  cast(g,'bane');hit(g,0,q.board[0].id);hit(g,0,q.board[0].id);end(g);
  assert.equal(q.board.length,0);assert.equal(p.gear.uses,2);
  assert.equal(q.hp,30);
});

test('armor fuels Shield Slam, damage opens Execute, and a hero hit spends durability',()=>{
  const {g,p,q}=setup('shtan','shaman');
  end(g);q.mana=10;
  cast(g,'golem');cast(g,'golem');end(g);
  const id=give(g,p,'execute');
  assert.equal(R.act(g,{type:'play',id,target:q.board[0].id}),false);
  cast(g,'bash',q.board[0].id);
  assert.ok(R.act(g,{type:'play',id,target:q.board[0].id}));
  cast(g,'slam',q.board[0].id);assert.equal(q.board[0].hp,1);
  assert.equal(p.armor,3);
  cast(g,'axe');hit(g,0,1);end(g);
  assert.equal(q.hp,27);assert.equal(p.gear.uses,1);
});

test('overload lasts one turn and seven minions fill the row',()=>{
  const {g,p}=setup('shaman','druid');
  cast(g,'wolves');
  const id=give(g,p,'golem');
  assert.equal(R.act(g,{type:'play',id,position:3}),false);
  assert.ok(R.act(g,{type:'play',id,position:1}));
  cast(g,'wolves');cast(g,'trogg');
  assert.equal(p.board.length,6);p.mana=2;assert.ok(R.act(g,{type:'power'}));
  assert.equal(R.LIMIT,7);assert.equal(p.board.length,7);
  const extra=give(g,p,'trogg');p.mana=3;
  assert.equal(R.act(g,{type:'play',id:extra}),false);
  assert.match(R.blocked(p,g.players[1],'trogg'),/full/);
  end(g);end(g);assert.equal(p.mana,5);
  end(g);end(g);assert.equal(p.mana,10);
});

test('Druid can amplify damage and win from hand',()=>{
  const {g,q}=setup('druid','shtan');q.hp=12;
  cast(g,'malygos');cast(g,'moonfire',1);assert.equal(q.hp,6);
  cast(g,'moonfire',1);assert.equal(g.winner,0);
});

test('discounts and spell counts change the actual amount of mana paid',()=>{
  const {g,p}=setup('druid','hunter');
  const giant=give(g,p,'arcaneGiant');
  assert.equal(R.cost(p,p.hand[0]),12);
  cast(g,'emperor');cast(g,'moonfire',1);end(g);end(g);
  assert.equal(R.cost(p,p.hand.find(c=>c.id===giant)),10);
  assert.ok(R.act(g,{type:'play',id:giant}));assert.equal(p.mana,0);
});

test('invalid moves and previews leave state intact and the bot cannot see secrets',()=>{
  const {g,p,q}=setup();
  give(g,p,'brann');give(g,p,'justicar');give(g,p,'axe');
  const snapshot=JSON.stringify(g);
  assert.equal(R.act(g,{type:'play',id:666}),false);
  assert.equal(R.act(g,{type:'play',id:p.hand[0].id,position:3}),false);
  for(const a of R.legal(g)) R.preview(g,a);
  assert.equal(snapshot,JSON.stringify(g));
  q.traps=['snipe'];const a=bot.choose(g);
  q.traps=['cat'];q.hand=[{key:'freezing'}];q.deck.reverse();
  assert.deepEqual(bot.choose(g),a);
});

function hit(g,id,target){
  assert.ok(R.act(g,{type:'hit',id,target}));
}
test('all pool and starting minions have distinct portraits, including the two Spider tokens',()=>{
  const units=Object.values(cards).filter(c=>c.type==='Unit'&&!c.secondary);
  assert.equal(units.filter(c=>!c.generatedOnly).length,122);
  assert.equal(units.length,500);
  assert.equal(new Set(units.map(c=>c.art)).size,units.length);
  assert.ok(units.every(c=>c.art>=96&&c.art<=160 || c.art>=176&&c.art<=178 ||
    c.art>=192&&c.art<=617 || [691,702,705,706,707,714,715].includes(c.art)));
  assert.equal(cards.spider.art,127);assert.equal(cards.infested.art,123);
  const {g,p,q}=setup('hunter','shtan');
  cast(g,'infested');end(g);q.mana=10;
  cast(g,'bash',p.board[0].id);
  assert.deepEqual(Array.from(p.board,u=>[cards[u.key].name,u.atk,u.hp]),[['Spider',1,1],['Spider',1,1]]);
  assert.ok(g.history.some(m=>m.msg.includes('Infested Wolf · Deathrattle')));
});

test('the hero chooses a target, can pass, and can attack once even after replacing gear',()=>{
  const {g,p,q}=setup();
  cast(g,'axe');
  assert.ok(R.legal(g).some(a=>a.type==='hit' && a.id===0 && a.target===1));
  assert.equal(p.mana,8);assert.equal(p.gear.uses,2);assert.equal(q.hp,30);
  end(g);assert.equal(q.hp,30);assert.equal(p.gear.uses,2);
  assert.ok(!R.act(g,{type:'hit',id:p.id,target:q.id}));
  end(g);hit(g,p.id,q.id);
  assert.equal(q.hp,27);assert.equal(p.gear.uses,1);assert.equal(p.mana,10);
  cast(g,'reaper');
  const snapshot=JSON.stringify(g);
  assert.equal(R.act(g,{type:'hit',id:p.id,target:q.id}),false);
  assert.equal(JSON.stringify(g),snapshot);
  end(g);end(g);hit(g,0,1);assert.equal(q.hp,22);
  end(g);end(g);hit(g,0,1);assert.equal(p.gear,null);
  assert.equal(R.heroAttack(p),0);
});

test('visible Taunt protects against hero attacks. Armor absorbs counter damage',()=>{
  const {g,p,q}=setup('shtan','shaman');
  end(g);q.mana=10;
  cast(g,'trogg',undefined,0);cast(g,'wolves');end(g);
  cast(g,'axe');p.armor=1;
  assert.ok(!R.act(g,{type:'hit',id:0,target:1}));
  assert.ok(!R.act(g,{type:'hit',id:0,target:q.board[0].id}));
  assert.ok(!R.act(g,{type:'hit',id:0,target:0}));
  assert.equal(p.gear.uses,2);
  hit(g,0,q.board[1].id);
  assert.equal(p.hp,29);assert.equal(p.armor,0);
  assert.equal(q.board.length,2);assert.equal(p.gear.uses,1);
});

test('Fool’s Bane can follow another attack but cannot hit heroes. Violet prevents counters',()=>{
  const {g,p,q}=setup('shtan','shaman');
  end(g);q.mana=10;
  cast(g,'golem');cast(g,'trogg');end(g);
  cast(g,'axe');hit(g,0,1);
  cast(g,'violet');cast(g,'bane');
  assert.equal(R.act(g,{type:'hit',id:0,target:1}),false);
  hit(g,0,q.board[0].id);hit(g,0,q.board[0].id);hit(g,0,q.board[0].id);
  assert.equal(p.gear.uses,1);assert.equal(p.hp,30);assert.equal(q.hp,27);
  assert.ok(!R.legal(g).some(a=>a.type==='hit' && a.id===0));
});

test('Gorehowl loses attack on a minion and durability on a hero',()=>{
  const {g,p,q}=setup();
  end(g);q.mana=10;cast(g,'keeper');end(g);
  cast(g,'gorehowl');hit(g,0,q.board[0].id);
  assert.equal(p.gear.atk,6);assert.equal(p.gear.uses,1);assert.equal(p.hp,29);
  end(g);end(g);hit(g,0,1);assert.equal(p.gear,null);assert.equal(q.hp,24);
});

test('an attacking hero can trigger Snake Trap but never Freezing Trap. Bow benefits on reveal',()=>{
  const {g,p,q}=setup();
  end(g);q.mana=10;
  cast(g,'keeper');cast(g,'freezing');cast(g,'snake');cast(g,'bow');end(g);
  cast(g,'axe');hit(g,p.id,q.board[0].id);
  assert.deepEqual([...q.traps],['freezing']);
  assert.equal(q.board.filter(v=>v.key==='snakeToken').length,3);
  assert.equal(q.gear.uses,3);
  assert.equal(p.hp,27);
  end(g);hit(g,q.id,p.id);assert.equal(p.hp,24);assert.equal(q.hp,30);
});

test('weapon attack bonuses and hero damage use a common attack action',()=>{
  const {g,p,q}=setup('shaman','shtan');
  cast(g,'claws');assert.equal(R.heroAttack(p),1);
  cast(g,'kobold');assert.equal(R.heroAttack(p),3);
  hit(g,0,1);assert.equal(q.hp,27);
  end(g);q.mana=10;cast(g,'bash',p.board[0].id);end(g);
  assert.equal(R.heroAttack(p),1);
});

test('hero attacks can win, and attacking a minion can lose the match',()=>{
  for(const face of [true,false]){
    const {g,p,q}=setup();
    end(g);q.mana=10;cast(g,'keeper');end(g);
    p.hp=1;q.hp=3;cast(g,'axe');
    hit(g,p.id,face?q.id:q.board[0].id);
    assert.equal(g.phase,'over');assert.equal(g.winner,face?0:1);
  }
});

test('Ravaging Ghoul emits Battlecry and hits all other minions on both sides, never heroes',()=>{
  const {g,p,q}=setup('shtan','shaman');
  cast(g,'violet',undefined,0);end(g);q.mana=10;
  cast(g,'horserider');cast(g,'trogg');end(g);
  cast(g,'ghoul');
  assert.equal(p.board[0].hp,2);assert.equal(p.board[1].hp,3);
  assert.ok(!q.board[0].shield);assert.equal(q.board[0].hp,1);assert.equal(q.board[1].hp,2);
  assert.equal(p.hp,30);assert.equal(q.hp,30);
  const cry=g.events.find(ev=>ev.type==='battlecry');
  assert.equal(cry.count,3);assert.equal(cry.key,'ghoul');
  assert.equal(g.events.filter(e=>e.type==='hp').length,2);
  assert.ok(g.history.at(-1).msg.includes('Battlecry'));
});

test('Brann doubles Ghoul. Summoning a Barnes copy never triggers Battlecry',()=>{
  const {g,p,q}=setup('shtan','hunter');
  cast(g,'brann');end(g);q.mana=10;
  q.deck=[{key:'ghoul',id:g.nextId++}];
  cast(g,'barnes');
  assert.equal(q.board[1].key,'ghoul');assert.equal(p.board[0].hp,4);
  assert.ok(!g.events.some(e=>e.type==='battlecry' && e.key==='ghoul'));
  end(g);cast(g,'ghoul');
  assert.equal(g.events.find(e=>e.type==='battlecry').n,2);
  assert.equal(p.board[0].hp,2);assert.equal(p.board[1].hp,3);
  assert.equal(q.board.length,1);assert.equal(q.board[0].hp,2);
  assert.ok(g.events.some(e=>e.type==='exit'));
});

test('Choose One, Fandral and Shapeshift grant attack until the end of the turn',()=>{
  const {g,p,q}=setup('druid','shtan');
  const id=give(g,p,'rage');
  assert.ok(!R.act(g,{type:'play',id,mode:'invented'}));
  assert.ok(R.act(g,{type:'play',id,mode:'attack'}));
  assert.ok(R.act(g,{type:'power'}));assert.equal(p.armor,1);
  assert.equal(R.heroAttack(p),5);assert.equal(q.hp,30);
  hit(g,0,1);assert.equal(q.hp,25);
  end(g);assert.equal(R.heroAttack(p),0);end(g);
  cast(g,'fandral');cast(g,'rage');cast(g,'roots',q.id);
  assert.equal(p.armor,9);assert.equal(R.heroAttack(p),4);
  assert.equal(p.board.filter(u=>u.key==='sapling').length,2);
  assert.equal(q.hp,23);
});

test('Fandral and Nourish leave enough mana for a 2-cost spell at nine or ten crystals',()=>{
  for(const mana of [9,10]){
    const {g,p}=setup('yogg','paladin');
    p.mana=p.maxMana=mana;
    const before=p.deck.length;
    cast(g,'fandral');
    cast(g,'nourish');
    assert.deepEqual([p.mana,p.maxMana,p.hand.length,p.deck.length],[mana-7,10,3,before-3]);
    cast(g,'growth');
    assert.equal(p.mana,mana-9);
    assert.equal(p.hand.at(-1).key,'excess');
  }
});

test('Nourish restores two usable mana independently of the permanent crystal cap',()=>{
  for(const [max,mana,delta,mode,left,capacity] of [
    [8,8,0,'grow',5,10],[9,9,0,'grow',6,10],[10,10,0,'grow',7,10],
    [10,5,0,'grow',2,10],[10,10,-5,'grow',10,10],[10,10,0,'draw',5,10]
  ]){
    const {g,p}=setup('druid','paladin');
    p.maxMana=max;p.mana=mana;
    const id=give(g,p,'nourish');
    p.hand[0].delta=delta;
    assert.ok(R.act(g,{type:'play',id,mode}));
    assert.deepEqual([p.mana,p.maxMana,p.hand.length],[left,capacity,mode==='draw'?3:0]);
  }
});

test('Tracking and Discover require a real selection, without previewing hidden cards',()=>{
  for(const key of ['tracking','idol']){
    const {g,p}=setup(key==='tracking'?'hunter':'druid');
    const before=p.deck.length,id=give(g,p,key);
    assert.ok(R.act(g,{type:'play',id,mode:key==='idol'?'spell':undefined}));
    const offered=g.offers[0].cards;
    assert.equal(offered.length,3);assert.equal(p.deck.length,before-(key==='idol'?0:3));
    assert.ok(offered.every(c=>!!cards[c.key] && !cards[c.key].token));
    assert.ok(R.legal(g).every(a=>a.type==='take'));
    assert.equal(R.act(g,{type:'end'}),false);
    assert.ok(R.act(g,{type:'take',id:offered[2].id}));
    assert.equal(p.hand[0].id,offered[2].id);
    assert.equal(g.offers.length,0);
  }
});

test('history keeps the attacker, both losses and the owner of each identical minion',()=>{
  const {g,p,q}=setup('shtan','shtan');
  cast(g,'oracle');end(g);q.mana=10;cast(g,'oracle');end(g);
  const a=p.board[0].id,b=q.board[0].id;
  hit(g,a,b);
  const row=g.history.at(-1);
  assert.equal(row.attackerId,a);
  assert.equal(row.source,'Coldlight Oracle');
  assert.deepEqual(Array.from(row.results,r=>[r.id,r.side,r.key,r.amount,r.hp]),
    [[b,1,'oracle',2,0],[a,0,'oracle',2,0]]);
  assert.equal(p.board.length+q.board.length,0);
});

test('history freezes the correct health and armor for every hit and power use',()=>{
  const {g,p,q}=setup('shtan','shtan');
  end(g);q.mana=10;cast(g,'violet');end(g);
  assert.ok(R.act(g,{type:'power'}));cast(g,'axe');
  const before=g.history.at(-1);
  hit(g,0,q.board[0].id);
  const swing=g.history.at(-1);
  assert.equal(swing.attackerId,0);
  assert.equal(swing.source,'Hero (Fiery War Axe)');
  assert.deepEqual(Array.from(swing.results,r=>[r.side,r.amount,r.absorbed,r.hp]),[[1,3,0,0],[0,4,2,28]]);
  cast(g,'bash',1);
  const totals=row=>Array.from(row.heroes,h=>[h.hp,h.armor]);
  assert.deepEqual(totals(before),[[30,2],[30,0]]);
  assert.deepEqual(totals(swing),[[28,0],[30,0]]);
  assert.deepEqual(totals(g.history.at(-1)),[[28,3],[27,0]]);
});

test('history keeps destruction and area damage separate from triggered effects',()=>{
  const {g,p,q}=setup('shtan','hunter');
  end(g);q.mana=10;
  cast(g,'infested');cast(g,'keeper');cast(g,'keeper');end(g);
  cast(g,'bash',q.board[0].id);
  const bash=g.history.at(-2);
  assert.match(g.history.at(-1).msg,/Deathrattle/);
  assert.equal(bash.results[0].key,'infested');assert.equal(bash.results[0].hp,0);
  assert.equal(bash.heroes[0].armor,3);
  cast(g,'ghoul');
  assert.deepEqual(Array.from(g.history.at(-1).results,r=>[r.key,r.hp]),
    [['spider',0],['spider',0],['keeper',1],['keeper',1]]);
  cast(g,'execute',q.board[0].id);
  assert.equal(g.history.at(-1).results[0].type,'destroy');
  assert.equal(g.history.at(-1).results[0].hp,0);
  end(g);end(g);cast(g,'brawl');
  const [lost,survivor]=g.history.at(-1).results;
  assert.equal(lost.hp,0);assert.equal(survivor.type,'survived');
  assert.equal(survivor.id,[...p.board,...q.board][0].id);
});

test('history distinguishes a cancelled attack, a broken shield and a lethal trap',()=>{
  const {g,p,q}=setup('hunter','shaman');
  cast(g,'freezing');cast(g,'snipe');
  assert.ok(g.history.every(r=>r.hidden && !r.key && !r.results.length));
  end(g);q.mana=10;cast(g,'trogg');
  const shot=g.history.at(-1);
  assert.equal(shot.key,'snipe');assert.equal(shot.results[0].hp,0);
  cast(g,'horserider');hit(g,q.board[0].id,0);
  assert.ok(g.history.at(-2).cancelled);
  const freeze=g.history.at(-1);
  assert.equal(freeze.key,'freezing');assert.equal(freeze.results[0].type,'returned');
  assert.equal(freeze.heroes[0].hp,30);
  cast(g,'horserider');end(g);cast(g,'ghoul');
  const shield=g.history.at(-1).results[0];
  assert.equal(shield.type,'shield');assert.equal(shield.hp,1);
});

test('end-of-turn damage and lethal fatigue have separate snapshots, even across a turn change',()=>{
  const {g,q}=setup('druid','shtan');
  q.deck=[];q.armor=3;q.hp=6;
  cast(g,'firelord');end(g);
  const [fire,fatigue]=g.history.slice(-2);
  assert.equal(fire.key,'firelord');assert.equal(fire.results[0].absorbed,3);
  assert.equal(fire.heroes[1].hp,1);assert.equal(fire.heroes[1].armor,0);
  assert.equal(fatigue.turn,fire.turn+1);assert.match(fatigue.msg,/Fatigue/);
  assert.equal(fatigue.heroes[1].hp,0);assert.equal(g.winner,0);
});

test('four control Warrior lists have the same permanent armor upgrade and power refresh',()=>{
  const keys=['shtan','soggoth','cthun','nzoth'];
  assert.equal(decks.dragon.list.includes('justicar'),false);
  assert.equal(new Set(keys.map(k=>[...decks[k].list].sort().join(','))).size,4);
  for(const k of keys){
    const {g,p}=setup(k);
    assert.equal(p.heroClass,'warrior');assert.equal(decks[k].list.filter(x=>x==='justicar').length,1);
    assert.ok(R.act(g,{type:'power'}));cast(g,'justicar');assert.ok(R.act(g,{type:'power'}));
    assert.equal(p.armor,6);assert.equal(p.powerUses,2);end(g);end(g);
    assert.equal(R.power(p).name,'Tank Up!');
  }
  assert.equal(decks.shtan.list.filter(k=>k==='strikeSpell').length,2);
  assert.equal(decks.soggoth.list.filter(k=>k==='strikeSpell').length,1);
  assert.ok(!decks.soggoth.list.includes('firelord'));
  assert.ok(decks.cthun.list.includes('doomcaller'));
});

test('ShtanUdachi can trigger Acolyte, Blood To Ichor and Slam on allies',()=>{
  const {g,p}=setup('shtan');
  cast(g,'acolyte');const a=p.board[0];
  cast(g,'ichor',a.id);
  assert.equal(p.board[1].key,'ichorSlime');assert.equal(a.hp,2);
  assert.equal(p.hand.length,1);
  cast(g,'strikeSpell',a.id);
  assert.equal(p.board.length,1);assert.equal(p.hand.length,2,'Acolyte draws on death, Slam does not');
  cast(g,'brave');const b=p.board[1];p.mana=10;
  cast(g,'strikeSpell',b.id);
  assert.equal(p.hand.length,3);assert.equal(R.attack(p,b),5);assert.ok(b.guard);
  cast(g,'ichor',p.board[0].id);cast(g,'ichor',p.board[0].id);
  assert.equal(p.board.length,2,'lethal Blood To Ichor does not summon');
});

test('Grommash can attack right away and gains six attack when injured',()=>{
  const {g,p,q}=setup('soggoth');
  cast(g,'grom');const u=p.board[0];assert.equal(R.attack(p,u),4);
  cast(g,'strikeSpell',u.id);assert.equal(R.attack(p,u),10);
  hit(g,u.id,q.id);assert.equal(q.hp,20);
});

test('Soggoth blocks targeted spells but is vulnerable to area damage, Battlecries and attacks',()=>{
  const {g,p,q}=setup('soggoth','cthun');
  cast(g,'soggoth');const id=p.board[0].id;end(g);q.mana=10;
  cast(g,'revenge');assert.equal(p.board[0].hp,8);
  for(const k of ['hex','execute','strikeSpell','ichor','bash','slam']){
    const card=give(g,q,k);
    assert.ok(!R.legal(g).some(a=>a.id===card && a.target===id));
  }
  cast(g,'disciple',id);assert.equal(p.board[0].hp,6);
  cast(g,'axe');assert.equal(R.act(g,{type:'hit',id:1,target:0}),false);
  hit(g,1,id);assert.equal(p.board[0].hp,3);
});

test('Harrison consumes only the remaining durability and Baron Geddon hits both heroes',()=>{
  const {g,p,q}=setup('soggoth','shtan');
  end(g);q.mana=10;cast(g,'axe');hit(g,1,0);end(g);
  const before=p.hand.length;
  cast(g,'harrison');assert.equal(p.hand.length,before+1);assert.equal(q.gear,null);
  p.mana=10;cast(g,'geddon');end(g);
  assert.equal(p.hp,25);assert.equal(q.hp,28);
  assert.equal(p.board[0].hp,2);assert.equal(p.board[1].hp,5);
});

test('Elise adds the Map, which draws the Golden Monkey in an empty deck',()=>{
  const {g,p}=setup('soggoth');p.deck=[];
  cast(g,'elise');assert.equal(p.deck.length,1);assert.equal(p.deck[0].key,'map');
  assert.ok(R.act(g,{type:'power'}));end(g);end(g);
  assert.equal(p.hand[0].key,'map');
  assert.ok(R.act(g,{type:'play',id:p.hand[0].id}));
  assert.equal(p.hand[0].key,'monkey');
  p.deck.push({id:g.nextId++,key:'bash'});give(g,p,'block');give(g,p,'strikeSpell');
  assert.ok(R.act(g,{type:'play',id:p.hand[0].id}));
  assert.equal(p.deck.length,1);assert.equal(p.hand.length,2);
  assert.ok(p.board.at(-1).guard);
  assert.ok([...p.hand,...p.deck].every(c=>cards[c.key].rarity==='Legendary'&&!cards[c.key].token));
});

test('C’Thun grows separately for each side. Both ten-attack rewards switch on at ten',()=>{
  const {g,p,q}=setup('cthun','cthun');
  cast(g,'shieldbearer');assert.equal(p.armor,0);
  p.mana=10;cast(g,'twins');assert.equal(p.board.length,2);
  cast(g,'beckoner');assert.equal(p.cthunPower,8);assert.equal(q.cthunPower,6);
  p.mana=10;cast(g,'disciple',q.id);cast(g,'shieldbearer');
  assert.equal(p.armor,10);assert.equal(p.cthunPower,10);assert.equal(q.hp,28);
  end(g);q.mana=10;cast(g,'chosen');assert.equal(q.cthunPower,8);assert.equal(q.board[0].shield,true);
  end(g);cast(g,'twins');assert.equal(p.board.length,7,'the twin fills the last spot');
  const other=setup('cthun');cast(other.g,'brann');cast(other.g,'beckoner');other.p.mana=10;
  cast(other.g,'twins');
  assert.equal(other.p.board.filter(u=>u.key==='twin'&&u.guard).length,2);
});

test('C’Thun distributes every point and ignores dead targets. Its history totals include armor and shields',()=>{
  const {g,p,q}=setup('cthun','shaman');
  cast(g,'beckoner');cast(g,'chosen');end(g);q.mana=10;cast(g,'horserider');end(g);
  q.armor=3;cast(g,'cthun');const u=p.board.at(-1);
  assert.equal(u.hp,10);assert.equal(u.atk,10);
  const hits=g.events.find(e=>e.type==='battlecry').results;
  assert.equal(hits.reduce((n,r)=>n+(r.type==='shield'?1:r.amount),0),10);
  assert.ok(hits.filter(r=>r.id===1).length===1);
  assert.ok(hits.every(r=>r.id===1||r.type==='shield'||r.amount===1));
  assert.equal(hits.find(r=>r.id===1).absorbed,3);
  assert.equal(q.hp,33-hits.find(r=>r.id===1).amount);
});

test('Doomcaller returns a fallen C’Thun with bonuses, but never a transformed one',()=>{
  for(const transform of [true,false]){
    const {g,p,q}=setup('cthun','shaman');p.deck=[];
    cast(g,'cthun');end(g);q.mana=10;const u=p.board[0];
    if(transform)cast(g,'hex',u.id);
    cast(g,'bolt',u.id);if(!transform)cast(g,'bolt',u.id);
    assert.equal(p.cthunDied,!transform);end(g);
    cast(g,'doomcaller');assert.equal(p.cthunPower,8);
    assert.equal(p.deck.length,transform?0:1);
    if(!transform){
      assert.equal(p.deck[0].key,'cthun');end(g);end(g);
      assert.ok(R.act(g,{type:'play',id:p.hand[0].id}));
      assert.equal(p.board.at(-1).hp,8);
    }
  }
});

test('a pair of Hyenas and Divine Shield cannot protect the enemy hero from a ready minion',()=>{
  const {g,p,q}=setup();
  cast(g,'emperor');end(g);q.mana=10;
  cast(g,'horserider');cast(g,'lion');end(g);
  cast(g,'axe');cast(g,'bash',q.board[1].id);cast(g,'execute',q.board[1].id);
  assert.deepEqual(Array.from(q.board,u=>u.key),['horserider','hyena','hyena']);
  assert.ok(q.board[0].shield);
  for(const id of [p.id,p.board[0].id]){
    const targets=R.legal(g).filter(a=>a.type==='hit' && a.id===id);
    assert.deepEqual(Array.from(targets,a=>a.target),[q.id,...q.board.map(u=>u.id)]);
  }
  hit(g,p.board[0].id,q.id);
  assert.equal(q.hp,25);assert.equal(p.gear.uses,2);
  assert.ok(q.board.every(u=>u.hp===u.maxHp));
});

test('visible Taunt anywhere blocks all attackers, a hidden one does not',()=>{
  const {g,p,q}=setup('shtan','hunter');
  cast(g,'axe');cast(g,'oracle');end(g);q.mana=10;
  cast(g,'panther');cast(g,'houndmaster',q.board[0].id);cast(g,'keeper');end(g);
  assert.ok(q.board[0].hidden&&q.board[0].guard);
  for(const id of [p.id,p.board[0].id])
    assert.deepEqual(Array.from(R.legal(g).filter(a=>a.type==='hit' && a.id===id),a=>a.target),
      [q.id,q.board[1].id,q.board[2].id]);
  end(g);q.mana=10;cast(g,'brave');end(g);
  const guard=q.board.at(-1);
  const hits=R.legal(g).filter(a=>a.type==='hit');
  assert.equal(hits.length,2);assert.ok(hits.every(a=>a.target===guard.id));
  cast(g,'bash',q.id);assert.equal(q.hp,27);
  cast(g,'bash',guard.id);cast(g,'execute',guard.id);
  hit(g,p.board[0].id,1);assert.equal(q.hp,25);
});

test('insertions preserve order and Flametongue buffs only its current neighbors',()=>{
  const {g,p}=setup('shaman','hunter');
  cast(g,'keeper');cast(g,'trogg',undefined,0);cast(g,'oracle',undefined,2);
  const id=give(g,p,'flameTotem'),move={type:'play',id};
  assert.deepEqual([...R.positions(g,move)],[0,1,2,3]);
  const before=JSON.stringify(g);
  for(const position of [-1,1.5,4,null,'1'])assert.equal(R.act(g,{...move,position}),false);
  assert.equal(JSON.stringify(g),before);
  const sim=R.preview(g,{...move,position:1});
  assert.equal(JSON.stringify(g),before);
  assert.ok(R.act(g,{...move,position:1}));
  assert.deepEqual(Array.from(p.board,u=>u.key),['trogg','flameTotem','keeper','oracle']);
  assert.deepEqual(Array.from(p.board,u=>R.attack(p,u)),[3,0,3,2]);
  assert.deepEqual(sim.players[0].board,p.board);
  cast(g,'strikeSpell',p.board[2].id);
  assert.deepEqual(Array.from(p.board,u=>R.attack(p,u)),[3,0,4]);
});

test('the enemy Kobold fights back for 4, then Flametongue reaches the next minion',()=>{
  const {g,p,q}=setup('druid','shaman');
  cast(g,'fandral');
  end(g);q.mana=q.maxMana=10;
  cast(g,'flameTotem');cast(g,'kobold');
  end(g);end(g);cast(g,'firelord');end(g);
  const [totem,kobold,lord]=q.board;
  const stats=()=>Array.from(q.board,u=>[R.attack(q,u),u.hp]);
  assert.deepEqual(stats(),[[0,3],[4,2],[8,8]]);
  assert.equal(kobold.atk,2);
  assert.equal(R.magic(q),1);
  assert.equal(R.flametongueBonus(q,kobold),2);
  const target=p.board[0];
  const move={type:'hit',id:target.id,target:kobold.id};
  assert.ok(R.act(g,move));
  assert.equal(target.hp,1);
  assert.deepEqual(stats(),[[0,3],[10,8]]);
  assert.equal(R.flametongueBonus(q,kobold),0);
  assert.equal(R.flametongueBonus(q,lord),2);
  cast(g,'swipe',totem.id);
  assert.deepEqual(stats(),[[8,7]]);
});

test('two adjacent Flametongue Totems stack while both are alive',()=>{
  const {g,p,q}=setup('shaman','druid');
  cast(g,'flameTotem');cast(g,'kobold');cast(g,'flameTotem');cast(g,'kobold');
  const [left,kobold,right,other]=p.board;
  assert.equal(R.attack(p,kobold),6);
  assert.equal(R.attack(p,other),4);
  end(g);q.mana=q.maxMana=10;
  cast(g,'swipe',left.id);
  assert.equal(R.attack(p,kobold),4);
  assert.equal(R.attack(p,other),4);
  end(g);assert.ok(R.act(g,{type:'hit',id:kobold.id,target:q.id}));
  assert.equal(q.hp,26);
  assert.equal(R.attack(p,right),0);
});

test('Portals reject a chosen position and always append their minion after existing allies',()=>{
  for(const [key,deck,cost] of [['ironforge','shtan',4],['maelstrom','shaman',1]]){
    const {g,p,q}=setup(deck);
    cast(g,'keeper');cast(g,'trogg');
    const allies=p.board.map(u=>u.id);
    const move={type:'play',id:give(g,p,key)};
    assert.equal(R.positions(g,move).length,0);
    const before=JSON.stringify(g);
    for(const position of [0,1,2])assert.equal(R.act(g,{...move,position}),false);
    assert.equal(JSON.stringify(g),before);
    const preview=R.preview(g,move).players[0];
    assert.ok(R.act(g,move));
    for(const owner of [p,preview]){
      assert.deepEqual(owner.board.slice(0,-1).map(u=>u.id),allies);
      assert.equal(cards[owner.board.at(-1).key].cost,cost);
    }
    assert.equal(p.armor,key==='ironforge'?4:0);
    assert.equal(q.hp,30);
    assert.ok(g.history.at(-1).msg.includes(cards[p.board.at(-1).key].name));
  }
});

test('Battlecries summon beside the source, spells and powers add on the right',()=>{
  const {g,p}=setup('shaman','hunter');
  cast(g,'keeper');cast(g,'trogg');const mire=give(g,p,'mire');assert.ok(R.act(g,{type:'play',id:mire,mode:'slime',position:0}));
  assert.deepEqual(Array.from(p.board,u=>u.key),['mire','slime','keeper','trogg']);
  const id=give(g,p,'wolves');assert.equal(R.act(g,{type:'play',id,position:0}),false);
  assert.ok(R.act(g,{type:'play',id}));assert.deepEqual(Array.from(p.board.slice(-2),u=>u.key),['wolfToken','wolfToken']);
  p.mana=2;assert.ok(R.act(g,{type:'power'}));
  assert.equal(cards[p.board.at(-1).key].race,'TOTEM');
});

test('Combo tracks earlier cards this turn for the entire pool, including cards created later',()=>{
  const {g,p,q}=setup('rogue','druid');
  const active=()=>Object.keys(cards).filter(k=>R.comboActive(p,cards[k])).sort();
  assert.deepEqual(active(),[]);
  assert.ok(R.act(g,{type:'power'}));
  assert.deepEqual(active(),[]);
  cast(g,'coin');
  assert.deepEqual(active(),['bladedCultist','defiasRingleader','edwinVanCleef','eviscerate',
    'kidnapper','shadoPanRider','si7Agent','undercityValiant']);
  cast(g,'eviscerate',q.id);
  assert.equal(q.hp,26);
  assert.match(g.history.at(-1).msg,/Combo/);
  assert.ok(R.comboActive(p,cards.si7Agent));
  end(g);end(g);
  assert.deepEqual(active(),[]);
});

test('the second Sylvanas gets the sole survivor regardless of seat, attacker or initial owner',()=>{
  for(const first of [0,1])for(const attacker of [0,1])for(const owner of [0,1]){
    const g=R.create('druid','soggoth',144,first);
    R.exchange(g);
    for(const p of g.players)p.mana=p.maxMana=10;
    for(let i=0;i<2;i++){
      cast(g,'sylvanas');
      if(g.active===owner)cast(g,'wisp');
      end(g);
    }
    if(g.active!==attacker)end(g);
    const [a,b]=g.players;
    const survivor=g.players[owner].board[1];
    const start=g.history.length;
    assert.ok(R.act(g,{type:'hit',id:g.players[attacker].board[0].id,target:g.players[1-attacker].board[0].id}));
    const deaths=g.history.slice(start+1);
    assert.deepEqual(Array.from(deaths,r=>r.side),[first,1-first]);
    assert.deepEqual(Array.from(deaths,r=>r.results.filter(e=>e.type==='stolen').length),[Number(owner!==first),1]);
    assert.equal(g.players[first].board.length,0);
    assert.equal(g.players[1-first].board[0],survivor);
    assert.equal(a.board.length+b.board.length,1);
  }
});

test('Deathrattles resolve in summon order even when the newer minion was played on the left',()=>{
  const {g,p,q}=setup('hunter','shtan');
  cast(g,'grandmother');cast(g,'infested',undefined,0);cast(g,'golem');end(g);
  q.hp=12;q.mana=10;cast(g,'revenge');
  const deaths=g.history.filter(r=>r.msg.includes('Deathrattle'));
  assert.deepEqual(Array.from(deaths,r=>r.key),['grandmother','infested']);
  assert.deepEqual(Array.from(p.board,u=>u.key),['spider','spider','wolf','golem']);
});

test('simultaneous Deathrattles refill the original positions without displacing survivors',()=>{
  const {g,p,q}=setup('hunter','shtan');
  cast(g,'golem');cast(g,'infested');cast(g,'grandmother');cast(g,'golem');end(g);
  q.hp=12;q.mana=10;cast(g,'revenge');
  assert.deepEqual(Array.from(p.board,u=>u.key),['golem','spider','spider','wolf','golem']);
});

test('a full row opens exactly one spot when a Highmane dies',()=>{
  const {g,p,q}=setup('hunter','shtan');
  cast(g,'lion');p.mana=10;
  for(let n=0;n<6;n++)cast(g,'keeper');
  end(g);q.mana=10;cast(g,'bash',p.board[0].id);cast(g,'execute',p.board[0].id);
  assert.equal(p.board.length,7);assert.equal(p.board[0].key,'hyena');
});

test('all 256 matchups finish with legal actions from either starting seat',()=>{
  const rows=Object.values(simulate(8));
  assert.equal(rows.length,16);
  for(const row of rows)assert.equal(Object.keys(row).length,16);
});
