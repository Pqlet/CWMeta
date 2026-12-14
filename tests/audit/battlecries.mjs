import {rules as R} from '../load.mjs';
import {cards,pools,table,check,ok,is,keys,stats,cost,attack} from './fixture.mjs';

check('azure oracle noviceEngineer gnomishInventor','Draw the correct number for both sides',({p,q,play},k)=>{
  play(k);is([p.hand.length,q.hand.length,R.magic(p)],k==='oracle'?[2,2,0]:[1,0,k==='azure'?1:0]);
});
check('barnes','Summon a small copy without removing or playing the original',({p,play,deck})=>{
  deck(p,'moonfire','azure');play('barnes');
  is(keys(p.board),['barnes','azure']);is(stats(p.board[1]),[1,1]);is([R.magic(p),p.deck.length,p.hand.length],[1,2,0]);
});
check('justicar','Refresh a spent power twice and keep the upgrade',({p,power,play,turn})=>{
  for(const armor of [6,14]){
    power();play('justicar');power();is(p.armor,armor);turn();ok(p.upgraded);
  }
});
check('ghoul dreadInfernal corruptedSeer darkIronSkulker','Area damage respects exclusions and condition',({p,q,put,play},k,d)=>{
  const a=put('chillwindYeti'),b=put('chillwindYeti',q),c=put('chillwindYeti',q,{hp:4}),m=put('coldlightSeer',q);
  const u=play(k);
  const n=k==='darkIronSkulker'||k==='corruptedSeer'?2:1,skulk=k==='darkIronSkulker';
  is([a.hp,b.hp,c.hp,m.hp,u.hp],[skulk?5:5-n,5-n,skulk?4:4-n,cards[m.key].hp-(k==='corruptedSeer'?0:n),d.hp]);
  const hp=k==='dreadInfernal'?29:30;is([p.hp,q.hp],[hp,hp]);
});
check('elise ancientShade','Shuffle exactly one follow-up card',({p,play},k)=>{
  play(k);is(p.deck.length,13);ok(keys(p.deck).includes(k==='elise'?'map':'curse'));
});
check('monkey','Replace the deck and hand, preserve counts and Taunt',({p,give,play})=>{
  give('wisp');give('axe');const u=play('monkey');
  ok(u.guard);is([p.deck.length,p.hand.length],[12,2]);
  ok([...p.deck,...p.hand].every(c=>pools.legendary.includes(cards[c.key])));
});
check('harrison acidicSwampOoze bloodsailCorsair','Remove durability or break weapon, draw where required',({q,p,play},k)=>{
  q.gear={key:'bow',atk:3,uses:2};play(k);
  is([q.gear?.uses||0,p.hand.length],[k==='bloodsailCorsair'?1:0,k==='harrison'?2:0]);
});
check('beckoner disciple chosen doomcaller darkArakkoa skeramCultist twilightGeomancer','C’Thun buff, shield, damage, Taunt and resurrection',({p,q,put,play},k)=>{
  const t=put('cthun'),n=k==='twilightGeomancer'?0:k==='darkArakkoa'?3:2;
  p.cthunDied=true;const u=play(k,k==='disciple'?q:undefined);
  is([p.cthunPower,...stats(t)],[6+n,6+n,6+n]);
  is([u.shield,t.guard,q.hp,keys(p.deck).includes('cthun')],[k==='chosen',k==='twilightGeomancer',k==='disciple'?28:30,k==='doomcaller']);
});
check('shieldbearer twins klaxxiAmberWeaver twilightDarkmender','Test both sides of the ten-Attack threshold',(_,k,d)=>{
  for(const n of [9,10]){
    const {p,play}=table();p.cthunPower=n;p.hp=10;
    const u=play(k),on=n===10;
    is([p.hp,p.armor,u.hp,keys(p.board).includes('twin')],[on&&k==='twilightDarkmender'?20:10,on&&k==='shieldbearer'?10:0,d.hp+(on&&k==='klaxxiAmberWeaver'?5:0),on&&k==='twins']);
  }
});
check('cthun','Volley scales with Attack and cannot overkill a minion repeatedly',({q,p,play,put})=>{
  p.cthunPower=12;const a=put('wisp',q);const u=play('cthun');
  is(stats(u),[12,12]);is(30-q.hp+1-a.hp,12);ok(a.hp>=0);
});
const damage={archer:1,flameJuggler:1,ironforgeRifleman:1,gormokTheImpaler:4,blackwingCorruptor:3,nightblade:3,
  stormpikeCommando:2,northSeaKraken:4,fireElemental:3,medivhsValet:3};
