// Mechanics for the October random pools. This module has no browser dependencies.
// Hooks share the regular match state, event log and seeded random generator.
function poolRules(api){
  const {cards,pools}=CWData;
  const {roll,pick,shuffle,draw,damage,damageAll,destroy,armor,buff,event,note,result,addToHand,summon,setTrap,
    has,attack,magic,heroAttack,gearAttack,offer,discover,shuffleIn,empower,lock,grow,resolve,finish,LIMIT}=api;
  const live=p=>p.board.filter(v=>v.hp>0);
  const other=(p,u)=>live(p).filter(v=>v!==u);
  const active=(u,key)=>u && !u.silenced && u.hp>0 && u.key===key;
  const count=(p,key)=>p.board.filter(v=>active(v,key)).length;
  const tribe=u=>u?.race||cards[u?.key]?.race;
  const countRace=(p,r)=>p.board.filter(u=>u.hp>0&&tribe(u)===r).length;
  const dragon=p=>p.hand.some(c=>tribe(c)==='DRAGON');
  const owner=(g,t)=>t?.id<2?t:g.players.find(p=>p.board.includes(t));
  const card=(g,key,createdBy)=>({key,id:g.nextId++,createdBy});
  const get=(g,p,key,createdBy,delta=0)=>{if(key)addToHand(g,p,{...card(g,key,createdBy),delta});};
  // Separate new summons from cards moved out of a hand or deck.
  const spawn=(g,p,key,createdBy,where)=>summon(g,p,key,where,{createdBy});
  const enemies=q=>[q,...live(q)];
  const all=g=>g.players.flatMap(live);
  const choice=(g,items,fn)=>{if(items.length)fn(pick(g,items));};
  const weapon=(g,p,key,createdBy)=>{
    const c=cards[key];p.gear={key,id:g.nextId++,atk:c.atk+count(p,'buccaneer'),uses:c.hp};
    if(createdBy)p.gear.createdBy=createdBy;
  };
  const blast=(g,row,q,n)=>damage(g,row,pick(g,enemies(q)),n);
  const volley=(g,row,p,q,n)=>{
    for(let i=0;i<n&&q.hp>0;i++)api.spellDamage(g,row,p,pick(g,enemies(q)),1);
  };
  const plus=(u,a,h)=>{if(u)buff([u],a,h);};
  const temp=(u,n)=>{u.atk+=n;u.temp=(u.temp||0)+n;};
  const randomUnit=(g,p,cost,createdBy)=>{
    if(p.board.length>=LIMIT)return;
    const pool=pools.portals[cost]||pools.minions.filter(c=>c.cost===cost);
    if(pool.length)return spawn(g,p,pick(g,pool).key,createdBy);
  };
  function transform(g,t,key,createdBy){
    const c=cards[key],id=t.id,fresh=t.fresh,hits=t.hits||0;
    for(const prop of Object.keys(t))delete t[prop];
    Object.assign(t,{key,id,atk:c.atk,hp:c.hp,maxHp:c.hp,fresh,hits,ready:!hits&&(!fresh||!!c.swift),
      guard:!!c.guard,shield:!!c.shield,hidden:!!c.hidden});
    if(createdBy)t.createdBy=createdBy;
    if(owner(g,t)?.core)t.atk=t.hp=t.maxHp=5;
  }
  function silence(g,t){
    const c=cards[t.key],hp=Math.min(t.hp,c.hp),{fresh,ready,hits}=t;
    transform(g,t,c.key,t.createdBy);
    Object.assign(t,{hp,guard:false,shield:false,hidden:false,silenced:true,ready:!fresh&&(!hits||ready)});
  }
  function copyBody(copy,t,small=false){
    const id=copy.id;
    for(const prop of Object.keys(copy))delete copy[prop];
    Object.assign(copy,t,{id,fresh:true,hits:0,ready:!!(cards[t.key].swift||t.swift)&&!t.silenced});
    delete copy.createdBy;
    if(small)Object.assign(copy,{hp:1,atk:1,maxHp:1,temp:0,auraHp:0});
  }
  function clone(g,p,t,spot,createdBy,small=false){
    if(t)return summon(g,p,t.key,spot,{small,copy:t,createdBy});
  }
  function returnCard(g,row,u,delta=0){
    const p=owner(g,u);
    if(!p)return;
    if(p.hand.length>=10){destroy(g,row,u);return;}
    result(g,row,u,'returned');p.board.splice(p.board.indexOf(u),1);get(g,p,u.key,u.createdBy,delta);
  }
  function take(g,row,p,q,t){
    if(!t || p.board.length>=LIMIT || !q.board.includes(t))return;
    q.board.splice(q.board.indexOf(t),1);t.ready=false;t.fresh=true;
    p.board.push(t);result(g,row,t,'stolen');
  }
  function heal(g,row,p,t,n){
    if(!t||t.hp<=0)return;
    if(p.softShadow||has(p,'auchenaiSoulpriest'))return damage(g,row,t,n);
    const gain=Math.min(n,(t.maxHp||30)-t.hp);
    if(gain<=0)return;
    t.hp+=gain;result(g,row,t,'heal',gain);event(g,'hp',t.id,gain);
      api.kobolds()?.upgrade(p,'pearl',gain);
    api.extras()?.healed(g,t,gain);
    for(const hero of g.players)for(const u of live(hero)){
      if(u.silenced)continue;
      if(u.key==='lightwarden'||u.key==='holyChampion')u.atk+=2;
      if(u.key==='northshireCleric'&&t.id>=2){hero.pendingDraws++;hero.clericDraws=(hero.clericDraws||0)+1;}
      if(u.key==='hoodedAcolyte')empower(hero,row,1);
    }
  }
  function swapStats(t,v){[t.atk,v.atk]=[v.atk,t.atk];[t.hp,v.hp]=[v.hp,t.hp];t.maxHp=t.hp;v.maxHp=v.hp;}
  function joust(g,p,q,row,drawWinner=false){
    const reveal=hero=>{
      const found=hero.deck.filter(c=>cards[c.key].type==='Unit');
      return found.length?pick(g,found):null;
    };
    const mine=reveal(p),theirs=reveal(q),a=cards[mine?.key],b=cards[theirs?.key];
    row.msg+=' · '+(a?.name||'—')+' vs '+(b?.name||'—');
    const won=!!a && (!b || a.cost>b.cost);
    if(won && drawWinner)drawn(g,p,p.deck.splice(p.deck.indexOf(mine),1)[0]);
    return won;
  }
  function allowed(d,p,q,mode){
    switch(d.target){
      case 'fourAllies':return p.board.length>=4?'character':'none';
      case 'dragonInHand':return dragon(p)?'character':'none';
      case 'kcDragonHeld':return dragon(p)?'minion':'none';
      case 'smallFoe':return dragon(p)?'weak':'none';
      case 'legend':return dragon(p)?'legendary':'none';
      case 'elementalLast':return p.lastElemental?'character':'none';
      case 'noThree':return (p.taldaramBlocked??p.deck.some(c=>cards[c.key].cost===3))?'none':'minion';
      case 'comboAlly':return p.played?'ally':'none';
      case 'combo':return p.played?'minion':'none';
      case 'comboCharacter':return p.played?'character':'none';
      case 'secretCharacter':return p.traps.length?'character':'none';
    }
    if(d.key==='darkWispers'&&mode==='wisps')return 'none';
    if(d.key==='keeperOfTheGrove'&&mode==='silence')return 'minion';
    if((d.key==='starfall'&&mode==='area')||(d.key==='ancientOfLore'&&mode==='draw'))return 'none';
    return d.target;
  }
  function specializedTargets(tag,p,q,enemy){
    const both=[...enemy,...p.board];
    switch(tag){
      case 'kcDragon':return both.filter(v=>tribe(v)==='DRAGON');
      case 'kcSmall':return both.filter(v=>api.attack(p.board.includes(v)?p:q,v)<=1);
      case 'foeMinion':return enemy;
      case 'injured':return both.filter(u=>u.hp<u.maxHp);
      case 'stealthAlly':return p.board.filter(u=>u.hidden);
      case 'anyBeast':return both.filter(u=>tribe(u)==='BEAST');
      case 'anyDeath':return both.filter(api.hasDeath);
      case 'friendlyCharacter':return [...p.board,p];
      case 'smallAttack':return both.filter(u=>attack(p.board.includes(u)?p:q,u)<=3);
      case 'fiveAttack':return both.filter(u=>attack(p.board.includes(u)?p:q,u)>=5);
      case 'frozenMinion':return both.filter(u=>u.frozen);
      case 'pirate':return both.filter(u=>tribe(u)==='PIRATE');
      case 'myMurloc':return p.board.filter(u=>tribe(u)==='MURLOC');
      case 'undamaged':return [q,...both,p].filter(u=>u.hp===u.maxHp);
      case 'undamagedMinion':return both.filter(u=>u.hp===u.maxHp);
      case 'ally':return p.board;
      case 'demon':return both.filter(u=>tribe(u)==='DEMON');
      case 'murloc':return both.filter(u=>tribe(u)==='MURLOC');
      case 'mech':return p.board.filter(u=>tribe(u)==='MECHANICAL');
      case 'big':return both.filter(u=>attack(p.board.includes(u)?p:q,u)>=7);
      case 'hero':return [q,p];
      case 'weak':return enemy.filter(u=>attack(q,u)<=3);
      case 'steal':return enemy.filter(u=>attack(q,u)<=2);
      case 'legendary':return both.filter(u=>cards[u.key].rarity==='Legendary');
      case 'death':return p.board.filter(api.hasDeath);
      case 'guard':return enemy.filter(u=>u.guard);
      default:return [];
    }
  }
  function auraAttack(p,u){
    const race=tribe(u);
    let n=cards.sneakyDevil?other(p,u).filter(v=>active(v,'sneakyDevil')).length:0;
    if(!u.silenced){
      if(p.defending)n+=({tarCreeper:2,tarLord:4,tarLurker:3})[u.key]||0;
      if(u.key==='goblinSapper'&&p.opposingHand>=6)n+=4;
      if(u.key==='oldMurkEye')n+=Math.max(0,countRace(p,'MURLOC')+(p.opposingFish||0)-1);
      if(u.key==='bloodQueenLanathel')n+=p.discards||0;
      if(u.key==='recruit')n+=count(p,'warhorseTrainer');
      if(u.key==='smallTimeBuccaneer'&&p.gear)n+=2;
      if(u.key==='cogmaster'&&countRace(p,'MECHANICAL'))n+=2;
      if((cards[u.key].swift||u.swift)&&!CWData.season?.warsongCharge)n+=count(p,'warsongCommander');
    }
    for(const v of p.board){
      if(race==='DEMON'&&v!==u&&active(v,'malGanis'))n+=2;
      if(v===u||v.hp<=0||v.silenced)continue;
      if(v.key==='raidLeader'||v.key==='stormwindChampion'||v.key==='leokk')n++;
      if(v.key==='direWolfAlpha'&&Math.abs(p.board.indexOf(u)-p.board.indexOf(v))===1)n++;
      if(v.key==='timberWolf'&&race==='BEAST')n++;
      if(v.key==='southseaCaptain'&&race==='PIRATE')n++;
      if(v.key==='grimscaleOracle'&&race==='MURLOC')n++;
      if(v.key==='murlocWarleader'&&race==='MURLOC')n+=2;
    }
    return n;
  }
  function sync(g){
    for(const p of g.players){
      const q=g.players[1-p.id];
      p.otherMagic=count(q,'jungleMoonkin')*2;
      p.otherTax=count(q,'manaWraith');
      p.otherSize=q.board.length;
      if(CWData.season){
        p.defending=g.active!==p.id;p.opposingHand=q.hand.length;p.opposingFish=countRace(q,'MURLOC');
        p.extraSpellTax=count(q,'doomedApprentice')+2*count(q,'nerubianUnraveler');
        p.cryTax=2*count(q,'nerubarWeblord');p.powerLocked=has(q,'mindbreaker');
        for(const v of live(p)){
          if(v.frozen&&!v.freezeObserved)for(const side of g.players)for(const m of live(side))
            if(m!==v&&active(m,'moorabi'))get(g,side,v.key,m.key);
          v.freezeObserved=!!v.frozen;
        }
      }
      for(const u of live(p)){
        const n=other(p,u).filter(v=>active(v,'stormwindChampion')||
          (active(v,'southseaCaptain')&&tribe(u)==='PIRATE')||
          (CWData.seasonId!=='kc'&&active(v,'murlocWarleader')&&tribe(u)==='MURLOC')).length+(tribe(u)==='DEMON'?2*other(p,u).filter(v=>active(v,'malGanis')).length:0);
        if(n!==(u.auraHp||0)){
          const change=n-(u.auraHp||0);u.auraHp=n;u.maxHp+=change;
          u.hp=Math.min(u.maxHp,u.hp+Math.max(0,change));
        }
      }
    }
  }
  function price(p,c,card,cost){
    if(card.free)return 0;
    if(c.key==='happyGhoul'&&p.healed)return 0;
    if(c.key==='crush'&&p.board.some(v=>v.hp<v.maxHp))cost-=4;
    if(c.key==='clockworkGiant')cost-=p.opposingHand||0;
    if(c.key==='snowfuryGiant')cost-=p.overloaded||0;
    if(c.key==='everyfinIsAwesome')cost-=countRace(p,'MURLOC');
    if(c.key==='obsidianShard')cost-=p.offClass||0;
    if(c.deathrattle)cost-=2*count(p,'corpseWidow');
    if(c.battlecry&&c.type==='Unit')cost+=2*count(p,'nerubarWeblord')+(p.cryTax||0);
    // Before the 2017 cost-order change, Giant discounts did not follow this override.
    if(has(p,'nagaSeaWitch')&&!(p.freeSpells&&['Spell','Trap'].includes(c.type)))return 5;
    if(c.type==='Unit'){
      if(has(p,'aviana'))cost=1;
      if(c.race==='MECHANICAL')cost-=count(p,'mechwarper');
      cost+=2*count(p,'emeraldHiveQueen');
      if(c.key==='kabalCrystalRunner')cost-=2*(p.secretsPlayed||0);
      if(c.key==='secondRateBruiser'&&p.otherSize>=3)cost-=2;
      if(c.race==='DRAGON')cost-=p.dragonDiscount||0;
      cost+=3*count(p,'ventureCoMercenary')+count(p,'manaWraith')+(p.otherTax||0);
      if(!p.playedMinions)cost-=count(p,'pintsizedSummoner');
      if(c.key==='seaGiant')cost-=p.board.length+(p.otherSize||0);
      if(c.key==='mountainGiant')cost-=Math.max(0,p.hand.length-1);
      if(c.key==='moltenGiant')cost-=Math.max(0,(p.maxHp||30)-p.hp);
      if(c.key==='frostGiant')cost-=p.powers||0;
      if(c.key==='volcanicDrake'||c.key==='volcanicLumberer')cost-=p.losses||0;
      if(c.key==='dreadCorsair')cost-=gearAttack(p);
      if(c.key==='skycapnKragg')cost-=countRace(p,'PIRATE');
      const portals=count(p,'summoningPortal');
      if(portals&&cost>0)cost=Math.max(1,cost-2*portals);
    }
    if(c.type==='Weapon')cost-=2*count(p,'blackwaterPirate');
    if(c.type==='Spell'||c.type==='Trap'){
      cost+=(p.extraSpellTax||0)+2*count(p,'nerubianUnraveler');
      if(p.nextFreeSpell||p.freeSpells||p.freeSecret&&c.type==='Trap')return 0;
      cost+=(p.spellTax||0)-count(p,'sorcerersApprentice')-count(p,'radiantElemental')-(p.prepared?3:0);
      if(c.key==='dragonsBreath')cost-=p.losses||0;
    }
    return Math.max(0,cost);
  }
  function canSwing(p,u){
    if(u.frozen || u.hp<=0 || (u.hits||0)>=swings(u))return false;
    if(!u.silenced){
      if(u.asleep||u.key==='ironwoodGolem'&&p.armor<3||u.key==='gemstuddedGolem'&&p.armor<5)return false;
      if(cards[u.key].stationary&&!u.awake)return false;
      if(u.key==='eerieStatue'&&p.board.length+(p.otherSize||0)>1)return false;
      if(u.key==='silithidSwarmer'&&!p.heroHits)return false;
      if(u.key==='southseaDeckhand'&&u.fresh)return !!(p.gear||u.swift);
    }
    return u.ready || ((u.hits||0)===1 && swings(u)>1) ||
      (u.fresh && !u.hits && tribe(u)==='BEAST' && has(p,'tundraRhino'));
  }
  function swings(u){
    if(!u.silenced&&u.key==='v07')return 4;
    return u.windfury||u.tempWind||(!u.silenced&&(cards[u.key].windfury||u.key==='ragingWorgen'&&u.hp<u.maxHp))?2:1;
  }
  function onSummon(g,p,u){
    if(tribe(u)==='BEAST')for(const c of p.hand)if(c.key==='knightOfTheWild')c.delta=(c.delta||0)-1;
    for(const v of other(p,u)){
      if(v.silenced)continue;
      if(v.key==='starvingBuzzard'&&tribe(u)==='BEAST')draw(g,p);
      if(v.key==='murlocTidecaller'&&tribe(u)==='MURLOC')v.atk++;
    }
  }
  function afterSummon(g,p,u,listeners=other(p,u)){
    for(const v of listeners){
      if(v===u||v.silenced||v.hp<=0||!p.board.includes(v))continue;
      if(v.key==='darkshireCouncilman')v.atk++;
      if(v.key==='addledGrizzly')plus(u,1,1);
      if(v.key==='knifeJuggler' && !(g.depth>16)){
        g.depth=(g.depth||0)+1;
        blast(g,note(g,p,cards[v.key].name,v.key),g.players[1-p.id],1);
        g.depth--;
      }
    }
  }
  function onDamage(g,row,u,amount,wave){
    if(!u.key || (g.depth||0)>16)return;
    const p=owner(g,u);if(!p)return;
    const q=g.players[1-p.id];
    g.depth=(g.depth||0)+1;
    const smiths=wave?.[p.id].smiths??(count(p,'armorsmith')+Number(u.key==='armorsmith'&&!u.silenced&&u.hp<=0));
    if(smiths)armor(g,row,p,smiths);
    for(const side of g.players)for(const v of side.board)if(active(v,'frothingBerserker'))v.atk++;
    if(!u.silenced)switch(u.key){
      case 'wrathguard':damage(g,row,p,amount);break;
      case 'impGangBoss':spawn(g,p,'littleImp',u.key,p.board.indexOf(u)+1);break;
      case 'dragonEgg':spawn(g,p,'blackWhelp',u.key,p.board.indexOf(u)+1);break;
      case 'axeFlinger':damage(g,row,q,2);break;
      case 'crazedWorshipper':empower(p,row,1);break;
      case 'grimPatron':if(u.hp>0)spawn(g,p,'grimPatron',u.key,p.board.indexOf(u)+1);break;
      case 'gurubashiBerserker':u.atk+=3;break;
      case 'hoggerDoomOfElwynn':spawn(g,p,'gnoll',u.key,p.board.indexOf(u)+1);break;
    }
    if(u.hp>0&&all(g).some(v=>v!==u&&active(v,'acidmaw')))destroy(g,row,u);
    g.depth--;
  }
  function onCombat(g,row,u,dealt){
    if(!u.key||u.silenced||!dealt)return;
    const t=dealt.target;
    if((u.poison||cards[u.key].poison)&&t.key&&t.hp>0)destroy(g,row,t);
    if(['waterElemental','snowchugger','voodooHexxer'].includes(u.key))t.frozen=true;
  }
  function attackExtras(g,p,q,row,u,t,n){
    if(active(u,'cutpurse')&&t===q)get(g,p,'coin',u.key);
    if(active(u,'theBoogeymonster') && t.key && t.hp<=0)plus(u,2,2);
    if(u.key==='magnataurAlpha'&&!u.silenced && t.key){
      const pos=q.board.indexOf(t);
      for(const neighbor of [q.board[pos-1],q.board[pos+1]])if(neighbor)damage(g,row,neighbor,n);
    }
  }

  function newPower(p,key,upgraded=false){
    delete p.dk;
    p.powerClass=key;p.fishPower=false;p.upgraded=upgraded;p.powerUsed=false;p.powerChain=0;
  }
  const basics=['warrior','hunter','shaman','druid','mage','warlock','priest','paladin','rogue'];
  const powerKey=k=>'hp'+k[0].toUpperCase()+k.slice(1);
  function powerKind(p){return p.powerClass||p.heroClass;}
  // A generated Justicar improves the current basic power, including one
  // chosen through Finley. Special hero replacements keep their own powers.
  const upgrades={
    warrior:["Tank Up!","<b>Hero Power</b>\nGain 4 Armor."],
    shaman:["Totemic Slam","<b>Hero Power</b>\nSummon a Totem of your choice."],
    druid:["Dire Shapeshift","<b>Hero Power</b>\nGain 2 Armor and +2 Attack this turn."],
    hunter:["Ballista Shot","<b>Hero Power</b>\nDeal $3 damage to the enemy hero."],
    priest:["Heal","<b>Hero Power</b>\nRestore #4 Health."],
    mage:["Fireblast Rank 2","<b>Hero Power</b>\nDeal $2 damage."],
    paladin:["The Silver Hand","<b>Hero Power</b>\nSummon two 1/1 Recruits."],
    warlock:["Soul Tap","<b>Hero Power</b>\nDraw a card."],
    rogue:["Poisoned Daggers","<b>Hero Power</b>\nEquip a 2/2 Weapon."]
  };
  const canUpgrade=p=>!p.dk&&!p.fishPower&&Object.hasOwn(upgrades,powerKind(p));
  function powerInfo(p){
    if(p.fishPower)return {name:'The Tidal Hand',text:'Summon a 1/1 Murloc.'};
    const k=powerKind(p),c=cards[powerKey(k)];
    const [name,rules]=p.upgraded&&canUpgrade(p)?upgrades[k]:[c.name,c.rules];
    // The power button already has a title. The full card retains the heading.
    const text=CWData.plain(rules).replace(/^Hero Power\n/,'');
    return {name,text,target:k==='hunter'&&p.board&&has(p,'steamwheedleSniper')?'enemy':c.target};
  }
  function powerCost(p){return p.raza?0:Math.max(0,(has(p,'maidenOfTheLake')?1:2)+(p.tax||0)-(p.coach||0));}
  function powerReady(p){
    if(p.powerLocked||has(p,'mindbreaker')||p.dk==='valeeraTheHollow')return false;
    if(p.dk==='dinomancy'&&!countRace(p,'BEAST'))return false;
    const k=powerKind(p);
    if(p.powerUsed&&!has(p,'coldarraDrake')&&(!has(p,'garrisonCommander')||p.powerChain>=2))return false;
    if(p.mana<powerCost(p)||p.frozenPower)return false;
    return p.dk?p.dk!=='utherOfTheEbonBlade'||p.board.length<LIMIT:!['paladin','demon','shaman'].includes(k)||p.board.length<LIMIT;
  }
  function usePower(g,p,q,t,row){
    const factor=2**count(p,'prophetVelen'),extra=count(p,'fallenHero');
    switch(powerKind(p)){
      case 'rogue':if(p.gear?.key==='poisonedBlade'){p.gear.atk++;break;}api.breakWeapon(g,p);weapon(g,p,'dagger');if(p.upgraded)p.gear.atk++;break;
      case 'priest':heal(g,row,p,t,(p.upgraded?4:2)*factor);break;
      case 'mage':damage(g,row,t,((p.upgraded?2:1)+extra)*factor);break;
      case 'warlock':{
        const n=p.hand.length;draw(g,p);
        if(has(p,'wilfredFizzlebang')&&p.hand[n])p.hand[n].free=true;
        if(!p.upgraded)damage(g,row,p,(2+extra)*factor);
        break;
      }
      case 'paladin':for(let i=0;i<(p.upgraded?2:1);i++)summon(g,p,p.fishPower?'fishRecruit':'recruit');break;
      case 'demon':summon(g,p,'infernal');break;
      case 'fire':blast(g,row,q,(8+extra)*factor);break;
    }
  }
  function inspire(g,p,q,row){
    api.extras()?.inspire(g,p,q);
    p.coach=0;p.powers=(p.powers||0)+1;p.powerChain=(p.powerChain||0)+1;
    for(const u of live(p)){
      if(u.silenced||u.hp<=0||!p.board.includes(u))continue;
      switch(u.key){
        case 'braveArcher':if(!p.hand.length)damage(g,row,q,2);break;
        case 'lowlySquire':u.atk++;break;
        case 'valiant':buff(live(p).filter(v=>tribe(v)==='TOTEM'),2,0);break;
        case 'argentWatchman':u.awake=true;break;
        case 'boneguardLieutenant':plus(u,0,1);break;
        case 'coliseumManager':returnCard(g,row,u);break;
        case 'dragonhawkRider':u.tempWind=true;break;
        case 'silverHandRegent':spawn(g,p,'recruit',u.key);break;
        case 'dalaranAspirant':u.magic=(u.magic||0)+1;break;
        case 'murlocKnight':choice(g,pools.minions.filter(c=>c.race==='MURLOC'),c=>spawn(g,p,c.key,u.key));break;
        case 'savageCombatant':p.tempAttack+=2;break;
        case 'spawnOfShadows':damage(g,row,p,4);damage(g,row,q,4);break;
        case 'tournamentMedic':heal(g,row,p,p,2);break;
        case 'kvaldirRaider':plus(u,2,2);break;
        case 'muklasChampion':buff(other(p,u),1,1);break;
        case 'nexuschampionSaraad':get(g,p,pick(g,spells).key,u.key);break;
        case 'recruiter':get(g,p,'newSquire',u.key);break;
        case 'kodorider':spawn(g,p,'kodo',u.key);break;
        case 'confessorPaletress':spawn(g,p,pick(g,pools.legendary).key,u.key);break;
        case 'voidCrusher':for(const side of [p,q])choice(g,live(side),t=>destroy(g,row,t));break;
      }
    }
  }
  function start(g,p,q){
    p.powerChain=0;p.played=0;p.playedMinions=0;p.tax=p.nextTax||0;p.nextTax=0;
    p.freeSpells=p.nextFree||false;p.nextFree=false;
    for(const c of p.hand){
      if(c.key==='shifterZerus'||c.shifter){c.shifter=true;c.key=pick(g,pools.minions).key;c.createdBy='shifterZerus';}
      if(c.key==='nerubianProphet')c.delta=(c.delta||0)-1;
    }
    for(const v of all(g)){
      if(v.veil===p.id){v.hidden=false;delete v.veil;}
      if(v.nightmare===p.id)destroy(g,note(g,p,'Nightmare','nightmare'),v);
    }
    for(const u of live(p)){
      if(u.silenced||u.hp<=0)continue;
      const row=()=>note(g,p,cards[u.key].name+' · Start of turn',u.key);
      switch(u.key){
        case 'lightwell':choice(g,[p,...live(p)].filter(t=>t.hp<t.maxHp),t=>heal(g,row(),p,t,3));break;
        case 'doomsayer':{const r=row();for(const t of all(g))destroy(g,r,t);break;}
        case 'natPagle':if(roll(g,2))draw(g,p);break;
        case 'alarmobot':choice(g,p.hand.filter(c=>cards[c.key].type==='Unit'),c=>{
          const i=p.board.indexOf(u);p.board.splice(i,1);
          p.hand[p.hand.indexOf(c)]=card(g,u.key,u.createdBy);summon(g,p,c.key,i,c);
        });break;
        case 'demolisher':blast(g,row(),q,2);break;
        case 'validatedDoomsayer':u.atk=7;break;
        case 'ancientHarbinger':drawWhere(g,p,c=>c.type==='Unit'&&c.cost===10);break;
        case 'scaledNightmare':u.atk+=attack(p,u);break;
      }
    }
    for(const u of live(q))if(active(u,'natTheDarkfisher')&&roll(g,2))draw(g,p);
  }
  function end(g,p,q,u){
    const row=()=>note(g,p,cards[u.key].name+' · End of turn',u.key);
    switch(u.key){
      case 'bloodImp':case 'youngPriestess':choice(g,other(p,u),t=>plus(t,0,1));break;
      case 'masterSwordsmith':choice(g,other(p,u),t=>plus(t,1,0));break;
      case 'dreadscale':damageAll(g,row(),all(g).filter(t=>t!==u),1);break;
      case 'impMaster':damage(g,row(),u,1);spawn(g,p,'littleImp',u.key);break;
      case 'moroes':spawn(g,p,'steward',u.key);break;
      case 'twilightElder':empower(p,row(),1);break;
      case 'etherealArcanist':if(p.traps.length)plus(u,2,2);break;
      case 'hogger':spawn(g,p,'gnoll',u.key);break;
      case 'ragnarosLightlord':choice(g,[p,...live(p)].filter(t=>t.hp<(t.maxHp||30)),t=>heal(g,row(),p,t,8));break;
      case 'bloodOfTheAncientOne':{
        const twin=other(p,u).find(v=>active(v,u.key));
        if(twin){p.board=p.board.filter(v=>v!==u&&v!==twin);spawn(g,p,'ancientOne',u.key);}
        break;
      }
      case 'ysera':get(g,p,pick(g,cards.ysera.related),u.key);break;
      case 'yshaarjRageUnbound':if(p.board.length<LIMIT)choice(g,p.deck.filter(c=>cards[c.key].type==='Unit'),c=>{
        p.deck.splice(p.deck.indexOf(c),1);summon(g,p,c.key,p.board.length,c);
      });break;
    }
  }
  function expire(g,p,q){
    p.bloodSpell=false;p.prepared=false;
    for(const hero of g.players){
      hero.losses=0;
      for(const u of hero.board){
        if(active(u,'gruul'))plus(u,1,1);
        if(u.temp){u.atk-=u.temp;u.temp=0;}
        u.awake=false;u.tempWind=false;
        if(hero===p&&u.frozen&&!u.hits&&(!u.fresh||u.swift||cards[u.key].swift&&!u.silenced))u.frozen=false;
      }
    }
    if(!p.heroHits)p.frozen=false;
  }
  function drawWhere(g,p,match){
    choice(g,p.deck.filter(c=>match(cards[c.key])),c=>{
      p.deck.splice(p.deck.indexOf(c),1);drawn(g,p,c);
    });
  }
  function drawn(g,p,c,deploy=false){
    if(api.kobolds()?.drawn(g,p,c))return;
    if(api.extras()?.drawn(g,p,c))return;
    if(p.hand.length>=10){addToHand(g,p,c);return;}
    if(c.key==='ambush'){
      spawn(g,g.players[1-p.id],'nerubian',c.key);draw(g,p);return;
    }
    if(c.key==='curse'){
      damage(g,note(g,p,'Ancient Curse','curse'),p,7);
      if(p.hp>0)draw(g,p);
      return;
    }
    addToHand(g,p,c);
    for(let i=0;i<count(p,'chromaggus');i++)addToHand(g,p,{...c,id:g.nextId++,createdBy:'chromaggus'});
    if(c.key==='seaReaver'){
      const r=note(g,p,'Sea Reaver',c.key);
      damageAll(g,r,live(p),1);
    }
    if(deploy&&cards[c.key].type==='Unit'&&p.board.length<LIMIT){
      p.hand.splice(p.hand.indexOf(c),1);summon(g,p,c.key,p.board.length,c);
    }
  }
  function fallen(g,p,u){
    for(const hero of g.players){
      hero.losses=(hero.losses||0)+1;
      for(const v of live(hero))if(active(v,'flesheatingGhoul'))v.atk++;
    }
    p.fallen.push(u.key);
    if(cards[u.key].deathrattle)p.grave.push(u.key);
    if(tribe(u)==='BEAST')buff(live(p).filter(v=>active(v,'scavengingHyena')),2,1);
    const ushers=count(p,'usherOfSouls');
    if(ushers)empower(p,note(g,p,cards.usherOfSouls.name,'usherOfSouls'),ushers);
    const draws=count(p,'cultMaster');
    if(draws)draw(g,p,draws);
  }
  function death(g,p,u,row,leave){
    const q=g.players[1-p.id];
    const explode=(n,heroes=false)=>{
      damageAll(g,row,heroes?[p,q,...all(g)]:all(g),n);
    };
    switch(u.key){
      case 'fieryBat':case 'hugeToad':blast(g,row,q,1);break;
      case 'leperGnome':damage(g,row,q,2);break;
      case 'possessedVillager':leave('shadowbeast',1);break;
      case 'undercityHuckster':choice(g,forClass(q.heroClass),c=>get(g,p,c.key,u.key));break;
      case 'darkshireLibrarian':case 'runicEgg':case 'lootHoarder':case 'pollutedHoarder':draw(g,p);break;
      case 'selflessHero':choice(g,live(p).filter(v=>!v.shield),v=>v.shield=true);break;
      case 'tentacleOfNZoth':explode(1);break;
      case 'zealousInitiate':choice(g,live(p),v=>plus(v,1,1));break;
      case 'darnassusAspirant':p.maxMana=Math.max(0,p.maxMana-1);p.mana=Math.min(p.mana,p.maxMana);break;
      case 'harvestGolem':leave('brokenGolem',1);break;
      case 'mountedRaptor':leave(pick(g,pools.portals[1]).key,1);break;
      case 'spawnOfNZoth':buff(live(p),1,1);break;
      case 'dreadsteed':leave(u.key,1);break;
      case 'infestedTauren':leave('slime',1);break;
      case 'shiftingShade':choice(g,q.deck,c=>get(g,p,c.key,u.key));break;
      case 'southseaSquidface':if(p.gear)p.gear.atk+=2;break;
      case 'tombPillager':get(g,p,'coin',u.key);break;
      case 'twilightSummoner':leave('destroyer',1);break;
      case 'xarilPoisonedMind':get(g,p,pick(g,cards[u.key].related),u.key);break;
      case 'abomination':explode(2,true);break;
      case 'anubisathSentinel':choice(g,live(p),v=>plus(v,3,3));break;
      case 'corruptedHealbot':heal(g,row,p,q,8);break;
      case 'cairneBloodhoof':leave('baine',1);break;
      case 'moatLurker':if(u.stored)spawn(g,g.players[u.stored.side],u.stored.key,u.key);break;
      case 'theBeast':spawn(g,q,'finkle',u.key);break;
      case 'theSkeletonKnight':if(joust(g,p,q,row))get(g,p,u.key,u.createdBy);break;
      case 'wobblingRunts':for(const k of ['runt1','runt2','runt3'])leave(k,1);break;
      case 'chillmaw':if(dragon(p))explode(3);break;
      case 'anomalus':explode(8);break;
      case 'rhonin':for(let i=0;i<3;i++)get(g,p,'missiles',u.key);break;
      case 'tirionFordring':api.breakWeapon(g,p);weapon(g,p,'ash',u.key);break;
      case 'anubarak':get(g,p,u.key,u.createdBy);leave('nerubian',1);break;
      case 'majordomoExecutus':p.hp=p.maxHp=8;p.armor=0;p.heroCard='firelord';newPower(p,'fire');result(g,row,p,'transform');break;
      case 'deathwingDragonlord':
        for(const c of [...p.hand])if(tribe(c)==='DRAGON'&&p.board.length<LIMIT){
          p.hand.splice(p.hand.indexOf(c),1);leave(c.key,1,c);
        }
        break;
    }
  }

  const eligible=(p,c)=>pools.eligible?pools.eligible(c,p.heroClass):['neutral',p.heroClass].includes(c.deck);
  const forClass=h=>pools.classCards?pools.classCards(h):available.filter(c=>c.deck===h);
  const available=pools.available||Object.values(cards).filter(c=>!c.token||['holyLight','blessing'].includes(c.key));
  const spells=available.filter(c=>c.type==='Spell'||c.type==='Trap');
  function idolOptions(p,type){
    if(p.heroClass==='druid')return pools.idol[type];
    return type==='minion'?pools.minions.filter(c=>eligible(p,c)):
      spells.filter(c=>c.deck===p.heroClass);
  }
  const weapons=pools.weapons||pools.collectible.filter(c=>c.type==='Weapon');
  function discard(g,p,n=p.hand.length){
    const lost=Math.min(n,p.hand.length);
    if(!lost)return;
    // Resolve the whole discard before drawing replacements or triggering summons.
    const removed=lost===p.hand.length?p.hand.splice(0):
      Array.from({length:lost},()=>p.hand.splice(roll(g,p.hand.length),1)[0]);
    for(const c of removed){
      note(g,p,'Discarded '+cards[c.key].name,c.key);
      api.extras()?.discarded(g,p,c);
      if(cards[c.key].type==='Unit'&&CWData.season)p.discarded=[...(p.discarded||[]),c.key];
      if(c.key==='clutchmotherZavas')addToHand(g,p,{...c,boost:(c.boost||0)+2});
      if(c.key==='silverwareGolem')summon(g,p,c.key,p.board.length,c);
    }
    buff(live(p).filter(u=>active(u,'tinyKnightOfEvil')),lost,lost);
    draw(g,p,count(p,'malchezaarsImp')*lost);
  }
  function spellHooks(g,p,q,key,t,row,price,after,listeners){
    for(const v of live(p)){
      if(v.silenced||v.hp<=0||!listeners.includes(v))continue;
      if(!after)switch(v.key){
        case 'auctioneer':draw(g,p);break;
        case 'arcaneAnomaly':plus(v,0,1);break;
        case 'manaWyrm':v.atk++;break;
        case 'manaAddict':temp(v,2);break;
        case 'dragonkinSorcerer':if(v===t)plus(v,1,1);break;
        case 'fjolaLightbane':if(v===t)v.shield=true;break;
        case 'eydisDarkbane':if(v===t)blast(g,row,q,3);break;
        case 'priestOfTheFeast':heal(g,row,p,p,3);break;
        case 'violetTeacher':spawn(g,p,'apprentice',v.key);break;
        case 'wickedWitchdoctor':spawn(g,p,pick(g,['stone','fire','heal','air']),v.key);break;
        case 'summoningStone':randomUnit(g,p,price,v.key);break;
        case 'archmageAntonidas':get(g,p,'fireball',v.key);break;
      }
      else switch(v.key){
        case 'flamewaker':{
          const trigger=note(g,p,cards[v.key].name,v.key);
          for(let n=0;n<2&&q.hp>0;n++)blast(g,trigger,q,1);
          break;
        }
        case 'cultSorcerer':empower(p,row,1);break;
        case 'wildPyromancer':damageAll(g,row,all(g),1);break;
        case 'dementedFrostcaller':choice(g,enemies(q).filter(u=>!u.frozen),u=>u.frozen=true);break;
        case 'djinniOfZephyrs':
          if(t&&t!==v&&t.key&&p.board.includes(t))resolve(g,p,q,key,v,null,row.branch,row);
          break;
      }
    }
    if(!after)for(const side of [p,q])for(const u of live(side))if(active(u,'lorewalkerCho'))get(g,q,key,u.key);
    if(after&&p.gear?.key==='staff'){
      randomUnit(g,p,price,p.gear.key);
      if(--p.gear.uses<=0)p.gear=null;
    }
  }
  function playing(g,p,c,listeners){
    for(const v of listeners){
      if(v.silenced||v.hp<=0||!p.board.includes(v))continue;
      if(v.key==='questingAdventurer')plus(v,1,1);
      if(v.key==='crowdFavorite'&&c.battlecry)plus(v,1,1);
      if(v.key==='illidanStormrage')spawn(g,p,'flameToken',v.key);
    }
  }
  function played(g,p,q,c,listeners,row){
    if(c.battlecry)for(const v of listeners){
      if(active(v,'rumblingElemental')&&p.board.includes(v))blast(g,row,q,2);
    }
    p.played=(p.played||0)+1;
    if(c.type==='Unit')p.playedMinions=(p.playedMinions||0)+1;
  }
  function cast(g,p,q,key,t,u,mode,row,both,modifiers,onCast){
    const one=m=>both||mode===m;
    const pos=u?p.board.indexOf(u)+1:p.board.length;
    const call=(k,n=1,side=p)=>{
      for(let i=0;i<n;i++)spawn(g,side,k,key,side===p?pos+i:side.board.length);
    };
    const gain=(a,h)=>plus(u,a,h);
    const rollCard=(pool,side=p)=>choice(g,pool,c=>get(g,side,c.key,key));
    const show=items=>offer(g,key,discover(g,items));
    const nextTo=fn=>{
      const i=p.board.indexOf(u);
      for(const v of [p.board[i-1],p.board[i+1]])if(v)fn(v);
    };
    const magicHit=(target,n)=>api.spellDamage(g,row,p,target,modifiers.damage(n));
    const restore=n=>heal(g,row,p,t,n*modifiers.multiplier);
    switch(key){
      // Druid spells.
      case 'claw':case 'bite':{
        const n=key==='claw'?2:4;p.tempAttack+=n;armor(g,row,p,n);break;
      }
      case 'naturalize':destroy(g,row,t);draw(g,q,2);break;
      case 'savagery':magicHit(t,heroAttack(p));break;
      case 'markOfTheWild':plus(t,2,2);t.guard=true;break;
      case 'markOfYShaarj':plus(t,2,2);if(tribe(t)==='BEAST')draw(g,p);break;
      case 'powerOfTheWild':
        if(one('panther'))call('wildPanther');
        if(one('buff'))buff(live(p),1,1);break;
      case 'healingTouch':restore(8);break;
      case 'markOfNature':
        if(one('attack'))plus(t,4,0);
        if(one('guard')){plus(t,0,4);t.guard=true;}break;
      case 'mulch':destroy(g,row,t);rollCard(pools.minions,q);break;
      case 'savageRoar':p.tempAttack+=2;for(const v of live(p))temp(v,2);break;
      case 'astralCommunion':{
        const full=p.maxMana===10||p.mana===10;
        if(!full){p.mana=p.maxMana=10;p.locked=0;}
        discard(g,p);if(full)get(g,p,'excess',key);break;
      }
      case 'soulOfTheForest':for(const v of live(p))v.trees=(v.trees||0)+1;break;
      case 'forceOfNature':{
        const before=p.board.slice();call('treant',3);
        if(CWData.season?.preStandard)for(const v of p.board)if(!before.includes(v)){v.ready=true;v.doomed=true;}
        break;
      }
      case 'starfire':magicHit(t,5);draw(g,p);break;
      case 'wispsOfTheOldGods':
        if(one('wisps'))call('wisp',7);
        if(one('buff'))buff(live(p),2,2);break;
      // Only cast spells use spell damage. Combo and post-cast hits have fixed values.
      case 'polymorph':transform(g,t,'sheep',key);result(g,row,t,'transform');break;
      case 'arcaneBlast':api.spellDamage(g,row,p,t,modifiers.damage(2,2));break;
      case 'preparation':p.prepared=true;break;
      case 'sinisterStrike':magicHit(q,3);break;
      case 'backstab':magicHit(t,2);break;
      case 'eviscerate':magicHit(t,p.played?4:2);break;
      case 'fanOfKnives':damageAll(g,row,live(q),1,p);draw(g,p);break;
      case 'sap':returnCard(g,row,t);break;
      case 'shiv':magicHit(t,1);draw(g,p);break;
      case 'shadowStrike':magicHit(t,5);break;
      case 'si7Agent':if(t&&p.played)damage(g,row,t,2);break;
      case 'soulfire':magicHit(t,4);discard(g,p,1);break;
      case 'demonfire':
        if(p.board.includes(t)&&tribe(t)==='DEMON')plus(t,2,2);
        else magicHit(t,2);
        break;
      case 'forbiddenHealing':restore(p.mana*2);p.mana=0;break;
      case 'equality':case 'huntersMark':
        for(const target of key==='equality'?all(g):[t]){
          target.hp=target.maxHp=1;target.auraHp=0;
          result(g,row,target,'transform');
        }
        sync(g);
        break;
      case 'consecration':damageAll(g,row,[q,...live(q)],2,p);break;
      case 'solemnVigil':draw(g,p,2);break;
      case 'anyfin':{
        // Each death is a separate ticket, including enemy and previously revived Murlocs.
        const fish=g.players.flatMap(side=>side.fallen).filter(k=>cards[k].race==='MURLOC');
        for(const k of shuffle(g,fish).slice(0,LIMIT-p.board.length))spawn(g,p,k,key);
        break;
      }
      case 'unleash':call('hound',live(q).length);break;
      // Spells and objects created by the pool cards.
      case 'dream':returnCard(g,row,t);break;
      case 'nightmare':plus(t,5,5);t.nightmare=p.id;break;
      case 'awakens':damageAll(g,row,[p,q,...all(g)].filter(v=>v.key!=='ysera'),5,p);break;
      case 'kingsblood':draw(g,p);break;
      case 'bloodthistle':returnCard(g,row,t,-2);break;
      case 'briarthorn':plus(t,3,0);break;
      case 'fadeleaf':t.hidden=true;t.veil=p.id;break;
      case 'firebloom':magicHit(t,2);break;
      case 'lantern':plus(t,10,10);break;
      case 'mirror':call('mummy',7);break;
      case 'timepiece':case 'missiles':volley(g,row,p,q,modifiers.damage(key==='missiles'?3:10));break;
      case 'fireball':magicHit(t,6);break;
      case 'frostbolt':magicHit(t,3);t.frozen=true;break;
      case 'blessing':plus(t,4,4);break;
      case 'holyLight':restore(6);break;
      // A Portal skips the play effect. Returned minions can still trigger it from hand.
      case 'doomguard':discard(g,p,2);break;
      case 'succubus':case 'darkshireLibrarian':discard(g,p,1);break;
      case 'undercityValiant':if(t)damage(g,row,t,1);break;
      case 'medivhsValet':if(t)damage(g,row,t,3);break;
      case 'ramWrangler':
        if(countRace(p,'BEAST'))choice(g,pools.minions.filter(c=>c.race==='BEAST'),c=>call(c.key));
        break;
      case 'kingsElekk':joust(g,p,q,row,true);break;
      case 'sparringPartner':if(t)t.guard=true;break;
      case 'darkPeddler':show(available.filter(c=>c.cost===1&&eligible(p,c)));break;
      case 'museumCurator':show(pools.minions.filter(c=>c.deathrattle&&eligible(p,c)));break;
      case 'wyrmrestAgent':if(dragon(p)){u.atk++;u.guard=true;}break;
      case 'onyxBishop':choice(g,p.fallen,k=>call(k));break;
      case 'darkIronSkulker':damageAll(g,row,live(q).filter(v=>v.hp===v.maxHp),2);break;
      case 'shadoPanRider':if(p.played)u.atk+=3;break;
      case 'cruelTaskmaster':if(t){damage(g,row,t,1);t.atk+=2;}break;
      case 'eternalSentinel':p.mana+=p.locked;p.locked=p.nextLock=0;break;
      case 'etherealPeddler':
        for(const c of p.hand)if(basics.includes(cards[c.key].deck)&&cards[c.key].deck!=='rogue')c.delta=(c.delta||0)-2;
        break;
      case 'etherealConjurer':show(spells.filter(c=>c.deck===p.heroClass));break;
      case 'tuskarrJouster':if(joust(g,p,q,row))heal(g,row,p,p,7);break;
      case 'argentProtector':if(t)t.shield=true;break;
      case 'defiasRingleader':if(p.played)call('bandit');break;
      case 'twilightDarkmender':if(p.cthunPower>=10)heal(g,row,p,p,10);break;
      case 'alexstraszasChampion':if(dragon(p)){u.atk++;u.ready=true;}break;
      case 'dragonConsort':p.dragonDiscount=(p.dragonDiscount||0)+2;break;
      case 'darkshireAlchemist':if(t)heal(g,row,p,t,5);break;
      case 'shadowcaster':
        if(t)addToHand(g,p,{...card(g,t.key,key),delta:1-cards[t.key].cost,small:true});
        break;
      case 'abusiveSergeant':case 'darkIronDwarf':if(t)temp(t,2);break;
      case 'babblingBook':rollCard(spells.filter(c=>c.deck==='mage'));break;
      case 'bladedCultist':if(p.played)gain(1,1);break;
      case 'bloodsailCorsair':if(q.gear&&--q.gear.uses<=0)api.breakWeapon(g,q);break;
      case 'flameImp':damage(g,row,p,3);break;
      case 'forbiddenAncient':gain(p.mana,p.mana);p.mana=0;break;
      case 'gadgetzanJouster':if(joust(g,p,q,row))gain(1,1);break;
      case 'hungryCrab':if(t){destroy(g,row,t);gain(2,2);}break;
      case 'injuredKvaldir':damage(g,row,u,3);break;
      case 'nzothsFirstMate':api.breakWeapon(g,p);weapon(g,p,'hook',key);break;
      case 'reliquarySeeker':if(p.board.length===7)gain(4,4);break;
      case 'sirFinleyMrrgglton':
        offer(g,key,shuffle(g,basics.filter(k=>k!==powerKind(p))).slice(0,3).map(k=>({...card(g,powerKey(k)),power:k})));break;
      case 'swashburglar':rollCard(forClass(q.heroClass));break;
      case 'twilightWhelp':if(dragon(p))gain(0,2);break;
      case 'vilefinInquisitor':newPower(p,'paladin');p.fishPower=true;break;
      case 'voodooDoctor':heal(g,row,p,t,2);break;
      case 'acidicSwampOoze':api.breakWeapon(g,q);break;
      case 'bilefinTidehunter':call('bileOoze');break;
      case 'bloodsailRaider':gain(gearAttack(p),0);break;
      case 'crazedAlchemist':
        if(t){const a=attack(owner(g,t),t);t.temp=0;t.atk=t.hp;t.hp=t.maxHp=a;if(!a)result(g,row,t,'destroy');}
        break;
      case 'darnassusAspirant':grow(p,1);break;
      case 'druidOfTheSaber':case 'druidOfTheClaw':case 'druidOfTheFlame':
        u.race='BEAST';
        if(one('charge'))u.ready=true;
        if(key==='druidOfTheSaber'&&one('stealth')){gain(1,1);u.hidden=true;}
        if(key==='druidOfTheClaw'&&one('guard')){gain(0,2);u.guard=true;}
        if(key==='druidOfTheFlame'){u.atk=one('attack')?5:2;u.hp=u.maxHp=one('guard')?5:2;}
        break;
      case 'flameJuggler':blast(g,row,q,1);break;
      case 'jeweledScarab':show(available.filter(c=>c.cost===3&&eligible(p,c)));break;
      case 'lanceCarrier':plus(t,2,0);break;
      case 'madBomber':for(let i=0;i<3;i++)damage(g,row,pick(g,[p,q,...all(g).filter(v=>v!==u)]),1);break;
      case 'millhouseManastorm':q.nextFree=true;break;
      case 'murlocTidehunter':call('fishScout');break;
      case 'netherspiteHistorian':if(dragon(p))show(pools.minions.filter(c=>eligible(p,c)&&c.race==='DRAGON'));break;
      case 'noviceEngineer':case 'gnomishInventor':draw(g,p);break;
      case 'sunfuryProtector':nextTo(v=>v.guard=true);break;
      case 'twilightGeomancer':p.cthunTaunt=true;for(const v of live(p))if(v.key==='cthun')v.guard=true;break;
      case 'youthfulBrewmaster':case 'ancientBrewmaster':case 'kidnapper':if(t)returnCard(g,row,t);break;
      case 'arcaneGolem':grow(q,1);break;
      case 'blackwingTechnician':if(dragon(p))gain(1,1);break;
      case 'bloodKnight':for(const v of all(g))if(v.shield){v.shield=false;gain(3,3);}break;
      case 'coldlightSeer':buff(other(p,u).filter(v=>tribe(v)==='MURLOC'),0,2);break;
      case 'earthenRingFarseer':heal(g,row,p,t,3);break;
      case 'edwinVanCleef':if(p.played)gain(2*p.played,2*p.played);break;
      case 'fencingCoach':p.coach=(p.coach||0)+2;break;
      case 'injuredBlademaster':damage(g,row,u,4);break;
      case 'ironbeakOwl':case 'lightsChampion':case 'spellbreaker':if(t)silence(g,t);break;
      case 'ironforgeRifleman':damage(g,row,t,1);break;
      case 'masterOfCeremonies':if(magic(p)>(p.otherMagic||0))gain(2,2);break;
      case 'mindControlTech':if(live(q).length>=4)choice(g,live(q),v=>take(g,row,p,q,v));break;
      case 'pantrySpider':call('cellarSpider');break;
      case 'razorfenHunter':call('piglet');break;
      case 'saboteur':q.nextTax=(q.nextTax||0)+5;break;
      case 'shatteredSunCleric':plus(t,1,1);break;
      case 'tinkmasterOverspark':choice(g,all(g).filter(v=>v!==u),v=>transform(g,v,pick(g,['devilsaur','squirrel']),key));break;
      case 'zoobot':case 'menagerieMagician':{
        const n=key==='zoobot'?1:2;
        for(const race of ['BEAST','MURLOC','DRAGON'])choice(g,other(p,u).filter(v=>tribe(v)===race),v=>plus(v,n,n));
        break;
      }
      case 'ancientMage':nextTo(v=>v.magic=(v.magic||0)+1);break;
      case 'ancientShade':shuffleIn(g,p,'curse',key);break;
      case 'arathiWeaponsmith':api.breakWeapon(g,p);weapon(g,p,'battleAxe',key);break;
      case 'arcanosmith':call('shieldWall');break;
      case 'armoredWarhorse':if(joust(g,p,q,row))u.ready=true;break;
      case 'coreRager':if(!p.hand.length)gain(3,3);break;
      case 'cyclopianHorror':gain(0,live(q).length);break;
      case 'defenderOfArgus':nextTo(v=>{plus(v,1,1);v.guard=true;});break;
      case 'draeneiTotemcarver':{const n=countRace(p,'TOTEM');gain(n,n);break;}
      case 'dragonlingMechanic':call('dragonling');break;
      case 'eaterOfSecrets':gain(q.traps.length,q.traps.length);q.traps=[];delete q.trapOrigins;break;
      case 'facelessShambler':if(t){u.atk=attack(p,t);u.hp=u.maxHp=t.hp;}break;
      case 'fireguardDestroyer':gain(1+roll(g,4),0);break;
      case 'gorillabotA3':
        if(other(p,u).some(v=>tribe(v)==='MECHANICAL'))show(pools.minions.filter(c=>eligible(p,c)&&c.race==='MECHANICAL'));break;
      case 'gormokTheImpaler':case 'northSeaKraken':damage(g,row,t,4);break;
      case 'hungryDragon':randomUnit(g,q,1,key);break;
      case 'keeperOfTheGrove':
        if(t&&one('silence')&&t.key)silence(g,t);
        if(t&&one('damage'))damage(g,row,t,2);break;
      case 'keeperOfUldaman':if(t){t.temp=0;t.atk=t.hp=t.maxHp=3;}break;
      case 'klaxxiAmberWeaver':if(p.cthunPower>=10)gain(0,5);break;
      case 'masterOfDisguise':if(t){t.hidden=true;t.veil=p.id;}break;
      case 'masterOfEvolution':if(t)choice(g,pools.minions.filter(c=>c.cost===cards[t.key].cost+1),c=>transform(g,t,c.key,key));break;
      case 'midnightDrake':gain(p.hand.length,0);break;
      case 'pitLord':damage(g,row,p,5);break;
      case 'refreshmentVendor':for(const v of [p,q])heal(g,row,p,v,4);break;
      case 'tombSpider':show(pools.minions.filter(c=>eligible(p,c)&&c.race==='BEAST'));break;
      case 'twilightDrake':gain(0,p.hand.length);break;
      case 'twilightGuardian':if(dragon(p)){gain(1,0);u.guard=true;}break;
      case 'wildwalker':case 'templeEnforcer':plus(t,0,3);break;
      case 'windspeaker':if(t)t.windfury=true;break;
      case 'xarilPoisonedMind':get(g,p,pick(g,cards[key].related),key);break;
      case 'avianWatcher':if(p.traps.length){gain(1,1);u.guard=true;}break;
      case 'bigGameHunter':case 'bookWyrm':case 'theBlackKnight':case 'rendBlackhand':if(t)destroy(g,row,t);break;
      case 'blackwingCorruptor':case 'fireElemental':damage(g,row,t,3);break;
      case 'captainGreenskin':if(p.gear){p.gear.atk++;p.gear.uses++;if(p.gear.key==='kingsbane')p.gear.extraUses++;}break;
      case 'clockworkKnight':plus(t,1,1);break;
      case 'cultApothecary':heal(g,row,p,p,2*live(q).length);break;
      case 'darkscaleHealer':for(const v of [p,...live(p)])heal(g,row,p,v,2);break;
      case 'darkspeaker':if(t)swapStats(u,t);break;
      case 'facelessManipulator':
        if(t){copyBody(u,t);u.createdBy=key;}
        break;
      case 'frostwolfWarlord':{const n=other(p,u).length;gain(n,n);break;}
      case 'leeroyJenkins':call('whelp',2,q);break;
      case 'nightblade':damage(g,row,q,3);break;
      case 'princessHuhuran':if(t)api.trigger(g,p,t);break;
      case 'silverHandKnight':call('newSquire');break;
      case 'stampedingKodo':choice(g,live(q).filter(v=>attack(q,v)<=2),v=>destroy(g,row,v));break;
      case 'stormpikeCommando':damage(g,row,t,2);break;
      case 'corruptedSeer':damageAll(g,row,all(g).filter(v=>tribe(v)!=='MURLOC'),2);break;
      case 'darkArakkoa':empower(p,row,3);break;
      case 'drakonidCrusher':if(q.hp<=15)gain(3,3);break;
      case 'frostElemental':if(t)t.frozen=true;break;
      case 'grandCrusader':rollCard(forClass('paladin'));break;
      case 'heraldVolazj':for(const v of other(p,u))clone(g,p,v,p.board.length,key,true);break;
      case 'masterJouster':if(joust(g,p,q,row))u.guard=u.shield=true;break;
      case 'menagerieWarden':clone(g,p,t,pos,key);break;
      case 'moatLurker':if(t&&t.hp>0){u.stored={key:t.key,side:owner(g,t).id};destroy(g,row,t);}break;
      case 'muklaTyrantOfTheVale':get(g,p,'bananas',key);get(g,p,'bananas',key);break;
      case 'priestessOfElune':heal(g,row,p,p,4);break;

      case 'renoJackson':if(new Set(p.deck.map(c=>c.key)).size===p.deck.length)heal(g,row,p,p,p.maxHp||30);break;
      case 'sideshowSpelleater':newPower(p,powerKind(q),q.upgraded);p.fishPower=q.fishPower;break;
      case 'skeramCultist':empower(p,row);break;
      case 'theMistcaller':
        for(const c of [...p.hand,...p.deck])if(cards[c.key].type==='Unit')c.boost=(c.boost||0)+1;
        break;
      case 'ancientOfLore':if(one('draw'))draw(g,p,CWData.season?.preStandard?2:1);if(one('heal'))heal(g,row,p,t,5);break;
      case 'chogall':p.bloodSpell=true;break;
      case 'eadricThePure':for(const v of live(q)){v.temp=0;v.atk=1;}break;
      case 'malkorok':api.breakWeapon(g,p);weapon(g,p,pick(g,weapons).key,key);break;
      case 'theCurator':for(const r of ['BEAST','DRAGON','MURLOC'])drawWhere(g,p,c=>c.race===r);break;
      case 'fossilizedDevilsaur':if(other(p,u).some(v=>tribe(v)==='BEAST'))u.guard=true;break;
      case 'medivhTheGuardian':api.breakWeapon(g,p);weapon(g,p,'staff',key);break;
      case 'alexstrasza':if(t){t.hp=Math.min(15,t.maxHp||30);result(g,row,t,'transform');}break;
      case 'archthiefRafaam':offer(g,key,cards[key].related.map(k=>card(g,k)));break;
      case 'cenarius':
        if(one('trees')){spawn(g,p,'treeGuard',key,pos);spawn(g,p,'treeGuard',key,p.board.indexOf(u));}
        if(one('buff'))buff(other(p,u),2,2);
        break;
      case 'lordJaraxxus':
        if(p.board.includes(u))p.board.splice(p.board.indexOf(u),1);
        p.hp=p.maxHp=15;p.armor=0;p.heroCard=key;newPower(p,'demon');api.breakWeapon(g,p);weapon(g,p,'bloodFury',key);result(g,row,p,'transform');break;
      case 'nefarian':
        for(let i=0;i<2;i++)rollCard(spells.filter(c=>c.deck===q.heroClass));
        break;
      case 'onyxia':call('onyxiaWhelp',7);break;
      case 'deathwing':for(const v of all(g))if(v!==u)destroy(g,row,v);discard(g,p);break;
      case 'nzothTheCorruptor':for(const k of shuffle(g,[...p.grave]))spawn(g,p,k,key);break;
      case 'varianWrynn':
        for(let i=0;i<3;i++){
          const next=p.deck[0];
          if(next)drawn(g,p,p.deck.shift(),true);
          else draw(g,p);
        }
        break;
      case 'servantOfYoggSaron':case 'yoggsaronHopesEnd':{
        // The October patch stops a sequence if its source dies, changes or leaves.
        const single=key==='servantOfYoggSaron',n=single?1:p.spells;
        const optionsForCast=single?spells.filter(c=>c.cost<=5):spells;
        const uninterrupted=!single&&CWData.season?.preOctoberNerfs;
        for(let i=0;i<n&&g.phase==='play'&&(uninterrupted||active(u,key)&&p.board.includes(u));i++){
          const spell=pick(g,optionsForCast),mode=spell.choices?pick(g,Object.keys(spell.choices)):undefined;
          const options=api.targets(spell,p,q,mode),target=options.length?pick(g,options):null;
          if(spell.target && !target && allowed(spell,p,q,mode)!=='none')continue;
          if(spell.requiresSpace&&p.board.length>=LIMIT)continue;
          onCast?.(spell,target,mode,key);
          const step=spell.type==='Trap'?note(g,p,'Played a Secret.',null,true):note(g,p,spell.name,spell.key);
          if(!step.hidden)step.createdBy=key;
          const nOffers=g.offers.length;
          if(spell.type==='Trap'){
            if(!p.traps.includes(spell.key)&&p.traps.length<5)setTrap(p,spell.key,key);
          }else resolve(g,p,q,spell.key,target,null,mode,step);
          while(g.offers.length>nOffers){
            const offer=g.offers.splice(nOffers,1)[0],selected=pick(g,offer.cards);
            if(offer.key==='tracking')drawn(g,p,selected);
            else if(!api.resolveOffer(g,p,q,offer,selected))addToHand(g,p,selected);
          }
          finish(g);
        }
        break;
      }
      case 'cabalShadowPriest':take(g,row,p,q,t);break;
      case 'mysteriousChallenger':for(const c of [...p.deck])if(cards[c.key].type==='Trap'&&!p.traps.includes(c.key)&&p.traps.length<5){
        setTrap(p,c.key,c.createdBy);p.deck.splice(p.deck.indexOf(c),1);
      }break;
      case 'ivoryKnight':show(spells.filter(c=>c.deck===p.heroClass));break;
      case 'facelessSummoner':randomUnit(g,p,3,key);break;
      case 'dreadInfernal':damageAll(g,row,[p,q,...all(g)].filter(v=>v!==u),1);break;
    }
  }
  return {get,spawn,live,active,owner,countRace,dragon,randomUnit,silence,returnCard,clone,drawWhere,discard,take,temp,joust,cast,allowed,idolOptions,specializedTargets,tribe,count,canSwing,swings,auraAttack,sync,price,heal,weapon,transform,
    onDamage,onSummon,afterSummon,copyBody,playing,onCombat,attackExtras,fallen,death,drawn,played,spellHooks,start,end,expire,
    powerInfo,powerCost,powerKind,powerReady,canUpgrade,newPower,usePower,inspire};
}
