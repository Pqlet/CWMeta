// Additional effects use the same event log, seeded random stream and action validator.
function periodRules(api){
  const {cards,pools,seasonId,decks}=CWData;
  const {roll,pick,shuffle,draw,damage,damageAll,spellDamage,destroy,armor,buff,event,note,addToHand,summon,setTrap,
    has,attack,gearAttack,offer,discover,shuffleIn,grow,finish,LIMIT,breakWeapon,E,reveal,spellPower,cost}=api;
  const {get,spawn,live,active,owner,countRace,dragon,randomUnit,silence,returnCard,clone,drawWhere,discard,take:steal,
    temp,joust,tribe,heal,transform,count}=E;
  const isSpell=c=>c.type==='Spell'||c.type==='Trap';
  const spells=pools.spells;
  const mageSpells=pools.classSpells('mage');
  const tribePool=pools.byTribe;
  const foes=p=>[p,...live(p)];
  const all=g=>g.players.flatMap(live);
  const turn=(g,p,key)=>note(g,p,cards[key].name,key);
  const random=(g,items,fn)=>items.length?fn(pick(g,items)):null;
  const improve=(u,a,h)=>{if(u)buff([u],a,h);};
  const stats=(u,n)=>{if(u)Object.assign(u,{atk:n,hp:n,maxHp:n,auraHp:0,temp:0});};
  const singleton=p=>new Set(p.deck.map(c=>c.key)).size===p.deck.length;
  const eligible=(p,c)=>pools.eligible(c,p.heroClass);
  const options=(g,key,keys,fields)=>offer(g,key,keys.map(k=>({key:k,id:g.nextId++,...fields})));
  const sample=(g,items,n)=>shuffle(g,[...items]).slice(0,n);
  const findCards=keys=>[...new Set(keys)].map(k=>cards[k]).filter(Boolean);
  const copyRandom=(g,p,items,source,delta=0)=>random(g,items,c=>get(g,p,c.key,source,delta));
  const parts=['partclock','partplate','partswitch','partblades','partfreeze','partcloak','parthorn'];
  const dk=['dkCoil','dkDecay','dkObliterate','dkShell','dkDoom','dkArmy','dkGrip','frostmourne'];
  const X=extraRules(api,{foes,all,turn,random,improve,stats,singleton,eligible,options,sample,findCards,copyRandom,parts,dk,
    change,adapt,recruit,jade,isSpell,tribePool});
  const K=seasonId==='kc'?koboldRules(api,{foes,all,turn,random,improve,stats,options,sample,recruit,isSpell}):null;
  const dkPowers={
    chargedHammer:['Lightning Jolt','Hit a character for 2.','character'],
    shadowform:['Mind Spike','Hit a character for 2.','character'],
    mindShatter:['Mind Shatter','Hit a character for 3.','character'],
    dinomancy:['Dinomancy','Give a Beast +2/+2.','beast'],
    valeeraTheHollow:['Death’s Shadow','A reflection copies the last card you played this turn.'],
    scourgelordGarrosh:['Bladestorm','Deal 1 damage to all minions.'],
    frostLichJaina:['Icy Touch','Deal 1 damage. A kill summons a Water Elemental.','character'],
    bloodreaverGuldan:['Siphon Life','Drain 3 Health from a character.','character'],
    shadowreaperAnduin:['Voidform','Deal 2 damage. Playing a card refreshes this.','character'],
    thrallDeathseer:['Transmute Spirit','Transform an ally into a minion costing 1 more.','ally'],
    utherOfTheEbonBlade:['The Four Horsemen','Summon a Horseman. All four win the game.'],
    malfurionThePestilent:['Plague Lord','Choose 3 Armor or 3 Attack this turn.'],
    deathstalkerRexxar:['Build-A-Beast','Choose two Beasts to combine.']
  };
  function power(p){
    if(!p.dk)return;
    const [name,text,target]=dkPowers[p.dk];return {name,text,target};
  }
  function change(g,u,delta,source){
    const price=Math.max(0,cards[u.key].cost+delta);
    random(g,pools.minions.filter(c=>c.cost===price),c=>transform(g,u,c.key,source));
  }
  function usePower(g,p,q,t,row){
    const hit=n=>damage(g,row,t,(n+count(p,'fallenHero'))*2**count(p,'prophetVelen'));
    switch(p.dk){
      case 'chargedHammer':case 'shadowform':hit(2);break;
      case 'mindShatter':hit(3);break;
      case 'dinomancy':improve(t,2,2);break;
      case 'scourgelordGarrosh':damageAll(g,row,all(g),1);break;
      case 'frostLichJaina':if(hit(1)&&t.key&&t.hp<=0)spawn(g,p,'waterElemental',p.dk);break;
      case 'bloodreaverGuldan':heal(g,row,p,p,hit(3)?.amount||0);break;
      case 'shadowreaperAnduin':hit(2);break;
      case 'thrallDeathseer':if(t)change(g,t,1,p.dk);break;
      case 'utherOfTheEbonBlade':{
        const remaining=[0,1,2,3].map(i=>'rider'+i).filter(k=>!has(p,k));
        if(remaining.length)spawn(g,p,pick(g,remaining),p.dk);
        if([0,1,2,3].every(i=>has(p,'rider'+i)))destroy(g,row,q);
        break;
      }
      case 'malfurionThePestilent':options(g,p.dk,['scarabChoice','clawChoice']);break;
      case 'deathstalkerRexxar':offer(g,p.dk,discover(g,beasts(true),true));break;
    }
  }
  const beasts=pools.buildBeast;
  function summoned(p,u,beast){
    if(beast){
      const second=cards[beast];
      u.beast=beast;
      improve(u,second.atk,second.hp);
      for(const field of ['guard','shield','windfury','hidden','poison','lifesteal','swift'])
        if(second[field])u[field]=true;
      if(u.swift)u.ready=true;
    }
    if(p.core)stats(u,5);
    // A grant at summon time, retained if Attack rises or the commander leaves.
    if(CWData.season.warsongCharge&&attack(p,u)<=3&&p.board.some(v=>v!==u&&active(v,'warsongCommander'))){
      u.swift=true;
      u.ready=true;
    }
  }
  function jade(g,p,key,guard=false,leave){
    if(p.board.length>=LIMIT)return;
    p.jade=Math.min(30,(p.jade||0)+1);
    const token=jadeToken(p.jade);
    if(leave)return leave(token,1);
    const u=spawn(g,p,token,key);
    if(u&&guard)u.guard=true;
  }
  function equip(g,p,q,key,row,t){
    X.equipped(g,p,q,key,t,row);
    switch(key){
      case 'sulfuras':E.newPower(p,'fire');break;
      case 'jadeClaws':jade(g,p,key);break;
      case 'rallyingBlade':buff(live(p).filter(v=>v.shield),1,1);break;
      case 'coghammer':random(g,live(p),u=>{u.guard=u.shield=true;});break;
      case 'glaivezooka':random(g,live(p),u=>u.atk++);break;
    }
  }
  function broken(g,p,gear){
    K?.broken(g,p,gear);
    const k=gear.key;X.broken(g,p,k);
    if(k==='deathsBite')damageAll(g,note(g,p,cards[k].name+' · Deathrattle',k),all(g),1);
    if(k==='powermace')random(g,live(p).filter(u=>tribe(u)==='MECHANICAL'),u=>improve(u,2,2));
    if(k==='frostmourne')for(const v of gear.kills||[])spawn(g,p,v,k);
  }
  function damaged(g,row,t,n){
    K?.damaged(g,row,t);
    X.damaged(g,row,t);
    if(!t.key){
      if(t.id!==g.active&&t.traps.includes('eyeForAnEye'))damage(g,reveal(g,t,'eyeForAnEye'),g.players[1-t.id],n);
      return;
    }
    if(t.key==='bittertideHydra'&&!t.silenced)damage(g,row,owner(g,t),3);
  }
  function beforeAttack(g,p,q,a,t){
    t=X.beforeAttack(g,p,q,a,t);
    if(K)t=K.beforeAttack(g,p,q,a,t);
    if(a.wisdom!=null)draw(g,g.players[a.wisdom]);
    for(const k of [...q.traps]){
      if(k==='nobleSacrifice'&&q.board.length<LIMIT){reveal(g,q,k);t=spawn(g,q,'defender',k);}
      if(k==='vaporize'&&t===q&&a!==p){destroy(g,reveal(g,q,k),a);return null;}
    }
    return t;
  }
  function combat(g,p,q,row,a,t,dealt,returned){
    X.combat(g,p,q,row,a,t,dealt);
    K?.combat(g,p,q,row,a,t);
    for(const [side,u,hit] of [[p,a,dealt],[q,t,returned]]){
      if(!hit||u.silenced)continue;
      if(u.key==='alleyArmorsmith')armor(g,row,side,hit.amount);
      if(u.key?(u.lifesteal||cards[u.key].lifesteal||side.icy&&tribe(u)==='ELEMENTAL'):
        u===p&&p.gear?.key==='graveVengeance')heal(g,row,side,side,hit.amount);
    }
    if(a===p&&p.gear?.key==='frostmourne'&&t.key&&t.hp<=0)p.gear.kills=[...(p.gear.kills||[]),t.key];
    if(a.silenced||!a.key||a.hp<=0)return;
    if(a.key==='shakuTheCollector')copyRandom(g,p,pools.classCards(q.heroClass),a.key);
    if(a.key==='viciousFledgling'&&t===q)adapt(g,a.key,[a]);
    if(a.key==='finjaTheFlyingStar'&&t.key&&t.hp<=0)
      for(const c of sample(g,p.deck.filter(c=>tribe(c)==='MURLOC'),2))recruit(g,p,p.deck,c);
  }
  function beforeSpell(g,p,q,key,t,row){
    if(cards[key].type==='Trap')p.freeSecret=false;
    for(const k of [...q.traps]){
      if(k==='counterspell'){reveal(g,q,k);row.cancelled=true;row.msg+=' · Countered';return {cancel:true};}
      if(k==='manaBind'){reveal(g,q,k);addToHand(g,q,{key,id:g.nextId++,free:true,createdBy:k});}
      if(k==='spellbender'&&t?.key&&q.board.length<LIMIT){reveal(g,q,k);t=spawn(g,q,'bend',k);}
    }
    return {t};
  }
  function recruit(g,p,from,c){
    if(!c||p.board.length>=LIMIT||!from.includes(c))return;
    from.splice(from.indexOf(c),1);return summon(g,p,c.key,p.board.length,c);
  }
  function pullTrap(g,p,all=false){
    const traps=p.deck.filter(c=>cards[c.key].type==='Trap'&&!p.traps.includes(c.key));
    for(const c of sample(g,traps,all?traps.length:1)){
      if(p.traps.length>=5||p.traps.includes(c.key))continue;
      p.deck.splice(p.deck.indexOf(c),1);setTrap(p,c.key,c.createdBy);
    }
  }
  const quests={...extraQuests,
    openTheWaygate:[6,'timeWarp'],firePlumesHeart:[7,'sulfuras'],theCavernsBelow:[CWData.season.patch>=20457?5:4,'crystalCore']
  };
  function played(g,p,q,d,instance,u,row,t,price,listeners){
    X.played(g,p,q,d,u,t,row,price,listeners);
    if(p.dk==='shadowreaperAnduin')p.powerUsed=false;
    if(d.type==='Trap')p.secretsPlayed=(p.secretsPlayed||0)+1;
    if(isSpell(d)){
      for(let i=0;i<count(p,'lyraTheSunshard');i++)copyRandom(g,p,pools.classSpells('priest'),'lyraTheSunshard');
      for(let i=0;i<count(q,'burglyBully');i++)get(g,q,'coin','burglyBully');
    }
    if(d.type==='Unit'){
      if(d.race==='ELEMENTAL'){p.elemental=true;p.elementCount=(p.elementCount||0)+1;}
      if(d.race==='PIRATE')recruit(g,p,p.deck,p.deck.find(c=>c.key==='patchesThePirate'));
      for(const k of [...q.traps]){
        if(!u||!p.board.includes(u)||u.hp<=0)break;
        if(k==='mirrorEntity'&&q.board.length<LIMIT){reveal(g,q,k);clone(g,q,u,q.board.length,k);}
        if(k==='repentance'){reveal(g,q,k);u.hp=u.maxHp=1;}
        if(k==='potionOfPolymorph'){reveal(g,q,k);transform(g,u,'sheep',k);}
        if(k==='frozenClone'){reveal(g,q,k);get(g,q,d.key,k);get(g,q,d.key,k);}
      }
    }
    if(p.dormant&&p.played>=4&&p.board.length<LIMIT){p.dormant--;summon(g,p,'sherazinCorpseFlower');}
    const quest=p.quest;
    if(!quest||d.quest)return;
    const before=quest.n;
    if(quest.key==='openTheWaygate'&&isSpell(d)&&(instance.createdBy||d.key==='coin'))quest.n++;
    if(quest.key==='firePlumesHeart'&&d.type==='Unit'&&d.guard)quest.n++;
    if(quest.key==='theCavernsBelow'&&d.type==='Unit'){
      quest.counts[d.name]=(quest.counts[d.name]||0)+1;
      quest.n=Math.max(quest.n,quest.counts[d.name]);
    }
    if(quest.n!==before)row.msg+=' · '+cards[quest.key].name+' '+quest.n+'/'+quest.total;
    if(quest.n>=quest.total){
      const reward=quests[quest.key][1];
      note(g,p,cards[quest.key].name+' → '+cards[reward].name,reward);
      get(g,p,reward,quest.key);delete p.quest;
    }
  }
  function fallen(g,p,u){
    X.fallen(g,p,u);
    if(g.active===p.id)return;
    for(const k of [...p.traps]){
      if(k==='avenge'&&live(p).length){reveal(g,p,k);improve(pick(g,live(p)),3,2);}
      if(k==='duplicate'||k==='getawayKodo'){reveal(g,p,k);get(g,p,u.key,k);if(k==='duplicate')get(g,p,u.key,k);}
      if(k==='redemption'&&p.board.length<LIMIT){reveal(g,p,k);spawn(g,p,u.key,k).hp=1;}
      if(k==='effigy'&&p.board.length<LIMIT){reveal(g,p,k);randomUnit(g,p,cards[u.key].cost,k);}
    }
  }
  function death(g,p,q,u,row,leave){
    X.death(g,p,q,u,row,leave);
    const key=u.key;
    if(u.plants)leave('plant',2*u.plants);
    if(u.steeds)leave('steed',u.steeds);
    if(u.echo)get(g,p,key,'spiritEcho');
    if(u.silenced)return;
    switch(key){
      case 'hauntedCreeper':leave('spider',2);break;
      case 'unstableGhoul':damageAll(g,row,all(g),1);break;
      case 'sludgeBelcher':leave('oldSlime',1);break;
      case 'darkCultist':random(g,live(p),t=>improve(t,0,3));break;
      case 'madScientist':pullTrap(g,p);break;
      case 'zombieChow':heal(g,row,p,q,5);break;
      case 'nerubianEgg':leave('nerubian',1);break;
      case 'boomBot':damage(g,row,pick(g,foes(q)),1+roll(g,4));break;
      case 'pilotedShredder':case 'pilotedSkyGolem':
        random(g,pools.portals[key==='pilotedShredder'?2:4],c=>leave(c.key,1));break;
      case 'mechanicalYeti':get(g,q,pick(g,parts),key);get(g,p,pick(g,parts),key);break;
      case 'clockworkGnome':get(g,p,pick(g,parts),key);break;
      case 'webspinner':copyRandom(g,p,tribePool('BEAST'),key);break;
      case 'boneDrake':copyRandom(g,p,tribePool('DRAGON'),key);break;
      case 'voidcaller':random(g,p.hand.filter(c=>tribe(c)==='DEMON'),c=>recruit(g,p,p.hand,c));break;
      case 'mistressOfMixtures':heal(g,row,p,p,4);heal(g,row,p,q,4);break;
      case 'jadeSwarmer':case 'ayaBlackpaw':jade(g,p,key,false,leave);break;
      case 'ratPack':leave('rat',Math.min(LIMIT,Math.max(0,u.atk)));break;
      case 'whiteEyes':shuffleIn(g,p,'stormGuardian',key);break;
      case 'sherazinCorpseFlower':p.dormant=(p.dormant||0)+1;break;
      case 'pyros':case 'pyrosSix':get(g,p,key==='pyros'?'pyrosSix':'pyrosTen',key);break;
      case 'igneousElemental':get(g,p,'flameElemental',key);get(g,p,'flameElemental',key);break;
      case 'direhornHatchling':shuffleIn(g,p,'matriarch',key);break;
      case 'obsidianStatue':random(g,live(q),v=>destroy(g,row,v));break;
      case 'manaTreant':grow(p,1);break;
      case 'cruelDinomancer':random(g,p.discarded||[],k=>leave(k,1));break;
    }
  }
  function start(g,p){
    X.begin(g,p);
    if(p.traps.includes('competitiveSpirit')&&live(p).length){reveal(g,p,'competitiveSpirit');buff(live(p),1,1);}
    for(const v of live(p))if(active(v,'shadeOfNaxxramas'))improve(v,1,1);
    for(const c of p.hand)if(c.key==='rafaamCurse')damage(g,turn(g,p,c.key),p,2);
  }
  function end(g,p,q,u){
    X.end(g,p,q,u);
    K?.end(g,p,q,u);
    if(u.key==='theLichKing')get(g,p,pick(g,dk),u.key);
    if(u.key==='primalfinTotem')spawn(g,p,'fishRecruit',u.key);
    if(u.key==='despicableDreadlord')damageAll(g,turn(g,p,u.key),live(q),1);
  }
  function expire(g,p,q){
    X.expire(g,p,q);p.lastCount=p.elementCount||0;p.elementCount=0;
    p.lastElemental=!!p.elemental;p.elemental=p.freeSecret=false;p.spellTax=0;
    for(const u of [...p.board]){
      if(u.doomed)destroy(g,turn(g,p,u.key),u);
      if(u.borrowed){
        const source=u.borrowed===true?'potionOfMadness':u.borrowed;
        delete u.borrowed;
        if(q.board.length<LIMIT)steal(g,turn(g,p,source),q,p,u);
        else destroy(g,turn(g,p,source),u);
      }
    }
  }
  // Multi-step choices keep their context with the private offer, never on a shared card record.
  function adapt(g,source,units){
    if(units.length)options(g,source,sample(g,Array.from({length:10},(_,i)=>'adapt'+i),3),{adapt:units.map(u=>u.id)});
  }
  function hide(p,u){u.hidden=true;u.veil=p.id;}
  function take(g,p,q,group,c){
    if(K?.take(g,p,q,group,c))return true;
    const source=group.key,key=c.key;
    if(c.adapt){
      const chosen=p.board.filter(v=>c.adapt.includes(v.id));
      for(const u of chosen)switch(key){
        case 'adapt0':u.atk+=3;break;
        case 'adapt1':improve(u,0,3);break;
        case 'adapt2':improve(u,1,1);break;
        case 'adapt3':u.windfury=true;break;
        case 'adapt4':u.shield=true;break;
        case 'adapt5':u.guard=true;break;
        case 'adapt6':u.poison=true;break;
        case 'adapt7':hide(p,u);break;
        case 'adapt8':u.plants=(u.plants||0)+1;break;
        case 'adapt9':u.spellproof=true;break;
      }
    }else if(source==='kazakus'){
      const tier=key.startsWith('kcost')?key.at(-1):key[3];
      if(c.ingredient){
        const recipe=[c.ingredient,key[4]].sort().join('');
        get(g,p,'potion'+tier+recipe,source);
      }else{
        const list=Array.from({length:tier==='0'?9:10},(_,i)=>'ing'+tier+i).filter(k=>k!==key);
        options(g,source,sample(g,list,3),{ingredient:key[4]&&key.startsWith('ing')?key[4]:null});
      }
    }else if(source==='eternalServitude')spawn(g,p,key,source);
    else if(source==='malfurionThePestilent'){
      if(key==='clawChoice')p.tempAttack+=3;else armor(g,turn(g,p,key),p,3);
    }else if(source==='kalimosPrimalLord'){
      const row=turn(g,p,key);
      if(key==='invoke0')damageAll(g,row,live(q),3);
      if(key==='invoke1')damage(g,row,q,6);
      if(key==='invoke2')heal(g,row,p,p,12);
      if(key==='invoke3')for(let i=p.board.length;i<LIMIT;i++)spawn(g,p,'ember',source);
    }else if(source==='deathstalkerRexxar'){
      if(!c.first){
        const choices=discover(g,beasts(false),true);
        if(choices.length)offer(g,source,choices.map(v=>({...v,first:key})));
        else get(g,p,key,source);
      }else addToHand(g,p,{id:g.nextId++,key:c.first,beast:key,delta:cards[key].cost,createdBy:source});
    }else if(source==='curiousGlimmerroot'){
      if(!g.preview&&decks[q.k]?.list.includes(key))get(g,p,key,source);
     }else return X.take(g,p,q,group,c);
    return true;
  }
  function potion(g,p,q,key,t,row){
    const i=+key[6],n=i+1;
    for(const slot of cards[key].steps)switch(slot){
      case 0:spellDamage(g,row,p,t,spellPower(p).damage([3,5,8][i]));break;
      case 1:armor(g,row,p,[4,7,10][i]);break;
      case 2:draw(g,p,n);break;
      case 3:stats(spawn(g,p,'demonPotion',key),[2,5,8][i]);break;
      case 4:for(const k of sample(g,p.fallen,n))spawn(g,p,k,key);break;
      case 5:for(const u of sample(g,live(q),n))u.frozen=true;break;
      // Deaths are checked after the complete spell, even after lethal damage.
      case 6:
        buff(p.board,0,n*2);
        for(const hit of row.results){
          const ally=p.board.find(u=>u.id===hit.id);
          if(ally)hit.hp=Math.max(0,ally.hp);
        }
        break;
      case 7:damageAll(g,row,all(g),n*2,p);break;
      case 8:for(let j=0;j<n;j++)copyRandom(g,p,tribePool('DEMON'),key);break;
      case 9:for(const u of i===2?all(g):sample(g,live(q),1))transform(g,u,'sheep',key);break;
    }
  }
  function cast(g,p,q,key,t,u,mode,row){
    const d=cards[key],spell=isSpell(d);
    const mods=spellPower(p);
    const hit=(v,n)=>spellDamage(g,row,p,v,mods.damage(n));
    const area=(items,n)=>damageAll(g,row,items,n,spell?p:null);
    const restore=(v,n)=>heal(g,row,p,v,n*(spell?mods.multiplier:1));
    const call=(k,n=1)=>{for(let i=0;i<n;i++)spawn(g,p,k,key,u?p.board.indexOf(u)+i+1:p.board.length);};
    const gain=k=>get(g,p,k,key);
    const grant=(items,delta=0)=>copyRandom(g,p,items,key,delta);
    const show=(items,delta=0)=>offer(g,key,discover(g,items).map(c=>({...c,delta})));
    const newGear=k=>{breakWeapon(g,p);E.weapon(g,p,k,key);};
    const other=p.board.filter(v=>v!==u);
    const handBuff=r=>random(g,p.hand.filter(c=>tribe(c)===r),c=>c.boost=(c.boost||0)+1);
    const choose=k=>mode===k||has(p,'fandral');
    const neighbours=v=>{const line=owner(g,v)?.board||[],i=line.indexOf(v);return [line[i-1],line[i+1]].filter(Boolean);};
    if(d.quest){p.quest={key,n:0,total:quests[key][0],counts:{}};return;}
    if(/^potion\d{3}$/.test(key))return potion(g,p,q,key,t,row);
    if(d.type==='Hero'){
      armor(g,row,p,5);E.newPower(p,p.heroClass);p.dk=key;p.heroCard=key;
    }
    switch(key){
      case 'sprint':draw(g,p,4);break;
      case 'coneOfCold':for(const v of [t,...neighbours(t)]){v.frozen=true;hit(v,1);}break;
      case 'tinkertownTechnician':if(countRace(p,'MECHANICAL')){improve(u,1,1);gain(pick(g,parts));}break;
      case 'shadowstep':returnCard(g,row,t,-2);break;
      case 'innerFire':t.atk=t.hp;break;
      case 'dragonsBreath':case 'shadowBolt':hit(t,4);break;
      case 'battleRage':draw(g,p,foes(p).filter(v=>v.hp<v.maxHp).length);break;
      case 'musterForBattle':call('recruit',3);newGear('lightJustice');break;
      case 'voidTerror':for(const v of neighbours(u)){improve(u,attack(p,v),v.hp);destroy(g,row,v);}break;
      case 'lightbomb':area(all(g),v=>attack(owner(g,v),v));break;
      case 'layOnHands':restore(t,8);draw(g,p,3);break;
      case 'deadlyPoison':if(p.gear)p.gear.atk+=2;break;
      case 'loatheb':q.spellTax=(q.spellTax||0)+5;break;
      case 'heroicStrike':p.tempAttack+=4;break;
      case 'mortalStrike':hit(t,p.hp<=12?6:4);break;
      case 'handOfProtection':t.shield=true;break;
      case 'elementalDestruction':area(all(g),()=>4+roll(g,2));break;
      case 'demonwrath':area(all(g).filter(v=>tribe(v)!=='DEMON'),2);break;
      case 'voljin':if(t){[u.hp,t.hp]=[t.hp,u.hp];u.maxHp=u.hp;t.maxHp=t.hp;}break;
      case 'whirlwind':area(all(g),1);break;
      case 'arcaneExplosion':area(live(q),1);break;
      case 'mirrorImage':call('imageGuard',2);break;
      case 'bloodlust':for(const v of live(p))temp(v,3);break;
      case 'antiqueHealbot':restore(p,8);break;
      case 'powerWordShield':improve(t,0,2);draw(g,p);break;
      case 'totemicMight':buff(live(p).filter(v=>tribe(v)==='TOTEM'),0,2);break;
      case 'shadowWordDeath':case 'shadowWordPain':case 'shatter':destroy(g,row,t);break;
      case 'blessingOfWisdom':t.wisdom=p.id;break;
      case 'aldorPeacekeeper':case 'humility':if(t)t.atk=1;break;
      case 'shrinkmeister':if(t)temp(t,-Math.min(2,t.atk));break;
      case 'quartermaster':buff(live(p).filter(v=>v.key==='recruit'),2,2);break;
      case 'flamecannon':random(g,live(q),v=>hit(v,4));break;
      case 'healingWave':restore(t,joust(g,p,q,row)?14:7);break;
      case 'polymorphBoar':transform(g,t,'wildBoar',key);break;
      case 'shadowflame':{const n=attack(p,t);destroy(g,row,t);area(live(q),n);break;}
      case 'velensChosen':improve(t,2,4);t.magic=(t.magic||0)+1;break;
      case 'thoughtsteal':for(const c of sample(g,q.deck,2))gain(c.key);break;
      case 'pyroblast':hit(t,10);break;
      case 'bladeFlurry':{const n=gearAttack(p);breakWeapon(g,p);if(n)area(CWData.season.preStandard?foes(q):live(q),n);break;}
      case 'flameLance':hit(t,8);break;
      case 'deadlyShot':random(g,live(q),v=>destroy(g,row,v));break;
      case 'coldBlood':t.atk+=p.played?4:2;break;
      case 'shieldmaiden':armor(g,row,p,5);break;
      case 'conceal':for(const v of live(p))hide(p,v);break;
      case 'implosion':{
        const n=mods.damage(2+roll(g,3)),shield=t.shield;spellDamage(g,row,p,t,n);if(!shield)call('littleImp',n);break;
      }
      case 'lavaShock':hit(t,2);p.mana=Math.min(10,p.mana+p.locked);p.locked=p.nextLock=0;break;
      case 'echoOfMedivh':for(const v of live(p))gain(v.key);break;
      case 'tinkersSharpswordOil':if(p.gear)p.gear.atk+=3;if(p.played)random(g,live(p),v=>v.atk+=3);break;
      case 'upgrade':if(p.gear){p.gear.atk++;p.gear.uses++;if(p.gear.key==='kingsbane')p.gear.extraUses++;}else newGear('heavyAxe');break;
      case 'powerOverwhelming':improve(t,4,4);t.doomed=true;break;
      case 'twistingNether':for(const v of all(g))destroy(g,row,v);break;
      case 'drBoom':spawn(g,p,'boomBot',key,p.board.indexOf(u));call('boomBot');break;
      case 'tuskarrTotemic':call(pick(g,['fire','stone','air','heal',...(CWData.season.preOctoberNerfs?tribePool('TOTEM').map(c=>c.key):[])]));break;
      case 'darkbomb':hit(t,3);break;
      case 'goblinBlastmage':if(countRace(p,'MECHANICAL'))for(let i=0;i<4;i++)damage(g,row,pick(g,foes(q)),1);break;
      case 'rockbiterWeapon':if(t===p)p.tempAttack+=3;else temp(t,3);break;
      case 'holySmite':hit(t,2);break;
      case 'hellfire':case 'felfirePotion':area([...foes(p),...foes(q)],key==='hellfire'?3:5);break;
      case 'circleOfHealing':for(const v of all(g))restore(v,4);break;
      case 'holyNova':area(foes(q),2);for(const v of foes(p))restore(v,2);break;
      case 'beneathTheGrounds':for(let i=0;i<3;i++)shuffleIn(g,q,'ambush',key);break;
      case 'earthShock':silence(g,t);hit(t,1);break;
      case 'divineFavor':draw(g,p,Math.max(0,q.hand.length-p.hand.length));break;
      case 'flashHeal':restore(t,5);break;
      case 'innerRage':hit(t,1);t.atk+=2;break;
      case 'kirinTorMage':case 'kabalLackey':p.freeSecret=true;break;
      case 'vanish':for(const v of all(g).sort((a,b)=>a.id-b.id))returnCard(g,row,v);break;
      case 'unstablePortal':grant(pools.minions,-3);break;
      case 'lightOfTheNaaru':restore(t,3);if(t.hp<t.maxHp)call('lightwarden');break;
      case 'mortalCoil':hit(t,1);if(t.hp<=0)draw(g,p);break;
      case 'baneOfDoom':hit(t,2);if(t.hp<=0)random(g,tribePool('DEMON'),c=>call(c.key));break;
      case 'crackle':hit(t,3+roll(g,4));break;
      case 'divineSpirit':improve(t,0,t.hp);break;
      case 'lavaBurst':hit(t,5);break;
      case 'silence':case 'purify':case 'kabalSongstealer':if(t)silence(g,t);if(key==='purify')draw(g,p);break;
      case 'flare':for(const v of all(g))v.hidden=false;q.traps=[];delete q.trapOrigins;draw(g,p);break;
      case 'primalFusion':{const n=countRace(p,'TOTEM');improve(t,n,n);break;}
      case 'freezingPotion':case 'glacialShard':if(t)t.frozen=true;break;
      case 'shadowWordHorror':for(const v of all(g))if(attack(owner(g,v),v)<=2)destroy(g,row,v);break;
      case 'dirtyRat':random(g,q.hand.filter(c=>cards[c.key].type==='Unit'),c=>recruit(g,q,q.hand,c));break;
      case 'forbiddenFlame':hit(t,p.mana);p.mana=0;break;
      case 'gadgetzanFerryman':if(t&&p.played)returnCard(g,row,t);break;
      case 'jadeBehemoth':case 'jadeSpirit':case 'ayaBlackpaw':case 'jadeChieftain':jade(g,p,key,key==='jadeChieftain');break;
      case 'jadeBlossom':grow(p,1);jade(g,p,key);break;
      case 'jadeLightning':hit(t,4);jade(g,p,key);break;
      case 'jadeIdol':if(choose('jade'))jade(g,p,key);if(choose('shuffle'))for(let i=0;i<3;i++)shuffleIn(g,p,key,key);break;
      case 'nagaCorsair':if(p.gear)p.gear.atk++;break;
      case 'alleycat':call('tabby');break;
      case 'bloodfuryPotion':improve(t,3,tribe(t)==='DEMON'?3:0);break;
      case 'crystalweaver':buff(all(g).filter(v=>tribe(v)==='DEMON'),1,1);break;
      case 'excavatedEvil':area(all(g),3);shuffleIn(g,q,key,key);break;
      case 'kazakus':if(singleton(p))options(g,key,['kcost0','kcost1','kcost2']);break;
      case 'kabalCourier':case 'grimestreetInformant':case 'lotusAgents':{
        const choices=[];
        for(const h of d.family)random(g,pools.classCards(h).filter(c=>!choices.includes(c.key)),c=>choices.push(c.key));
        options(g,key,shuffle(g,choices));break;
      }
      case 'grimscaleChum':handBuff('MURLOC');break;
      case 'razaTheChained':if(singleton(p))p.raza=true;break;
      case 'counterfeitCoin':p.mana=Math.min(10,p.mana+1);break;
      case 'evolve':case 'devolve':case 'thrallDeathseer':
        for(const v of live(key==='devolve'?q:p))change(g,v,key==='devolve'?-1:key==='evolve'?1:2,key);break;
      case 'abyssalEnforcer':area([...foes(p),...foes(q)].filter(v=>v!==u),3);break;
      case 'cabalistsTome':for(let i=0;i<3;i++)grant(mageSpells);break;
      case 'doppelgangster':case 'saroniteChainGang':for(let i=0;i<(key==='doppelgangster'?2:1);i++)clone(g,p,u,p.board.indexOf(u)+1,key);break;
      case 'dragonfirePotion':area(all(g).filter(v=>tribe(v)!=='DRAGON'),5);break;
      case 'sleepWithTheFishes':area(all(g).filter(v=>v.hp<v.maxHp),3);break;
      case 'kabalTalonpriest':improve(t,0,3);break;
      case 'callOfTheWild':for(const k of ['huffer','leokk','misha'])call(k);break;
      case 'markOfTheLotus':buff(live(p),1,1);break;
      case 'blastcrystalPotion':destroy(g,row,t);p.maxMana=Math.max(0,p.maxMana-1);break;
      case 'greaterHealingPotion':restore(t,12);break;
      case 'entomb':q.board.splice(q.board.indexOf(t),1);shuffleIn(g,p,t.key,key);break;
      case 'drakonidOperative':if(dragon(p))show(findCards(q.deck.map(c=>c.key)));break;
      case 'volcanicPotion':area(all(g),2);break;
      case 'greaterArcaneMissiles':for(let i=0;i<3;i++)hit(pick(g,foes(q)),3);break;
      case 'troggBeastrager':handBuff('BEAST');break;
      case 'jinyuWaterspeaker':case 'hotSpringGuardian':restore(t,key==='jinyuWaterspeaker'?6:3);break;
      case 'potionOfMadness':steal(g,row,p,q,t);t.borrowed=key;t.ready=true;t.hits=0;break;
      case 'krulTheUnshackled':if(singleton(p))for(const c of [...p.hand])if(tribe(c)==='DEMON')recruit(g,p,p.hand,c);break;
      case 'pintSizePotion':for(const v of live(q))temp(v,-Math.min(v.atk,3));break;
      case 'bloodsailCultist':if(p.gear&&other.some(v=>tribe(v)==='PIRATE')){p.gear.atk++;p.gear.uses++;if(p.gear.key==='kingsbane')p.gear.extraUses++;}break;
      case 'curseOfRafaam':get(g,q,'rafaamCurse',key);break;
      case 'siphonSoul':destroy(g,row,t);restore(p,3);break;
      case 'razorpetalLasher':gain('razorpetal');break;
      case 'gluttonousOoze':armor(g,row,p,gearAttack(q));breakWeapon(g,q);break;
      case 'cracklingRazormaw':if(t)adapt(g,key,[t]);break;
      case 'primalfinLookout':if(other.some(v=>tribe(v)==='MURLOC'))show(tribePool('MURLOC').filter(c=>eligible(p,c)));break;
      case 'arcanologist':drawWhere(g,p,c=>c.type==='Trap');break;
      case 'sunkeeperTarim':for(const v of all(g))if(v!==u)stats(v,3);break;
      case 'shadowVisions':show(findCards(p.deck.map(c=>c.key)).filter(isSpell));break;
      case 'earthenScales':improve(t,1,1);armor(g,row,p,attack(p,t));break;
      case 'lostInTheJungle':call('recruit',2);break;
      case 'volcano':{
        const n=mods.damage(15);
        for(let i=0;i<n&&all(g).length;i++)spellDamage(g,row,p,pick(g,all(g)),1);
        break;
      }
      case 'kalimosPrimalLord':if(p.lastElemental)options(g,key,['invoke0','invoke1','invoke2','invoke3']);break;
      case 'eliseTheTrailblazer':shuffleIn(g,p,'unGoroPack',key);break;
      case 'lakkariFelhound':discard(g,p,2);break;
      case 'nestingRoc':if(other.length>=2)u.guard=true;break;
      case 'spiritEcho':for(const v of live(p))v.echo=true;break;
      case 'primordialGlyph':show(pools.classSpells(p.heroClass),-2);break;
      case 'fireFly':gain('flameElemental');break;
      case 'curiousGlimmerroot':{
        // Hidden decks are unavailable in a bot preview. Only reveal the actual choices in a match.
        if(g.preview)break;
        const starting=decks[q.k]?.list;
        if(!starting)break;
        const pool=pools.classCards(q.heroClass).filter(c=>!starting.includes(c.key));
        const correct=pick(g,starting.filter(k=>pools.belongs(cards[k],q.heroClass)));
        if(correct)options(g,key,shuffle(g,[correct,...sample(g,pool,2).map(c=>c.key)]));
        break;
      }
      case 'moltenReflection':clone(g,p,t,p.board.length,key);break;
      case 'rockpoolHunter':improve(t,1,1);break;
      case 'spikeridgedSteed':improve(t,2,6);t.guard=true;t.steeds=(t.steeds||0)+1;break;
      case 'servantOfKalimos':if(p.lastElemental)show(tribePool('ELEMENTAL').filter(c=>eligible(p,c)));break;
      case 'hydrologist':show(pools.secretsFor(p.heroClass));break;
      case 'hallucination':show(pools.classCards(q.heroClass));break;
      case 'meteor':for(const v of neighbours(t))hit(v,3);hit(t,15);break;
      case 'stonehillDefender':show(pools.choices(p.heroClass,pools.taunt));break;
      case 'vilespineSlayer':if(t&&p.played)destroy(g,row,t);break;
      case 'flameGeyser':hit(t,2);gain('flameElemental');break;
      case 'golakkaCrawler':if(t){destroy(g,row,t);improve(u,1,1);}break;
      case 'jeweledMacaw':grant(tribePool('BEAST'));break;
      case 'gentleMegasaur':adapt(g,key,live(p).filter(v=>tribe(v)==='MURLOC'));break;
      case 'primordialDrake':area(all(g).filter(v=>v!==u),2);break;
      case 'livingMana':{
        const n=Math.min(p.maxMana,LIMIT-p.board.length);p.maxMana-=n;p.mana=Math.min(p.mana,p.maxMana);call('manaTreant',n);break;
      }
      case 'mimicPod':{
        const before=p.hand.length;draw(g,p);if(p.hand[before])gain(p.hand[before].key);break;
      }
      case 'skulkingGeist':{
        const keep=c=>!(isSpell(cards[c.key])&&cards[c.key].cost===1);
        for(const v of [p,q]){v.hand=v.hand.filter(keep);v.deck=v.deck.filter(keep);}
        break;
      }
      case 'utherOfTheEbonBlade':newGear('graveVengeance');break;
      case 'simulacrum':{
        const units=p.hand.filter(c=>cards[c.key].type==='Unit');
        const min=Math.min(...units.map(c=>cost(p,c)));grant(units.filter(c=>cost(p,c)===min));break;
      }
      case 'spiritLash':{
        const start=row.results.length;area(all(g),1);
        heal(g,row,p,p,row.results.slice(start).reduce((sum,r)=>sum+(r.type==='damage'?r.amount:0),0));break;
      }
      case 'shadowreaperAnduin':for(const v of all(g))if(attack(owner(g,v),v)>=5)destroy(g,row,v);break;
      case 'frostLichJaina':p.icy=true;call('waterElemental');break;
      case 'glacialMysteries':pullTrap(g,p,true);break;
      case 'corpsetaker':for(const flag of ['guard','shield','lifesteal','windfury'])if(p.deck.some(c=>cards[c.key].type==='Unit'&&cards[c.key][flag]))u[flag]=true;break;
      case 'ghastlyConjurer':gain('mirrorImage');break;
      case 'deathstalkerRexxar':area(live(q),2);break;
      case 'ultimateInfestation':hit(t,5);draw(g,p,5);armor(g,row,p,5);call('ghoulFive');break;
      case 'princeValanar':if(!p.deck.some(c=>cards[c.key].cost===4))u.guard=u.lifesteal=true;break;
      case 'eternalServitude':show(findCards(p.fallen));break;
      case 'bonemare':if(t){improve(t,4,4);t.guard=true;}break;
      case 'bloodreaverGuldan':for(const k of sample(g,p.fallen.filter(k=>cards[k].race==='DEMON'),LIMIT-p.board.length))call(k);break;
      case 'druidOfTheSwarm':transform(g,u,choose('shell')?'swarmTaunt':'swarmPoison',key);if(choose('sting'))u.poison=true;break;
      case 'spreadingPlague':call('iceScarab',Math.max(1,q.board.length-p.board.length));break;
      case 'breathOfSindragosa':random(g,live(q),v=>{hit(v,2);v.frozen=true;});break;
      case 'shadowEssence':random(g,p.deck.filter(c=>cards[c.key].type==='Unit'),c=>stats(spawn(g,p,c.key,key),5));break;
      case 'defile':for(let i=0;i<14&&g.phase==='play';i++){
        const losses=p.fallen.length+q.fallen.length;area(all(g),1);finish(g);
        if(p.fallen.length+q.fallen.length===losses)break;
      }break;
      case 'malfurionThePestilent':if(choose('spiders'))call('venomSpider',2);if(choose('scarabs'))call('iceScarab',2);break;
      case 'timeWarp':p.extraTurn=(p.extraTurn||0)+1;break;
      case 'crystalCore':p.core=true;for(const v of live(p))stats(v,5);break;
      case 'razorpetal':hit(t,1);break;
      case 'unGoroPack':{
        // Five non-Quest cards. At least one Epic or Legendary, in a random slot.
        const premium=pools.fromPack.filter(c=>['Epic','Legendary'].includes(c.rarity));
        const slot=roll(g,5);
        for(let i=0;i<5;i++)grant(i===slot?premium:pools.fromPack);
        break;
      }
      case 'dkCoil':if(owner(g,t)===p)restore(t,5);else hit(t,5);break;
      case 'dkDecay':area(foes(q),3);break;
      case 'dkObliterate':damage(g,row,p,t.hp);destroy(g,row,t);break;
      case 'dkShell':buff(live(p),2,2);for(const v of live(p))v.spellproof=true;break;
      case 'dkDoom':p.deck.splice(0,all(g).length);for(const v of all(g))destroy(g,row,v);break;
      case 'dkArmy':for(const c of p.deck.splice(0,5))if(cards[c.key].type==='Unit')call(c.key);break;
      case 'dkGrip':random(g,q.deck.filter(c=>cards[c.key].type==='Unit'),c=>addToHand(g,p,q.deck.splice(q.deck.indexOf(c),1)[0]));break;
      case 'partclock':returnCard(g,row,t);break;
      case 'partplate':improve(t,0,1);break;
      case 'partswitch':[t.atk,t.hp]=[t.hp,t.atk];t.maxHp=t.hp;break;
      case 'partblades':t.atk++;break;
      case 'partfreeze':t.frozen=true;break;
      case 'partcloak':hide(p,t);break;
      case 'parthorn':t.guard=true;break;
      default:X.cast(g,p,q,key,t,u,mode,row,{hit,area,restore,call,gain,grant,show,newGear,other,choose,neighbours});
    }
  }
  return {X,K,power,usePower,summoned,equip,broken,damaged,beforeAttack,combat,beforeSpell,played,fallen,death,start,end,expire,take,cast};
}