check(Object.keys(damage).join(' '),'Direct damage with and without prerequisites',({p,q,put,give,play},k,d)=>{
  if(k==='gormokTheImpaler')for(let i=0;i<4;i++)put('wisp');
  if(k==='blackwingCorruptor')give('azure');
  if(k==='medivhsValet')p.traps.push('cat');
  play(k,d.target?q:undefined);is(q.hp,30-damage[k]);
  if(d.target&&d.target!=='character'){const t=table();t.play(k);is(t.q.hp,30);}
});
check('flameImp injuredKvaldir injuredBlademaster pitLord madBomber','Self-damage or three random hits excluding source',({p,q,play},k,d)=>{
  const u=play(k);
  is(60-p.hp-q.hp,({flameImp:3,pitLord:5,madBomber:3})[k]||0);
  is(d.hp-u.hp,({injuredKvaldir:3,injuredBlademaster:4})[k]||0);
});
check('mukla muklaTyrantOfTheVale','Two Bananas go to the right hand',({p,q,play},k)=>{
  play(k);is(keys(k==='mukla'?q.hand:p.hand),['bananas','bananas']);
});
const buffs={houndmaster:['boar',2,2],abusiveSergeant:['wisp',2,0],darkIronDwarf:['wisp',2,0],lanceCarrier:['wisp',2,0],
  shatteredSunCleric:['wisp',1,1],wildwalker:['boar',0,3],clockworkKnight:['harvestGolem',1,1],
  templeEnforcer:['wisp',0,3],cruelTaskmaster:['chillwindYeti',2,-1],sparringPartner:['wisp',0,0],
  argentProtector:['wisp',0,0],windspeaker:['wisp',0,0],masterOfDisguise:['wisp',0,0]};
