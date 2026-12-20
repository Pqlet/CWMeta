// The server owns both decks and every random decision. Only the local seat
// is ever player 0 on the wire, so the existing board can render either side.
const seatId=(id,seat)=>seat===1&&(id===0||id===1)?1-id:id;
const pair=(items,seat)=>[items[seat],items[1-seat]];
const resultFor=(result,seat)=>({...result,side:seatId(result.side,seat),id:seatId(result.id,seat)});
function logFor(row,seat){
  const copy={...row,side:seatId(row.side,seat),heroes:pair(row.heroes,seat),
    results:row.results.map(r=>resultFor(r,seat))};
  if(row.attackerId!==undefined)copy.attackerId=seatId(row.attackerId,seat);
  return copy;
}

export function view(game,seat){
  const players=pair(game.players,seat).map((p,id)=>{
    // The local deck viewer needs the multiset, never the draw order.
    const deck=id?Array(p.deck.length).fill(null):p.deck.map(c=>c.key).sort().map(key=>({key}));
    const hand=id?Array(p.hand.length).fill(null):p.hand;
    const traps=id?Array(p.traps.length).fill(null):p.traps;
    const player={...p,id,deck,hand,traps};
    if(id){
      delete player.k;delete player.trapOrigins;
      if(p.board.some(u=>u.fate))player.board=p.board.map(({fate,...visible})=>visible);
    }
    return player;
  });
  const events=game.events.filter(e=>e.type!=='draw').map(e=>{
    const copy={...e,id:seatId(e.id,seat)};
    if(e.results)copy.results=e.results.map(r=>resultFor(r,seat));
    return copy;
  });
  return {players,events,phase:game.phase,turn:game.turn,history:game.history.map(r=>logFor(r,seat)),
    first:seatId(game.first,seat),active:seatId(game.active,seat),winner:seatId(game.winner,seat),
    offers:game.active===seat?game.offers:[]};
}

export const lifetime=4*60*60*1000;
const validKey=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export function roomRules(R,decks){
  const supported=room=>room.seats.every(s=>Object.hasOwn(decks,s.deck));
  function begin(room){
    // null selects the cryptographic random source in this server-only match.
    room.game=R.create(room.seats[0].deck,room.seats[1].deck,null);
    for(const p of room.game.players)p.portrait=room.seats[p.id].portrait||'classic';
    room.swaps=[null,null];room.again=[false,false];room.timer=0;room.v++;
  }
  function enter(room,hello,now){
    const {token,deck,mode}=hello;
    if(!validKey(token))return {error:'invalid'};
    if(room && (room.until<=now||!supported(room)))return {error:'expired'};
    if(room){
      const seat=room.seats.findIndex(s=>s.token===token);
      if(seat>=0)return room.left===seat?{error:'left'}:{room,seat};
      if(room.seats.length===2||room.left!=null)return {error:'full'};
    }
    if(typeof deck!=='string'||!Object.hasOwn(decks,deck))return {error:'invalid'};
    const portrait=typeof hello.portrait==='string'&&Object.hasOwn(decks[deck].portraits,hello.portrait)
      ?hello.portrait:'classic';
    if(!room){
      if(mode!=='create')return {error:'expired'};
      return {room:{seats:[{deck,token,portrait}],v:0,until:now+lifetime,left:null},seat:0,changed:true};
    }
    if(mode!=='join')return {error:'expired'};
    room.seats.push({deck,token,portrait});room.until=now+lifetime;
    begin(room);
    return {room,seat:1,changed:true};
  }
  function finishMove(room,turn,now){
    const g=room.game;
    if(!R.turnLimit(g))room.timer=0;
    else if(!room.timer||turn!==g.turn)room.timer=now+1000*R.turnLimit(g);
    room.v++;room.until=now+lifetime;
  }
  function action(room,seat,message,now){
    const g=room.game;
    if(room.left!=null||room.until<=now||!g||!room.seats[seat])return false;
    const turn=g.turn;
    if(message.type==='swap'){
      const ids=message.ids;
      if(g.phase!=='swap'||room.swaps[seat]!==null||!Array.isArray(ids)||ids.length>4||
        new Set(ids).size!==ids.length||!ids.every(id=>g.players[seat].hand.some(c=>c.id===id)))return false;
      room.swaps[seat]=ids;
      if(room.swaps.every(Boolean))R.exchange(g,room.swaps);
    }else if(message.type==='move'){
      if(g.phase!=='play'||seat!==g.active||message.v!==room.v||!message.move)return false;
      const {type,id,target,mode,position}=message.move;
      if(typeof type!=='string'||(mode!==undefined&&typeof mode!=='string')||
        [id,target,position].some(n=>n!==undefined&&!Number.isSafeInteger(n)))return false;
      if(!R.act(g,{type,id:seatId(id,seat),target:seatId(target,seat),mode,position}))return false;
    }else if(message.type==='rematch'){
      if(g.phase!=='over'||room.again[seat]||!supported(room))return false;
      room.again[seat]=true;
      if(room.again.every(Boolean)){begin(room);room.until=now+lifetime;return true;}
    }else return false;
    finishMove(room,turn,now);return true;
  }
  function timeout(room,now){
    if(!room.timer||room.timer>now||room.game.phase!=='play')return false;
    const g=room.game,turn=g.turn;
    while(g.offers.length&&g.phase==='play')R.act(g,R.legal(g)[0]);
    if(g.phase==='play')R.act(g,{type:'end'});
    finishMove(room,turn,now);return true;
  }
  function leave(room,seat){
    if(room.left!=null)return;
    room.left=seat;room.timer=0;room.v++;
    const g=room.game;
    if(g&&g.phase!=='over'){
      g.phase='over';g.winner=1-seat;g.events=[];g.offers=[];room.conceded=true;
    }
  }
  function snapshot(room,seat){
    const game=room.game?view(room.game,seat):null;
    // Already-running rooms may still contain old targeting messages with deck names.
    if(game){
      const rival=decks[room.seats[1-seat].deck];
      if(rival)for(const row of game.history)row.msg=row.msg.replace(rival.name,rival.hero);
    }
    return {type:'state',v:room.v,game,
      deck:room.seats[seat].deck,portrait:room.seats[seat].portrait||'classic',swapped:!!room.swaps?.[seat],again:!!room.again?.[seat],
      invitedAgain:!!room.again?.[1-seat],left:room.left===1-seat,conceded:!!room.conceded,until:room.timer||0};
  }
  return {enter,action,timeout,leave,snapshot};
}
