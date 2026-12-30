// Effects that first become reachable through the complete historical generation pools.
function extraRules(api,lib){
  const {cards,pools,seasonId}=CWData;
  const {roll,pick,draw,damage,damageAll,spellDamage,destroy,armor,buff,event,note,addToHand,summon,setTrap,
    has,attack,gearAttack,offer,discover,shuffleIn,grow,finish,LIMIT,breakWeapon,E,reveal,spellPower,cost,trigger,resolve,targets}=api;
  const {get,spawn,live,active,owner,countRace,dragon,randomUnit,silence,returnCard,clone,drawWhere,discard,take:steal,
    temp,joust,tribe,heal,transform,count}=E;
  const {foes,all,turn,random,improve,stats,singleton,eligible,options,sample,findCards,copyRandom,parts,dk,
    change,adapt,recruit,jade,isSpell,tribePool}=lib;
  const unit=c=>cards[c.key]?.type==='Unit',injured=v=>v.hp<v.maxHp;
  const big=c=>unit(c)&&cards[c.key].atk+(c.boost||0)+(c.extraAttack||0)>=5;
  const hurt=(g,p,key,v,n)=>damage(g,turn(g,p,key),v,n);
  const mark=(c,n)=>{if(c)c.boost=(c.boost||0)+n;};
  const hand=(g,p,filter,n)=>random(g,p.hand.filter(filter),c=>mark(c,n));
  const repeat=(n,f)=>{for(let i=0;i<n;i++)f();};
  const rattle=(g,p,u)=>{if(u&&!u.silenced&&api.hasDeath(u)&&(g.rattleDepth||0)<10){
    g.rattleDepth=(g.rattleDepth||0)+1;trigger(g,p,u);g.rattleDepth--;
  }};
  function quest(g,p,k){
    if(p.quest?.key!==k)return;
    const q=p.quest;
    if(++q.n>=q.total){
      const reward=extraQuests[k][1];delete p.quest;
      note(g,p,cards[k].name+' → '+cards[reward].name,reward);get(g,p,reward,k);
    }
  }
  function death(g,p,q,u,row,leave){
    const k=u.key;
    if(u.reborn)repeat(u.reborn,()=>leave(k,1));
    if(u.stand)repeat(u.stand,()=>{const v=spawn(g,p,k,'desperateStand');if(v)v.hp=1;});
    if(u.hats)repeat(u.hats,()=>get(g,p,'explorersHat',k));
    if(u.infest)repeat(u.infest,()=>copyRandom(g,p,tribePool('BEAST'),'infest'));
    if(u.inherited)rattle(g,p,{...u,key:u.inherited,inherited:null,reborn:0,hats:0,infest:0,stand:0});
    if(u.silenced)return;
    switch(k){
      case 'anubarAmbusher':random(g,live(p).filter(v=>v!==u),v=>returnCard(g,row,v));break;
      case 'feugen':case 'stalagg':if(g.players.some(v=>v.fallen.includes(k==='feugen'?'stalagg':'feugen')))leave('thaddius',1);break;
      case 'malorne':shuffleIn(g,p,k,k);break;
      case 'toshley':get(g,p,pick(g,parts),k);break;
      case 'deathlord':random(g,q.deck.filter(unit),c=>recruit(g,q,q.deck,c));break;
      case 'explosiveSheep':damageAll(g,row,all(g),2);break;
      case 'sneedsOldShredder':leave(pick(g,pools.legendary).key,1);break;
      case 'dancingSwords':draw(g,q);break;
      case 'deadlyFork':get(g,p,'sharpFork',k);break;
      case 'backstreetLeper':damage(g,row,q,2);break;
      case 'weaselTunneler':shuffleIn(g,q,k,k);break;
      case 'meanstreetMarshal':if(u.atk>=2)draw(g,p);break;
      case 'sergeantSally':damageAll(g,row,live(q),u.atk);break;
      case 'shakyZipgunner':hand(g,p,unit,2);break;
      case 'bombSquad':damage(g,row,p,5);break;
      case 'jadeSwarmer':leave('jadeGolem',1);break;
      case 'primalfinChampion':for(const v of u.enchantments||[])get(g,p,v,k);break;
      case 'volatileElemental':random(g,live(q),v=>damage(g,row,v,3));break;
      case 'satedThreshadon':leave('fishFinisher',3);break;
      case 'shimmeringTempest':copyRandom(g,p,pools.classSpells('mage'),k);break;
      case 'devilsaurEgg':leave('devilFive',1);break;
      case 'eggnapper':leave('raptorSmall',2);break;
      case 'raptorHatchling':shuffleIn(g,p,'raptorBig',k);break;
      case 'giantAnaconda':random(g,p.hand.filter(big),c=>recruit(g,p,p.hand,c));break;
      case 'tortollanShellraiser':random(g,live(p).filter(v=>v!==u),v=>improve(v,1,1));break;
      case 'crystallineOracle':copyRandom(g,p,q.deck,k);break;
      case 'arfus':get(g,p,pick(g,dk),k);break;
      case 'boneBaron':repeat(2,()=>get(g,p,'skeleton',k));break;
      case 'fatespinner':if(u.fate==='harm')damageAll(g,row,all(g),3);else if(u.fate==='grow')buff(all(g),2,2);break;
      case 'arrogantCrusader':case 'vryghoul':if(g.active!==p.id)leave('zombieToken',1);break;
      case 'hadronox':for(const v of sample(g,p.fallen.filter(x=>cards[x].guard),LIMIT-p.board.length))leave(v,1);break;
      case 'abominableBowman':random(g,p.fallen.filter(x=>cards[x].race==='BEAST'),x=>leave(x,1));break;
      case 'explodingBloatbat':damageAll(g,row,live(q),2);break;
      case 'rattlingRascal':spawn(g,q,'largeSkeleton',k);break;
      case 'tickingAbomination':damageAll(g,row,live(p),5);break;
      case 'shallowGravedigger':copyRandom(g,p,pools.minions.filter(c=>c.deathrattle),k);break;
      case 'frozenChampion':copyRandom(g,p,pools.legendary,k);break;
      case 'skelemancer':if(g.active!==p.id)leave('giantSkeleton',1);break;
      case 'meatWagon':random(g,p.deck.filter(c=>unit(c)&&cards[c.key].atk<u.atk),c=>recruit(g,p,p.deck,c));break;
      case 'mountainfireArmor':if(g.active!==p.id)armor(g,row,p,6);break;
    }
  }
  function fallen(g,p,u){
    const q=g.players[1-p.id];
    p.lostTurn=[...(p.lostTurn||[]),u.key];
    for(const c of p.hand)if(c.key==='bolvarFordragon')c.extraAttack=(c.extraAttack||0)+1;
    for(const v of live(p)){
      if(active(v,'junkbot')&&tribe(u)==='MECHANICAL')improve(v,2,2);
      if(active(v,'backroomBouncer'))v.atk++;
      if(active(v,'necroticGeist'))spawn(g,p,'zombieToken',v.key);
    }
    if(tribe(u)==='MURLOC')draw(g,p,count(p,'siltfinSpiritwalker'));
    repeat(count(q,'mekgineerThermaplugg'),()=>spawn(g,q,'leperGnome','mekgineerThermaplugg'));
  }
  function damaged(g,row,u){
    const p=owner(g,u);if(!p||u.silenced)return;
    if(u===p&&g.active===p.id)buff(live(p).filter(v=>active(v,'floatingWatcher')),2,2);
    if(u.key==='mechBearCat')get(g,p,pick(g,parts),u.key);
    if(u.key==='gahzrilla')u.atk*=2;
    if(u.key==='nightHowler')u.atk+=2;
    if(u.key==='howlfiend')discard(g,p,1);
    if(active(u,'valkyrSoulclaimer'))spawn(g,p,'zombieToken',u.key);
    if(active(u,'rotface'))spawn(g,p,pick(g,pools.legendary).key,u.key);
  }
  function healed(g,v,n){
    const p=owner(g,v);if(!p)return;
    if(active(v,'manaGeode'))spawn(g,p,'crystalSmall',v.key);
    if(v===p){
      p.healed=true;
      repeat(count(p,'blackguard'),()=>random(g,live(g.players[1-p.id]),u=>hurt(g,p,'blackguard',u,n)));
    }
    if((g.boxDepth||0)>10)return;
    g.boxDepth=(g.boxDepth||0)+1;
    for(const side of g.players)repeat(count(side,'shadowboxer'),()=>hurt(g,side,'shadowboxer',pick(g,foes(g.players[1-side.id])),1));
    g.boxDepth--;
  }
  function shield(g,u){
    const p=owner(g,u);if(!p)return;
    if(p.gear?.key==='lightsSorrow')p.gear.atk++;
    for(const v of live(p))if(active(v,'bolvarFireblood'))v.atk+=2;
  }
  function drawn(g,p,c){
    const q=g.players[1-p.id];
    buff(live(q).filter(v=>active(v,'daringReporter')),1,1);
    if(has(p,'shadowfiend'))c.delta=(c.delta||0)-count(p,'shadowfiend');
    if(c.key==='flameLeviathan')damageAll(g,turn(g,p,c.key),[...foes(p),...foes(q)],2);
    if(c.key==='mine'){hurt(g,p,'mine',p,10);if(p.hp>0)draw(g,p);return true;}
  }
  function discarded(g,p,c){
    p.discards=(p.discards||0)+1;
    quest(g,p,'lakkariSacrifice');
    if(c.key==='fistOfJaraxxus')spellDamage(g,turn(g,p,c.key),p,pick(g,foes(g.players[1-p.id])),spellPower(p).damage(4));
  }
  function summoned(g,p,u){
    const q=g.players[1-p.id],c=cards[u.key];
    if(tribe(u)==='MURLOC')quest(g,p,'uniteTheMurlocs');
    if(c.deathrattle)quest(g,p,'awakenTheMakers');
    if(attack(p,u)>=5)quest(g,p,'jungleGiants');
    if(c.battlecry)for(const card of p.hand)if(card.key==='blubberBaron')mark(card,1);
    if(p.gear?.key==='swordOfJustice'&&p.gear.uses>0){
      improve(u,1,1);if(--p.gear.uses===0)breakWeapon(g,p);
    }
    for(const v of live(p)){
      if(v===u||v.silenced||v.hp<=0)continue;
      if(v.key==='undertaker'&&c.deathrattle)improve(v,1,seasonId==='naxx'?1:0);
      if(v.key==='oneeyedCheat'&&tribe(u)==='PIRATE')v.hidden=true;
      if(v.key==='shipsCannon'&&tribe(u)==='PIRATE')hurt(g,p,v.key,pick(g,foes(q)),2);
      if(v.key==='cobaltGuardian'&&tribe(u)==='MECHANICAL')v.shield=true;
      if(v.key==='stewardOfDarkshire'&&u.hp===1)u.shield=true;
      if(v.key==='cryptLord')improve(v,0,1);
      if(v.key==='unlicensedApothecary')hurt(g,p,v.key,p,5);
      if(v.key==='spiritsingerUmbra'&&u.key!=='carnivorousCube')rattle(g,p,u);
    }
  }
  function played(g,p,q,d,u,t,row,price,listeners){
    if(d.deck!=='neutral'&&!pools.belongs(d,p.heroClass))p.offClass=(p.offClass||0)+1;
    if(d.type==='Unit'&&d.cost===1)quest(g,p,'theMarshQueen');
    if(d.type==='Unit'&&d.race==='BEAST')repeat(p.stampede||0,()=>copyRandom(g,p,tribePool('BEAST'),'stampede'));
    if(d.type==='Trap')repeat(count(p,'professorPutricide'),()=>{
      if(p.traps.length<5)random(g,pools.spells.filter(c=>c.type==='Trap'&&c.deck==='hunter'&&!p.traps.includes(c.key)),c=>setTrap(p,c.key,'professorPutricide'));
    });
    if(isSpell(d)){
      if(t?.key&&p.board.includes(t)){
        quest(g,p,'theLastKaleidosaur');
        if(active(t,'primalfinChampion'))t.enchantments=[...(t.enchantments||[]),d.key];
        if(active(t,'theVoraxx')){
          const plant=spawn(g,p,'plant',t.key,p.board.indexOf(t)+1);
          if(plant)resolve(g,p,q,d.key,plant,null,row.branch,turn(g,p,d.key));
        }
      }
      repeat(p.loading||0,()=>copyRandom(g,p,pools.classCards('hunter'),'lockAndLoad'));
      if(d.key==='lockAndLoad')p.loading=(p.loading||0)+1;
    }
    for(const v of listeners){
      if(!p.board.includes(v)||v.silenced||v.hp<=0)continue;
      if(v.key==='keeningBanshee')p.deck.splice(0,3);
      if(v.key==='unboundElemental'&&(d.overload||['bolt','storm','wolves','golem'].includes(d.key)))improve(v,1,1);
      if(isSpell(d)){
        if(v.key==='gazlowe'&&price===1)copyRandom(g,p,tribePool('MECHANICAL'),v.key);
        if(v.key==='redManaWyrm')v.atk+=2;
        if(v.key==='auctionmasterBeardo')p.powerUsed=false;
      }
      if(u&&p.board.includes(u)){
        if(v.key==='hobgoblin'&&d.atk===1)improve(u,2,2);
        if(v.key==='animatedBerserker')hurt(g,p,v.key,u,1);
      }
    }
    if(u){
      if(p.board.includes(u)&&p.board.length>=4&&reveal(g,q,'sacredTrial'))destroy(g,row,u);
      if(q.hand.some(unit)&&reveal(g,q,'hiddenCache'))hand(g,q,unit,2);
    }
    for(const v of live(q)){
      if(v.silenced)continue;
      if(v.key==='felReaver')q.deck.splice(0,3);
      if(isSpell(d)){
        if(v.key==='stonesplinterTrogg')v.atk++;
        if(v.key==='burlyRockjawTrogg')v.atk+=2;
        if(v.key==='tradePrinceGallywix'&&d.key!=='gallywixCoin'){get(g,q,d.key,v.key);get(g,p,'gallywixCoin',v.key);}
        if(v.key==='troggzorTheEarthinator')spawn(g,q,'burlyRockjawTrogg',v.key);
      }
      if(v.key==='swampKingDred'&&u?.hp>0&&p.board.includes(u)&&!v.frozen){
        const r=turn(g,q,v.key),a=attack(p,u);
        E.onCombat(g,r,v,damage(g,r,u,attack(q,v)));E.onCombat(g,r,u,damage(g,r,v,a));
      }
    }
    if(p.dk==='valeeraTheHollow'&&d.key!=='valeeraTheHollow')
      for(const c of p.hand)if(c.reflection)Object.assign(c,{key:d.key,createdBy:p.dk});
  }
  function beforeAttack(g,p,q,a,t){
    if(a.glory!=null)heal(g,turn(g,g.players[a.glory],'powerWordGlory'),g.players[a.glory],g.players[a.glory],4);
    if(!a.silenced&&a.key==='wretchedTiller')hurt(g,p,a.key,q,2);
    if(active(a,'genzoTheShark'))for(const v of [p,q])draw(g,v,Math.max(0,3-v.hand.length));
    if(t===q&&q.traps.includes('misdirection')){
      const other=[...foes(p),...live(q)].filter(v=>v!==a);
      if(other.length){reveal(g,q,'misdirection');return pick(g,other);}
    }
    if(t!==q&&q.board.length<LIMIT&&reveal(g,q,'venomstrikeTrap'))spawn(g,q,'venomCobra','venomstrikeTrap');
    return t;
  }
  function combat(g,p,q,row,a,t,hit){
    const k=a===p?p.gear?.key:a.silenced?'':a.key;
    if(t===q&&q.board.length<LIMIT&&reveal(g,q,'bearTrap'))spawn(g,q,'bearGuardian','bearTrap');
    if(t.key&&['shadowmourne','foeReaper4000','caveHydra'].includes(k)){
      const line=owner(g,t)?.board||[],i=line.indexOf(t),n=a===p?gearAttack(p)+p.tempAttack:attack(p,a);
      for(const v of [line[i-1],line[i+1]])if(v)damage(g,row,v,n);
    }
    if(a===p&&p.gear){
      if(hit&&t.key&&(p.gear.poison||k==='iceBreaker'&&t.frozen))destroy(g,row,t);
      if(hit&&p.gear.lifesteal)heal(g,row,p,p,hit.amount);
      if(k==='vinecleaver')repeat(2,()=>spawn(g,p,'recruit',k));
      if(k==='piranhaLauncher')spawn(g,p,'piranha',k);
      if(k==='brassKnuckles')hand(g,p,unit,1);
    }
    if(k==='knuckles'&&t.key)damage(g,row,q,attack(p,a));
    if(k==='giantSandWorm'&&t.key&&t.hp<=0)a.hits=0;
    if(k==='lotusAssassin'&&t.key&&t.hp<=0)a.hidden=true;
    if(k==='lotusIllusionist'&&t===q&&a.hp>0)random(g,pools.portals[6],c=>transform(g,a,c.key,k));
    if(k==='windupBurglebot'&&t.key&&a.hp>0)draw(g,p);
    if(k==='frozenCrusher')a.frozen=true;
  }
  function begin(g,p){
    const q=g.players[1-p.id];
    p.veiled=false;
    for(const v of all(g)){
      if(v.corrupted===p.id)destroy(g,turn(g,p,'corruption'),v);
      if(v.claim===p.id){delete v.claim;steal(g,turn(g,p,'embraceDarkness'),p,q,v);}
      if(active(v,'microMachine'))v.atk++;
    }
    for(const c of p.hand)if(c.key==='moltenBlade'||c.blade){
      c.blade=true;c.key=pick(g,pools.weapons).key;c.createdBy='moltenBlade';
    }
    if(p.dk==='valeeraTheHollow')addToHand(g,p,{id:g.nextId++,key:'shadowReflection',reflection:true,createdBy:p.dk});
    repeat(p.cracks||0,()=>get(g,p,'headcrack','headcrack'));p.cracks=0;
    for(const v of live(p))if(!v.silenced)switch(v.key){
      case 'stoneskinGargoyle':heal(g,turn(g,p,v.key),p,v,v.maxHp);break;
      case 'felOrcSoulfiend':hurt(g,p,v.key,v,2);break;
      case 'drawInvention':destroy(g,turn(g,p,v.key),v);draw(g,p,3);break;
      case 'poultryInvention':random(g,all(g),t=>transform(g,t,'chicken',v.key));break;
      case 'mimironsHead':if(countRace(p,'MECHANICAL')>=3){
        const row=turn(g,p,v.key);
        for(const t of live(p))if(tribe(t)==='MECHANICAL')destroy(g,row,t);
        finish(g);spawn(g,p,'v07',v.key);
      }break;
    }
  }
  function end(g,p,q,u){
    const k=u.key,other=live(p).filter(v=>v!==u);
    switch(k){
      case 'ironSensei':random(g,other.filter(v=>tribe(v)==='MECHANICAL'),v=>improve(v,2,2));break;
      case 'vitalityTotem':case 'friendlyBartender':heal(g,turn(g,p,k),p,p,k==='vitalityTotem'?4:1);break;
      case 'illuminator':if(p.traps.length)heal(g,turn(g,p,k),p,p,4);break;
      case 'felCannon':random(g,all(g).filter(v=>tribe(v)!=='MECHANICAL'),v=>hurt(g,p,k,v,2));break;
      case 'obsidianDestroyer':spawn(g,p,'scarabPawn',k);break;
      case 'kabalTrafficker':copyRandom(g,p,tribePool('DEMON'),k);break;
      case 'grimestreetEnforcer':p.hand.filter(unit).forEach(c=>mark(c,1));break;
      case 'grimyGadgeteer':hand(g,p,unit,2);break;
      case 'cobaltScalebane':random(g,other,v=>v.atk+=3);break;
      case 'shadowAscendant':random(g,other,v=>improve(v,1,1));break;
      case 'repairInvention':random(g,[...foes(p),...foes(q)].filter(injured),v=>heal(g,turn(g,p,k),p,v,6));break;
      case 'buffInvention':random(g,all(g),v=>improve(v,1,1));break;
    }
  }
  function expire(g,p,q){
    if(p.nether)repeat(2,()=>spawn(g,p,'netherImp','netherPortal'));
    for(const side of [p,q]){
      for(const v of live(side)){
        if(active(v,'kelThuzad'))for(const key of side.lostTurn||[])spawn(g,side,key,v.key);
        if(active(v,'animaGolem')&&live(side).length===1)destroy(g,turn(g,side,v.key),v);
        if(active(v,'jeeves'))draw(g,p,Math.max(0,3-p.hand.length));
        if(v.divide){delete v.divide;clone(g,side,v,side.board.indexOf(v)+1,v.key);}
        delete v.noFace;delete v.protected;
      }
      side.lostTurn=[];side.healed=false;
    }
    p.hand=p.hand.filter(c=>!c.reflection);
    p.loading=p.stampede=0;
    p.bloodFish=p.shout=p.softShadow=p.protected=p.nextFreeSpell=false;
  }
  function equipped(g,p,q,key,t,row){
    switch(key){
      case 'kingsDefender':if(p.board.some(v=>v.guard))p.gear.uses++;break;
      case 'argentLance':if(joust(g,p,q,row))p.gear.uses++;break;
      case 'perditionsBlade':damage(g,row,t,p.played?2:1);break;
      case 'shadowblade':p.protected=true;break;
      case 'bloodRazor':damageAll(g,row,all(g),1);break;
    }
  }
  function broken(g,p,k){
    buff(live(p).filter(v=>active(v,'graveShambler')),1,1);
    if(k==='chargedHammer')newPower(p,k);
    if(k==='tentaclesForArms')get(g,p,k,k);
    if(k==='hammerOfTwilight')spawn(g,p,'twilightElemental',k);
    if(k==='bloodRazor')damageAll(g,turn(g,p,k),all(g),1);
  }
  function newPower(p,k){E.newPower(p,p.heroClass);p.dk=k;}
  function inspire(g,p,q){
    if(p.gear)p.gear.atk+=count(p,'orgrimmarAspirant');
    const row=reveal(g,q,'dartTrap');
    if(row)spellDamage(g,row,q,pick(g,foes(p)),spellPower(q).damage(5));
  }
  function take(g,p,q,group,c){
    const {key}=group,d=cards[c.key];
    if(key==='freeFromAmber'){spawn(g,p,c.key,key);return true;}
    if(key==='chitteringTunneler')hurt(g,p,key,p,d.cost);
    if(key==='aLightInTheDarkness')c.boost=1;
    if(key==='tortollanPrimalist'){
      const mode=d.choices&&pick(g,Object.keys(d.choices));
      const aim=targets(d,p,q,mode),target=aim.length?pick(g,aim):null;
      if(d.type==='Trap'){
        if(!p.traps.includes(d.key)&&p.traps.length<5)setTrap(p,d.key,key);
      }else if(!d.target||target||E.allowed(d,p,q,mode)==='none'){
        const row=turn(g,p,d.key);row.createdBy=key;
        resolve(g,p,q,d.key,target,null,mode,row);
      }
      return true;
    }
    return false;
  }
  function cast(g,p,q,k,t,u,mode,row,tools){
    const {hit,area,restore,call,gain,grant,show,newGear,other,choose,neighbours}=tools;
    const deal=(v,n)=>damage(g,row,v,n);
    const getDraw=()=>{const before=p.hand.length;draw(g,p);return p.hand[before];};
    const reduce=(c,n)=>{if(c)c.delta=(c.delta||0)-n;};
    const counts=(units,filter)=>units.filter(filter).length;
    const evolve=(n=1)=>repeat(n,()=>adapt(g,k,[u]));
    const enhance=(v,n)=>{if(v)improve(v,n,n);};
    const own=filter=>pools.choices(p.heroClass,filter);
    const costIs=n=>c=>c.type==='Unit'&&c.cost===n;
    const canRepeat=()=>g.phase==='play'&&p.hp>0&&q.hp>0;
    switch(k){
      case 'betrayal':for(const v of neighbours(t))deal(v,attack(owner(g,t),t));break;
      case 'sealOfLight':restore(p,4);p.tempAttack+=2;break;
      case 'holyFire':hit(t,5);restore(p,5);break;
      case 'mindControl':steal(g,row,p,q,t);break;
      case 'fistOfJaraxxus':hit(pick(g,foes(q)),4);break;
      case 'ancestorsCall':for(const side of [p,q])random(g,side.hand.filter(unit),c=>recruit(g,side,side.hand,c));break;
      case 'recycle':if(q.board.includes(t)){q.board.splice(q.board.indexOf(t),1);shuffleIn(g,q,t.key,k);}break;
      case 'commandingShout':p.shout=true;draw(g,p);break;
      case 'ancestralHealing':restore(t,t.maxHp);t.guard=true;break;
      case 'sealOfChampions':t.atk+=3;t.shield=true;break;
      case 'callPet':{const c=getDraw();if(tribe(c)==='BEAST')reduce(c,4);break;}
      case 'treeOfLife':for(const v of [...foes(p),...foes(q)])restore(v,v.maxHp);break;
      case 'burgle':repeat(2,()=>grant(pools.classCards(q.heroClass)));break;
      case 'frostShock':hit(t,1);t.frozen=true;break;
      case 'feignDeath':for(const v of live(p))if(p.board.includes(v))rattle(g,p,v);break;
      case 'rampage':enhance(t,3);break;
      case 'explosiveShot':case 'powershot':case 'grievousBite':
        for(const v of neighbours(t))hit(v,k==='grievousBite'?1:2);
        hit(t,k==='explosiveShot'?5:2);break;
      case 'enterTheColiseum':for(const side of [p,q]){
        const keep=sample(g,live(side),side.board.length).sort((a,b)=>attack(side,b)-attack(side,a))[0];
        for(const v of live(side))if(v!==keep)destroy(g,row,v);
      }break;
      case 'demonheart':if(p.board.includes(t)&&tribe(t)==='DEMON')enhance(t,5);else hit(t,5);break;
      case 'farSight':reduce(getDraw(),3);break;
      case 'bouncingBlade':for(let i=0;i<80&&all(g).length;i++){const v=pick(g,all(g));hit(v,1);if(v.hp<=0)break;}break;
      case 'crush':case 'assassinate':destroy(g,row,t);break;
      case 'demonfuse':enhance(t,3);grow(q,1);break;
      case 'headcrack':hit(q,2);if(p.played)p.cracks=(p.cracks||0)+1;break;
      case 'gangUp':repeat(3,()=>shuffleIn(g,p,t.key,k));break;
      case 'avengingWrath':case 'spreadingMadness':{
        const both=k==='spreadingMadness',n=spellPower(p).damage(both?9:8);
        for(let i=0;i<n&&canRepeat();i++)spellDamage(g,row,p,pick(g,both?[...foes(q),...foes(p)]:foes(q)),1);break;
      }
      case 'cleave':case 'forkedLightning':case 'multiShot':area(sample(g,live(q),2),k==='multiShot'?3:2);break;
      case 'confuse':for(const v of all(g)){[v.hp,v.atk]=[attack(owner(g,v),v),v.hp];v.maxHp=v.hp;v.temp=0;}break;
      case 'senseDemons':repeat(2,()=>{if(p.deck.some(c=>tribe(c)==='DEMON'))drawWhere(g,p,c=>c.race==='DEMON');else gain('worthlessImp');});break;
      case 'blessingOfMight':t.atk+=3;break;
      case 'bolster':case 'strongshellScavenger':buff(live(p).filter(v=>v.guard),2,2);break;
      case 'ballOfSpiders':call('webspinner',3);break;
      case 'bestialWrath':temp(t,2);t.protected=true;break;
      case 'massDispel':for(const v of live(q))silence(g,v);draw(g,p);break;
      case 'blessedChampion':t.atk+=attack(owner(g,t),t);break;
      case 'drainLife':hit(t,2);restore(p,2);break;
      case 'ancestralKnowledge':draw(g,p,2);break;
      case 'shadowMadness':if(q.board.includes(t)&&p.board.length<LIMIT){steal(g,row,p,q,t);t.borrowed=k;t.ready=true;t.hits=0;}break;
      case 'sabotage':random(g,live(q),v=>destroy(g,row,v));if(p.played)breakWeapon(g,q);break;
      case 'sacrificialPact':destroy(g,row,t);restore(p,5);break;
      case 'resurrect':random(g,p.fallen,x=>call(x));break;
      case 'poisonSeeds':{
        const totals=g.players.map(v=>live(v).length);for(const v of all(g))destroy(g,row,v);finish(g);
        for(const v of [p,q])repeat(totals[v.id],()=>spawn(g,v,'treant',k));break;
      }
      case 'windfury':t.windfury=true;break;
      case 'hammerOfWrath':hit(t,3);draw(g,p);break;
      case 'arcaneShot':hit(t,2);break;
      case 'darkWispers':if(choose('wisps'))call('wisp',5);if(choose('guard')&&t){enhance(t,5);t.guard=true;}break;
      case 'mindBlast':hit(q,5);break;
      case 'powerWordGlory':t.glory=p.id;break;
      case 'darkBargain':for(const v of sample(g,live(q),2))destroy(g,row,v);discard(g,p,2);break;
      case 'reincarnate':{
        const side=owner(g,t),pos=side.board.indexOf(t);destroy(g,row,t);finish(g);summon(g,side,t.key,pos,{createdBy:k});break;
      }
      case 'holyWrath':{const c=p.deck[0];draw(g,p);if(c)hit(t,cards[c.key].cost);break;}
      case 'corruption':t.corrupted=p.id;break;
      case 'mindgames':call(pick(g,q.deck.filter(unit))?.key||'shadowBeast');break;
      case 'ancestralSpirit':case 'corpseRaiser':if(t)t.reborn=(t.reborn||0)+1;break;
      case 'convert':gain(t.key);break;
      case 'shadowform':newPower(p,['mindShatter','shadowform'].includes(p.dk)?'mindShatter':'shadowform');break;
      case 'mindVision':grant(q.hand);break;
      case 'cobraShot':hit(t,3);hit(q,3);break;
      case 'charge':t.ready=true;if(CWData.season.preOctoberNerfs)t.atk+=2;else t.noFace=true;break;
      case 'thistleTea':{const c=getDraw();if(c){gain(c.key);gain(c.key);}break;}
      case 'explorersHat':enhance(t,1);t.hats=(t.hats||0)+1;break;
      case 'journeyBelow':show(own(c=>c.deathrattle));break;
      case 'divineStrength':improve(t,1,2);break;
      case 'onTheHunt':hit(t,1);call('mastiff');break;
      case 'dOOM':{const vs=all(g);for(const v of vs)destroy(g,row,v);draw(g,p,vs.length);break;}
      case 'renounceDarkness':{
        const h=pick(g,['warrior','rogue','shaman','hunter','paladin','priest','mage','druid']);
        E.newPower(p,h);
        for(const c of [...p.hand,...p.deck])if(pools.belongs(cards[c.key],'warlock')){
          c.key=pick(g,pools.classCards(h)).key;c.delta=-1;c.createdBy=k;
        }
        break;
      }
      case 'protectTheKing':call('pawn',live(q).length);break;
      case 'stormcrack':hit(t,4);break;
      case 'embraceTheShadow':p.softShadow=true;break;
      case 'forbiddenShaping':randomUnit(g,p,p.mana,k);p.mana=0;break;
      case 'powerWordTentacles':improve(t,2,6);break;
      case 'everyfinIsAwesome':buff(live(p),2,2);break;
      case 'infest':for(const v of live(p))v.infest=(v.infest||0)+1;break;
      case 'forbiddenRitual':call('tentacleSmall',p.mana);p.mana=0;break;
      case 'bloodWarriors':for(const v of live(p).filter(injured))gain(v.key);break;
      case 'aLightInTheDarkness':show(own(c=>c.type==='Unit'));break;
      case 'karaKazham':call('candleToken');call('broomToken');call('potToken');break;
      case 'standAgainstDarkness':call('recruit',5);break;
      case 'smallTimeRecruits':case 'tolvirWarden':repeat(k==='tolvirWarden'?2:3,()=>drawWhere(g,p,costIs(1)));break;
      case 'smugglersRun':case 'grimestreetOutfitter':p.hand.filter(unit).forEach(c=>mark(c,1));break;
      case 'stolenGoods':hand(g,p,c=>unit(c)&&cards[c.key].guard,3);break;
      case 'callInTheFinishers':call('fishFinisher',4);break;
      case 'iKnowAGuy':show(own(pools.taunt));break;
      case 'lunarVisions':repeat(2,()=>{const c=getDraw();if(c&&unit(c))reduce(c,2);});break;
      case 'jadeShuriken':hit(t,2);if(p.played)jade(g,p,k);break;
      case 'findersKeepers':show(pools.overload);break;
      case 'smugglersCrate':hand(g,p,c=>tribe(c)==='BEAST',2);break;
      case 'pilferedPower':grow(p,live(p).length);break;
      case 'tidalSurge':hit(t,4);restore(p,4);break;
      case 'razorpetalVolley':gain('razorpetal');gain('razorpetal');break;
      case 'bloodbloom':p.bloodSpell=true;break;
      case 'corruptingMist':for(const v of all(g))v.corrupted=p.id;break;
      case 'dinomancy':newPower(p,k);break;
      case 'feedingTime':hit(t,3);call('tinyPtero',3);break;
      case 'stampede':p.stampede=(p.stampede||0)+1;break;
      case 'ironHide':armor(g,row,p,5);break;
      case 'evolvingSpores':adapt(g,k,live(p));break;
      case 'bindingHeal':restore(t,5);restore(p,5);break;
      case 'suddenGenesis':for(const v of live(p).filter(injured))clone(g,p,v,p.board.length,k);break;
      case 'freeFromAmber':show(own(c=>c.type==='Unit'&&c.cost>=8));break;
      case 'dinosize':stats(t,10);break;
      case 'envenomWeapon':if(p.gear)p.gear.poison=true;break;
      case 'exploreUnGoro':p.deck=p.deck.map(()=>({id:g.nextId++,key:'exploreCard',createdBy:k}));break;
      case 'exploreCard':show(own());break;
      case 'adaptation':adapt(g,k,[t]);break;
      case 'doomerang':if(p.gear){const key=p.gear.key;deal(t,gearAttack(p));p.gear=null;gain(key);}break;
      case 'devourMind':for(const c of sample(g,q.deck,3))gain(c.key);break;
      case 'rollTheBones':{let c;do{c=p.deck[0];draw(g,p);}while(c&&cards[c.key].deathrattle);break;}
      case 'toxicArrow':hit(t,2);if(t.hp>0)t.poison=true;break;
      case 'forgeOfSouls':case 'iceFishing':repeat(2,()=>drawWhere(g,p,c=>k==='forgeOfSouls'?c.type==='Weapon':c.race==='MURLOC'));break;
      case 'valeeraTheHollow':p.veiled=true;addToHand(g,p,{id:g.nextId++,key:'shadowReflection',reflection:true,createdBy:k});break;
      case 'embraceDarkness':t.claim=p.id;break;
      case 'avalanche':t.frozen=true;for(const v of neighbours(t))hit(v,3);break;
      case 'treachery':steal(g,row,q,p,t);break;
      case 'cryostasis':enhance(t,3);t.frozen=true;break;
      case 'leechingPoison':if(p.gear)p.gear.lifesteal=true;break;
      case 'scourgelordGarrosh':newGear('shadowmourne');break;
      case 'drainSoul':heal(g,row,p,p,damage(g,row,t,spellPower(p).damage(2))?.amount||0);break;
      case 'desperateStand':t.stand=(t.stand||0)+1;break;
      case 'gnash':armor(g,row,p,3);p.tempAttack+=3;break;
      case 'darkConviction':stats(t,3);break;
      case 'webweave':call('venomSpider',2);break;
      case 'deadMansHand':for(const c of p.hand)shuffleIn(g,p,c.key,k);break;
      case 'unwillingSacrifice':destroy(g,row,t);random(g,live(q),v=>destroy(g,row,v));break;
      case 'terrorscaleStalker':case 'playDead':rattle(g,p,t);break;
      case 'bringItOn':armor(g,row,p,10);q.hand.filter(unit).forEach(c=>reduce(c,2));break;
      case 'gallywixCoin':p.mana=Math.min(10,p.mana+1);break;
      case 'powerHorde':call(pick(g,['frostwolfGrunt','taurenWarrior','thrallmarFarseer','senjinShieldmasta','silvermoonGuardian','cairneBloodhoof']));break;
      case 'powerRogues':hit(t,4);draw(g,p);break;
      case 'powerMurloc':call('fishRecruit',3+roll(g,3));break;
      case 'netherPortal':p.nether=true;repeat(2,()=>spawn(g,p,'netherImp',k));break;
      case 'guardianOfKings':restore(p,6);break;
      case 'wailingSoul':other.forEach(v=>silence(g,v));break;
      case 'kingOfBeasts':u.atk+=counts(other,v=>tribe(v)==='BEAST');break;
      case 'enhanceoMechano':for(const v of other)v[pick(g,['windfury','guard','shield'])]=true;break;
      case 'madderBomber':repeat(6,()=>deal(pick(g,[...foes(p),...foes(q)].filter(v=>v!==u)),1));break;
      case 'felguard':p.maxMana=Math.max(0,p.maxMana-1);break;
      case 'screwjankClunker':case 'shadowSensei':case 'virmenSensei':enhance(t,2);break;
      case 'shadowbomber':case 'emeraldReaver':for(const v of [p,q])deal(v,k==='shadowbomber'?3:1);break;
      case 'kezanMystic':if(p.traps.length<5)random(g,q.traps.filter(x=>x&&!p.traps.includes(x)),x=>{
        q.traps.splice(q.traps.indexOf(x),1);setTrap(p,x,k);
      });break;
      case 'neptulon':repeat(4,()=>grant(tribePool('MURLOC')));break;
      case 'eliteTaurenChieftain':for(const v of [p,q])get(g,v,pick(g,['powerHorde','powerRogues','powerMurloc']),k);break;
      case 'metaltoothLeaper':buff(other.filter(v=>tribe(v)==='MECHANICAL'),2,0);break;
      case 'blingtron3000':for(const v of [p,q]){breakWeapon(g,v);E.weapon(v,pick(g,pools.weapons).key,k);}break;
      case 'gelbinMekkatorque':call(pick(g,['buffInvention','drawInvention','repairInvention','poultryInvention']));break;
      case 'gnomishExperimenter':{const c=getDraw();if(c&&unit(c)){c.key='chicken';c.createdBy=k;}break;}
      case 'toshley':gain(pick(g,parts));break;
      case 'anodizedRoboCub':improve(u,+choose('strike'),+choose('life'));break;
      case 'recombobulator':if(t)change(g,t,0,k);break;
      case 'upgradedRepairBot':improve(t,0,4);break;
      case 'groveTender':for(const v of [p,q]){if(choose('mana'))grow(v,1,true);if(choose('draw'))draw(g,v);}break;
      case 'shadyDealer':if(countRace(p,'PIRATE'))enhance(u,1);break;
      case 'druidOfTheFang':if(countRace(p,'BEAST'))transform(g,u,'fangSnake',k);break;
      case 'spellslinger':for(const v of [p,q])copyRandom(g,v,pools.spells,k);break;
      case 'hemetNesingwary':destroy(g,row,t);break;
      case 'echoingOoze':u.divide=true;break;
      case 'stablemaster':case 'deathspeaker':if(t)t.protected=true;break;
      case 'ironJuggernaut':shuffleIn(g,q,'mine',k);break;
      case 'goblinAutoBarber':if(p.gear)p.gear.atk++;break;
      case 'bombLobber':random(g,live(q),v=>deal(v,4));break;
      case 'lilExorcist':enhance(u,counts(live(q),api.hasDeath));break;
      case 'scarletPurifier':area(all(g).filter(api.hasDeath),2);break;
      case 'captainsParrot':drawWhere(g,p,c=>c.race==='PIRATE');break;
      case 'unearthedRaptor':if(t)u.inherited=t.inherited||t.key;break;
      case 'nightbaneTemplar':if(dragon(p))call('whelp',2);break;
      case 'forlornStalker':p.hand.filter(c=>unit(c)&&cards[c.key].deathrattle).forEach(c=>mark(c,1));break;
      case 'twilightFlamecaller':area(live(q),1);break;
      case 'desertCamel':for(const v of [p,q])random(g,v.deck.filter(c=>costIs(1)(cards[c.key])),c=>recruit(g,v,v.deck,c));break;
      case 'bladeOfCThun':if(t&&t.hp>0){
        const a=attack(owner(g,t),t),h=t.hp;
        p.cthunPower+=a;p.cthunHealth=(p.cthunHealth||0)+h-a;
        buff(live(p).filter(v=>v.key==='cthun'),a,h);destroy(g,row,t);
      }break;
      case 'grimestreetSmuggler':case 'donHanCho':hand(g,p,unit,k==='donHanCho'?5:1);break;
      case 'hobartGrapplehammer':for(const c of [...p.hand,...p.deck])if(cards[c.key].type==='Weapon')c.extraAttack=(c.extraAttack||0)+1;break;
      case 'inkmasterSolia':if(singleton(p))p.nextFreeSpell=true;break;
      case 'luckydoBuccaneer':if(gearAttack(p)>=3)enhance(u,4);break;
      case 'spikedHogrider':if(live(q).some(v=>v.guard))u.ready=true;break;
      case 'blowgillSniper':case 'firePlumePhoenix':deal(t,k==='blowgillSniper'?1:2);break;
      case 'toxicSewerOoze':if(q.gear&&--q.gear.uses<=0)breakWeapon(g,q);break;
      case 'gadgetzanSocialite':restore(t,2);break;
      case 'fightPromoter':if(live(p).some(v=>v.hp>=6))draw(g,p,2);break;
      case 'kunTheForgottenKing':if(choose('armor'))armor(g,row,p,10);if(choose('mana'))p.mana=Math.max(0,p.maxMana-p.locked);break;
      case 'grimestreetPawnbroker':hand(g,p,c=>cards[c.key].type==='Weapon',1);break;
      case 'hozenHealer':if(t)restore(t,t.maxHp);break;
      case 'kabalChemist':grant(pools.potionSpells);break;
      case 'leathercladHogleader':if(q.hand.length>=6)u.ready=true;break;
      case 'streetwiseInvestigator':for(const v of live(q))v.hidden=false;break;
      case 'madamGoya':if(t&&p.board.includes(t))random(g,p.deck.filter(unit),c=>{
        const i=p.board.indexOf(t);p.board.splice(i,1);
        p.deck.splice(p.deck.indexOf(c),1);shuffleIn(g,p,t.key,k);summon(g,p,c.key,i,c);
      });break;
      case 'grimestreetProtector':for(const v of neighbours(u))v.shield=true;break;
      case 'seadevilStinger':p.bloodFish=true;break;
      case 'bigTimeRacketeer':call('ogreSix');break;
      case 'bombSquad':deal(t,5);break;
      case 'wrathion':{let c;do{c=p.deck[0];draw(g,p);}while(c&&tribe(c)==='DRAGON');break;}
      case 'celestialDreamer':if(other.some(v=>attack(p,v)>=5))enhance(u,2);break;
      case 'tanarisHogchopper':if(!q.hand.length)u.ready=true;break;
      case 'defiasCleaner':if(t)silence(g,t);break;
      case 'dispatchKodo':deal(t,attack(p,u));break;
      case 'cryomancer':case 'coldwraith':if(foes(q).some(v=>v.frozen)){if(k==='cryomancer')enhance(u,2);else draw(g,p);}break;
      case 'kookyChemist':if(t){const a=attack(owner(g,t),t);t.temp=0;t.atk=t.hp;t.hp=t.maxHp=a;}break;
      case 'manicSoulcaster':if(t)shuffleIn(g,p,t.key,k);break;
      case 'biteweed':enhance(u,p.played);break;
      case 'stoneSentinel':if(p.lastElemental)call('littleElemental',2);break;
      case 'elderLongneck':if(p.hand.some(big))evolve();break;
      case 'chitteringTunneler':case 'tortollanPrimalist':show(pools.classSpells(p.heroClass));break;
      case 'lightfusedStegodon':adapt(g,k,other.filter(v=>v.key==='recruit'));break;
      case 'verdantLongneck':case 'orneryDirehorn':case 'pterrordaxHatchling':evolve();break;
      case 'mirageCaller':if(t)clone(g,p,t,p.board.indexOf(u)+1,k,true);break;
      case 'blazecaller':if(t&&p.lastElemental)deal(t,5);break;
      case 'ravasaurRunt':if(other.length>=2)evolve();break;
      case 'ozruk':improve(u,0,5*(p.lastCount||0));break;
      case 'volcanosaur':evolve(2);break;
      case 'ravenousPterrordax':if(t&&t.hp>0){destroy(g,row,t);evolve(2);}break;
      case 'corneredSentry':repeat(3,()=>spawn(g,q,'raptorSmall',k));break;
      case 'chargedDevilsaur':u.noFace=true;break;
      case 'tortollanForager':grant(pools.minions.filter(c=>c.atk>=5));break;
      case 'kingMosh':for(const v of all(g).filter(injured))destroy(g,row,v);break;
      case 'tolvirStoneshaper':if(p.lastElemental)u.guard=u.shield=true;break;
      case 'shellshifter':transform(g,u,choose('turtle')?'turtleForm':'wildHunt',k);
        if(choose('cat')&&choose('turtle')){stats(u,5);u.hidden=true;}break;
      case 'firePlumeHarbinger':p.hand.filter(c=>tribe(c)==='ELEMENTAL').forEach(c=>reduce(c,1));break;
      case 'brightEyedScout':{const c=getDraw();if(c)c.delta=5-cards[c.key].cost;break;}
      case 'steamSurger':if(p.lastElemental)gain('flameGeyser');break;
      case 'hemetJungleHunter':p.deck=p.deck.filter(c=>cards[c.key].cost>3);break;
      case 'thunderLizard':if(p.lastElemental)evolve();break;
      case 'phantomFreebooter':if(p.gear)improve(u,gearAttack(p),p.gear.uses);break;
      case 'furnacefireColossus':for(const c of [...p.hand])if(cards[c.key].type==='Weapon'){
        p.hand.splice(p.hand.indexOf(c),1);improve(u,cards[c.key].atk+(c.extraAttack||0),cards[c.key].hp);discarded(g,p,c);
      }break;
      case 'princeTaldaram':if(t){E.copyBody(u,t);stats(u,3);}break;
      case 'acherusVeteran':if(t)t.atk++;break;
      case 'tuskarrFisherman':if(t)t.magic=(t.magic||0)+1;break;
      case 'tombLurker':random(g,[...p.grave,...q.grave],gain);break;
      case 'fatespinner':u.fate=mode;break;
      case 'hyldnirFrostrider':for(const v of other)v.frozen=true;break;
      case 'stitchedTracker':show(findCards(p.deck.filter(unit).map(c=>c.key)));break;
      case 'brrrloc':if(t)t.frozen=true;break;
      case 'sanguineReveler':if(t&&t.hp>0){destroy(g,row,t);enhance(u,2);}break;
      case 'lilianVoss':for(const c of p.hand)if(isSpell(cards[c.key]))random(g,pools.classSpells(q.heroClass),v=>Object.assign(c,{key:v.key,delta:0,createdBy:k}));break;
      case 'princeKeleseth':if(!p.deck.some(c=>cards[c.key].cost===2))p.deck.filter(unit).forEach(c=>mark(c,1));break;
      case 'gnomeferatu':q.deck.shift();break;
      case 'fallenSunCleric':enhance(t,1);break;
      case 'rattlingRascal':call('largeSkeleton');break;
      case 'sindragosa':spawn(g,p,'frozenChampion',k,p.board.indexOf(u));call('frozenChampion');break;
      case 'deathaxePunisher':hand(g,p,c=>unit(c)&&cards[c.key].lifesteal,2);break;
      case 'grimNecromancer':call('skeleton',2);break;
      case 'plagueScientist':if(t&&p.played)t.poison=true;break;
      case 'spectralPillager':if(t&&p.played)deal(t,p.played);break;
      case 'wickedSkeleton':enhance(u,p.losses||0);break;
      case 'sunborneValkyr':buff(neighbours(u),0,2);break;
      case 'howlingCommander':drawWhere(g,p,c=>c.type==='Unit'&&c.shield);break;
      case 'archbishopBenedictus':for(const c of q.deck)shuffleIn(g,p,c.key,k);break;
      case 'deathRevenant':enhance(u,counts(all(g),injured));break;
      case 'brood':draw(g,p);break;
      case 'megafin':repeat(10-p.hand.length,()=>grant(tribePool('MURLOC')));break;
      case 'galvadon':evolve(5);break;
      case 'amara':p.hp=p.maxHp=40;break;
      case 'barnabus':for(const c of p.deck.filter(unit))c.free=true;break;
      case 'carnassa':repeat(15,()=>shuffleIn(g,p,'brood',k));break;
    }
  }
  return {cast,summoned,played,begin,end,expire,death,fallen,damaged,healed,drawn,discarded,shield,equipped,broken,
    combat,beforeAttack,take,inspire};
}
