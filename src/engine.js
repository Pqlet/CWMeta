// Plain serializable state. The same validated moves drive the UI and AI.
// board is ordered from left to right. Adjacency affects auras, never targeting.
const CWRules=(()=>{
  const {classes,cards,decks,pools}=CWData;
  const LIMIT=7;
  // Patch 9.0 separated the two Choose One hits. Older clients added them
  // together before applying Spell Damage or checking Divine Shield.
  const splitFandral=CWData.season?.patch>=20457;
  const basic=['stone','fire','heal','air'];
  const has=(p,key)=>p.board.some(u=>u.key===key && u.hp>0 && !u.silenced);
  const visible=p=>p.board.filter(u=>u.hp>0&&!u.hidden);
  const magic=p=>p.board.reduce((s,u)=>s+(u.silenced||u.hp<=0?0:(cards[u.key].magic||0)+(u.magic||0)),p.otherMagic||0);
  const animal=u=>E.tribe(u)==='BEAST';
  const totem=u=>E.tribe(u)==='TOTEM';
  // Keep the aura out of the stored stats. Moving a neighbor or losing
  // a Totem changes the bonus immediately, including on the rival's turn.
  function flametongueBonus(p,u){
    const i=p.board.indexOf(u);
    if(i<0)return 0;
    const adjacent=v=>v?.key==='flameTotem' && v.hp>0 && !v.silenced?2:0;
    return adjacent(p.board[i-1])+adjacent(p.board[i+1]);
  }
  function attack(p,u){
    if(u.key==='lightspawn'&&!u.silenced)return u.hp;
    return u.atk+flametongueBonus(p,u)+E.auraAttack(p,u)+
      (u.hp<u.maxHp&&!u.silenced?cards[u.key].enrage||0:0);
  }
  function roll(g,n) {
    // Network matches use private server randomness. Local games and bot
    // previews retain the repeatable seeded sequence used by replays.
    if(g.seed===null)return Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*n);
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
      const quest=deck.findIndex(c=>cards[c.key].quest);
      if(quest>0)deck.unshift(...deck.splice(quest,1));
      g.players.push({id,k,heroClass:decks[k].heroClass,deck,grave:[],fallen:[],maxHp:30,hp:30,armor:0,
        cthunPower:cards.cthun.atk,cthunDied:false,pendingDraws:0,mana:0,maxMana:0,locked:0,nextLock:0,
        powerUsed:false,powerUses:0,upgraded:false,fatigue:0,spells:0,totems:0,board:[],traps:[],gear:null,heroHits:0,tempAttack:0,
        hand:deck.splice(0,id===g.first?3:4)});
    }
    return g;
  }
  // Keep the public result at the time of each action. Never retain a live
  // player, board or hand here. A trigger can open its own entry mid-action.
  const vitals=p=>({hp:Math.max(0,p.hp),armor:p.armor});
  // Hero identity survives replacing just the power. Older saved rooms may
  // only have the power key, which can also refer to a spell or weapon.
  const heroCard=p=>p.heroCard||(cards[p.dk]?.type==='Hero'?p.dk:null);
  const heroName=p=>cards[heroCard(p)]?.name||classes[p.heroClass].hero;
  const temporaryMana=key=>key==='coin'||CWData.seasonId==='kc'?1:2;
  function note(g,p,msg,key=null,hidden=false) {
    const row={turn:g.turn,side:p.id,msg,key,hidden,heroes:g.players.map(vitals),results:[]};
    g.history.push(row);
    return row;
  }
  function result(g,row,t,type,amount=0,absorbed=0){
    const hero=t.id<2;
    const owner=hero?t:g.players.find(p=>p.board.includes(t));
    if(hero){
      row.heroes[owner.id]=vitals(t);
      // A cast can open another log entry (e.g. Auctioneer fatigue) before the
      // original spell hits. The newest entry must reflect the completed move.
      const last=g.history.at(-1);
      if(last!==row)last.heroes[owner.id]=vitals(t);
    }
    // Preserve the original seat of duplicate minions before the row closes up.
    const slot=!hero && owner.board.some(u=>u!==t && u.key===t.key)?owner.board.indexOf(t)+1:undefined;
    row.results.push({id:t.id,side:owner.id,key:t.key,slot,hp:Math.max(0,t.hp),type,amount,absorbed});
    if(hero&&heroCard(t))row.results.at(-1).heroCard=heroCard(t);
  }
  const event=(g,type,id,n)=>g.events.push({type,id,n});
  function exchange(g,choices=[[],[]]){
    if(g.phase!=='swap') return false;
    for(const p of g.players){
      const discard=p.hand.filter(c=>choices[p.id].includes(c.id));
      p.hand=p.hand.map(c=>discard.includes(c)?p.deck.shift():c);
      if(discard.length){p.deck.push(...discard);shuffle(g,p.deck);}
      if(H?.K)for(const card of p.hand)H.K.identify(g,card);
      if(p.id!==g.first)p.hand.push({key:'coin',id:g.nextId++});
    }
    // Start-of-game effects see the original deck, including the opening hand.
    for(const p of g.players){
      const initial=[...p.deck,...p.hand];
      if(!initial.some(c=>c.key==='princeMalchezaar'))continue;
      const used=new Set(initial.map(c=>c.key));
      const pool=pools.legendary.filter(c=>!used.has(c.key)&&(pools.eligible?pools.eligible(c,p.heroClass):c.deck==='neutral'||c.deck===p.heroClass));
      for(const c of shuffle(g,pool).slice(0,5))p.deck.push({key:c.key,id:g.nextId++,createdBy:'princeMalchezaar'});
      shuffle(g,p.deck);
    }
    g.phase='play';start(g);return true;
  }
  function damage(g,row,t,amount,wave){
    if(!t)return;
    // A wave snapshots living targets before the first hit. A repeated target
    // still receives damage triggers if its first hit was lethal.
    const alive=t.hp>0 || !!wave;
    if(t.protected)return result(g,row,t,'immune');
    if(t.gear?.key==='cursedBlade')amount*=2;
    if(t.key&&g.players[g.active].shout&&g.players[g.active].board.includes(t))amount=Math.min(amount,Math.max(0,t.hp-1));
    if(amount<=0)return result(g,row,t,'damage');
    if(t.id===g.active && has(t,'violet'))return result(g,row,t,'immune');
    if(t.id<2){
      if(t.iceImmune||has(t,'malGanis'))return result(g,row,t,'immune');
      if(has(t,'animatedArmor'))amount=Math.min(1,amount);
      const guard=t.board.find(u=>u.key==='bolfRamshield'&&u.hp>0&&!u.silenced);
      if(guard)return damage(g,row,guard,amount,wave);
      // A Secret can only trigger on the other player's turn. Prevent
      // the entire lethal hit, including any armor it would have spent.
      if(alive && t.id!==g.active && amount>=t.hp+t.armor && reveal(g,t,'iceBlock')){
        t.iceImmune=true;
        return result(g,row,t,'immune');
      }
    }
    if(t.shield){
      t.shield=false;H?.X.shield(g,t);event(g,'shield',t.id,0);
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
      if(t.key==='acolyte'&&!t.silenced)g.players.find(p=>p.board.includes(t)).pendingDraws++;
      if(t.key)E.onDamage(g,row,t,amount,wave);
      H?.damaged(g,row,t,amount);
      return {target:t,amount};
    }
  }
  // A damage range or multi-target spell uses the same modifiers for all
  // its values, even if the first hit removes a source of Spell Damage.
  function spellPower(p){
    const bonus=magic(p),multiplier=2**E.count(p,'prophetVelen');
    return {bonus,multiplier,damage:(n,scale=1)=>(n+scale*bonus)*multiplier};
  }
  // The damage log also contains retaliations, triggers and costs. Hallazeal
  // only sees damage from the spell itself, after shields and prevention.
  function spellDamage(g,row,p,target,n,wave){
    const copies=wave?.[p.id].healers??E.count(p,'hallazealTheAscended');
    const dealt=damage(g,row,target,n,wave);
    if(dealt)for(let i=0;i<copies;i++)E.heal(g,row,p,p,dealt.amount);
  }
  // Determine observers and targets before the first hit of a simultaneous wave.
  // Random missiles are separate hits and re-evaluate the board each time.
  function damageAll(g,row,targets,amount,caster){
    const wave=g.players.map(p=>({smiths:E.count(p,'armorsmith'),healers:E.count(p,'hallazealTheAscended')}));
    const power=caster&&spellPower(caster);
    const living=targets.filter(t=>t.hp>0);
    for(const [i,t] of living.entries()){
      const n=typeof amount==='function'?amount(t,i):amount;
      if(caster)spellDamage(g,row,caster,t,power.damage(n),wave);
      else damage(g,row,t,n,wave);
    }
  }
  function destroy(g,row,t){
    if(t && t.hp>0){t.hp=0;result(g,row,t,'destroy');}
  }
  function armor(g,row,p,n){
    H?.K?.upgrade(p,'jasper',n);
    if(n>0)for(const v of p.board)if(v.key==='siegeEngine'&&!v.silenced&&v.hp>0)v.atk++;
    p.armor+=n;event(g,'armor',p.id,n);
    result(g,row,p,'armor',n);
  }
  function addToHand(g,p,c){
    H?.K?.identify(g,c);
    if(p.hand.length<10){p.hand.push(c);event(g,'draw',p.id,c.id);}
    else note(g,p,'Hand full. Lost '+cards[c.key].name+'.',c.key);
  }
  function draw(g,p,n=1){
    for(let i=0;i<n;i++){
      if(p.deck.length)E.drawn(g,p,p.deck.shift());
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
    p.board.forEach(u=>{u.ready=u.key!=='firelord'||!!u.silenced;u.fresh=false;u.hits=0;});
    E.start(g,p,g.players[1-p.id]);H?.start(g,p);H?.K?.start(g,p);finish(g);
    if(g.phase==='play'){draw(g,p);finish(g);}
  }
  function summon(g,p,key,position=p.board.length,{small=false,boost=0,copy,played=false,createdBy,beast,extraAttack=0,valanyr=false}={}){
    if(p.board.length>=LIMIT)return null;
    const c=cards[key],bonus=key==='cthun'?p.cthunPower-c.atk:0;
    const hp=(small?1:c.hp+bonus+(key==='cthun'?p.cthunHealth||0:0))+boost;
    const u={key,id:g.nextId++,atk:(small?1:c.atk+bonus+extraAttack)+boost,hp,maxHp:hp,guard:!!c.guard||key==='cthun'&&!!p.cthunTaunt,
      shield:!!c.shield,hidden:key==='panther'||!!c.hidden,ready:!!c.swift,fresh:true};
    if(copy)E.copyBody(u,copy,small);
    if(valanyr)u.valanyr=true;
    if(createdBy)u.createdBy=createdBy;
    p.board.splice(position,0,u);
    if(totem(u))p.totems++;
    event(g,'enter',u.id,1);
    H?.summoned(p,u,beast);H?.X.summoned(g,p,u);
    E.onSummon(g,p,u);
    if(!played)E.afterSummon(g,p,u);
    return u;
  }
  function hasDeath(u){
    return u.trees||u.steeds||u.echo||u.plants||u.inherited||u.stand||u.infest||u.reborn||u.hats||u.elixir||u.valanyr||u.talismans||
      (!u.silenced&&(cards[u.key].deathrattle||u.fate));
  }
  function trigger(g,p,u,layout=p.board.slice(),doubled=false){
    if(!doubled&&has(p,'baronRivendare')&&hasDeath(u))trigger(g,p,u,layout,true);
    if(u.silenced&&!hasDeath(u))return;
    const q=g.players[1-p.id];
    const death=hasDeath(u)&&note(g,p,cards[u.key].name+' · Deathrattle',u.key);
    // Keep replacements in the original row so a later Deathrattle to
    // their left can still find them, even when both parents died together.
    let slot=layout.indexOf(u)+1;
    const leave=(key,n,instance={createdBy:u.key})=>{
      const next=layout.slice(slot).find(v=>p.board.includes(v));
      const start=next?p.board.indexOf(next):p.board.length;
      for(let i=0;i<n;i++){
        const child=summon(g,p,key,start+i,instance);
        if(child)layout.splice(slot++,0,child);
      }
    };
    H?.death(g,p,q,u,death,leave);
    H?.K?.death(g,p,q,u,death,leave);
    if(!u.silenced)switch(u.key){
      case 'thalnos':draw(g,p);break;
      case 'lion':leave('hyena',2);break;
      case 'infested':leave('spider',2);break;
      case 'grandmother':leave('wolf',1);break;
      case 'sylvanas':{
        const options=q.board.filter(v=>v.hp>0);
        if(!options.length || p.board.length===LIMIT)break;
        const taken=pick(g,options);q.board.splice(q.board.indexOf(taken),1);
        taken.ready=false;taken.fresh=true;p.board.push(taken);
        result(g,death,taken,'stolen');
        break;
      }
      default:if(death)E.death(g,p,u,death,leave);
    }
    if(u.trees)leave('treant',u.trees,{createdBy:'soulOfTheForest'});
  }
  function flushDraws(g){
    for(const p of g.players)if(p.pendingDraws){
      const count=p.pendingDraws,clerics=p.clericDraws||0;
      p.pendingDraws=0;p.clericDraws=0;
      if(count>clerics)note(g,p,cards.acolyte.name+' · Draw '+(count-clerics),'acolyte');
      if(clerics)note(g,p,cards.northshireCleric.name+' · Draw '+clerics,'northshireCleric');
      draw(g,p,count);
    }
  }
  function finish(g,broken){
    flushDraws(g);
    // Remove simultaneous losses before filling spaces with their effects.
    const lost=[];
    for(const p of g.players){
      if(!p.board.some(u=>u.hp<=0))continue;
      const layout=p.board.slice();
      for(const u of layout)if(u.hp<=0)lost.push({p,u,layout});
      p.board=layout.filter(u=>u.hp>0);
    }
    // Last durability and lethal combat damage are simultaneous. Remove the
    // casualties first, then resolve weapon and minion triggers in play order.
    if(broken)lost.push(broken);
    if(lost.length>1)lost.sort((a,b)=>(a.u||a.gear).id-(b.u||b.gear).id);
    for(const {p,u} of lost){
      if(!u)continue;
      event(g,'exit',u.id,1);
      if(u.key==='cthun')p.cthunDied=true;
      E.fallen(g,p,u);H?.fallen(g,p,u);H?.K?.fallen(g,p,u);
    }
    for(const {p,u,layout,gear} of lost){
      if(gear)H?.broken(g,p,gear);
      else trigger(g,p,u,layout);
    }
    E.sync(g);
    // Area Deathrattles can start another simultaneous wave.
    if(g.players.some(p=>p.pendingDraws||p.board.some(u=>u.hp<=0)))return finish(g);
    const [a,b]=g.players;
    if(a.hp<=0 || b.hp<=0){
      g.winner=a.hp<=0 && b.hp<=0?-1:a.hp<=0?1:0;g.phase='over';
    }
  }
  function cost(p,card){
    const key=typeof card==='string'?card:card.key;
    if(cards[key].type==='Trap' && has(p,'huntress'))return 0;
    const cut=key==='below'?p.totems:key==='arcaneGiant'?p.spells:key==='solemnVigil'?(p.losses||0):0;
    if(key==='arcaneTyrant'&&p.bigSpell)return 0;
    const lions=key==='crystalLion'?E.count(p,'recruit'):0;
    return E.price(p,cards[key],card,(card.fixedCost??cards[key].cost)+(card.delta||0)-cut-lions);
  }
  function power(p){
    return H?.power(p)||E.powerInfo(p);
  }
  function targets(d,p,q,mode){
    const tag=E.allowed(d,p,q,mode);
    const valid=u=>{
      if(u.hp<=0||u.asleep)return false;
      if(u.id<2&&['Spell','Power'].includes(d.type)&&has(u,'koboldMonk'))return false;
      if(u.id<2||!['Spell','Power'].includes(d.type))return true;
      if(u.key==='shimmeringCourser'&&!u.silenced&&q.board.includes(u))return false;
      if(!u.silenced&&(cards[u.key].spellproof||u.spellproof))return false;
      const line=p.board.includes(u)?p.board:q.board,i=line.indexOf(u);
      return ![line[i-1],line[i+1]].some(v=>v?.key==='weeSpellstopper'&&!v.silenced);
    };
    const enemy=visible(q).filter(valid);
    if(tag==='minion')return [...enemy,...p.board.filter(valid)];
    if(tag==='character'||tag==='enemy'){
      const foes=q.iceImmune||q.veiled?enemy:[q,...enemy];
      return (tag==='enemy'?foes:[...foes,...p.board.filter(valid),p]).filter(valid);
    }
    if(tag==='hurt')return enemy.filter(u=>u.hp<u.maxHp);
    if(tag==='beast')return p.board.filter(u=>animal(u)&&valid(u));
    return E.specializedTargets(tag,p,q,enemy).filter(u=>u===q?!q.iceImmune&&!q.veiled:valid(u));
  }
  function blocked(p,q,card){
    const key=typeof card==='string'?card:card.key;
    const d=cards[key];
    if(!d||d.retired)return 'This card is unavailable in this era.';
    if(key==='shadowReflection')return 'Play another card first.';
    if(d.enemyCount&&q.board.length<d.enemyCount)return 'You need two enemy minions.';
    if(d.requiresWeapon&&!p.gear)return 'Equip a weapon first.';
    if(p.bloodSpell&&(d.type==='Spell'||d.type==='Trap')||p.bloodFish&&d.race==='MURLOC'){
      if(cost(p,card)>=p.hp+p.armor)return 'You need more health.';
    }else if(cost(p,card)>p.mana)return 'You need more mana.';
    if((d.type==='Unit'||d.requiresSpace) && p.board.length>=LIMIT)return 'Your row is full. You can have seven minions.';
    if(d.quest&&p.quest)return 'You already have an active Quest.';
    if(d.needsMinions&&!q.board.length&&(key!=='volcano'||!p.board.length))return 'No valid minions.';
    if(['bladeFlurry','deadlyPoison'].includes(key)&&!p.gear)return 'Equip a weapon first.';
    if(key==='potionOfMadness'&&p.board.length>=LIMIT)return 'Your row is full.';
    if(d.type==='Trap' && p.traps.includes(key))return 'That Secret is already active.';
    if(d.type==='Trap' && p.traps.length>=5)return 'You already have five Secrets.';
    if(key==='unleash'&&!q.board.length)return 'Your opponent has no minions.';
    if(key==='brawl' && p.board.length+q.board.length<2)return 'Brawl needs at least two minions.';
    if(d.target && key!=='starfall' && key!=='darkWispers' && !d.optional && !targets(d,p,q).length){
      if(d.target==='hurt')return 'Damage a targetable enemy minion first.';
      return d.target==='minion'?'You need a targetable minion.':'You need a targetable enemy minion.';
    }
    return '';
  }
  function heroAttack(p){
    return gearAttack(p)+p.tempAttack;
  }
  function heroBlocked(p,q){
    if(p.frozen)return 'Your hero is frozen.';
    if(!heroAttack(p))return 'Equip a weapon or gain attack first.';
    if(p.gear?.key==='bane')return visible(q).length?'':'Fool’s Bane needs an enemy minion.';
    if(p.gear?.key==='bladedGauntlet'&&!visible(q).length)return 'You need an enemy minion.';
    if(p.heroHits>=(p.gear?.key==='doomhammer'?2:1))return 'Your hero already attacked this turn.';
    return '';
  }
  function attackTargets(q){
    const enemies=visible(q),guards=enemies.filter(u=>u.guard);
    return guards.length?guards:q.iceImmune||q.veiled?enemies:[q,...enemies];
  }
  const turnLimit=g=>g.phase==='play' && g.players.some(p=>has(p,'nozdormu'))?15:0;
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
      const d=H?.K?koboldFace(cards[c.key],c):cards[c.key],play={type:'play',id:c.id};
      if(d.choices && (d.key==='fatespinner'||!has(p,'fandral'))){
        for(const mode of Object.keys(d.choices)){
          if(['saplings','panther','wisps'].includes(mode)&&p.board.length>=LIMIT)continue;
          const choices=mode==='saplings'?[]:targets(d,p,q,mode);
          if(!choices.length&&d.target&&!d.optional&&E.allowed(d,p,q,mode)!=='none'&&mode!=='saplings')continue;
          aim({...play,mode},choices);
        }
      }else aim(play,targets(d,p,q));
    }
    const available=p.dk||E.powerKind(p)!=='shaman'||p.upgraded||basic.some(k=>!p.board.some(u=>u.key===k));
    if(E.powerReady(p)&&available){
      const ability=power(p),options=targets({...ability,type:'Power'},p,q);
      if(!ability.target||options.length)aim({type:'power'},options);
    }
    const defenders=attackTargets(q);
    if(!heroBlocked(p,q)){
      for(const t of defenders)if(t!==q || !['bane','bladedGauntlet'].includes(p.gear?.key))
        moves.push({type:'hit',id:p.id,target:t.id});
    }
    for(const u of p.board)if(E.canSwing(p,u)&&attack(p,u)>0){
      const options=u.noFace||u.key==='icehowl'&&!u.silenced?defenders.filter(v=>v!==q):defenders;
      if(options.length)aim({type:'hit',id:u.id},options);
    }
    moves.push({type:'end'});return moves;
  }
  // Secrets keep their source private until the secret itself is revealed.
  function setTrap(p,key,createdBy){
    p.traps.push(key);
    if(createdBy)p.trapOrigins={...p.trapOrigins,[key]:createdBy};
  }
  function reveal(g,p,key){
    const i=p.traps.indexOf(key);
    if(i===-1)return false;
    p.traps.splice(i,1);
    if(p.gear?.key==='bow')p.gear.uses++;
    if(CWData.seasonId==='classic'&&g.players[1-p.id].gear?.key==='bow')g.players[1-p.id].gear.uses++;
    event(g,'trap',p.id,key);
    const row=note(g,p,'Revealed '+cards[key].name+'.',key);
    if(p.trapOrigins?.[key]){
      row.createdBy=p.trapOrigins[key];
      p.trapOrigins={...p.trapOrigins};
      delete p.trapOrigins[key];
    }
    return row;
  }
  function buff(row,atk,hp){
    for(const u of row){u.atk+=atk;u.maxHp+=hp;u.hp+=hp;}
  }
  function lock(p,n){
    H?.K?.upgrade(p,'sapphire',n);
    p.nextLock+=n;
    if(CWData.season)p.overloaded=(p.overloaded||0)+n;
    for(const u of p.board)if(u.key==='trogg'&&!u.silenced)u.atk+=n;
  }
  function grow(p,n,ready=false){
    p.maxMana=Math.min(10,p.maxMana+n);
    // Nourish also refills spent crystals when permanent mana is capped.
    if(ready)p.mana=Math.min(10,p.mana+n);
  }
  function offer(g,key,cards){
    // Tracking exposes actual deck instances. Discover produces new cards.
    if(key!=='tracking' && key!=='hpShaman'){
      for(const c of cards)if(!c.power)c.createdBy=key;
    }
    if(cards.length)g.offers.push({key,cards});
  }
  function discover(g,options,uniform=false){
    // Historical Discover weights each class card four times as heavily as a neutral.
    // Remove every copy of a pick so all three choices are distinct.
    const distinct=[...new Map(options.map(c=>[c.key,c])).values()];
    let tickets=distinct.flatMap(c=>Array(uniform?1:pools.weight?pools.weight(c):c.deck==='neutral'?1:4).fill(c.key));
    const choices=[];
    while(tickets.length && choices.length<3){
      const key=pick(g,tickets);
      choices.push({key,id:g.nextId++});
      tickets=tickets.filter(k=>k!==key);
    }
    return choices;
  }
  function shuffleIn(g,p,key,createdBy){
    const position=roll(g,p.deck.length+1);
    p.deck.splice(position,0,{key,id:g.nextId++,createdBy});
  }
  function empower(p,row,n=2){
    p.cthunPower+=n;
    buff(p.board.filter(u=>u.key==='cthun'&&!u.silenced),n,n);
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
  function resolve(g,p,q,key,t,body,mode,row,onCast,instance){
    if(H?.K&&cards[key].kobold)return H.K.cast(g,p,q,key,t,body,row,instance);
    if(cards[key].period)return H.cast(g,p,q,key,t,body,mode,row);
    const all=[...p.board,...q.board],modifiers=cards[key].type==='Spell'?spellPower(p):null;
    const hit=(v,n)=>spellDamage(g,row,p,v,modifiers.damage(n));
    // Minions summon beside themselves. Spells and powers add to the right.
    const start=body?p.board.indexOf(body)+1:p.board.length;
    const spawn=(k,n=1)=>{for(let i=0;i<n;i++)summon(g,p,k,start+i,{createdBy:key});};
    const openPortal=()=>{
      // Resolve armor or damage even if the summon cannot fit. No roll on a full row.
      if(p.board.length>=LIMIT){row.msg+=' · Row full, no summon';return;}
      const minion=pick(g,pools.portals[cards[key].portalCost]);
      // A Portal never accepts a drop position. Summon at the current right edge.
      if(summon(g,p,minion.key,p.board.length,{createdBy:key}))row.msg+=' → '+minion.name;
    };
    const both=has(p,'fandral'),use=option=>both || mode===option;
    switch(key){
      case 'coin':case 'innervate':p.mana=Math.min(10,p.mana+temporaryMana(key));break;
      case 'excess':draw(g,p);break;
      case 'arcaneIntellect':draw(g,p,2);break;
      case 'forgottenTorch':hit(t,3);shuffleIn(g,p,'roaringTorch',key);break;
      case 'roaringTorch':hit(t,6);break;
      case 'iceLance':if(t.frozen)hit(t,4);else t.frozen=true;break;
      case 'frostNova':case 'blizzard':{
        const enemies=q.board.slice();
        if(key==='blizzard')damageAll(g,row,enemies,2,p);
        for(const v of enemies)if(v.hp>0)v.frozen=true;
        break;
      }
      case 'flamestrike':damageAll(g,row,q.board,4,p);break;
      case 'strikeSpell':hit(t,2);if(t.hp>0)draw(g,p);break;
      case 'ichor':hit(t,1);if(t.hp>0)spawn('ichorSlime');break;
      case 'harrison':
        if(q.gear){
          const {key,uses}=q.gear;breakWeapon(g,q);
          row.msg+=' · Broke '+cards[key].name+' · Draw '+uses;
          draw(g,p,uses);
        }
        break;
      case 'elise':shuffleIn(g,p,'map',key);break;
      case 'map':shuffleIn(g,p,'monkey',key);draw(g,p);break;
      case 'monkey':{
        const replace=()=>({key:pick(g,pools.legendary).key,id:g.nextId++,createdBy:key});
        p.hand=p.hand.map(replace);p.deck=p.deck.map(replace);
        break;
      }
      case 'archer':damage(g,row,t,1);break;
      case 'mukla':
        for(let i=0;i<2;i++)addToHand(g,q,{key:'bananas',id:g.nextId++,createdBy:key});
        break;
      case 'bananas':buff([t],1,1);result(g,row,t,'buff',1);break;
      case 'beckoner':case 'chosen':empower(p,row);break;
      case 'disciple':damage(g,row,t,2);empower(p,row);break;
      case 'shieldbearer':if(p.cthunPower>=10)armor(g,row,p,10);break;
      case 'twins':if(p.cthunPower>=10)spawn('twin');break;
      case 'cthun':volley(g,row,p,q,body);break;
      case 'doomcaller':
        empower(p,row);
        if(p.cthunDied){shuffleIn(g,p,'cthun',key);row.msg+=' · Shuffled C’Thun back';}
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
        damageAll(g,row,all.filter(other=>other!==body),1);
        break;
      case 'revenge':damageAll(g,row,all,p.hp<=12?3:1,p);break;
      case 'oracle':draw(g,p,2);draw(g,q,2);break;
      case 'ironforge':armor(g,row,p,4);openPortal();break;
      case 'silvermoonPortal':buff([t],2,2);result(g,row,t,'buff',2);openPortal();break;
      case 'firelandsPortal':hit(t,5);openPortal();break;
      case 'moongladePortal':E.heal(g,row,p,t,6*modifiers.multiplier);openPortal();break;
      case 'justicar':
        if(E.canUpgrade(p) && (!p.upgraded || p.powerUsed)){
          p.upgraded=true;
          if(p.powerUsed)row.msg+=' · '+power(p).name+' refreshed';
          p.powerUsed=false;p.powerChain=0;
          event(g,'upgrade',p.id,E.powerKind(p)==='warrior'?4:1);
        }
        break;
      case 'bolt':hit(t,3);lock(p,1);break;
      case 'golem':lock(p,1);break;
      case 'wolves':spawn('wolfToken',2);lock(p,2);break;
      case 'storm':damageAll(g,row,q.board,()=>2+roll(g,2),p);lock(p,2);break;
      case 'maelstrom':damageAll(g,row,q.board,1,p);openPortal();break;
      case 'hex':E.transform(g,t,'frog',key);break;
      case 'azure':draw(g,p);break;
      case 'moonfire':hit(t,1);break;
      case 'roots':
        if(use('damage'))hit(t,2);
        if(use('saplings'))spawn('sapling',2);
        break;
      case 'wrath':
        if(both&&splitFandral)damageAll(g,row,[t,t],(_,i)=>i?1:3,p);
        else hit(t,both?4:mode==='damage'?3:1);
        if(use('cycle'))draw(g,p);
        break;
      case 'starfall':
        if(both&&t){
          // Before 9.0 even a friendly main target took the combined seven.
          const others=splitFandral?q.board:q.board.filter(v=>v!==t);
          damageAll(g,row,[t,...others],(_,i)=>i?2:splitFandral?5:7,p);
        }else if(mode==='damage')hit(t,5);
        else damageAll(g,row,q.board,2,p);
        break;
      case 'swipe':damageAll(g,row,[q,...q.board],v=>t===v?4:1,p);break;
      case 'growth':if(p.maxMana===10)addToHand(g,p,{key:'excess',id:g.nextId++,createdBy:key});else grow(p,1);break;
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
        for(const type of ['minion','spell'])if(use(type))offer(g,key,discover(g,E.idolOptions(p,type)));
        break;
      case 'tracking':{
        const top=p.deck.splice(0,3);
        if(top.length)offer(g,key,top);
        else draw(g,p);
        break;
      }
      case 'barnes':{
        const options=p.deck.filter(c=>cards[c.key].type==='Unit');
        if(options.length)summon(g,p,pick(g,options).key,start,{small:true,createdBy:key});
        break;
      }
      case 'kill':hit(t,p.board.some(animal)?5:3);break;
      case 'companion':spawn(pick(g,['misha','huffer','leokk']));break;
      case 'houndmaster':if(t){buff([t],2,2);t.guard=true;}break;
      case 'quick':hit(t,3);flushDraws(g);if(!p.hand.length)draw(g,p);break;
      default:E.cast(g,p,q,key,t,body,mode,row,both,modifiers,onCast);
    }
  }
  function gearAttack(p){
    const smiths=p.board.filter(v=>v.key==='spitefulSmith'&&!v.silenced&&v.hp<v.maxHp).length;
    const wrench=p.gear?.key==='cogmastersWrench'&&E.countRace(p,'MECHANICAL')?2:0;
    return p.gear?p.gear.atk+wrench+(p.gear.key==='bladedGauntlet'?p.armor:0)+(p.gear.key==='claws'&&magic(p)>0?2:0)+smiths*2:0;
  }
  function endTurn(g,p,q){
    // Ending the turn never forces an attack or spends durability.
    p.tempAttack=0;
    const endTriggers=has(p,'drakkariEnchanter')?2:1;
    for(const u of [...p.board])for(let i=0;i<endTriggers;i++){
      if(g.phase!=='play')return;
      if(!p.board.includes(u)||u.silenced)continue;
      switch(u.key){
        case 'emperor':p.hand.forEach(c=>{if(cost(p,c)>0)c.delta=(c.delta||0)-1;});break;
        case 'tide':draw(g,p);break;
        case 'heal':{
          const hurt=p.board.filter(v=>v.hp<v.maxHp);
          if(!hurt.length)break;
          const row=note(g,p,cards[u.key].name+' · End of turn',u.key);
          for(const v of hurt)E.heal(g,row,p,v,1);
          break;
        }
        case 'geddon':{
          const row=note(g,p,cards[u.key].name+' · End of turn',u.key);
          damageAll(g,row,[p,q,...p.board,...q.board].filter(t=>t!==u),2);
          if(p.icy&&E.tribe(u)==='ELEMENTAL')E.heal(g,row,p,p,row.results.filter(r=>r.type==='damage').length*2);
          break;
        }
        case 'firelord':{
          const row=note(g,p,cards[u.key].name+' · End of turn',u.key);
          damage(g,row,pick(g,[q,...q.board]),8);
          break;
        }
        default:E.end(g,p,q,u);H?.end(g,p,q,u);
      }
      finish(g);
    }
    H?.K?.expire(g,p,q);H?.expire(g,p,q);E.expire(g,p,q);finish(g);
    if(q.iceImmune)delete q.iceImmune;
    if(g.phase==='play'){if(p.extraTurn)p.extraTurn--;else g.active=1-g.active;start(g);}
  }
  function strike(g,p,q,a,t){
    const hero=a.id===p.id;
    const attacker=hero?p:p.board.find(v=>v.id===a.id);
    const key=hero?p.gear?.key:attacker.key;
    const source=hero?'Hero'+(key?' ('+cards[key].name+')':''):cards[key].name;
    const ogre=hero?key==='ogreWarmaul':(!attacker.silenced&&['ogreNinja','ogreBrute','dunemaulShaman','mogorsChampion'].includes(key))||g.players.some(v=>has(v,'mogorTheOgre'));
    if(ogre&&roll(g,2)){
      const others=[q,...visible(q)].filter(v=>v!==t&&!v.iceImmune);
      if(others.length)t=pick(g,others);
    }
    if(H)t=H.beforeAttack(g,p,q,attacker,t);
    if(!t||g.phase!=='play')return;
    const target=t.key?cards[t.key].name:heroName(t);
    if(!hero){attacker.ready=false;attacker.hidden=false;attacker.hits=(attacker.hits||0)+1;}
    // Resolve the attacking hero's trigger before combat damage.
    if(hero&&key==='truesilver')E.heal(g,note(g,p,cards[key].name,key),p,p,2);
    // Secrets respond in play order. A hero is never a Freezing Trap target.
    for(const trap of [...q.traps]){
      if(trap==='iceBarrier' && t===q)armor(g,reveal(g,q,trap),q,8);
      if(trap==='explosiveTrap' && t===q){
        const blast=reveal(g,q,trap);
        damageAll(g,blast,[p,...p.board],2,q);
        finish(g);
        if(g.phase!=='play'||!hero&&!p.board.includes(attacker)){
          blast.cancelled=true;
          blast.msg+=' · Stopped '+source;
          return;
        }
      }
      if(trap==='freezing' && !hero){
        const attempt=note(g,p,source+' tried to attack '+target,key);
        attempt.cancelled=true;
        const trapRow=reveal(g,q,trap);
        result(g,trapRow,attacker,p.hand.length<10?'returned':'discarded');
        p.board.splice(p.board.indexOf(attacker),1);
        addToHand(g,p,{key:attacker.key,id:g.nextId++,delta:2,createdBy:attacker.createdBy});return;
      }
      if(trap==='snake' && t!==q && q.board.length<LIMIT && reveal(g,q,trap))
        for(let i=0;i<3;i++)summon(g,q,'snakeToken',q.board.length,{createdBy:trap});
    }
    const row=note(g,p,source+' attacked '+target,key);
    row.attackerId=attacker.id;row.source=source;
    if(hero&&heroCard(p))row.heroCard=heroCard(p);
    const counter=!t.key||hero&&(key==='gladiatorsLongbow'||key==='candleshot')?0:attack(p.board.includes(t)?p:q,t);
    const n=hero?heroAttack(p):attack(p,attacker);
    const dealt=damage(g,row,t,n);
    const returned=counter||!hero?damage(g,row,attacker,counter):null;
    E.onCombat(g,row,attacker,dealt);E.onCombat(g,row,t,returned);
    H?.combat(g,p,q,row,attacker,t,dealt,returned);
    if(!hero){
      E.attackExtras(g,p,q,row,attacker,t,n);
      attacker.ready=attacker.hits<E.swings(attacker);
    }
    if(hero){
      p.heroHits++;
      if(!p.gear||has(p,'runeforgeHaunter'))return;
      if(key==='gorehowl' && t!==q)p.gear.atk=Math.max(0,p.gear.atk-1);
      else p.gear.uses--;
      if(p.gear.uses<=0){
        const gear=p.gear;p.gear=null;
        return {p,gear};
      }
    }
  }
  const comboActive=(p,card)=>p.played>0 && card.rules.includes('Combo:');
  function play(g,p,q,a,t,onCast){
    const index=p.hand.findIndex(c=>c.id===a.id),instance=p.hand[index],price=cost(p,instance);
    p.hand.splice(index,1);
    const {key}=instance,d=H?.K?koboldFace(cards[key],instance):cards[key];
    const spell=d.type==='Spell'||d.type==='Trap',blood=p.bloodSpell&&spell||p.bloodFish&&d.race==='MURLOC';
    if(spell)onCast?.(d,t,a.mode);
    if(!blood)p.mana-=price;
    if(spell){p.prepared=false;if(p.nextFreeSpell)p.nextFreeSpell=false;}
    const msg=t?' → '+(t===q||t===p?heroName(t):cards[t.key].name):'';
    // Only minions already present when play began can react to this card.
    const listeners=p.board.slice();
    let body=null;
    const times=d.type==='Unit' && d.battlecry && (has(p,'brann')||p.doubleCry)?2:1;
    if(p.doubleCry&&d.battlecry)delete p.doubleCry;
    const count=p.board.length+q.board.length;
    const effect=key==='ghoul'?(count?': 1 damage to '+count+' other minion'+(count===1?'':'s'):': No other minions'):'';
    const combo=comboActive(p,d);
    const action=key==='fatespinner'?'':combo?' · Combo':d.battlecry?' · Battlecry'+(times===2?' ×2':'')+effect:a.mode?' · '+d.choices[a.mode]:'';
    const row=d.type==='Trap'?note(g,p,'Played a Secret.',null,true):note(g,p,d.name+action+msg,key);
    if(instance.createdBy && !row.hidden)row.createdBy=instance.createdBy;
    if(blood){if(spell)p.bloodSpell=false;else p.bloodFish=false;damage(g,row,p,price);}
    if(d.race==='DRAGON')p.dragonDiscount=0;
    if(H&&spell){
      const intercepted=H.beforeSpell(g,p,q,key,t,row);
      if(intercepted.cancel){E.played(g,p,q,d,listeners,row);if(p.dk==='shadowreaperAnduin')p.powerUsed=false;return;}
      t=intercepted.t;
    }
    if(d.type==='Unit')body=summon(g,p,key,a.position,{...instance,played:true});
    E.playing(g,p,d,listeners);
    if(d.type==='Weapon'){
      breakWeapon(g,p);
      E.weapon(g,p,key,instance.createdBy);
      p.gear.atk+=(instance.extraAttack||0)+(instance.boost||0);p.gear.uses+=instance.boost||0;
      H?.equip(g,p,q,key,row,t);H?.K?.equip(g,p,key,row,instance);
      if(d.overload)lock(p,d.overload);
    }else{
      if(spell){
        row.branch=a.mode;
        H?.K?.spell(g,p,d,price,row,t);
        E.spellHooks(g,p,q,key,t,row,price,false,listeners);
      }
      // Secrets use the same cast hooks and health costs as other spells.
      if(d.type==='Trap'){
        setTrap(p,key,instance.createdBy);
        buff([...p.board,...q.board].filter(u=>u.key==='keeper'&&!u.silenced&&u.hp>0),1,1);
      }
      const cry=body&&d.battlecry?{type:'battlecry',id:body.id,key,n:times,count,position:p.board.indexOf(body)}:null;
      if(cry)g.events.push(cry);
      for(let i=0;i<times;i++){
        if(i&&t?.key&&![...p.board,...q.board].includes(t))break;
        if(d.type!=='Trap')resolve(g,p,q,key,t,body,a.mode,row,onCast,instance);
      }
      if(key==='netherspiteHistorian'||key==='drakonidOperative'){
        // The trigger is public. Keep the options and chosen cards private.
        const n=g.offers.filter(o=>o.key===key).length;
        row.msg+=n?' · Discover'+(n>1?' ×'+n:''):' · No Discover';
      }
      if(d.overload)lock(p,d.overload);
      if(spell){
        E.spellHooks(g,p,q,key,t,row,price,true,listeners);
      }
      if(cry)cry.results=row.results;
      if(row.cthunPower)row.msg+=' · C’Thun '+row.cthunPower+'/'+row.cthunPower;
      finish(g);
      if(g.phase==='play' && body && body.hp>0 && p.board.includes(body)){
        const trap=reveal(g,q,'snipe');
        if(trap)spellDamage(g,trap,q,body,spellPower(q).damage(4));
      }
    }
    E.played(g,p,q,d,listeners,row);
    H?.played(g,p,q,d,instance,body,row,t,price,listeners);
    H?.K?.played(g,p,q,d,body,listeners);
    if(body&&body.hp>0&&p.board.includes(body))E.afterSummon(g,p,body,listeners);
    if(spell&&g.phase==='play'){
      p.spells++;
      if(q.board.length<LIMIT && reveal(g,q,'cat'))summon(g,q,'panther',q.board.length,{createdBy:'cat'});
    }
  }
  function apply(g,a,onCast){
    const p=g.players[g.active],q=g.players[1-g.active];
    let t=[q,...q.board,...p.board,p].find(v=>v.id===a.target);
    if(t&&g.players.some(v=>has(v,'mayorNoggenfogger'))){
      const ids=legal(g).filter(m=>m.type===a.type&&m.id===a.id&&m.mode===a.mode).map(m=>m.target);
      const id=pick(g,ids);t=[q,...q.board,...p.board,p].find(v=>v.id===id);
    }
    g.events=[];
    if(a.type==='take'){
      const offer=g.offers.shift();
      const selected=offer.cards.find(c=>c.id===a.id);
      if(resolveOffer(g,p,q,offer,selected)){finish(g);return;}
      if(offer.key==='hpShaman'){
        const row=note(g,p,power(p).name+' → '+cards[selected.key].name,selected.key);
        summon(g,p,selected.key);
        E.inspire(g,p,q,row);
      }else if(selected.power)E.newPower(p,selected.power);
      else if(offer.key==='tracking')E.drawn(g,p,selected);
      else {
        addToHand(g,p,selected);
        if(offer.key==='ivoryKnight')E.heal(g,note(g,p,'Ivory Knight',offer.key),p,p,cards[selected.key].cost);
      }
      finish(g);
      return;
    }
    if(a.type==='end')return endTurn(g,p,q);
    if(a.type==='power'){
      p.mana-=E.powerCost(p);p.powerUsed=true;p.powerUses++;
      const row=note(g,p,power(p).name);
      if(p.dk)H.usePower(g,p,q,t,row);
      else switch(E.powerKind(p)){
        case 'warrior':armor(g,row,p,p.upgraded?4:2);break;
        case 'shaman':
          if(p.upgraded){
            offer(g,'hpShaman',basic.map(key=>({key,id:g.nextId++})));
            return;
          }
          summon(g,p,pick(g,basic.filter(k=>!p.board.some(u=>u.key===k))));
          break;
        case 'druid':p.tempAttack+=p.upgraded?2:1;armor(g,row,p,p.upgraded?2:1);break;
        case 'hunter':damage(g,row,t||q,((p.upgraded?3:2)+E.count(p,'fallenHero'))*2**E.count(p,'prophetVelen'));break;
        default:E.usePower(g,p,q,t,row);
      }
      if(t&&has(p,'iceWalker'))t.frozen=true;
      E.inspire(g,p,q,row);
    }else if(a.type==='hit')return finish(g,strike(g,p,q,a,t));
    else play(g,p,q,a,t,onCast);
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
  // The UI can record each cast before it resolves. Callbacks stay out of
  // match state, server snapshots and the bot's hypothetical moves.
  function act(g,a,onCast){
    if(!a || !legal(g).some(m=>m.type===a.type && m.id===a.id && m.target===a.target && m.mode===a.mode))return false;
    if(a.position!==undefined && !positions(g,a).includes(a.position))return false;
    apply(g,a,onCast);return true;
  }
  // Unknown draws are placeholders for scoring only, never actual cards in the game.
  function preview(g,a,seed=42,secrets=[]){
    const players=g.players.map(p=>{
      const hidden=()=>({key:'coin',id:-1});
      return {...p,...(p.quest?{quest:{...p.quest,counts:{...p.quest.counts}}}:{}),grave:[...p.grave],fallen:[...p.fallen],board:p.board.map(u=>{
          const copy={...u};
          if(p.id!==g.active&&u.fate)delete copy.fate;
          return copy;
        }),gear:p.gear?{...p.gear}:null,
        hand:p.id===g.active?p.hand.map(c=>({...c})):p.hand.map(hidden),
        deck:p.deck.map(hidden),traps:p.id===g.active?[...p.traps]:[...secrets]};
    });
    // Only hypothetical Secrets and a synthetic roll stream are used in simulations.
    const view={...g,seed,players,preview:true,history:[],events:[],offers:[...g.offers]};apply(view,a);return view;
  }
  function breakWeapon(g,p){
    if(!p.gear)return;
    const gear=p.gear;p.gear=null;H?.broken(g,p,gear);
  }
  const resolveOffer=(...args)=>H?.take(...args);
  const api={resolveOffer,hasDeath,extras:()=>H?.X,kobolds:()=>H?.K,roll,pick,shuffle,draw,damage,damageAll,spellDamage,destroy,armor,buff,event,note,result,addToHand,summon,setTrap,
    has,attack,magic,heroAttack,gearAttack,offer,discover,shuffleIn,empower,lock,grow,resolve,finish,LIMIT,targets,trigger,breakWeapon};
  const E=poolRules(api);
  const H=typeof periodRules==='function'?periodRules({...api,E,reveal,spellPower,cost}):null;
  return {create,exchange,legal,act,turnLimit,cost,comboActive,power,powerCost:E.powerCost,powerKind:E.powerKind,heroCard,heroName,temporaryMana,magic,spellPower,splitFandral,blocked,preview,LIMIT,attack,flametongueBonus,gearAttack,heroAttack,heroBlocked,positions,hasDeath};
})();
