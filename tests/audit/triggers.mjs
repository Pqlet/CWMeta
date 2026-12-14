import {rules as R} from '../load.mjs';
import {cards,pools,table,check,ok,is,keys,stats,cost,attack} from './fixture.mjs';

check('arcaneGiant below dreadCorsair knightOfTheWild skycapnKragg volcanicDrake volcanicLumberer frostGiant seaGiant mountainGiant moltenGiant nerubianProphet','Cost scales with the correct resource or event',({p,q,put,play,give,kill,turn,power,use,can},k,d)=>{
  const c=give(k);
  let discount=1;
  switch(k){
    case 'arcaneGiant':play('coin');play('cat');discount=2;break;
    case 'below':play('stone');play('air');discount=2;break;
    case 'dreadCorsair':play('axe');discount=3;break;
    case 'knightOfTheWild':play('boar');break;
    case 'skycapnKragg':play('buccaneer');break;
    case 'volcanicDrake':case 'volcanicLumberer':kill(put('wisp',q));break;
    case 'frostGiant':power();break;
    case 'seaGiant':put('wisp',q);play('wisp');discount=2;break;
    case 'mountainGiant':give('coin');give('wisp');discount=2;break;
    case 'moltenGiant':p.hp=15;discount=15;break;
    case 'nerubianProphet':turn();break;
  }
  is(cost(p,c),d.cost-discount);
  if(k==='skycapnKragg'){use(c);ok(can(p.board[1]));}
  if(k.startsWith('volcanic')){turn();is(cost(p,c),d.cost);}
});
check('huntress manaWraith pintsizedSummoner blackwaterPirate summoningPortal nagaSeaWitch ventureCoMercenary aviana sorcerersApprentice','Cost aura scope, minimum and ordering',({p,q,play},k)=>{
  play(k);
  switch(k){
    case 'huntress':is([cost(p,'snake'),cost(p,'bash')],[0,3]);break;
    case 'manaWraith':is([cost(p,'wisp'),cost(q,'boar')],[1,2]);break;
    case 'pintsizedSummoner':{
      const t=table();t.put(k);is(cost(t.p,'boar'),0);t.play('wisp');is(cost(t.p,'boar'),1);break;
    }
    case 'blackwaterPirate':is(cost(p,'reaper'),3);break;
    case 'summoningPortal':is([cost(p,'boar'),cost(p,'chillwindYeti')],[1,2]);break;
    case 'nagaSeaWitch':is([cost(p,'wisp'),cost(p,'seaGiant'),cost(p,'bash')],[5,5,5]);break;
    case 'ventureCoMercenary':is(cost(p,'wisp'),3);break;
    case 'aviana':is([cost(p,'wisp'),cost(p,'cthun')],[1,1]);break;
    case 'sorcerersApprentice':is([cost(p,'bash'),cost(p,'snake')],[2,1]);break;
  }
});
check('brann fandral keeper trogg buccaneer murlocTidecaller knifeJuggler addledGrizzly questingAdventurer crowdFavorite rumblingElemental illidanStormrage starvingBuzzard','Correct response to a subsequent play or summon',({p,q,put,play},k,d)=>{
  const u=put(k);
  switch(k){
    case 'brann':play('archer',q);is(q.hp,28);break;
    case 'fandral':play('roots',q);is([q.hp,p.board.length],[28,3]);break;
    case 'keeper':{const v=put(k,q,{silenced:true});play('cat');is(stats(u),[d.atk+1,d.hp+1]);is(stats(v),[d.atk,d.hp]);break;}
    case 'trogg':play('wolves');is(u.atk,d.atk+2);break;
    case 'buccaneer':play('axe');is(R.gearAttack(p),4);break;
    case 'murlocTidecaller':play('murlocTinyfin');is(u.atk,d.atk+1);break;
    case 'knifeJuggler':play('wisp');is(q.hp,29);break;
    case 'addledGrizzly':is(stats(play('wisp')),[2,2]);break;
    case 'crowdFavorite':case 'questingAdventurer':play('noviceEngineer');is(stats(u),[d.atk+1,d.hp+1]);break;
    case 'rumblingElemental':play('noviceEngineer');is(q.hp,28);break;
    case 'illidanStormrage':play('coin');is(keys(p.board),[k,'flameToken']);break;
    case 'starvingBuzzard':play('boar');is(p.hand.length,1);break;
  }
});
check('flameTotem direWolfAlpha timberWolf grimscaleOracle murlocWarleader raidLeader southseaCaptain stormwindChampion leokk','Attack and health auras, tribe, distance and removal',({p,put,play,kill},k)=>{
  const target=({timberWolf:'boar',grimscaleOracle:'murlocTinyfin',murlocWarleader:'murlocTinyfin',southseaCaptain:'buccaneer'})[k]||'wisp';
  const a=put('wisp'),b=put(target),d=cards[target];
  const u=play(k);
  const atk=k==='flameTotem'||k==='murlocWarleader'?2:1;
  const hp=Number(['murlocWarleader','stormwindChampion','southseaCaptain'].includes(k));
  is([attack(p,b),b.hp,attack(p,a)],[d.atk+atk,d.hp+hp,['raidLeader','stormwindChampion','leokk'].includes(k)?2:1]);
  kill(u);is([attack(p,b),b.hp],[d.atk,d.hp]);
});
check('bladedCultist edwinVanCleef kidnapper undercityValiant shadoPanRider defiasRingleader','Combo only with earlier cards this turn',(_,k,d)=>{
  for(const on of [false,true]){
    const {p,q,put,play}=table(),u=put('wisp',q);
    if(on){play('coin');play('coin');}
    const v=play(k,on&&d.target?u:undefined);
    if(k==='kidnapper')is(q.hand.length,Number(on));
    else if(k==='undercityValiant')is(q.board.length,Number(!on));
    else if(k==='defiasRingleader')is(keys(p.board),on?[k,'bandit']:[k]);
    else {
      const n=on?({bladedCultist:1,edwinVanCleef:4,shadoPanRider:3})[k]:0;
      is(stats(v),[d.atk+n,d.hp+(k==='shadoPanRider'?0:n)]);
    }
  }
});
check('auctioneer arcaneAnomaly manaWyrm manaAddict lorewalkerCho wildPyromancer dementedFrostcaller priestOfTheFeast violetTeacher wickedWitchdoctor summoningStone archmageAntonidas cultSorcerer','Spell listeners work for ordinary spells and Secrets',(_,k,d)=>{
  for(const key of ['bash','cat']){
    const {p,q,put,play,end}=table();p.hp=20;
    const u=put(k,k==='lorewalkerCho'?q:p);
    play(key,key==='bash'?q:undefined);
    switch(k){
      case 'auctioneer':is(p.hand.length,1);break;
      case 'arcaneAnomaly':is(u.hp,d.hp+1);break;
      case 'manaWyrm':is(u.atk,d.atk+1);break;
      case 'manaAddict':is(u.atk,d.atk+2);end();is(u.atk,d.atk);break;
      case 'lorewalkerCho':is(keys(q.hand),[key]);is(p.hand.length,0);break;
      case 'wildPyromancer':is(u.hp,d.hp-1);break;
      case 'dementedFrostcaller':ok(q.frozen);break;
      case 'priestOfTheFeast':is(p.hp,23);break;
      case 'violetTeacher':is(p.board[1].key,'apprentice');break;
      case 'wickedWitchdoctor':ok(['stone','heal','air','fire'].includes(p.board[1].key));break;
      case 'summoningStone':is(cards[p.board[1].key].cost,cards[key].cost);break;
      case 'archmageAntonidas':is(keys(p.hand),['fireball']);break;
      case 'cultSorcerer':is([R.magic(p),p.cthunPower],[1,7]);break;
    }
  }
});
check('eydisDarkbane fjolaLightbane dragonkinSorcerer djinniOfZephyrs','Targeted spell listener or copy',({p,q,put,play},k,d)=>{
  const u=put(k);play('bananas',k==='djinniOfZephyrs'?put('wisp'):u);
  const n=k==='dragonkinSorcerer'?2:1;
  is([...stats(u),u.shield,q.hp],[d.atk+n,d.hp+n,k==='fjolaLightbane',k==='eydisDarkbane'?27:30]);is(p.spells,1);
});
check('lightwarden holyChampion hoodedAcolyte northshireCleric auchenaiSoulpriest prophetVelen jungleMoonkin hallazealTheAscended','Damage and healing multipliers or triggers',({p,q,put,play},k,d)=>{
  const u=play(k);p.hp=15;
  if(k==='jungleMoonkin'){is([R.magic(p),R.magic(q)],[2,2]);return;}
  if(k==='prophetVelen'){play('moonfire',q);play('holyLight',p);is([q.hp,p.hp],[28,27]);return;}
  if(k==='auchenaiSoulpriest'){play('holyLight',p);is(p.hp,9);return;}
  if(k==='hallazealTheAscended'){
    play('bash',q);is(p.hp,18);
    play('moonfire',put('axeFlinger',q));is(p.hp,19);return;
  }
  const a=put('chillwindYeti',q,{hp:3});play('holyLight',a);
  is(a.hp,5);
  if(k==='northshireCleric')is(p.hand.length,1);
  else if(k==='hoodedAcolyte')is(p.cthunPower,7);
  else is(u.atk,d.atk+2);
});
check('acolyte dragonEgg axeFlinger crazedWorshipper grimPatron gurubashiBerserker hoggerDoomOfElwynn acidmaw wrathguard armorsmith spitefulSmith lightspawn ragingWorgen','Damage triggers, survival and Enrage',({p,q,put,play,hit,can},k,d)=>{
  const u=put(k);
  if(k==='spitefulSmith')play('axe');
  play('moonfire',k==='acidmaw'?put('chillwindYeti',q):u);
  switch(k){
    case 'acolyte':is(p.hand.length,1);break;
    case 'dragonEgg':is(p.board[1].key,'blackWhelp');break;
    case 'axeFlinger':is(q.hp,28);break;
    case 'crazedWorshipper':is(p.cthunPower,7);break;
    case 'grimPatron':is(keys(p.board),[k,k]);break;
    case 'gurubashiBerserker':is(u.atk,d.atk+3);break;
    case 'hoggerDoomOfElwynn':is(p.board[1].key,'gnoll');break;
    case 'acidmaw':is(q.board.length,0);break;
    case 'wrathguard':is(p.hp,29);break;
    case 'armorsmith':is(p.armor,1);break;
    case 'spitefulSmith':is(R.gearAttack(p),5);break;
    case 'lightspawn':is(attack(p,u),u.hp);break;
    case 'ragingWorgen':is(attack(p,u),d.atk+1);hit(u);ok(can(u));break;
  }
});

