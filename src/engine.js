// The entire match is plain data. All decisions go through legal() and act().
const CWRules = (() => {
  const {cards, decks} = CWData;
  const LIMIT = 6;
  function roll(g,n) {
    g.seed = (Math.imul(g.seed,1664525) + 1013904223) >>> 0;
    return Math.floor(g.seed / 4294967296 * n);
  }
  function shuffle(g,items) {
    for(let i=items.length-1;i>0;i--) {
      const j = roll(g,i+1);
      [items[i],items[j]] = [items[j],items[i]];
    }
    return items;
  }
  function create(one,two,seed=Math.floor(Math.random()*4294967296),first=null) {
    const g = {seed, nextId:2, players:[], phase:'swap', turn:0, winner:null, history:[], events:[]};
    g.active = g.first = first ?? roll(g,2);
    for(const [id,k] of [one,two].entries()){
      const deck = shuffle(g,decks[k].list.map(key=>({key,id:g.nextId++})));
      g.players.push({id,k,deck,hp:30,armor:0,mana:0,maxMana:0,locked:0,nextLock:0,
        powerUsed:false,upgraded:false,fatigue:0,spells:0,board:[],traps:[],
        hand:deck.splice(0,id===g.first?3:4)});
    }
    return g;
  }
  function note(g,p,msg,key=null,hidden=false) {
    g.history.push({turn:g.turn,side:p.id,msg,key,hidden});
    if(g.history.length>120) g.history.shift();
  }
  function event(g,type,id,n) {g.events.push({type,id,n});}
  function exchange(g,choices=[[],[]]) {
    if(g.phase!=='swap') return false;
    for(const p of g.players) {
      const discard = p.hand.filter(c=>choices[p.id].includes(c.id));
      p.hand = p.hand.map(c=>discard.includes(c)?p.deck.shift():c);
      if(discard.length) {p.deck.push(...discard); shuffle(g,p.deck);}
      if(p.id!==g.first) p.hand.push({key:'gift',id:g.nextId++});
    }
    g.phase = 'play';
    start(g);
    return true;
  }
  function damage(g,t,amount) {
    if(amount<=0) return;
    let block = Math.min(t.armor || 0,amount);
    if(block) {t.armor-=block; event(g,'armor',t.id,-block);}
    t.hp -= amount-block;
    if(amount>block) event(g,'hp',t.id,block-amount);
  }
  function armor(g,p,n){
    if(n){ p.armor+=n; event(g,'armor',p.id,n); }
  }
  function heal(g,p,n){
    const amt = Math.min(30-p.hp,n);
    if(amt>0){p.hp+=amt;event(g,'hp',p.id,amt);}
  }
  function draw(g,p,trapOnly=false) {
    const index = trapOnly ? p.deck.findIndex(c=>cards[c.key].type==='Trap') : 0;
    if(index===-1) return;
    if(!p.deck.length) {
      p.fatigue++;
      note(g,p,'Fatigue deals '+p.fatigue+' damage.');
      damage(g,p,p.fatigue);
      return;
    }
    const card = p.deck.splice(index,1)[0];
    if(p.hand.length<10) {
      p.hand.push(card);event(g,'draw',p.id,card.id);
    } else note(g,p,'Hand full. Lost '+cards[card.key].name+'.',card.key);
  }
  function start(g) {
    const p = g.players[g.active];
    g.turn++;
    p.powerUsed=false;
    p.maxMana=Math.min(10,p.maxMana+1);
    p.locked=Math.min(p.maxMana,p.nextLock);
    p.nextLock=0;
    p.mana=p.maxMana-p.locked;
    p.board.forEach(u=>{u.ready=true;u.fresh=false;});
    draw(g,p);
    finish(g);
  }
  function summon(g,p,key) {
    if(p.board.length>=LIMIT) return;
    const def = cards[key];
    const u = {key,id:g.nextId++,atk:def.atk,hp:def.hp,maxHp:def.hp,ready:!!def.swift,fresh:true};
    p.board.push(u);
    event(g,'enter',u.id,1);
    return u;
  }
  function finish(g) {
    for(const p of g.players) {
      const dead=p.board.filter(u=>u.hp<=0);
      if(dead.length) {
        p.board=p.board.filter(u=>u.hp>0);
        for(const u of dead) {
          event(g,'exit',u.id,1);
          if(u.key==='oak') {summon(g,p,'bud');summon(g,p,'bud');}
        }
      }
    }
    const [a,b]=g.players;
    if(a.hp<=0 || b.hp<=0) {
      g.winner = a.hp<=0 && b.hp<=0 ? -1 : a.hp<=0 ? 1 : 0;
      g.phase='over';
    }
  }
  function cost(p,key) {
    if(key==='ice') return Math.max(0,cards[key].cost-p.board.length);
    if(key==='giant') return Math.max(0,cards[key].cost-p.spells);
    if(cards[key].type==='Trap' && p.board.some(u=>u.key==='ranger')) return 0;
    return cards[key].cost;
  }
  function magic(p) {return p.board.reduce((s,u)=>s+(cards[u.key].magic||0),0);}
  function power(p) {
    const d=decks[p.k];
    return p.upgraded ? {name:'Tank Up!',text:'Gain 4 armor.'} : {name:d.power,text:d.ability};
  }
  // An absent target means that no second click is needed.
  function targets(tag,q){
    if(tag==='enemy') return [q,...q.board];
    if(tag==='foe') return q.board;
    if(tag==='hurt') return q.board.filter(u=>u.hp<u.maxHp);
    return [];
  }
  function blocked(p,q,key){
    const d=cards[key];
    if(cost(p,key)>p.mana) return 'You need more mana.';
    if((d.type==='Unit' || ['pack','orchard','stampede'].includes(key)) && p.board.length>=LIMIT) return 'Your field is full.';
    if(d.type==='Trap' && p.traps.includes(key)) return 'That Secret is already active.';
    if(key==='rebuke' && !p.armor) return 'Gain armor first.';
    if(['prism','gift'].includes(key) && p.mana>=10) return 'You already have 10 mana.';
    if(key==='beacon' && !p.board.length) return 'Summon an ally first.';
    if(d.target && !d.optional && !targets(d.target,q).length) return d.target==='hurt'?'Damage an enemy minion first.':'You need an enemy minion.';
    return '';
  }
  function legal(g){
    if(g.phase!=='play') return [];
    const p=g.players[g.active], q=g.players[1-g.active];
    const moves=[];
    const aim=(action,options)=>{
      if(options.length) for(const t of options) moves.push({...action,target:t.id});
      else moves.push(action);
    };
    for(const c of p.hand) {
      if(blocked(p,q,c.key)) continue;
      aim({type:'play',id:c.id},targets(cards[c.key].target,q));
    }
    if(!p.powerUsed && p.mana>=2 && (p.k!=='shaman' || p.board.length<LIMIT)) {
      aim({type:'power'},p.k==='druid'?[q,...q.board]:[]);
    }
    const guards=q.board.filter(u=>cards[u.key].guard);
    for(const u of p.board) if(u.ready && u.atk>0)
      aim({type:'hit',id:u.id},guards.length?guards:[q,...q.board]);
    moves.push({type:'end'});
    return moves;
  }
  function reveal(g,p,key) {
    const index=p.traps.indexOf(key);
    if(index===-1) return false;
    p.traps.splice(index,1);
    note(g,p,'Revealed '+cards[key].name+'.',key);event(g,'trap',p.id,key);
    return true;
  }
  function buff(row,atk,hp){
    for(const u of row){ u.atk+=atk;u.maxHp+=hp;u.hp+=hp; }
  }
  function resolve(g,p,q,key,t,body) {
    const board=[...p.board,...q.board], allies=p.board.filter(u=>u!==body);
    const bonus=cards[key].type==='Spell'?magic(p):0;
    const hit=(target,n)=>damage(g,target,n+bonus);
    const spawn=(k,n)=>{for(let i=0;i<n;i++) summon(g,p,k);};
    const grow=()=>{p.maxMana=Math.min(10,p.maxMana+1);};
    switch(key) {
      case 'rebuke': hit(t,p.armor); break;
      case 'eruption': board.forEach(u=>hit(u,4)); break;
      case 'citadel': p.upgraded=true; p.powerUsed=false; event(g,'upgrade',p.id,4); break;
      case 'smith': case 'brass': armor(g,p,2); break;
      case 'ingot': armor(g,p,5); draw(g,p); break;
      case 'rock': hit(t,3); armor(g,p,3); break;
      case 'collapse': {
        const survivor=board[roll(g,board.length)];
        for(const u of board) if(u!==survivor) u.hp=0;
        break;
      }
      case 'fracture': t.hp=0; break;
      case 'captain': buff(allies,0,2); break;
      case 'titan': armor(g,p,5); break;
      case 'ash': board.forEach(u=>hit(u,1)); armor(g,p,board.length); break;
      case 'raven': draw(g,p); draw(g,q); break;
      case 'watcher': if(t) hit(t,2); break;
      case 'drake': board.filter(u=>u!==body).forEach(u=>hit(u,2)); break;
      case 'zap': hit(t,3); p.nextLock++; break;
      case 'pack': spawn('guard',2); p.nextLock++; break;
      case 'gale': hit(t,3); break;
      case 'wave': q.board.forEach(u=>hit(u,2)); break;
      case 'seer': buff(allies,1,0); break;
      case 'chain': {
        const i=q.board.indexOf(t);
        q.board.forEach((u,j)=>{if(Math.abs(i-j)<=1) hit(u,i===j?3:2);});
        break;
      }
      case 'kraken': spawn('guard',2); break;
      case 'gem': case 'chart': draw(g,p);draw(g,p);break;
      case 'sprite': spawn('spark',1); break;
      case 'beacon': buff(p.board,2,1); break;
      case 'sprout': if(p.maxMana===10) draw(g,p); else grow(); break;
      case 'stag': grow(); break;
      case 'comet': hit(t,1);break;
      case 'prism': case 'gift': p.mana=Math.min(10,p.mana+(key==='gift'?1:2));break;
      case 'shower': [q,...q.board].forEach(u=>hit(u,t===u?4:1));break;
      case 'unicorn': heal(g,p,5); break;
      case 'serpent': draw(g,p);break;
      case 'orchard': spawn('bud',2);break;
      case 'elixir': heal(g,p,2);draw(g,p);break;
      case 'orbit': hit(t,3);draw(g,p);break;
      case 'swarm': hit(t,p.board.length?5:3);break;
      case 'ray': hit(t,3);if(!p.hand.length) draw(g,p);break;
      case 'falconer': spawn('hawk',1);break;
      case 'camp': draw(g,p);draw(g,p,true);break;
      case 'stampede': spawn('pup',Math.max(1,q.board.length));break;
    }
  }

  function apply(g,a){
    const p=g.players[g.active], q=g.players[1-g.active];
    const t=[q,...q.board].find(u=>u.id===a.target);
    g.events=[];
    if(a.type==='end') {
      for(const u of [...p.board]) if(u.key==='idol') summon(g,p,'spark');
      g.active=1-g.active;
      start(g);
      return;
    }
    const aim=t?' → '+(t===q?decks[q.k].name:cards[t.key].name):'';
    if(a.type==='power'){
      p.mana-=2;
      p.powerUsed=true;
      note(g,p,power(p).name+aim);
      switch(p.k){
        case 'warrior': armor(g,p,p.upgraded?4:2);break;
        case 'shaman': summon(g,p,'spark');break;
        case 'druid': damage(g,t,1);armor(g,p,1);break;
        case 'hunter': damage(g,q,2);break;
      }
    } else if(a.type==='hit'){
      const u=p.board.find(x=>x.id===a.id);
      u.ready=false;
      note(g,p,cards[u.key].name+aim,u.key);
      if(t===q && reveal(g,q,'ward')) [p,...p.board].forEach(v=>damage(g,v,3));
      else {
        damage(g,t,u.atk);
        if(t!==q) damage(g,u,t.atk);
      }
    } else {
      const index=p.hand.findIndex(c=>c.id===a.id);
      const {key}=p.hand.splice(index,1)[0], d=cards[key];
      p.mana-=cost(p,key);
      if(d.type==='Trap'){
        p.traps.push(key);
        note(g,p,'Played a Secret.',null,true);
      } else {
        note(g,p,d.name+aim,key);
        const body=d.type==='Unit'?summon(g,p,key):null;
        if(!body) p.spells++;
        resolve(g,p,q,key,t,body);
        finish(g);
        if(g.phase==='play') {
          if(body && body.hp>0 && reveal(g,q,'briar')) damage(g,body,4);
          if(!body && q.board.length<LIMIT && reveal(g,q,'ambush')) summon(g,q,'lynx');
        }
      }
    }
    finish(g);
  }
  function act(g,a) {
    if(!a || !legal(g).some(m=>m.type===a.type && m.id===a.id && m.target===a.target)) return false;
    apply(g,a);
    return true;
  }
  // Bot simulations only receive a copy of the public field and their own hand.
  // Never simulate the real deck order or any hidden opponent effects.
  function preview(g,a) {
    const players=g.players.map(p=>({...p, board:p.board.map(u=>({...u})),
      hand:p.id===g.active?[...p.hand]:Array(p.hand.length).fill({key:'fin'}),
      deck:Array(p.deck.length).fill({key:'fin'}),traps:p.id===g.active?[...p.traps]:[]}));
    const view={...g,seed:42,players,history:[],events:[]};
    apply(view,a);
    return view;
  }
  return {create,exchange,legal,act,cost,power,magic,blocked,preview,LIMIT};
})();