check(Object.keys(buffs).join(' '),'Target restrictions, stat changes and temporary effects',({put,play,turn,hit,can},k)=>{
  const [key,a,h]=buffs[k],u=put(key),d=cards[key];
  play(k,u);is(stats(u),[d.atk+a,d.hp+h]);
  is(u.guard,k==='houndmaster'||k==='sparringPartner');is(u.shield,k==='argentProtector');is(u.hidden,k==='masterOfDisguise');
  if(k==='windspeaker'){hit(u);ok(can(u));}
  if(['abusiveSergeant','darkIronDwarf','masterOfDisguise'].includes(k)){turn();is(u.atk,d.atk);ok(!u.hidden);}
});
check('hungryCrab bigGameHunter stampedingKodo bookWyrm theBlackKnight rendBlackhand moatLurker','Destroy an eligible minion and resolve follow-up',({q,put,play,kill,give},k,d)=>{
  const u=put(({hungryCrab:'murlocTinyfin',bigGameHunter:'warGolem',theBlackKnight:'stone',rendBlackhand:'ysera'})[k]||'boar',q);
  if(['rendBlackhand','bookWyrm'].includes(k))give('azure');
  const v=play(k,d.target?u:undefined);is(q.board.length,0);
  if(k==='hungryCrab')is(stats(v),[d.atk+2,d.hp+2]);
  if(k==='moatLurker'){kill(v);is(keys(q.board),['boar']);}
});
check('babblingBook swashburglar grandCrusader nefarian','Generate correct count, class and card type',({p,q,play},k)=>{
  play(k);is(p.hand.length,k==='nefarian'?2:1);
  for(const c of p.hand){
    is(cards[c.key].deck,k==='babblingBook'?'mage':k==='grandCrusader'?'paladin':q.heroClass);
    if(k==='nefarian'||k==='babblingBook')ok(['Spell','Trap'].includes(cards[c.key].type));
    ok(cards[c.key].type!=='Power');
  }
});
check('xarilPoisonedMind','Gain a Toxin on play and again on death',({p,play,kill},k,d)=>{
  const u=play(k);is(p.hand.length,1);kill(u);is(p.hand.length,2);ok(p.hand.every(c=>d.related.includes(c.key)));
});
check('nzothsFirstMate arathiWeaponsmith medivhTheGuardian malkorok','Equip the expected weapon and stats',({p,play},k)=>{
  play(k);const {key,atk,uses}=p.gear;
  if(k==='malkorok')ok(pools.collectible.includes(cards[key]));
  else is(key,({nzothsFirstMate:'hook',arathiWeaponsmith:'battleAxe',medivhTheGuardian:'staff'})[k]);
  is([cards[key].type,atk,uses],['Weapon',cards[key].atk,cards[key].hp]);
});
check('captainGreenskin bloodsailRaider','Permanent weapon or Attack bonus',({p,play},k,d)=>{
  play('axe');const u=play(k);
  is([u.atk,p.gear.atk,p.gear.uses],k==='captainGreenskin'?[d.atk,4,3]:[d.atk+3,3,2]);
});
check('gadgetzanJouster armoredWarhorse masterJouster kingsElekk tuskarrJouster','Winning and tied reveals',(_,k,d)=>{
  for(const win of [true,false]){
    const {p,q,deck,play,can}=table();p.hp=15;deck(p,'chillwindYeti');deck(q,win?'wisp':'chillwindYeti');
    const u=play(k),n=Number(win);
    if(k==='gadgetzanJouster')is(stats(u),[d.atk+n,d.hp+n]);
    if(k==='armoredWarhorse')is(can(u),win);
    if(k==='masterJouster')is([u.guard,u.shield],[win,win]);
    if(k==='kingsElekk')is(keys(p.hand),win?['chillwindYeti']:[]);
    if(k==='tuskarrJouster')is(p.hp,15+7*n);
  }
});

check('sirFinleyMrrgglton vilefinInquisitor sideshowSpelleater lordJaraxxus','Replace or copy the hero power and use it',({p,q,g,play,take,power},k)=>{
  if(k==='sideshowSpelleater')q.upgraded=true;
  play(k);
  if(k==='sirFinleyMrrgglton'){
    const list=Array.from(g.offers[0].cards,c=>c.power);is(new Set(list).size,3);
    ok(!list.includes('warrior'));take(1);is(R.powerKind(p),list[1]);return;
  }
  if(k==='lordJaraxxus'){
    is([p.hp,p.maxHp,p.gear.key,p.board.length],[15,15,'bloodFury',0]);p.mana=2;power();is(p.board[0].key,'infernal');return;
  }
  power();
  if(k==='vilefinInquisitor')is(p.board.at(-1).key,'fishRecruit');
  else is([R.powerKind(p),q.hp],['hunter',27]);
});
check('twilightWhelp twilightGuardian blackwingTechnician wyrmrestAgent alexstraszasChampion','Dragon in hand enables exactly the indicated bonuses',(_,k,d)=>{
  for(const on of [false,true]){
    const {give,play,can}=table();if(on)give('ysera');
    const u=play(k);
    const gain=on?({twilightWhelp:[0,2],blackwingTechnician:[1,1]}[k]||[1,0]):[0,0];
    is([...stats(u),u.guard,can(u)],[d.atk+gain[0],d.hp+gain[1],on&&['twilightGuardian','wyrmrestAgent'].includes(k),on&&k==='alexstraszasChampion']);
  }
});
const heals={voodooDoctor:2,earthenRingFarseer:3,refreshmentVendor:4,cultApothecary:4,darkscaleHealer:2,
  priestessOfElune:4,renoJackson:20,darkshireAlchemist:5};