check('valiant braveArcher lowlySquire argentWatchman boneguardLieutenant coliseumManager dragonhawkRider silverHandRegent dalaranAspirant murlocKnight savageCombatant spawnOfShadows tournamentMedic kvaldirRaider muklasChampion nexuschampionSaraad recruiter kodorider confessorPaletress voidCrusher','Inspire fires on power use with the right targets and duration',({p,q,put,power,can,hit,end},k,d)=>{
  p.hp=20;const u=put(k);
  if(k==='voidCrusher')put('wisp',q);
  if(k==='valiant'||k==='muklasChampion')put('stone');
  if(k==='argentWatchman')ok(!can(u));
  power();
  switch(k){
    case 'valiant':is(p.board[1].atk,2);break;
    case 'braveArcher':is(q.hp,28);break;
    case 'lowlySquire':is(u.atk,d.atk+1);break;
    case 'argentWatchman':ok(can(u));end();ok(!u.awake);break;
    case 'boneguardLieutenant':is(u.hp,d.hp+1);break;
    case 'coliseumManager':is(keys(p.hand),[k]);is(p.board.length,0);break;
    case 'dragonhawkRider':hit(u);ok(can(u));end();ok(!u.tempWind);break;
    case 'silverHandRegent':is(p.board[1].key,'recruit');break;
    case 'dalaranAspirant':is(R.magic(p),1);break;
    case 'murlocKnight':is(cards[p.board[1].key].race,'MURLOC');break;
    case 'savageCombatant':is(R.heroAttack(p),2);end();is(R.heroAttack(p),0);break;
    case 'spawnOfShadows':is([p.hp,p.armor,q.hp],[18,0,26]);break;
    case 'tournamentMedic':is(p.hp,22);break;
    case 'kvaldirRaider':is(stats(u),[d.atk+2,d.hp+2]);break;
    case 'muklasChampion':is(stats(p.board[1]),[1,3]);is(stats(u),[d.atk,d.hp]);break;
    case 'nexuschampionSaraad':ok(['Spell','Trap'].includes(cards[p.hand[0].key].type));break;
    case 'recruiter':is(keys(p.hand),['newSquire']);break;
    case 'kodorider':is(p.board[1].key,'kodo');break;
    case 'confessorPaletress':is(cards[p.board[1].key].rarity,'Legendary');break;
    case 'voidCrusher':is([p.board.length,q.board.length],[0,0]);break;
  }
});
check('coldarraDrake garrisonCommander maidenOfTheLake wilfredFizzlebang fallenHero','Power limits, cost, damage and drawn card price',({p,q,power,put,legal,deck},k)=>{
  put(k);
  if(k==='wilfredFizzlebang'){
    p.powerClass='warlock';deck(p,'ysera');power();is(cost(p,p.hand[0]),0);
  }else if(k==='fallenHero'){
    p.powerClass='mage';power(q);is(q.hp,28);
  }else{
    const n=k==='coldarraDrake'?5:k==='garrisonCommander'?2:1;
    for(let i=0;i<n;i++)power();
    is([p.armor,p.mana,legal('power').length],[n*2,k==='maidenOfTheLake'?9:10-2*n,0]);
  }
});
check('emperor tide firelord geddon bloodImp youngPriestess masterSwordsmith dreadscale impMaster moroes twilightElder etherealArcanist hogger gruul ragnarosLightlord bloodOfTheAncientOne ysera yshaarjRageUnbound heal','End of turn, owner, timing and exact effect',({p,q,put,give,play,end,deck,can},k,d)=>{
  const u=play(k);
  const a=put('chillwindYeti');
  if(k==='emperor')give('axe');
  if(k==='firelord')ok(!can(u));
  if(k==='etherealArcanist')p.traps.push('cat');
  if(k==='ragnarosLightlord')p.hp=15;
  if(k==='bloodOfTheAncientOne')put(k);
  if(k==='yshaarjRageUnbound')deck(p,'bash','azure');
  if(k==='heal')a.hp=2;
  end();
  switch(k){
    case 'emperor':is(cost(p,p.hand[0]),1);break;
    case 'tide':is(keys(p.hand),['wisp']);break;
    case 'firelord':is(q.hp,22);end();ok(!can(u));break;
    case 'geddon':is([p.hp,q.hp,a.hp,u.hp],[28,28,3,d.hp]);break;
    case 'bloodImp':case 'youngPriestess':is(a.hp,6);break;
    case 'masterSwordsmith':is(a.atk,5);break;
    case 'dreadscale':is([u.hp,a.hp,p.hp,q.hp],[d.hp,4,30,30]);break;
    case 'impMaster':is([u.hp,p.board.at(-1).key],[d.hp-1,'littleImp']);break;
    case 'moroes':ok(u.hidden);is(p.board.at(-1).key,'steward');break;
    case 'twilightElder':is(p.cthunPower,7);break;
    case 'etherealArcanist':is(stats(u),[d.atk+2,d.hp+2]);break;
    case 'hogger':is(p.board.at(-1).key,'gnoll');break;
    case 'gruul':is(stats(u),[d.atk+1,d.hp+1]);end();is(stats(u),[d.atk+2,d.hp+2]);break;
    case 'ragnarosLightlord':is(p.hp,23);break;
    case 'bloodOfTheAncientOne':is(keys(p.board),['chillwindYeti','ancientOne']);break;
    case 'ysera':ok(d.related.includes(p.hand[0].key));break;
    case 'yshaarjRageUnbound':is([p.board.at(-1).key,p.hand.length,p.deck.length],['azure',0,1]);break;
    case 'heal':is(a.hp,3);break;
  }
});
check('shifterZerus doomsayer alarmobot demolisher validatedDoomsayer ancientHarbinger scaledNightmare lightwell','Start of owner turn with a known draw pile',({p,q,give,put,deck,turn},k,d)=>{
  if(k==='shifterZerus')give(k);else put(k);
  if(k==='doomsayer')put('wisp',q);
  if(k==='alarmobot')give('azure').boost=1;
  if(k==='ancientHarbinger')deck(p,'wisp','facelessBehemoth');
  if(k==='lightwell')p.hp=15;
  turn();
  switch(k){
    case 'shifterZerus':ok(p.hand[0].key!==k&&pools.minions.includes(cards[p.hand[0].key]));break;
    case 'doomsayer':is([p.board.length,q.board.length],[0,0]);break;
    case 'alarmobot':is(keys(p.hand),['alarmobot','wisp']);is(keys(p.board),['azure']);is(stats(p.board[0]),[5,5]);ok(!p.hand[0].boost);break;
    case 'demolisher':is(q.hp,28);break;
    case 'validatedDoomsayer':is(p.board[0].atk,7);break;
    case 'ancientHarbinger':is(keys(p.hand),['facelessBehemoth','wisp']);break;
    case 'scaledNightmare':is(p.board[0].atk,d.atk*2);break;
    case 'lightwell':is(p.hp,18);break;
  }
});
check('natPagle natTheDarkfisher mogorsChampion','Exercise both random outcomes with fixed seeds',(_,k)=>{
  const results=[];
  for(const seed of [1,1000]){
    const {p,q,put,hit,end,turn}=table(seed);const u=put(k);
    if(k==='mogorsChampion'){put('wisp',q);hit(u);results.push(q.hp<30);}
    else if(k==='natTheDarkfisher'){end();results.push(q.hand.length===2);}
    else {turn();results.push(p.hand.length===2);}
  }
  is(new Set(results).size,2);
});

