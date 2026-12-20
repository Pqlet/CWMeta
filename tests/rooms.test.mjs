import test from 'node:test';
import assert from 'node:assert/strict';
import {roomRules,view,lifetime} from '../server/room.mjs';
import {rules as R,data,bot} from './load.mjs';

const server=roomRules(R,data.decks);
const now=1000;
const hello=(seat,deck)=>({mode:seat?'join':'create',token:String(seat+1).repeat(64),deck});
const swap=(room,seat,ids=[])=>server.action(room,seat,{type:'swap',ids},now);
const submit=(room,seat,move,v=room.v)=>server.action(room,seat,{type:'move',move,v},now);
function start(a='shtan',b='hunter'){
  const {room}=server.enter(null,hello(0,a),now);
  assert.equal(server.enter(room,hello(1,b),now).seat,1);
  return room;
}
test('invitations, reconnect, membership and expiry',()=>{
  const host=hello(0,'shaman'),guest=hello(1,'shtan');
  assert.equal(server.enter(null,guest,now).error,'expired');
  assert.equal(server.enter(null,{...host,deck:'constructor'},now).error,'invalid');
  const {room}=server.enter(null,host,now);
  assert.equal(server.enter(room,host,now).seat,0);
  assert.equal(room.seats.length,1);
  assert.equal(server.enter(room,guest,now).seat,1);
  assert.equal(server.enter(room,hello(2,'hunter'),now).error,'full');
  assert.equal(server.enter(room,{...guest,mode:'resume'},now).seat,1);
  assert.equal(server.enter(room,guest,now+lifetime).error,'expired');
});
test('mulligans are private, simultaneous and lock independently',()=>{
  const room=start(),g=room.game;
  const [a,b]=g.players.map(p=>p.hand[0].id);
  const expected=g.players.map(p=>[p.deck[0].id,...p.hand.slice(1).map(c=>c.id)]);
  assert.equal(swap(room,0,[b]),false);
  assert.equal(swap(room,0,[a,a]),false);
  assert.ok(swap(room,0,[a]));
  assert.equal(swap(room,0),false);
  assert.equal(g.phase,'swap');
  const peer=server.snapshot(room,1);
  assert.equal(peer.swapped,false);
  assert.equal(peer.swaps,undefined);
  assert.equal(peer.game.players[1].hand.every(c=>c===null),true);
  assert.ok(swap(room,1,[b]));
  assert.equal(g.phase,'play');
  // Compare the opening slots exactly. After the swap, the first turn's
  // draw can legally return a discarded card at the end of the hand.
  for(const [i,p] of g.players.entries()){
    assert.deepEqual(Array.from(p.hand.slice(0,expected[i].length),c=>c.id),expected[i]);
  }
});
test('Nourish funds the next spell for a guest with nine mana and Fandral',()=>{
  const room=start('paladin','yogg'),g=room.game;
  g.active=g.first=1;
  swap(room,0);swap(room,1);
  const p=g.players[1];
  p.mana=p.maxMana=9;
  const sequence=['fandral','nourish','growth'].map(key=>({id:g.nextId++,key}));
  p.hand=sequence.slice();
  for(const [index,c] of sequence.entries()){
    assert.ok(submit(room,1,{type:'play',id:c.id}));
    for(const seat of [0,1]){
      const me=view(g,seat).players[1-seat];
      assert.equal(me.mana,[5,2,0][index]);
      assert.equal(me.maxMana,index===0?9:10);
    }
  }
  assert.equal(p.hand.length,4);
});

