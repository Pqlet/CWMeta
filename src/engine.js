// Plain serializable state. The same validated moves drive the UI and AI.
// board is ordered from left to right. Adjacency affects auras, never targeting.
const CWRules=(()=>{
  const {cards,decks,pools}=CWData;
  const LIMIT=7;
  const basic=['stone','fire','heal','air'];
  const has=(p,key)=>p.board.some(u=>u.key===key && u.hp>0);
  const visible=p=>p.board.filter(u=>!u.hidden);
  const magic=p=>p.board.reduce((s,u)=>s+(cards[u.key].magic||0),0);
  const animal=u=>cards[u.key].race==='BEAST';
  const totem=u=>cards[u.key].race==='TOTEM';
  // Keep the aura out of the stored stats. Moving a neighbor or losing
  // a Totem changes the bonus immediately, including on the rival's turn.
  function flametongueBonus(p,u){
    const i=p.board.indexOf(u);
    if(i<0)return 0;
    const adjacent=v=>v?.key==='flameTotem' && v.hp>0?2:0;
    return adjacent(p.board[i-1])+adjacent(p.board[i+1]);
  }
  function attack(p,u){
    return u.atk+flametongueBonus(p,u)+(u.hp<u.maxHp?cards[u.key].enrage||0:0)+
      p.board.filter(v=>v!==u && v.hp>0 && v.key==='leokk').length;
  }
  function roll(g,n) {
    g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;
    return Math.floor(g.seed / 4294967296*n);
  }
  const pick=(g,items)=>items[roll(g,items.length)];
  function shuffle(g,items) {
    for(let i=items.length-1;i>0;i--) {
      const j=roll(g,i+1);
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  function create(one,two,seed=Math.floor(Math.random()*4294967296),first=null){
    const g={seed,nextId:2,players:[],phase:'swap',turn:0,winner:null,history:[],events:[],offers:[]};
    g.active=g.first=first??roll(g,2);
    for(const [id,k] of [one,two].entries()){
      const deck=shuffle(g,decks[k].list.map(key=>({key,id:g.nextId++})));
      g.players.push({id,k,heroClass:decks[k].heroClass,deck,hp:30,armor:0,
        cthunPower:cards.cthun.atk,cthunDied:false,pendingDraws:0,mana:0,maxMana:0,locked:0,nextLock:0,
        powerUsed:false,powerUses:0,upgraded:false,fatigue:0,spells:0,totems:0,board:[],traps:[],gear:null,heroHits:0,tempAttack:0,
        hand:deck.splice(0,id===g.first?3:4)});
    }
    return g;
  }
  // Keep the public result at the time of each action. Never retain a live
  // player, board or hand here. A trigger can open its own entry mid-action.
  const vitals=p=>({hp:Math.max(0,p.hp),armor:p.armor});
  function note(g,p,msg,key=null,hidden=false) {
    const row={turn:g.turn,side:p.id,msg,key,hidden,heroes:g.players.map(vitals),results:[]};
    g.history.push(row);
    return row;
  }
  function result(g,row,t,type,amount=0,absorbed=0){
    const hero=t.id<2;
    const owner=hero?t:g.players.find(p=>p.board.includes(t));
    if(hero)row.heroes[owner.id]=vitals(t);
    // Preserve the original seat of duplicate minions before the row closes up.
    const slot=!hero && owner.board.some(u=>u!==t && u.key===t.key)?owner.board.indexOf(t)+1:undefined;
    row.results.push({id:t.id,side:owner.id,key:t.key,slot,hp:Math.max(0,t.hp),type,amount,absorbed});
  }
  const event=(g,type,id,n)=>g.events.push({type,id,n});
  function exchange(g,choices=[[],[]]){
    if(g.phase!=='swap') return false;
    for(const p of g.players){
      const discard=p.hand.filter(c=>choices[p.id].includes(c.id));
      p.hand=p.hand.map(c=>discard.includes(c)?p.deck.shift():c);
      if(discard.length){p.deck.push(...discard);shuffle(g,p.deck);}
      if(p.id!==g.first)p.hand.push({key:'coin',id:g.nextId++});
    }
    g.phase='play';start(g);return true;
  }
  function damage(g,row,t,amount){
    if(!t)return;
    const alive=t.hp>0;
    if(amount<=0)return result(g,row,t,'damage');
    if(t.id===g.active && has(t,'violet'))return result(g,row,t,'immune');
    if(t.shield){
      t.shield=false;event(g,'shield',t.id,0);
      return result(g,row,t,'shield');
    }
    const block=Math.min(t.armor||0,amount);
    if(block){t.armor-=block;event(g,'armor',t.id,-block);}
    t.hp-=amount-block;
    if(amount>block)event(g,'hp',t.id,block-amount);
    // A doubled effect can hit the same body twice before it is removed.
    if(alive){
      result(g,row,t,'damage',amount,block);
      // Resolve draws after the whole hit, including lethal damage and retaliation.
      if(t.key==='acolyte')g.players.find(p=>p.board.includes(t)).pendingDraws++;
    }
  }
  function destroy(g,row,t){
    t.hp=0;result(g,row,t,'destroy');
  }
  function armor(g,row,p,n){
    p.armor+=n;event(g,'armor',p.id,n);
    result(g,row,p,'armor',n);
  }
  function addToHand(g,p,c){
    if(p.hand.length<10){p.hand.push(c);event(g,'draw',p.id,c.id);}
    else note(g,p,'Hand full. Lost '+cards[c.key].name+'.',c.key);
  }
  function draw(g,p,n=1){
    for(let i=0;i<n;i++){
      if(p.deck.length)addToHand(g,p,p.deck.shift());
      else{
        p.fatigue++;
        const row=note(g,p,'Fatigue · '+p.fatigue+' damage');
        damage(g,row,p,p.fatigue);
      }
    }
  }
  function start(g){
    const p=g.players[g.active];
    // Only the active side resets. Justicar refreshes availability but keeps the count.
    g.turn++;p.powerUsed=false;p.powerUses=0;p.heroHits=0;p.maxMana=Math.min(10,p.maxMana+1);
    p.locked=Math.min(p.maxMana,p.nextLock);p.nextLock=0;p.mana=p.maxMana-p.locked;
    p.board.forEach(u=>{u.ready=u.key!=='firelord';u.fresh=false;});
    draw(g,p);finish(g);
  }
  function summon(g,p,key,position=p.board.length,small=false){
    if(p.board.length>=LIMIT)return null;
    const c=cards[key],bonus=key==='cthun'?p.cthunPower-c.atk:0;
    const hp=small?1:c.hp+bonus;
    const u={key,id:g.nextId++,atk:small?1:c.atk+bonus,hp,maxHp:hp,guard:!!c.guard,
      shield:!!c.shield,hidden:key==='panther',ready:!!c.swift,fresh:true};
    p.board.splice(position,0,u);
    if(totem(u))p.totems++;
    event(g,'enter',u.id,1);
    return u;
  }
  function finish(g){
    for(const p of g.players)if(p.pendingDraws){
      const count=p.pendingDraws;p.pendingDraws=0;
      note(g,p,cards.acolyte.name+' · Draw '+count,'acolyte');
      draw(g,p,count);
    }
    // Remove simultaneous losses before filling spaces with their effects.
    const lost=[];
    for(const p of g.players){
      // Keep the surviving neighbors to the right as anchors. Several minions
      // can die at once, and earlier summons may already have shifted the row.
      p.board.forEach((u,i)=>{
        if(u.hp<=0)lost.push([p,u,p.board.slice(i+1).filter(v=>v.hp>0)]);
      });
      p.board=p.board.filter(u=>u.hp>0);
    }
    for(const [p,u,right] of lost){
      const q=g.players[1-p.id];
      event(g,'exit',u.id,1);
      const death=cards[u.key].deathrattle && note(g,p,cards[u.key].name+' · Deathrattle',u.key);
      const leave=(key,n)=>{
        const next=right.find(v=>p.board.includes(v));
        const start=next?p.board.indexOf(next):p.board.length;
        for(let i=0;i<n;i++)summon(g,p,key,start+i);
      };
      switch(u.key){
        case 'cthun':p.cthunDied=true;break;
        case 'thalnos':draw(g,p);break;
        case 'lion':leave('hyena',2);break;
        case 'infested':leave('spider',2);break;
        case 'grandmother':leave('wolf',1);break;
        case 'sylvanas':{
          if(!q.board.length || p.board.length===LIMIT)break;
          const [taken]=q.board.splice(roll(g,q.board.length),1);
          taken.ready=false;taken.fresh=true;
          p.board.push(taken);
          result(g,death,taken,'stolen');
          break;
        }
      }
    }
    const [a,b]=g.players;
    if(a.hp<=0 || b.hp<=0){
      g.winner=a.hp<=0 && b.hp<=0?-1:a.hp<=0?1:0;g.phase='over';
    }
  }
  function cost(p,card){
    const key=typeof card==='string'?card:card.key;
    if(cards[key].type==='Trap' && has(p,'huntress'))return 0;
    const cut=key==='below'?p.totems:key==='arcaneGiant'?p.spells:0;
    return Math.max(0,cards[key].cost+(card.delta||0)-cut);
  }
  function power(p){
    return p.upgraded?{name:'Tank Up!',text:'Gain 4 armor.'}:{name:decks[p.k].power,text:decks[p.k].ability};
  }
  function targets(d,p,q){
    const tag=d.target;
    const valid=u=>d.type!=='Spell'||!cards[u.key].spellproof;
    const enemy=visible(q).filter(valid);
    if(tag==='minion')return [...enemy,...p.board.filter(valid)];
    if(tag==='character')return [q,...enemy,...p.board.filter(valid),p];
    if(tag==='enemy')return [q,...enemy];
    if(tag==='hurt')return enemy.filter(u=>u.hp<u.maxHp);
    if(tag==='beast')return p.board.filter(animal);
    return [];
  }
  function blocked(p,q,card){
    const key=typeof card==='string'?card:card.key;
    const d=cards[key];
    if(cost(p,card)>p.mana)return 'You need more mana.';
    if((d.type==='Unit'||d.requiresSpace) && p.board.length>=LIMIT)return 'Your row is full. You can have seven minions.';
    if(d.type==='Trap' && p.traps.includes(key))return 'That Secret is already active.';
    if(key==='brawl' && p.board.length+q.board.length<2)return 'Brawl needs at least two minions.';
    if(d.target && !d.optional && !targets(d,p,q).length){
      if(d.target==='hurt')return 'Damage a targetable enemy minion first.';
      return d.target==='minion'?'You need a targetable minion.':'You need a targetable enemy minion.';
    }
    return '';
  }
  function heroAttack(p){
    return gearAttack(p)+p.tempAttack;
  }
  function heroBlocked(p,q){
    if(!heroAttack(p))return 'Equip a weapon or gain attack first.';
    if(p.gear?.key==='bane')return visible(q).length?'':'Fool’s Bane needs an enemy minion.';
    if(p.heroHits)return 'Your hero already attacked this turn.';
    return '';
  }
  function attackTargets(q){
    const enemies=visible(q),guards=enemies.filter(u=>u.guard);
    return guards.length?guards:[q,...enemies];
  }
  function legal(g){
    if(g.phase!=='play')return [];
    const p=g.players[g.active],q=g.players[1-g.active],moves=[];
    if(g.offers.length)return g.offers[0].cards.map(c=>({type:'take',id:c.id}));
    function aim(action,choices){
      if(choices.length)for(const t of choices)moves.push({...action,target:t.id});
      else moves.push(action);
    }
    for(const c of p.hand){
      if(blocked(p,q,c))continue;
      const d=cards[c.key],play={type:'play',id:c.id};
      if(d.choices && !has(p,'fandral')){
        for(const mode of Object.keys(d.choices)){
          if(mode==='saplings' && p.board.length===LIMIT)continue;
          aim({...play,mode},mode==='saplings'?[]:targets(d,p,q));
        }
      }else aim(play,targets(d,p,q));
    }
    const available=p.heroClass!=='shaman'||(p.board.length<LIMIT&&basic.some(k=>!has(p,k)));
    if(!p.powerUsed&&p.mana>=2&&available)moves.push({type:'power'});
    const defenders=attackTargets(q);
    if(!heroBlocked(p,q)){
      for(const t of defenders)if(t!==q || p.gear?.key!=='bane')
        moves.push({type:'hit',id:p.id,target:t.id});
    }
    for(const u of p.board)if(u.ready && attack(p,u)>0)aim({type:'hit',id:u.id},defenders);
    moves.push({type:'end'});return moves;
  }
  function reveal(g,p,key){
    const i=p.traps.indexOf(key);
    if(i===-1)return false;
    p.traps.splice(i,1);
    if(p.gear?.key==='bow')p.gear.uses++;
    event(g,'trap',p.id,key);
    return note(g,p,'Revealed '+cards[key].name+'.',key);
  }
  function buff(row,atk,hp){
    for(const u of row){u.atk+=atk;u.maxHp+=hp;u.hp+=hp;}
  }
  function lock(p,n){
    p.nextLock+=n;
    for(const u of p.board)if(u.key==='trogg')u.atk+=n;
  }
  function grow(p,n,ready=false){
    const gain=Math.min(10-p.maxMana,n);
    p.maxMana+=gain;
    if(ready)p.mana=Math.min(10,p.mana+gain);
  }
  function offer(g,key,cards){
    if(cards.length)g.offers.push({key,cards});
  }
  function discover(g,options){
    // Historical Discover weights each class card four times as heavily as a neutral.
    // Remove every copy of a pick so all three choices are distinct.
    let tickets=options.flatMap(c=>Array(c.deck==='neutral'?1:4).fill(c.key));
    const choices=[];
    while(tickets.length && choices.length<3){
      const key=pick(g,tickets);
      choices.push({key,id:g.nextId++});
      tickets=tickets.filter(k=>k!==key);
    }
    return choices;
  }
  function shuffleIn(g,p,key){
    const position=roll(g,p.deck.length+1);
    p.deck.splice(position,0,{key,id:g.nextId++});
  }
  function empower(p,row){
    p.cthunPower+=2;
    buff(p.board.filter(u=>u.key==='cthun'),2,2);
    row.cthunPower=p.cthunPower;
  }
  // Resolve each point individually so a shield stops one and a dead minion
  // cannot soak up the rest. Combine repeated hits only for the history view.
  function volley(g,row,p,q,body){
    const hits=attack(p,body);
    for(let n=0;n<hits && q.hp>0;n++){
      damage(g,row,pick(g,[q,...q.board.filter(v=>v.hp>0)]),1);
    }
    const combined=[];
    for(const r of row.results){
      const old=r.type==='damage'&&combined.find(v=>v.id===r.id&&v.type==='damage');
      if(!old)combined.push(r);
      else{old.amount+=r.amount;old.absorbed+=r.absorbed;old.hp=r.hp;}
    }
    row.results=combined;
  }
  function resolve(g,p,q,key,t,body,mode,row){
    const all=[...p.board,...q.board],bonus=cards[key].type==='Spell'?magic(p):0;
    const hit=(v,n)=>damage(g,row,v,n+bonus);
    // Minions summon beside themselves. Spells and powers add to the right.
    const start=body?p.board.indexOf(body)+1:p.board.length;
    const spawn=(k,n=1)=>{for(let i=0;i<n;i++)summon(g,p,k,start+i);};
    const openPortal=()=>{
      // Resolve armor or damage even if the summon cannot fit. No roll on a full row.
      if(p.board.length>=LIMIT){row.msg+=' · Row full, no summon';return;}
      const minion=pick(g,pools.portals[cards[key].portalCost]);
      // A Portal never accepts a drop position. Summon at the current right edge.
      if(summon(g,p,minion.key))row.msg+=' → '+minion.name;
    };
    const both=has(p,'fandral'),use=option=>both || mode===option;
    switch(key){
      case 'coin':case 'innervate':p.mana=Math.min(10,p.mana+(key==='coin'?1:2));break;
      case 'excess':draw(g,p);break;
      case 'strikeSpell':hit(t,2);if(t.hp>0)draw(g,p);break;
      case 'ichor':hit(t,1);if(t.hp>0)spawn('ichorSlime');break;
      case 'harrison':
        if(q.gear){
          const {key,uses}=q.gear;q.gear=null;
          row.msg+=' · Broke '+cards[key].name+' · Draw '+uses;
          draw(g,p,uses);
        }
        break;
      case 'elise':shuffleIn(g,p,'map');break;
      case 'map':shuffleIn(g,p,'monkey');draw(g,p);break;
      case 'monkey':{
        const replace=()=>({key:pick(g,pools.legendary).key,id:g.nextId++});
        p.hand=p.hand.map(replace);p.deck=p.deck.map(replace);
        break;
      }
      case 'archer':damage(g,row,t,1);break;
      case 'mukla':
        for(let i=0;i<2;i++)addToHand(g,q,{key:'bananas',id:g.nextId++});
        break;
      case 'bananas':buff([t],1,1);result(g,row,t,'buff',1);break;
      case 'beckoner':case 'chosen':empower(p,row);break;
      case 'disciple':damage(g,row,t,2);empower(p,row);break;
      case 'shieldbearer':if(p.cthunPower>=10)armor(g,row,p,10);break;
      case 'twins':if(p.cthunPower>=10)spawn('twin');break;
      case 'cthun':volley(g,row,p,q,body);break;
      case 'doomcaller':
        empower(p,row);
        if(p.cthunDied){shuffleIn(g,p,'cthun');row.msg+=' · Shuffled C’Thun back';}
        break;
      case 'slam':hit(t,p.armor);break;
      case 'execute':destroy(g,row,t);break;
      case 'bash':hit(t,3);armor(g,row,p,3);break;
      case 'block':armor(g,row,p,5);draw(g,p);break;
      case 'brawl':{
        if(all.length>1){
          const winner=pick(g,all);
          for(const u of all)if(u!==winner)destroy(g,row,u);
          result(g,row,winner,'survived');
        }
        break;
      }
      case 'ghoul':
        for(const other of all)if(other!==body)damage(g,row,other,1);
        break;
      case 'revenge':all.forEach(u=>hit(u,p.hp<=12?3:1));break;
      case 'oracle':draw(g,p,2);draw(g,q,2);break;
      case 'ironforge':armor(g,row,p,4);openPortal();break;
      case 'justicar':
        if(p.heroClass==='warrior' && (!p.upgraded || p.powerUsed)){
          if(p.powerUsed)row.msg+=' · Tank Up! refreshed';
          p.upgraded=true;
          p.powerUsed=false;
          event(g,'upgrade',p.id,4);
        }
        break;
      case 'bolt':hit(t,3);lock(p,1);break;
      case 'golem':lock(p,1);break;
      case 'wolves':spawn('wolfToken',2);lock(p,2);break;
      case 'storm':q.board.forEach(v=>hit(v,2+roll(g,2)));lock(p,2);break;
      case 'maelstrom':q.board.forEach(v=>hit(v,1));openPortal();break;
      case 'hex':Object.assign(t,{key:'frog',atk:0,hp:1,maxHp:1,guard:true,shield:false,hidden:false,ready:false});break;
      case 'azure':draw(g,p);break;
      case 'moonfire':hit(t,1);break;
      case 'roots':
        if(use('damage'))hit(t,2);
        if(use('saplings'))spawn('sapling',2);
        break;
      case 'wrath':
        // In 2016 the combined spell was a single hit. Apply Spell Damage once.
        hit(t,both?4:mode==='damage'?3:1);
        if(use('cycle'))draw(g,p);
        break;
      case 'swipe':[q,...q.board].forEach(v=>hit(v,t===v?4:1));break;
      case 'growth':if(p.maxMana===10)addToHand(g,p,{key:'excess',id:g.nextId++});else grow(p,1);break;
      case 'rage':
        if(use('attack'))p.tempAttack+=4;
        if(use('armor'))armor(g,row,p,8);
        break;
      case 'ancient':
        if(use('attack'))buff([body],5,0);
        if(use('guard')){buff([body],0,5);body.guard=true;}
        break;
      case 'mire':
        if(use('grow'))grow(p,1);
        if(use('slime'))spawn('slime');
        break;
      case 'nourish':
        if(use('grow'))grow(p,2,true);
        if(use('draw'))draw(g,p,3);
        break;
      case 'idol':
        for(const type of ['minion','spell'])if(use(type))offer(g,key,discover(g,pools.idol[type]));
        break;
      case 'tracking':{
        const top=p.deck.splice(0,3);
        if(top.length)offer(g,key,top);
        else draw(g,p);
        break;
      }
      case 'barnes':{
        const options=p.deck.filter(c=>cards[c.key].type==='Unit');
        if(options.length)summon(g,p,pick(g,options).key,start,true);
        break;
      }
      case 'kill':hit(t,p.board.some(animal)?5:3);break;
      case 'companion':spawn(pick(g,['misha','huffer','leokk']));break;
      case 'houndmaster':if(t){buff([t],2,2);t.guard=true;}break;
      case 'quick':hit(t,3);if(!p.hand.length)draw(g,p);break;
    }
  }
  function gearAttack(p){
    return p.gear?p.gear.atk+(p.gear.key==='claws'&&magic(p)>0?2:0):0;
  }
  function endTurn(g,p,q){
    // Ending the turn never forces an attack or spends durability.
    p.tempAttack=0;
    for(const u of [...p.board]){
      if(g.phase!=='play')return;
      if(!p.board.includes(u))continue;
      switch(u.key){
        case 'emperor':p.hand.forEach(c=>{if(cost(p,c)>0)c.delta=(c.delta||0)-1;});break;
        case 'tide':draw(g,p);break;
        case 'heal':{
          const hurt=p.board.filter(v=>v.hp<v.maxHp);
          if(!hurt.length)break;
          const row=note(g,p,cards[u.key].name+' · End of turn',u.key);
          for(const v of hurt){v.hp++;result(g,row,v,'heal',1);}
          break;
        }
        case 'geddon':{
          const row=note(g,p,cards[u.key].name+' · End of turn',u.key);
          for(const t of [p,q,...p.board,...q.board])if(t!==u)damage(g,row,t,2);
          break;
        }
        case 'firelord':{
          const row=note(g,p,cards[u.key].name+' · End of turn',u.key);
          damage(g,row,pick(g,[q,...q.board]),8);
          break;
        }
      }
      finish(g);
    }
    if(g.phase==='play'){g.active=1-g.active;start(g);}
  }
  function strike(g,p,q,a,t){
    const hero=a.id===p.id;
    const attacker=hero?p:p.board.find(v=>v.id===a.id);
    const key=hero?p.gear?.key:attacker.key;
    const source=hero?'Hero'+(key?' ('+cards[key].name+')':''):cards[key].name;
    const target=t===q?decks[q.k].name:cards[t.key].name;
    if(!hero){attacker.ready=false;attacker.hidden=false;}
    // Secrets respond in play order. A hero is never a Freezing Trap target.
    for(const trap of [...q.traps]){
      if(trap==='freezing' && !hero){
        const attempt=note(g,p,source+' tried to attack '+target,key);
        attempt.cancelled=true;
        const trapRow=reveal(g,q,trap);
        result(g,trapRow,attacker,p.hand.length<10?'returned':'discarded');
        p.board.splice(p.board.indexOf(attacker),1);
        addToHand(g,p,{key:attacker.key,id:g.nextId++,delta:2});return;
      }
      if(trap==='snake' && t!==q && q.board.length<LIMIT && reveal(g,q,trap))
        for(let i=0;i<3;i++)summon(g,q,'snakeToken');
    }
    const row=note(g,p,source+' attacked '+target,key);
    row.attackerId=attacker.id;row.source=source;
    const counter=t===q?0:attack(q,t);
    damage(g,row,t,hero?heroAttack(p):attack(p,attacker));
    if(counter || !hero)damage(g,row,attacker,counter);
    if(hero){
      p.heroHits++;
      if(!p.gear)return;
      if(key==='gorehowl' && t!==q)p.gear.atk=Math.max(0,p.gear.atk-1);
      else p.gear.uses--;
      if(p.gear.uses<=0)p.gear=null;
    }
  }
  function play(g,p,q,a,t){
    const [instance]=p.hand.splice(p.hand.findIndex(c=>c.id===a.id),1);
    const {key}=instance,d=cards[key];
    p.mana-=cost(p,instance);
    const spell=d.type==='Spell'||d.type==='Trap';
    const msg=t?' → '+(t===q||t===p?decks[t.k].name:cards[t.key].name):'';
    if(d.type==='Trap'){
      p.traps.push(key);
      note(g,p,'Played a Secret.',null,true);
      buff([...p.board,...q.board].filter(u=>u.key==='keeper'),1,1);
    }else{
      const times=d.battlecry && has(p,'brann')?2:1;
      const count=p.board.length+q.board.length;
      const effect=key==='ghoul'?(count?': 1 damage to '+count+' other minion'+(count===1?'':'s'):': No other minions'):'';
      const action=d.battlecry?' · Battlecry'+(times===2?' ×2':'')+effect:a.mode?' · '+d.choices[a.mode]:'';
      const row=note(g,p,d.name+action+msg,key);
      if(d.type==='Weapon'){
        p.gear={key,uses:d.hp,atk:d.atk};
      }else{
        const body=d.type==='Unit'?summon(g,p,key,a.position):null;
        const cry=d.battlecry?{type:'battlecry',id:body.id,key,n:times,count,position:p.board.indexOf(body)}:null;
        if(cry)g.events.push(cry);
        for(let i=0;i<times;i++)resolve(g,p,q,key,t,body,a.mode,row);
        if(cry)cry.results=row.results;
        if(row.cthunPower)row.msg+=' · C’Thun '+row.cthunPower+'/'+row.cthunPower;
        finish(g);
        if(g.phase==='play' && body && body.hp>0){
          const trap=reveal(g,q,'snipe');
          if(trap)damage(g,trap,body,4);
        }
      }
    }
    if(spell&&g.phase==='play'){
      p.spells++;
      draw(g,p,p.board.filter(u=>u.key==='auctioneer'&&u.hp>0).length);
      if(q.board.length<LIMIT && reveal(g,q,'cat'))summon(g,q,'panther');
    }
  }
  function apply(g,a){
    const p=g.players[g.active],q=g.players[1-g.active];
    const t=[q,...q.board,...p.board,p].find(v=>v.id===a.target);
    g.events=[];
    if(a.type==='take'){
      const offer=g.offers.shift();
      addToHand(g,p,offer.cards.find(c=>c.id===a.id));
      return;
    }
    if(a.type==='end')return endTurn(g,p,q);
    if(a.type==='power'){
      p.mana-=2;p.powerUsed=true;p.powerUses++;
      const row=note(g,p,power(p).name);
      switch(p.heroClass){
        case 'warrior':armor(g,row,p,p.upgraded?4:2);break;
        case 'shaman':
          summon(g,p,pick(g,basic.filter(k=>!has(p,k))));
          buff(p.board.filter(totem),2*p.board.filter(u=>u.key==='valiant').length,0);
          break;
        case 'druid':p.tempAttack++;armor(g,row,p,1);break;
        case 'hunter':damage(g,row,q,2);break;
      }
    }else if(a.type==='hit')strike(g,p,q,a,t);
    else play(g,p,q,a,t);
    finish(g);
  }
  // A played minion can go in any gap. Omission means the rightmost gap.
  function positions(g,action){
    const p=g.players[g.active];
    if(action.type!=='play' || p.board.length>=LIMIT)return [];
    const card=p.hand.find(c=>c.id===action.id);
    if(!card || cards[card.key].type!=='Unit')return [];
    return Array.from({length:p.board.length+1},(_,i)=>i);
  }
  function act(g,a){
    if(!a || !legal(g).some(m=>m.type===a.type && m.id===a.id && m.target===a.target && m.mode===a.mode))return false;
    if(a.position!==undefined && !positions(g,a).includes(a.position))return false;
    apply(g,a);return true;
  }
  // Unknown draws are placeholders for scoring only, never actual cards in the game.
  function preview(g,a){
    const players=g.players.map(p=>{
      const hidden=()=>({key:'coin',id:-1});
      return {...p,board:p.board.map(u=>({...u})),gear:p.gear?{...p.gear}:null,
        hand:p.id===g.active?p.hand.map(c=>({...c})):p.hand.map(hidden),
        deck:p.deck.map(hidden),traps:p.id===g.active?[...p.traps]:[]};
    });
    const view={...g,seed:42,players,history:[],events:[],offers:[...g.offers]};apply(view,a);return view;
  }
  return {create,exchange,legal,act,cost,power,magic,blocked,preview,LIMIT,attack,flametongueBonus,gearAttack,heroAttack,heroBlocked,positions};
})();