check('violet animatedArmor bolfRamshield','Prevent, reduce or redirect hero damage',({p,play,end},k,d)=>{
  const u=play(k);play('bash',p);
  is([p.hp,u.hp],[k==='animatedArmor'?29:30,d.hp-(k==='bolfRamshield'?3:0)]);
  if(k==='violet'){end();play('fireball',p);is(p.hp,27);}
});
check('malchezaarsImp tinyKnightOfEvil','Discard triggers draw or permanent buff',({p,give,put,play},k,d)=>{
  const u=put(k);give('axe');play('succubus');
  if(k==='malchezaarsImp')is(keys(p.hand),['wisp']);else is(stats(u),[d.atk+1,d.hp+1]);
});
check('flesheatingGhoul cultMaster usherOfSouls scavengingHyena','Distinguish friendly Beast deaths from enemy deaths',({p,q,put,kill},k,d)=>{
  const u=put(k);kill(put('boar',q));kill(put('boar'));
  if(k==='flesheatingGhoul')is(u.atk,d.atk+2);
  if(k==='cultMaster')is(p.hand.length,1);
  if(k==='usherOfSouls')is(p.cthunPower,7);
  if(k==='scavengingHyena')is(stats(u),[d.atk+2,d.hp+1]);
});
check('southseaDeckhand ancientWatcher silithidSwarmer eerieStatue icehowl tundraRhino','Attack prerequisites and hero restrictions',({p,q,put,play,hit,can,turn},k)=>{
  const u=play(k);
  if(k==='tundraRhino'){ok(can(u));ok(can(play('riverCrocolisk')));ok(!can(play('wisp')));return;}
  if(k==='icehowl'){ok(!can(u));ok(can(u,put('wisp',q)));return;}
  if(k==='southseaDeckhand'){ok(!can(u));play('axe');ok(can(u));return;}
  turn();
  if(k==='ancientWatcher'){ok(!can(u));play('spellbreaker',u);ok(can(u));}
  if(k==='silithidSwarmer'){play('axe');ok(!can(u));hit(p);ok(can(u));}
  if(k==='eerieStatue'){ok(can(u));play('wisp');ok(!can(u));}
});
check('magnataurAlpha waterElemental theBoogeymonster cutpurse','Resolve adjacent damage, Freeze, kill bonus or Coin on attack',({p,q,put,hit},k,d)=>{
  const u=put(k);
  if(k==='magnataurAlpha'){
    const a=put('chillwindYeti',q),b=put('chillwindYeti',q),c=put('chillwindYeti',q);
    hit(u,b);is([a.hp,b.hp,c.hp],Array(3).fill(5-d.atk));
  }else if(k==='theBoogeymonster'){
    hit(u,put('wisp',q));is(stats(u),[d.atk+2,d.hp+1]);
  }else if(k==='cutpurse'){hit(u);is(keys(p.hand),['coin']);}
  else {hit(u);ok(q.frozen);}
});
check('chromaggus seaReaver','Draw effects occur only on a successful draw',({p,deck,put,play,give,turn},k)=>{
  const u=put('chillwindYeti');if(k==='chromaggus')put(k);
  deck(p,'seaReaver','seaReaver');play('excess');
  is(keys(p.hand),Array(k==='chromaggus'?2:1).fill('seaReaver'));is(u.hp,4);
  while(p.hand.length<10)give('wisp');
  turn();is(u.hp,4);
});
check('nozdormu','Both sides have a short clock until Silence',({g,play,end},k)=>{
  const u=play(k);is(R.turnLimit(g),15);end();is(R.turnLimit(g),15);play('spellbreaker',u);is(R.turnLimit(g),0);
});
check('princeMalchezaar','Five distinct eligible additions after mulligan, none on ordinary play',({p,play},k)=>{
  const g=R.create('warrior','hunter',77,0),who=g.players[1];
  who.hand[0].key=k;
  const before=new Set([...who.hand,...who.deck].map(c=>c.key));
  R.exchange(g);
  const added=who.deck.filter(c=>!before.has(c.key));
  is(who.deck.length,31);is(new Set(keys(added)).size,5);
  ok(added.every(c=>cards[c.key].rarity==='Legendary'&&['neutral',who.heroClass].includes(cards[c.key].deck)));
  play(k);is(p.deck.length,12);
});