test('a guest sees only its own cards and cannot act twice or for the host',()=>{
  const room=start(),g=room.game;
  g.active=g.first=1;
  swap(room,0);swap(room,1);
  const hunter=g.players[1],v=room.v;
  hunter.mana=hunter.maxMana=10;
  const id=g.nextId++;
  hunter.hand.push({key:'snipe',id});
  assert.equal(submit(room,0,{type:'end'}),false);
  assert.equal(submit(room,1,{type:'play',id:9000}),false);
  assert.ok(submit(room,1,{type:'play',id}));
  assert.equal(submit(room,1,{type:'power'},v),false);
  const host=server.snapshot(room,0),guest=server.snapshot(room,1);
  assert.ok(!JSON.stringify(host).includes('snipe'));
  assert.ok(!JSON.stringify(guest).includes(room.seats[0].token));
  assert.equal(host.game.players[1].traps[0],null);
  assert.equal(guest.game.players[0].traps[0],'snipe');
  assert.equal(host.game.players[1].deck.every(c=>c===null),true);
  assert.equal(guest.game.players[0].deck.every(c=>Object.keys(c).join()==='key'),true);
  assert.equal(guest.game.seed,undefined);assert.equal(host.game.nextId,undefined);
  assert.ok(submit(room,1,{type:'power'}));
  assert.equal(view(g,0).players[0].hp,28);
  assert.equal(view(g,1).players[1].hp,28);
  assert.equal(view(g,1).history.at(-1).side,0);
  assert.equal(view(g,1).history.at(-1).heroes[1].hp,28);
});
test('targets, Discover offers, clock expiry and surrender are resolved by the server',()=>{
  const room=start('hunter','druid'),g=room.game;
  g.active=g.first=1;swap(room,0);swap(room,1);
  const hero=g.players[1];hero.mana=hero.maxMana=10;
  hero.hand=['moonfire','idol','nozdormu'].map(key=>({id:g.nextId++,key}));
  const play=(move={})=>submit(room,1,{type:'play',id:hero.hand[0].id,...move});
  assert.ok(play({target:1}));assert.equal(g.players[0].hp,29);
  assert.ok(play({mode:'spell'}));
  assert.equal(view(g,0).offers.length,0);
  const opts=view(g,1).offers[0].cards;assert.equal(opts.length,3);
  assert.ok(submit(room,1,{type:'take',id:opts[0].id}));
  assert.ok(play());assert.equal(room.timer,now+15000);
  assert.equal(server.timeout(room,now+14999),false);
  assert.ok(server.timeout(room,now+15000));assert.equal(g.active,0);
  server.leave(room,0);
  assert.equal(view(g,1).winner,0);
  assert.equal(server.action(room,1,{type:'rematch'},now),false);
});
test('all 256 deck pairings complete using moves from both player perspectives',()=>{
  const keys=Object.keys(data.decks);
  for(const a of keys)for(const b of keys){
    const room=start(a,b),g=room.game;
    swap(room,0);swap(room,1);
    let steps=0;
    while(g.phase==='play'){
      assert.ok(++steps<1000);
      const seat=g.active,local=view(g,seat);
      assert.equal(local.active,0);
      const move=bot.choose(g);
      for(const field of ['id','target'])if(seat===1&&[0,1].includes(move[field]))move[field]=1-move[field];
      const available=R.legal(local).some(m=>['id','type','target','mode'].every(k=>m[k]===move[k]));
      assert.ok(available,a+' against '+b+' '+JSON.stringify(move));
      assert.ok(submit(room,seat,move));
    }
    assert.equal(view(g,0).winner,g.winner);
    assert.equal(view(g,1).winner,g.winner===-1?-1:1-g.winner);
    assert.ok(server.action(room,1,{type:'rematch'},now));
    assert.equal(server.snapshot(room,0).invitedAgain,true);
    assert.ok(server.action(room,0,{type:'rematch'},now));
    assert.equal(room.game.phase,'swap');
    assert.equal(room.game.history.length,0);
  }
});
test('rival identity is public by hero only for all sixteen lists and both seats',()=>{
  for(const a of Object.keys(data.decks))for(const b of Object.keys(data.decks)){
    const room=start(a,b),g=room.game;
    const check=()=>{
      for(const seat of [0,1]){
        const v=server.snapshot(room,seat),[me,opponent]=v.game.players;
        const mine=room.seats[seat].deck,other=room.seats[1-seat].deck;
        assert.equal(me.k,mine);assert.equal(v.deck,mine);
        assert.equal('k' in opponent,false);
        assert.equal(opponent.heroClass,data.decks[other].heroClass);
        assert.ok(opponent.hand.every(c=>c===null)&&opponent.deck.every(c=>c===null));
        assert.equal(g.players[1-seat].k,other);
      }
    };
    check();swap(room,0);swap(room,1);check();
    const [p,q]=g.players;
    g.active=0;p.mana=p.maxMana=10;
    const fire={id:g.nextId++,key:'moonfire'};p.hand.push(fire);
    assert.ok(submit(room,0,{type:'play',id:fire.id,target:q.id}));
    p.gear={key:'axe',atk:3,uses:2};
    assert.ok(submit(room,0,{type:'hit',id:p.id,target:q.id}));
    for(const seat of [0,1]){
      const rows=server.snapshot(room,seat).game.history;
      for(const row of rows.slice(-2)){
        assert.ok(row.msg.includes(data.decks[b].hero));
        assert.ok(!row.msg.includes(data.decks[b].name));
      }
    }
    const original=g.history.at(-1);
    original.msg='Attack → '+data.decks[b].name;
    assert.equal(server.snapshot(room,0).game.history.at(-1).msg,'Attack → '+data.decks[b].hero);
    assert.equal(original.msg,'Attack → '+data.decks[b].name);
    server.leave(room,1);check();
  }
});