check(Object.keys(heals).join(' '),'Restore the right amount to eligible characters',({p,q,put,deck,play},k,d)=>{
  p.hp=q.hp=10;const a=put('chillwindYeti',p,{hp:2});put('wisp',q);put('wisp',q);
  if(k==='renoJackson')deck(p,'bananas','wisp');
  play(k,d.target?p:undefined);
  is([p.hp,q.hp,a.hp],[10+heals[k],k==='refreshmentVendor'?14:10,k==='darkscaleHealer'?4:2]);
  if(k==='renoJackson'){const t=table();t.p.hp=10;t.play(k);is(t.p.hp,10);}
});
const summons={bilefinTidehunter:'bileOoze',murlocTidehunter:'fishScout',pantrySpider:'cellarSpider',razorfenHunter:'piglet',
  arcanosmith:'shieldWall',dragonlingMechanic:'dragonling',silverHandKnight:'newSquire',onyxia:'onyxiaWhelp'};
check(Object.keys(summons).join(' '),'Right-hand token, count and placement',({p,play,put},k)=>{
  put('boar');play(k,undefined,undefined,0);
  is(keys(p.board),[k,...Array(k==='onyxia'?5:1).fill(summons[k]),'boar']);
});
check('hungryDragon leeroyJenkins ramWrangler facelessSummoner','Summoned minion has the requested owner, tribe or cost',({p,q,put,play,can},k)=>{
  if(k==='ramWrangler')put('boar');
  const u=play(k);
  switch(k){
    case 'hungryDragon':is(cards[q.board[0].key].cost,1);break;
    case 'leeroyJenkins':is(keys(q.board),['whelp','whelp']);ok(can(u));break;
    case 'ramWrangler':is(p.board.length,3);is(cards[p.board.at(-1).key].race,'BEAST');break;
    case 'facelessSummoner':is(cards[p.board[1].key].cost,3);break;
  }
});
check('crazedAlchemist keeperOfUldaman darkspeaker facelessShambler facelessManipulator','Copy, swap or set the target stats',({p,put,play},k,d)=>{
  const t=put('chillwindYeti'),u=play(k,t);
  if(k==='crazedAlchemist')is(stats(t),[5,4]);
  if(k==='keeperOfUldaman')is(stats(t),[3,3]);
  if(k==='darkspeaker'){is(stats(t),[d.atk,d.hp]);is(stats(u),[4,5]);}
  if(k==='facelessShambler'){is(stats(u),[4,5]);ok(u.guard);}
  if(k==='facelessManipulator'){is(keys(p.board),[t.key,t.key]);is(stats(p.board[1]),[4,5]);}
});
check('darnassusAspirant arcaneGolem','Mana gain and corresponding loss on death',({p,q,play,kill},k,d)=>{
  q.maxMana=p.maxMana=p.mana=5;const u=play(k);
  if(k==='arcaneGolem'){is(q.maxMana,6);return;}
  is([p.maxMana,p.mana],[6,5-d.cost]);kill(u);is(p.maxMana,5);
});
check('jeweledScarab netherspiteHistorian gorillabotA3 tombSpider archthiefRafaam ivoryKnight darkPeddler museumCurator etherealConjurer','Distinct offers restricted by class, cost, tribe or type, then take one',(_,k,d)=>{
  for(const seed of [7,512,1024,1111,194529,1234567]){
    const {p,g,put,give,play,take}=table(seed);p.hp=10;
    if(k==='netherspiteHistorian')give('azure');
    if(k==='gorillabotA3')put('harvestGolem');
    play(k);
    const options=keys(g.offers[0].cards);
    is(new Set(options).size,3);
    for(const key of options){
      const c=cards[key];
      ok(['neutral','warrior'].includes(c.deck),key);
      if(k==='jeweledScarab')is(c.cost,3);
      if(k==='netherspiteHistorian')is(c.race,'DRAGON');
      if(k==='gorillabotA3')is(c.race,'MECHANICAL');
      if(k==='tombSpider')is(c.race,'BEAST');
      if(k==='archthiefRafaam')ok(d.related.includes(key));
      if(k==='ivoryKnight'||k==='etherealConjurer')is(c.type,'Spell');
      if(k==='darkPeddler')is(c.cost,1);
      if(k==='museumCurator')ok(c.deathrattle);
    }
    const selected=take(1);is(p.hand.at(-1).key,selected);
    if(k==='ivoryKnight')is(p.hp,10+cards[selected].cost);
  }
});
check('millhouseManastorm fencingCoach saboteur','Correct cost window for spells or powers',({p,q,play,power,end},k)=>{
  play(k);
  if(k==='fencingCoach'){is(R.powerCost(p),0);power();is(R.powerCost(p),2);return;}
  end();
  const price=()=>k==='saboteur'?R.powerCost(q):cost(q,'bash');
  is(price(),k==='saboteur'?7:0);end();end();is(price(),k==='saboteur'?2:3);
});
check('sunfuryProtector ancientMage defenderOfArgus','Affect only immediate neighbors',({put,play,p},k)=>{
  const row=[put('wisp'),put('wisp'),put('wisp')];play(k,undefined,undefined,1);
  is(row.map(u=>u.guard),k==='ancientMage'?[false,false,false]:[true,true,false]);
  is(row.map(u=>u.hp),k==='defenderOfArgus'?[2,2,1]:[1,1,1]);
  is(R.magic(p),k==='ancientMage'?2:0);
});
check('youthfulBrewmaster ancientBrewmaster','Friendly minion returns to hand',({p,put,play},k)=>{
  play(k,put('boar'));is(keys(p.hand),['boar']);is(keys(p.board),[k]);
});
check('bloodKnight','Remove both shields and gain stats for each',({q,put,play},k,d)=>{
  const a=put('argentSquire'),b=put('argentSquire',q),u=play(k);
  is([...stats(u),a.shield,b.shield],[d.atk+6,d.hp+6,false,false]);
});
check('coldlightSeer zoobot menagerieMagician','Buff one qualifying minion of each tribe',({put,play},k)=>{
  const row=['murlocTinyfin','boar','azure','wisp'].map(x=>put(x));
  const n=k==='zoobot'?1:2;play(k);
  is(row.map(u=>u.hp-cards[u.key].hp),k==='coldlightSeer'?[2,0,0,0]:[n,n,n,0]);
  is(row.map(u=>u.atk-cards[u.key].atk),k==='coldlightSeer'?[0,0,0,0]:[n,n,n,0]);
});
check('ironbeakOwl lightsChampion spellbreaker','Remove text and granted stats',({q,play,put},k)=>{
  const a=put('voidwalker',q);play('bananas',a);play(k,a);
  is([a.guard,a.silenced,...stats(a)],[false,true,1,3]);
});
check('mindControlTech cabalShadowPriest','Transfer ownership, no immediate attack',({p,q,put,play,can},k)=>{
  const u=put('wisp',q);
  if(k==='mindControlTech')for(let i=0;i<3;i++)put('wisp',q);
  play(k,k==='mindControlTech'?undefined:u);
  is([p.board.length,q.board.length],[2,k==='mindControlTech'?3:0]);
  ok(!can(p.board.find(t=>t.key==='wisp')));
});
check('tinkmasterOverspark masterOfEvolution','Transform another body without carrying its bonuses',({put,play},k)=>{
  const u=put('wisp');play('bananas',u);play(k,k==='masterOfEvolution'?u:undefined);
  if(k==='tinkmasterOverspark')ok(['squirrel','devilsaur'].includes(u.key));else is(cards[u.key].cost,1);
  is(stats(u),[cards[u.key].atk,cards[u.key].hp]);
});

