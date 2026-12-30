// The same policy runs in an offline Worker and in replay tests.
// All utilities below use public board information and our own hand only.
function createCWBot(plans){
  const {cards,decks}=CWData,R=CWRules;
  const keep={
    freeze:'doomsayer lootHoarder noviceEngineer frostbolt arcaneIntellect acolyte',
    tempo:'manaWyrm babblingBook frostbolt sorcerersApprentice cultSorcerer missiles flamewaker arcaneBlast',
    rogue:'backstab swashburglar edwinVanCleef si7Agent eviscerate tombPillager',
    warlock:'flameImp voidwalker malchezaarsImp possessedVillager knifeJuggler darkPeddler impGangBoss darkshireCouncilman',
    nzoth:'axe acolyte ghoul bash strikeSpell',
    paladin:'doomsayer bluegillWarrior lootHoarder acolyte truesilver equality',
    dragon:'axe faerieDragon alexstraszasChampion fierceMonkey frothingBerserker sirFinleyMrrgglton twilightGuardian',
    token:'growth innervate idol roots wrath violetTeacher mire',
    yogg:'growth innervate idol roots wrath mire',
    face:'keeper fieryBat argentSquire grandmother huntress bow quick'
  };
  function opening(p){
    const seen=new Set();
    return p.hand.filter(c=>{
      const twice=seen.has(c.key);seen.add(c.key);
      if(decks[p.k]?.tab==='Mill'){
        if(c.key==='oracle')return twice;
        if(c.key==='deadMansHand'||c.key==='gangUp')return true;
      }
      if(c.key==='justicar'||cards[c.key].quest||c.key==='renoJackson')return false;
      if(keep[p.k])return twice||!keep[p.k].split(' ').includes(c.key);
      return twice||cards[c.key].cost>3||['execute','slam','moonfire','wrath','hex','revenge'].includes(c.key);
    }).map(c=>c.id);
  }

  // Strip private information before it crosses the Worker boundary. Neither
  // simulation nor tie-breaking may depend on the match RNG or a future draw.
  const secrets=['freezing','cat','snipe','snake','explosiveTrap','iceBarrier','iceBlock'];
  function observe(g){
    const unknown=()=>({key:'coin',id:-1});
    const players=g.players.map(p=>({...p,deck:p.deck.map(unknown),
      hand:p.id===g.active?p.hand:p.hand.map(unknown),
      trapOrigins:p.id===g.active?p.trapOrigins:undefined,
      traps:p.id===g.active?p.traps:Array(p.traps.length).fill(null)}));
    // Masking all draws as Coins can incorrectly enable a conditional target.
    // Pass only the targeting restriction visible to the player. Keep it on
    // the second observation inside the Worker, where decks are already masked.
    const me=players[g.active];
    if(me.hand.some(c=>c.key==='princeTaldaram')&&me.taldaramBlocked===undefined){
      me.taldaramBlocked=R.legal(g).some(a=>a.type==='play'&&a.target==null&&keyOf(me,a)==='princeTaldaram');
    }
    const seen=g.revealed??g.history.filter(row=>row.side!==g.active&&!row.hidden&&
      secrets.includes(row.key)&&row.msg.startsWith('Revealed ')).map(row=>row.key);
    const last=g.history.findLastIndex(row=>row.side!==g.active&&row.hidden);
    const tested=g.tested??(g.history.slice(last+1).some(row=>row.side===g.active&&(row.attackerId>=2||row.cancelled))
      ?['freezing']:[]);
    return {...g,players,seed:42,history:[],events:[],revealed:seen,tested};
  }
  const life=p=>p.hp+p.armor;
  const held=(p,key)=>p.hand.some(c=>c.key===key&&c.id>=0);
  const has=(p,key)=>p.board.some(u=>u.key===key&&!u.silenced);
  const keyOf=(p,a)=>a.type==='play'?p.hand.find(c=>c.id===a.id)?.key:undefined;
  const transforms=new Set(['hex','polymorph']);
  const sweeps=new Set(['maelstrom','storm','flamestrike','blizzard']);
  const hitPower=(p,a)=>a.id===p.id?R.heroAttack(p):R.attack(p,p.board.find(u=>u.id===a.id));

  // Only propose legal attacks. The preview below still has to prove the win
  // through retaliation, Deathrattles and changes to adjacent attack bonuses.
  function clearGuard(p,q,actions){
    if(q.traps.length)return;
    const guard=q.board.find(u=>u.guard&&!u.hidden);
    if(!guard)return;
    let hit,transform,smallest=Infinity,attackers=0;
    for(const a of actions){
      if(a.target!==guard.id)continue;
      if(a.type==='hit'){
        attackers++;
        const n=hitPower(p,a);
        if(!guard.shield&&n>=guard.hp&&n<smallest){
          hit=a;smallest=n;
        }
      }else if(transforms.has(keyOf(p,a)))transform=a;
    }
    if(attackers>1)return hit??transform;
  }
  const burn=new Set(['bash','kill','quick','bolt','moonfire','roots','swipe','disciple','archer','frostbolt','iceLance','forgottenTorch','roaringTorch','fireball','eviscerate','shiv','shadowStrike','si7Agent','soulfire']);
  const setup=new Set(['coin','innervate','rage','malygos','horserider','grom','huffer','boar','flameTotem','preparation','leeroyJenkins','bluegillWarrior','doomguard','argentCommander','korkronElite','unleash','alexstraszasChampion','sorcerersApprentice']);

  // Search direct damage before applying any strategy bonuses. Taking the
  // biggest ready attack first avoids exploring permutations of equal hits.
  // Never rely on a favorable random roll, a hidden draw or a missed trap.
  // On a cold start the browser may spend the entire time budget compiling
  // the search. Always compare a few previews before accepting a pass.
  const minimumPreviews=4;
  function lethal(g,moves,expired){
    const i=g.active,j=1-i;
    let used=0;
    const minimum=minimumPreviews+(g.players[j].board.some(u=>u.guard&&!u.hidden)?2:0);
    const exhausted=()=>used>=72||(used>=minimum&&expired());
    function search(t,actions,depth){
      const p=t.players[i],q=t.players[j];
      if(q.heroClass==='mage'&&q.traps.length)return null;
      const mightFreeze=q.traps.length&&!t.tested.includes('freezing');
      let swing=null;
      const damage=[],enablers=[];
      for(const a of actions){
        if(a.id<0)continue;
        if(a.type==='hit'&&a.target===j){
          const bait=a.id!==i&&mightFreeze;
          const n=hitPower(p,a);
          // If Freezing Trap is possible, prove the line even if the
          // smallest minion returns to hand. Prefer a safe hero hit.
          const rank=bait?-n:n;
          if(!swing||rank>swing.rank)swing={a,rank,bait};
        }else if(a.type==='power'){
          const k=R.powerKind(p);
          if(k==='hunter'||(k==='mage'&&a.target===j))damage.push(a);
          if(!p.heroHits&&(k==='druid'||k==='rogue'&&!p.dk&&!p.gear))enablers.push(a);
        }else if(a.type==='play'){
          const key=keyOf(p,a);
          if(a.target===j&&burn.has(key)||key==='sinisterStrike'||key==='consecration')damage.push(a);
          else if(a.target==null&&a.mode!=='armor'&&(setup.has(key)||cards[key].type==='Weapon'&&!p.heroHits))
            enablers.push(a);
        }
      }
      if(swing?.bait)damage.push(swing.a);
      else if(swing)damage.unshift(swing.a);
      else{
        const clear=clearGuard(p,q,actions);
        if(clear)damage.unshift(clear);
      }
      // Avoid spending the search budget on setups without a damage source.
      if(!damage.length&&!enablers.length)return null;
      const branches=[];
      for(const a of [...damage,...enablers]){
        if(exhausted())break;
        used++;
        const bait=swing?.bait&&a===swing.a;
        const minion=a.type==='play'&&cards[keyOf(p,a)].type==='Unit';
        const snipe=minion&&q.traps.length&&!t.tested.includes('snipe');
        const test=bait?'freezing':snipe?'snipe':null;
        const v=R.preview(t,a,42,test?[test]:[]);
        if(test)v.tested=t.tested.concat(test);
        if(v.seed!==42)continue;
        if(v.winner===i)return a;
        if(v.phase==='play'&&!v.offers.length&&depth<10){
          // Keep the other possible Secrets in play. A probe that
          // didn't trigger could leave them all active.
          v.players[j].traps=q.traps;
          branches.push([a,v]);
        }
      }
      for(const [a,v] of branches){
        if(exhausted())break;
        if(search(v,R.legal(v),depth+1))return a;
      }
      return null;
    }
    return search(g,moves,1);
  }

  // Approximate the opponent's next attack with visible attackers only.
  // A Taunt consumes whole hits, including one hit for Divine Shield. Direct
  // damage from a hero power can still get past a wall of Taunts.
  function incoming(p,q,nextTurn){
    const swings=[];
    const mana=nextTurn?q.mana:Math.min(10,q.maxMana+1)-q.nextLock;
    const power=mana>=R.powerCost(q)&&!q.frozenPower?R.powerKind(q):null;
    let direct=0,hero=R.gearAttack(q);
    if(power==='hunter'||power==='mage'){
      direct=((power==='hunter'?2:1)+Number(q.upgraded)+Number(has(q,'fallenHero')))*(has(q,'prophetVelen')?2:1);
    }
    if(power==='druid')hero+=q.upgraded?2:1;
    for(const u of q.board){
      if(u.frozen)continue;
      if(!u.silenced&&(u.key==='firelord'||u.key==='icehowl'||cards[u.key].stationary))continue;
      const n=R.attack(q,u);
      if(n>0)swings.push(n);
      if(n>0&&!u.silenced&&(u.windfury||cards[u.key].windfury))swings.push(n);
    }
    // Freezing Trap only stops a minion. The opponent can lead with
    // the smallest attacker and still attack with the hero afterwards.
    if(p.traps.includes('freezing')&&swings.length)swings.splice(swings.indexOf(Math.min(...swings)),1);
    if(hero>0&&q.gear?.key!=='bane'&&!q.frozen)swings.push(hero);
    for(const blocker of p.board){
      if(!blocker.guard||blocker.hidden)continue;
      swings.sort((a,b)=>a-b);
      if(blocker.shield)swings.shift();
      let hp=blocker.hp;
      while(hp>0&&swings.length){
        const index=swings.findIndex(n=>n>=hp);
        hp-=swings.splice(index<0?swings.length-1:index,1)[0];
      }
    }
    if(has(q,'firelord')&&!p.board.length)direct+=8;
    const incoming=swings.reduce((sum,n)=>sum+n,direct);
    return p.traps.includes('iceBarrier')&&swings.length?Math.max(direct,incoming-8):incoming;
  }

  const extra={brann:3,emperor:4.5,tide:4,auctioneer:4,huntress:2,acolyte:1.6,
    sylvanas:5.5,thalnos:2,lion:7,infested:3.5,grandmother:4.5,flameTotem:1.5,
    firelord:4,keeper:1,trogg:1,valiant:3,fandral:3,geddon:2,leokk:1.5,flamewaker:5,manaWyrm:1.7,malchezaarsImp:2.7,
    impGangBoss:2.2,knifeJuggler:2.5,darkshireCouncilman:2,frothingBerserker:2.5,violetTeacher:3,
    sorcerersApprentice:2,tirionFordring:6,cairneBloodhoof:5,doomsayer:-4};
  function board(p,gear=1,freeze=false){
    let n=0;
    for(const u of p.board){
      const atk=R.attack(p,u)*(freeze&&u.frozen ? .45 : 1);
      n+=atk*1.35+Math.min(atk,u.hp)*.25+u.hp*.76+(u.guard?1.15:0)+(u.shield?1.75:0)+(u.hidden?1:0);
      if(!u.silenced)n+=(extra[u.key]||0)+(cards[u.key].magic||0)*1.32;
    }
    if(p.gear)n+=gear*R.gearAttack(p)*(.8+.34*Math.min(3,p.gear.uses));
    return n+p.traps.length*4.3;
  }

  // Hand value is relative to each deck's win condition. These are soft
  // reserves: a winning turn or preventing a loss outweighs any combo.
  function resources(p,q,style){
    let n=0;
    const fatigue=q.deck.length<=4||q.hand.length>=9;
    for(const c of p.hand){
      n+=p.deck.length<3?1.1:style.hand;
      if(c.id<0)continue;
      const key=c.key;
      if(key==='coin'||key==='innervate')n-=.9;
      if(key==='brawl'||key==='hex'||key==='execute'||key==='slam')n+=1.2;
      if(c.delta<0)n+=Math.min(-c.delta,3)*.65;
      if(p.heroClass==='warrior'){
        if(key==='oracle'&&!fatigue)n+=p.k==='shtan'?7:4;
        if(key==='brann'&&p.k==='shtan'&&!fatigue)n+=10;
        if(key==='violet'&&p.deck.length>3)n+=p.k==='shtan'?7:3;
        if(key==='harrison'&&!q.gear)n+=3;
        if(key==='monkey'&&(held(p,'justicar')||p.deck.length>12))n+=8;
      }else if(p.k==='druid'||p.k==='yogg'){
        if(key==='moonfire')n+=has(p,'malygos')?0:held(p,'malygos')?5:1.9;
        if(key==='roots'&&held(p,'malygos'))n+=2;
      }else if(p.heroClass==='hunter'){
        if(key==='kill'&&!p.board.some(u=>cards[u.key].race==='BEAST'))n+=2.6;
        if(cards[key].type==='Trap'&&held(p,'huntress')&&!has(p,'huntress'))n+=1.4;
      }else if(p.k==='freeze'){
        if(key==='iceLance'&&!q.frozen)n+=3;
        if(['frostbolt','fireball'].includes(key)&&q.hp>15&&held(p,'alexstrasza'))n+=3;
      }else if(p.k==='rogue'&&['sinisterStrike','preparation'].includes(key)&&held(p,'malygos'))n+=3;
      else if(key==='storm'||key==='maelstrom')n+=q.board.length<2?2:0;
    }
    if(p.k==='cthun')n+=Math.min(p.cthunPower-6,4)*2+Math.max(p.cthunPower-10,0)*.8;
    if(p.heroClass==='druid')n+=p.maxMana*4;
    if(p.k==='paladin')n+=p.fallen.filter(k=>cards[k].race==='MURLOC').length*2;
    if(p.k==='shaman')n+=Math.min(6,p.totems)*Number(held(p,'below'));
    if(p.upgraded)n+=8;
    if(p.quest)n+=p.quest.n*1.6;
    if(['timeWarp','crystalCore','sulfuras'].some(k=>held(p,k)))n+=13;
    if(p.core)n+=18;
    if(p.dk)n+=7;
    if(p.raza)n+=6;
    return n-q.hand.length*(style.control+.42)-p.nextLock*.86;
  }

  function evaluate(g,i){
    if(g.winner!==null)return g.winner===-1?0:g.winner===i?1000:-1000;
    const p=g.players[i],q=g.players[1-i],s=plans[p.k]||plans[decks[p.k]?.profile]||plans.shtan,passed=g.active!==i;
    const danger=incoming(p,q,passed),hp=life(p),enemy=life(q);
    const protectedByIce=p.traps.includes('iceBlock');
    const risk=!protectedByIce&&hp<=danger+5;
    const freeze=p.heroClass==='mage'||q.heroClass==='mage';
    let score=s.develop*board(p,s.gear,freeze)-board(q,1,freeze)*(s.control+(risk ? .25 : 0))+resources(p,q,s);
    const pressure=s.face*(q.heroClass==='warrior'?s.vsArmor:1);
    score+=hp*s.life-enemy*pressure+Math.max(0,13-enemy)*s.finish;
    if(protectedByIce)score+=hp<12?8:3;
    else if(hp<=danger)score-=passed?230:65;
    else if(risk)score-=Math.max(0,6+danger-hp)*1.3;
    if(!passed){
      // A pending offer is a decision boundary. Replan when the actual
      // cards are visible, even if a simulation produced an ideal choice.
      score+=g.offers.length*2.7;
      if(has(p,'emperor'))score+=p.hand.length*.4;
    }
    return score;
  }

  const dragonPayoffs=new Set(['netherspiteHistorian','wyrmrestAgent','blackwingTechnician',
    'drakonidOperative','alexstraszasChampion','blackwingCorruptor','nightbaneTemplar']);
  function lastDragon(p,id){
    if(p.hand.some(c=>c.id!==id&&c.id>=0&&cards[c.key].race==='DRAGON'))return 0;
    const next=Math.min(10,p.maxMana+1)-p.nextLock;
    let reserve=0;
    for(const c of p.hand)if(c.id>=0&&dragonPayoffs.has(c.key)){
      const cost=R.cost(p,c);
      if(cost<=p.mana)reserve=6;
      else if(cost<=next)reserve=Math.max(reserve,3.5);
    }
    return reserve;
  }

  // Incentives for spending a resource at the right moment. Apply once per
  // action rather than paying a bonus again at every depth of the search.
  function adjustment(g,a,v){
    const p=g.players[g.active],q=g.players[1-g.active],me=v.players[p.id];
    if(a.type==='hit'&&a.id===p.id&&a.target===q.id&&p.heroClass==='warrior'&&
       life(q)>12&&p.gear?.key!=='reaper'&&!p.hand.some(c=>cards[c.key].type==='Weapon'))return -2;
    // Price the accelerated dagger itself. The same Coin may have a much
    // stronger use, such as a two-drop or activating Combo.
    if(a.type==='power'&&p.maxMana===1&&p.mana>=2&&R.powerKind(p)==='rogue'&&!p.dk&&
       !q.board.some(u=>!u.hidden&&!u.shield&&u.hp<=1))return -4;
    if(a.type!=='play')return 0;
    const key=keyOf(p,a);
    // Keep the last enabler for this turn's Battlecry or the next natural
    // mana step. This is a soft cost, so a necessary clear can still win.
    if(cards[key].race==='DRAGON'){
      const reserve=lastDragon(p,a.id);
      if(reserve)return -reserve;
    }
    // Keep early acceleration for a permanent crystal, board presence or a
    // trade. The Coin buys one mana, Innervate buys two. Lethal runs first.
    if(p.heroClass==='druid'&&p.maxMana<=3){
      if(key==='coin')return -1.25;
      if(key==='innervate')return -2;
      if(key==='growth')return 1.75;
      if(key==='rage'&&a.mode==='armor'&&life(p)>=25&&!q.board.length)return -3;
      // Discover stops the search before the opponent draws. Avoid spending
      // a mana card just to collect that artificial advantage.
      if(key==='idol')return -1;
    }
    if(key==='jadeIdol'&&a.mode==='shuffle')return p.deck.length<4||has(p,'auctioneer')?7:-5;
    if(key==='moltenReflection'&&p.quest?.key==='openTheWaygate')
      return p.board.find(u=>u.id===a.target)?.key==='sorcerersApprentice'?7:-4;
    if(key==='warsongCommander'&&CWData.season?.warsongCharge&&p.mana<6&&held(p,'grimPatron'))return -6;
    if(decks[p.k]?.tab==='Mill'){
      // Only count visible hands and deck sizes. Never read a masked draw.
      if(key==='deadMansHand'){
        if(!me.hand.length)return -30;
        if(p.deck.length<=2)return 14;
        if(!held(me,key)||p.deck.length>7)return -18;
        return held(me,'oracle')||held(me,'brawl')?9:-3;
      }
      if(key==='oracle'){
        const draws=has(p,'brann')?4:2;
        const burn=Math.max(0,Math.min(draws,q.deck.length)+q.hand.length-10);
        const lost=Math.max(0,Math.min(draws,p.deck.length)+p.hand.length-11);
        const reuse=held(p,'gangUp')||held(p,'shadowstep')||p.dk==='valeeraTheHollow';
        return 5*(burn-lost)+(q.deck.length<draws?8:burn?3:reuse&&p.mana>=5?1:-8);
      }
      if(key==='gangUp'){
        const oracle=[...p.board,...q.board].some(u=>u.id===a.target&&u.key==='oracle');
        return oracle?10:p.deck.length>2?-12:2;
      }
      if(['shadowstep','gadgetzanFerryman','youthfulBrewmaster'].includes(key)&&
         p.board.some(u=>u.id===a.target&&u.key==='oracle'))return 6;
    }
    if(key==='doomsayer'){
      const stopped=q.board.every(u=>u.frozen)||incoming(p,q,false)<7;
      return stopped?(board(q,0)-board(p,0))*.9:0;
    }
    if(key==='iceLance'&&!q.frozen&&a.target===q.id&&!R.heroAttack(q))return -6;
    if(key==='frostNova'&&!q.board.some(u=>!u.frozen))return -8;
    if(key==='anyfin'&&!p.fallen.some(k=>cards[k].race==='MURLOC'))return -8;
    if(key==='nzothTheCorruptor'&&!p.grave.length)return -8;
    if(key==='preparation'&&!p.hand.some(c=>cards[c.key].type==='Spell'&&R.cost(p,c)>0))return -12;
    if(key==='sinisterStrike'&&!has(p,'malygos')&&life(q)>10&&!has(p,'auctioneer'))return -3;
    if(key==='silverwareGolem'&&p.hand.some(c=>['doomguard','soulfire','darkshireLibrarian'].includes(c.key)))return -5;
    if(key==='forbiddenHealing'&&a.target===p.id&&p.hp>22)return -6;
    if(key==='elise'||key==='map')return 3;
    if(key==='monkey')return held(p,'justicar')?-26:p.deck.length<12?4:-6;
    if(key==='doomcaller')return p.cthunDied?7:-24;
    if(p.cthunPower<10&&['shieldbearer','twins','cthun'].includes(key))return -27;
    if(key==='oracle'&&q.deck.length<=3&&has(p,'brann'))return 5;
    if(key==='brann'&&p.k==='shtan'&&!held(p,'oracle'))return -10;
    if(key==='violet'&&p.k==='shtan'&&p.deck.length<=4&&!held(p,'oracle')&&!p.gear)return -8;
    if(key==='malygos'&&p.k!=='rogue'&&!held(p,'moonfire')&&!held(p,'roots'))return -12;
    if(key==='moonfire'&&R.magic(p)<2){
      if(a.target===q.id)return -4;
      if(held(p,'malygos'))return -3;
    }
    if(key==='kill'&&a.target===q.id&&p.k!=='face'&&life(q)>10)return -3;
    if(key==='growth'&&p.maxMana===10)return 1;
    if(cards[key].type==='Weapon'&&p.gear&&!p.heroHits&&R.heroAttack(p))return -3;
    if(key==='bane'&&!q.board.length)return -8;
    if(key==='barnes'&&me.board.length<R.LIMIT)return 3; // Unknown 1/1 copy.
    if(key==='tracking'&&p.deck.length>4)return 1;
    if(key==='idol')return 1;
    return 0;
  }

  // Each set of distinct active Secrets is weighted by the remaining
  // copies in the public list. Only actual reveals remove copies.
  function hypotheses(g,n){
    const deck=decks[g.players[1-g.active].k].list;
    const copies=secrets.map(k=>Math.max(0,deck.filter(key=>key===k).length-g.revealed.filter(key=>key===k).length));
    const groups=[];
    function add(start,list,weight){
      if(list.length===n){groups.push({list,weight});return;}
      for(let k=start;k<secrets.length;k++)add(k+1,[...list,secrets[k]],weight*copies[k]);
    }
    add(0,[],1);
    const possible=groups.filter(o=>!o.list.some(k=>g.tested.includes(k)));
    const candidates=possible.length?possible:groups;
    if(candidates.some(o=>o.weight))return candidates.filter(o=>o.weight);
    return candidates.map(o=>({...o,weight:1}));
  }
  function probes(g,a){
    const checked=[],q=g.players[1-g.active];
    if(q.heroClass==='mage'&&a.type!=='end')checked.push('iceBlock');
    if(a.type==='hit'){
      if(a.target===q.id)checked.push('explosiveTrap','iceBarrier');
      if(a.id!==g.active)checked.push('freezing');
      if(a.target!==q.id&&q.board.length<R.LIMIT)checked.push('snake');
    }else if(a.type==='play'){
      const d=cards[keyOf(g.players[g.active],a)];
      if(d.type==='Unit')checked.push('snipe');
      if((d.type==='Spell'||d.type==='Trap')&&q.board.length<R.LIMIT)checked.push('cat');
    }
    return checked.filter(key=>!g.tested.includes(key));
  }

  // Average plausible outcomes. Continue the branch from a representative
  // state and carry the difference so a lucky roll cannot dominate the turn.
  function simulate(g,a,ctx){
    const i=g.active,j=1-i,q=g.players[j],n=q.traps.length;
    const tested=n?probes(g,a):[];
    const worlds=tested.length?hypotheses(g,n):null;
    const samples=[];
    function sample(index,traps,weight){
      const seed=(301+index*0x40000000)>>>0;
      const t=R.preview(g,a,seed,traps);
      // A minion that attacked successfully has ruled out Freezing Trap
      // until another Secret is played. Don't charge that risk a second time.
      if(tested.length)t.tested=g.tested.concat(tested);
      const bonus=adjustment(g,a,t);
      const score=evaluate(t,i)+bonus;
      samples.push({t,score,weight,bonus});
      ctx.used++;
      return t.seed!==seed;
    }
    if(worlds?.length){
      for(const {list,weight} of worlds)sample(samples.length,list,weight);
    }else if(sample(0,q.traps,1)){
      for(let k=1;k<4;k++)sample(k,q.traps,1);
    }
    if(samples.length===1)return {...samples[0],offset:0};
    const sum=samples.reduce((s,x)=>s+x.weight,0);
    const mean=samples.reduce((s,x)=>s+x.score*x.weight,0)/sum;
    const middle=samples.reduce((b,x)=>Math.abs(x.score-mean)<Math.abs(b.score-mean)?x:b);
    return {t:middle.t,score:mean,offset:mean-middle.score,bonus:middle.bonus};
  }

  function options(g,moves){
    const p=g.players[g.active],q=g.players[1-g.active],out=[],seen=new Set();
    const removal=[];
    const adjacent=has(p,'flameTotem')||has(p,'direWolfAlpha');
    for(const a of moves){
      if(a.type==='end'||a.id<0)continue;
      if(a.type!=='play'){out.push(a);continue;}
      const c=p.hand.find(c=>c.id===a.id);
      if(a.target===p.id&&burn.has(c.key))continue;
      if(c.key==='bananas'&&q.board.some(u=>u.id===a.target))continue;
      const signature=[c.key,c.delta,c.boost,c.small,c.free,a.target,a.mode].join('/');
      if(seen.has(signature))continue;
      seen.add(signature);
      // Check enemy transformations before expensive random previews use
      // up the time budget. Keep friendly transformations available too.
      if(transforms.has(c.key)&&q.board.some(u=>u.id===a.target)){removal.push(a);continue;}
      if(cards[c.key].type==='Unit'&&(adjacent||['flameTotem','direWolfAlpha','defenderOfArgus','sunfuryProtector'].includes(c.key))){
        for(const position of R.positions(g,a).reverse())out.push({...a,position});
      }else out.push(a);
    }
    return removal.length?removal.concat(out):out;
  }

  // Avoid lines that spend an attack, spell or shield break on a body we
  // could have transformed first. Compare only this turn's search, so earlier
  // damage, new targets and newly affordable spells don't block removal.
  function erasesDamage(root,moves,t,a){
    if(a.type!=='play'||a.target==null||!transforms.has(keyOf(t.players[t.active],a)))return false;
    const j=1-root.active;
    const before=root.players[j].board.find(u=>u.id===a.target);
    const now=t.players[j].board.find(u=>u.id===a.target);
    return before&&now&&before.key===now.key&&(before.hp>now.hp||before.shield&&!now.shield)&&
      moves.some(m=>m.type==='play'&&m.id===a.id&&m.target===a.target);
  }

  function offer(g,moves,expired){
    const p=g.players[g.active],q=g.players[1-g.active];
    let best=moves[0],high=-Infinity;
    for(const a of moves){
      const v=R.preview(g,a),c=g.offers[0].cards.find(c=>c.id===a.id),d=cards[c.key];
      if(v.winner===p.id||v.phase==='play'&&!v.offers.length&&!q.traps.length&&lethal(v,R.legal(v),expired))return a;
      const wait=Math.max(0,d.cost-p.maxMana-1);
      const score=(d.atk||0)+(d.hp||0)*.62+d.cost*.48+(d.type==='Spell'?2:0)-wait*2.7+
        (life(p)<=incoming(p,q,false)+4&&d.guard?8:0)+(c.key==='moonfire'&&held(p,'malygos')?10:0);
      if(score>high){high=score;best=a;}
    }
    return best;
  }

  // Keep the most promising turn sequences, including the option to stop
  // after any prefix. Recalculate after each real action, draw or reveal.
  function choose(state,{ms=Infinity,nodes=240}={}){
    if(state.phase!=='play')return null;
    // Deterministic node limits for replays. In a browser reserve most of
    // the time for planning even if there are many direct damage permutations.
    const clock=()=>globalThis.performance?.now()??Date.now();
    const start=ms===Infinity?0:clock();
    const expired=()=>ms!==Infinity&&clock()-start>=ms;
    const stopLethal=()=>ms!==Infinity&&clock()-start>=ms*.4;
    const g=observe(state),i=g.active,moves=R.legal(g);
    if(moves.length===1)return moves[0];
    if(g.offers.length)return offer(g,moves,stopLethal);
    const win=lethal(g,moves,stopLethal);
    if(win)return win;
    const me=g.players[i];
    // Plan from the known starting list. The order and identities of draws stay masked.
    const list=decks[me.k]?.list;
    const highlander=list&&new Set(list).size===list.length;
    const priority=moves.find(a=>{
      if(a.type!=='play')return false;
      const key=keyOf(me,a);
      return cards[key].quest||['sulfuras','crystalCore','frostLichJaina'].includes(key)||
        key==='timeWarp'&&(!held(me,'sorcerersApprentice')||me.hp<=10)||
        highlander&&(['razaTheChained','kazakus'].includes(key)||key==='renoJackson'&&me.hp<=15);
    });
    if(priority)return priority;
    const ctx={used:0};
    const end={type:'end'};
    let frontier=[{g,offset:0,steps:0}],best={score:-Infinity,a:end};
    // Preserve move order when scores differ by floating-point noise.
    const consider=(score,a)=>{if(score>best.score+1e-7)best={score,a};};
    const finish=node=>{
      const result=simulate(node.g,end,ctx);
      consider(result.score+node.offset,node.first??end);
    };
    const extend=(branch,node,a)=>{
      const {t:v,score,offset,bonus}=simulate(node.g,a,ctx);
      const first=node.first??a,total=score+node.offset;
      if(v.phase!=='play'||v.offers.length){
        consider(total,first);
        return;
      }
      // Carry only one-off incentives and the adjustment for sampled outcomes.
      const next={g:v,first,offset:node.offset+offset+bonus,rank:total+v.players[i].mana*.22,steps:node.steps+1};
      branch.push(next);
      return next;
    };
    for(let depth=0;depth<10&&frontier.length;depth++){
      const branch=[];
      for(const node of frontier){
        if(expired()&&best.score!==-Infinity)break;
        finish(node);
        if(best.score>=900)return best.a;
        if(node.steps>=10)continue;
        const t=node.g;
        for(const a of options(t,depth?R.legal(t):moves)){
          if(ctx.used>=nodes)break;
          if(ctx.used>minimumPreviews&&expired()){
            // A cold browser can run out of time just comparing spell targets.
            // Still price the one untargeted hero power at the root of the turn.
            if(depth)break;
            if(a.type!=='power'||a.target!=null)continue;
          }
          if(depth&&erasesDamage(g,moves,t,a))continue;
          const next=extend(branch,node,a);
          if(best.score>=900)return best.a;
          // On a crowded board a sweep can look better than Hex alone. Score
          // the pair before pruning the first move, still within the same budget.
          if(!depth&&next&&transforms.has(keyOf(t.players[i],a))&&
             t.players[1-i].board.some(u=>u.id===a.target)&&next.g.players[i].hand.some(c=>sweeps.has(c.key))){
            for(const follow of options(next.g,R.legal(next.g))){
              if(ctx.used>=nodes||expired())break;
              if(sweeps.has(keyOf(next.g.players[i],follow)))extend(branch,next,follow);
            }
          }
        }
      }
      branch.sort((a,b)=>Math.round(b.rank*1e6)-Math.round(a.rank*1e6));
      frontier=branch.slice(0,4);
      if(ctx.used>=nodes||expired()||depth===9){
        for(const node of frontier){
          if(expired())consider(node.rank-node.g.players[i].mana*.22,node.first);
          else finish(node);
        }
        break;
      }
    }
    return best.a;
  }
  return {choose,opening,observe};
}
const CWBot=createCWBot(CWStrategy);