test('portrait choices follow the player across seats, reconnects and rematches',()=>{
  const {room}=server.enter(null,{...hello(0,'soggoth'),portrait:'swim'},now);
  assert.equal(server.snapshot(room,0).portrait,'swim');
  assert.equal(server.enter(room,{...hello(1,'cthun'),portrait:'lion'},now).seat,1);
  const check=()=>{
    for(const seat of [0,1]){
      const [me,other]=server.snapshot(room,seat).game.players;
      assert.equal(me.portrait,seat?'lion':'swim');
      assert.equal(other.portrait,seat?'swim':'lion');
      assert.equal(other.heroClass,'warrior');
      assert.equal('k' in other,false);
    }
  };
  check();
  server.enter(room,{...hello(0,'soggoth'),mode:'resume',portrait:'classic'},now);
  check();
  swap(room,0);swap(room,1);
  room.game.phase='over';room.game.winner=1;
  assert.ok(server.action(room,1,{type:'rematch'},now));
  assert.ok(server.action(room,0,{type:'rematch'},now));
  check();
});

test('legacy clients and invalid or wrong-class portraits get the default artwork',()=>{
  for(const portrait of ['swim','cowboy','__proto__','constructor',['oak'],null,undefined]){
    const {room}=server.enter(null,{...hello(0,'druid'),portrait},now);
    assert.equal(server.enter(room,hello(1,'hunter'),now).seat,1);
    assert.ok(room.game.players.every(p=>p.portrait==='classic'));
  }
  for(const k of Object.keys(data.decks)){
    const d=data.decks[k];
    assert.equal(d.portraits,data.classes[d.heroClass].portraits);
    for(const portrait of Object.keys(d.portraits)){
      const {room}=server.enter(null,{...hello(0,k),portrait},now);
      server.enter(room,hello(1,'shaman'),now);
      assert.equal(server.snapshot(room,1).game.players[1].portrait,portrait);
    }
  }
});

test('class portraits stay with their heroes and previews stay out of matches',()=>{
  assert.equal(Object.keys(data.decks).length,16);
  assert.equal(data.decks.warlock.heroClass,'warlock');
  assert.equal(data.decks.warrior,undefined);
  assert.equal(server.enter(null,hello(0,'warrior'),now).error,'invalid');
  const host=server.enter(null,hello(0,'shtan'),now);
  assert.equal(server.enter(host.room,hello(1,'warrior'),now).error,'invalid');
  // A stale invitation cannot deal a deck that no longer exists.
  host.room.seats[0].deck='warrior';
  assert.equal(server.enter(host.room,hello(1,'hunter'),now).error,'expired');
  for(const [k,d] of Object.entries(data.decks)){
    for(const id of ['watermelon','leather','banya'])
      assert.equal(Object.hasOwn(d.portraits,id),d.heroClass==='warrior');
    assert.equal(Object.hasOwn(d.portraits,'cowboy'),d.heroClass==='hunter');
    for(const portrait of ['shaved','bandages']){
      const {room}=server.enter(null,{...hello(0,k),portrait},now);
      assert.equal(server.snapshot(room,0).portrait,portrait==='shaved'&&d.heroClass==='warlock'?'shaved':'classic');
    }
  }
});