const gains={forbiddenAncient:[9,9],reliquarySeeker:[4,4],masterOfCeremonies:[2,2],coreRager:[3,3],cyclopianHorror:[0,2],
  draeneiTotemcarver:[2,2],eaterOfSecrets:[2,2],midnightDrake:[2,0],twilightDrake:[0,2],avianWatcher:[1,1],
  frostwolfWarlord:[2,2],drakonidCrusher:[3,3],fossilizedDevilsaur:[0,0]};
check(Object.keys(gains).join(' '),'Condition or counter scales stats and additional effects',({p,q,put,give,play},k,d)=>{
  switch(k){
    case 'reliquarySeeker':for(let i=0;i<6;i++)put('wisp');break;
    case 'masterOfCeremonies':put('air');break;
    case 'cyclopianHorror':put('wisp',q);put('wisp',q);break;
    case 'draeneiTotemcarver':case 'frostwolfWarlord':put('air');put('stone');break;
    case 'eaterOfSecrets':q.traps.push('cat','freezing');break;
    case 'midnightDrake':case 'twilightDrake':give('wisp');give('wisp');break;
    case 'avianWatcher':p.traps.push('snake');break;
    case 'drakonidCrusher':q.hp=15;break;
    case 'fossilizedDevilsaur':put('boar');break;
  }
  const u=play(k),[a,h]=gains[k];
  is(stats(u),[d.atk+a,d.hp+h]);is(q.traps.length,0);
  if(['avianWatcher','fossilizedDevilsaur','cyclopianHorror'].includes(k))ok(u.guard);
  if(k==='forbiddenAncient')is(p.mana,0);
  if(k==='masterOfCeremonies'){
    const t=table();t.put('jungleMoonkin',t.q);t.play('coin');
    is(stats(t.play(k)),[d.atk,d.hp]);
  }
});
check('fireguardDestroyer','One to four Attack and one locked crystal',({p,play},k,d)=>{
  const u=play(k);ok(u.atk>d.atk&&u.atk<=d.atk+4);is(p.nextLock,1);
});
check('princessHuhuran','Trigger without killing the target',({p,put,play},k)=>{
  play(k,put('lion'));is(keys(p.board),['lion','hyena','hyena',k]);
});
check('frostElemental','Lose one attack opportunity then thaw',({q,put,play,end,can},k)=>{
  const u=put('wisp',q);play(k,u);end();ok(u.frozen&&!can(u,q));end();ok(!u.frozen);
});
check('heraldVolazj menagerieWarden shadowcaster','Board copies and one-mana 1/1 hand copies',({p,put,play,use},k)=>{
  const b=put('lion');
  if(k==='heraldVolazj'){
    put('chillwindYeti');play(k);is(keys(p.board).slice(3),['lion','chillwindYeti']);
    for(const u of p.board.slice(3))is(stats(u),[1,1]);
  }else if(k==='menagerieWarden'){
    play('bananas',b);play(k,b);is(keys(p.board),['lion',k,'lion']);is(stats(p.board[2]),stats(b));
  }else{
    play(k,b);is(cost(p,p.hand[0]),1);use(p.hand[0]);is(stats(p.board[2]),[1,1]);
  }
});
check('theMistcaller','Existing minions in deck and hand gain permanent stats',({p,deck,play,give,use},k)=>{
  deck(p,'boar');const c=give('wisp');play(k);use(c);play('excess');use(p.hand[0]);
  is(stats(p.board[1]),[2,2]);is(stats(p.board[2]),[2,2]);
});
check('chogall','One spell paid from health and armor, including Secrets',(_,k)=>{
  for(const key of ['cat','bash']){
    const {p,q,play}=table();p.hp=2;p.armor=4;play(k);const mana=p.mana;play(key,key==='bash'?q:undefined);
    is([p.hp,p.armor,p.mana],[2,4-cards[key].cost+(key==='bash'?3:0),mana]);play('bananas',p.board[0]);is(p.mana,mana-1);
  }
});
check('eadricThePure','Reduce all enemy Attack only',({q,put,play},k)=>{
  const a=put('chillwindYeti');put('warGolem',q);put('chillwindYeti',q);play(k);is([a.atk,...q.board.map(u=>u.atk)],[4,1,1]);
});
check('theCurator','Draw one per requested tribe and fire draw triggers',({p,deck,put,play},k)=>{
  put('chromaggus');deck(p,'chillwindYeti','boar','murlocTinyfin','azure');play(k);
  is(keys(p.hand).sort(),['boar','boar','azure','azure','murlocTinyfin','murlocTinyfin'].sort());is(keys(p.deck),['chillwindYeti']);
});
check('alexstrasza','Set health without changing armor',({q,play},k)=>{q.armor=4;play(k,q);is([q.hp,q.armor],[15,4]);});
check('deathwing doomguard darkshireLibrarian succubus','Discard count, Charge and board destruction',({p,q,put,play,give,can},k)=>{
  give('wisp');give('axe');give('boar');put('wisp');put('wisp',q);
  const u=play(k);is(p.hand.length,k==='deathwing'?0:k==='doomguard'?1:2);
  if(k==='deathwing'){is(keys(p.board),[k]);is(q.board.length,0);}
  if(k==='doomguard')ok(can(u));
});
check('nzothTheCorruptor onyxBishop','Resummon eligible dead minions only',({p,put,play,kill},k)=>{
  kill(put('lootHoarder'));if(k==='nzothTheCorruptor')kill(put('wisp'));
  p.mana=10;play(k);is(keys(p.board),[k,'lootHoarder']);
});
check('varianWrynn','Draw three, deploy minions without Battlecries and process on-draw effects',({p,deck,put,play},k)=>{
  deck(p,'seaReaver','moonfire','azure','wisp');put('chromaggus');const u=play(k);
  is(keys(p.board),['chromaggus',k,'seaReaver','azure']);is(keys(p.deck),['wisp']);
  is(keys(p.hand),['seaReaver','moonfire','moonfire','azure']);is(u.hp,cards[k].hp-1);
});
check('yoggsaronHopesEnd servantOfYoggSaron','Random cast count, cost ceiling and actual spell effect',(_,k)=>{
  let seen=false;
  for(let seed=1;seed<80;seed++){
    const {p,q,g,play}=table(seed*27301);p.spells=0;play(k);
    const casts=g.history.filter(r=>['Spell','Trap'].includes(cards[r.key]?.type));
    if(k==='yoggsaronHopesEnd')is(casts.length,0);
    else ok(casts.every(r=>cards[r.key].cost<=5));
    const t=table(seed*27301);t.p.spells=2;t.play(k);
    const effects=t.g.history.filter(r=>['Spell','Trap'].includes(cards[r.key]?.type));
    if(k==='servantOfYoggSaron')ok(effects.every(r=>cards[r.key].cost<=5));
    if(effects.length===(k==='yoggsaronHopesEnd'?2:1)&&effects.some(r=>r.results.length>0)&&t.p.hp+t.q.hp<60)seen=true;
  }
  ok(seen);
});
check('mysteriousChallenger','One of each Secret, leave duplicates in deck',({p,deck,play},k)=>{
  deck(p,'cat','snake','cat','axe');play(k);is([...p.traps],['cat','snake']);is(keys(p.deck),['cat','axe']);
});
check('eternalSentinel','Unlock both current and next-turn crystals',({p,play},k,d)=>{
  p.mana=8;p.locked=2;p.nextLock=3;play(k);is([p.mana,p.locked,p.nextLock],[10-d.cost,0,0]);
});
check('etherealPeddler','Reduce non-Rogue class costs only, even when played by a Warrior',({p,give,play},k)=>{
  const hand=['bash','fireball','kidnapper','chillwindYeti'].map(x=>give(x));play(k);
  is(hand.map(c=>cost(p,c)),[1,2,cards.kidnapper.cost,4]);
});
check('dragonConsort','Discount is consumed by the next Dragon',({p,give,play,use},k)=>{
  const a=give('azure'),b=give('azure');play(k);is(cost(p,a),3);use(a);is(cost(p,b),5);
});
