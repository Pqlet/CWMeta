// A room, bot worker and local game each own one immutable choice of rules.
const seasons = {
  classic:{label:'June 2014',date:'2014-06',title:'Classic',short:'Classic',feature:'classic236',focus:'Miracle Rogue · Ramp Druid',patch:5506,format:'Constructed'},
  naxx:   {label:'November 2014',date:'2014-11',title:'Curse of Naxxramas',short:'Naxxramas',feature:'naxx1160',focus:'Deathrattle Hunter · Handlock',patch:6898,format:'Constructed'},
  gvg:    {label:'February 2015',date:'2015-02',title:'Goblins vs Gnomes',short:'Goblins vs Gnomes',feature:'gvg1753',focus:'Mech Mage · Oil Rogue',patch:7785,format:'Constructed'},
  brm:    {label:'June 2015',date:'2015-06',title:'Blackrock Mountain',short:'Blackrock',feature:'brm2488',focus:'Patron Warrior · Mill Rogue',patch:8834,format:'Constructed'},
  tgt:    {label:'September 2015',date:'2015-09',title:'The Grand Tournament',short:'Grand Tournament',feature:'tgt2778',focus:'Patron Warrior · Ramp Druid',patch:10357,format:'Constructed'},
  loe:    {label:'March 2016',date:'2016-03',title:'The League of Explorers',short:'Explorers',feature:'loe3993',focus:'Secret Paladin · Mill Rogue',patch:12051,format:'Constructed'},
  og:     {label:'June 2016',date:'2016-06',title:'Whispers of the Old Gods',short:'Old Gods',feature:'og6814',focus:'C’Thun Druid · Aggro Shaman',patch:13030},
  kara:   {label:'October 2016',date:'2016-10',title:'One Night in Karazhan',short:'Karazhan',feature:'shtan',focus:'Control Warrior · Midrange Shaman',patch:15181},
  gangs:  {label:'February 2017',date:'2017-02',title:'Mean Streets of Gadgetzan',short:'Gadgetzan',feature:'gangs11030',focus:'Reno Warlock · Jade Druid',patch:16214},
  ungoro: {label:'May 2017',date:'2017-05',title:'Journey to Un’Goro',short:'Un’Goro',feature:'ungoro15430',focus:'Quest Mage · Taunt Warrior',patch:18336},
  kft:    {label:'September 2017',date:'2017-09',title:'Knights of the Frozen Throne',short:'Frozen Throne',feature:'kft19796',focus:'Mill Warrior · Mill Rogue',patch:20457},
  kc:     {label:'December 2017',date:'2017-12',title:'Kobolds & Catacombs',short:'Kobolds',feature:'kc25131',focus:'Cubelock · Spiteful Priest',patch:22611}
};
function pickSeason(){
  if(typeof CWSeasonOverride!=='undefined'&&Object.hasOwn(seasons,CWSeasonOverride))return CWSeasonOverride;
  if(typeof location!=='undefined'){
    const query=new URLSearchParams(location.search);
    if(Object.hasOwn(seasons,query.get('meta')))return query.get('meta');
    for(const [id,lists] of Object.entries(seasonLists))if(lists.some(([k])=>k===query.get('list')))return id;
    if(!query.has('list')&&!query.has('pool')&&!location.hash&&!query.has('meta')&&!query.has('play')){
      try{const id=localStorage.getItem('cwmeta.season');if(Object.hasOwn(seasons,id))return id;}catch{}
    }
  }
  return 'kara';
}
const seasonId=pickSeason();
const season=seasons[seasonId];
// These changes landed in different patches. In particular, Explorers
// still has the old Druid combo but no longer grants Charge from Warsong.
season.warsongCharge=season.patch<10604;
season.preStandard=season.format==='Constructed';
season.preOctoberNerfs=season.patch<15181;
const cardFamilies={GRIMY_GOONS:['hunter','paladin','warrior'],KABAL:['mage','priest','warlock'],JADE_LOTUS:['druid','rogue','shaman']};
function installSeason(cards,classes,decks,glossary){
  for(const [id,s] of Object.entries(seasons)){
    const keys=new Set(seasonLists[id].map(([key])=>key));
    if(id==='kara')for(const key of Object.keys(decks))keys.add(key);
    s.deckCount=keys.size;
  }
  const legal=new Set(seasonKeys[seasonId].split(' '));
  const sets={PROMO:'Promotion',REWARD:'Reward',CORE:'Basic',EXPERT1:'Classic',NAXX:'Naxxramas',GVG:'Goblins vs Gnomes',BRM:'Blackrock Mountain',TGT:'The Grand Tournament',LOE:'League of Explorers',OG:'Whispers of the Old Gods',KARA:'Karazhan',GANGS:'Gadgetzan',UNGORO:'Un’Goro',ICECROWN:'Frozen Throne'};
  const title=s=>s[0]+s.slice(1).toLowerCase();
  const flags={TAUNT:'guard',DIVINE_SHIELD:'shield',WINDFURY:'windfury',STEALTH:'hidden',CHARGE:'swift',POISONOUS:'poison',LIFESTEAL:'lifesteal',DEATHRATTLE:'deathrattle',BATTLECRY:'battlecry',QUEST:'quest'};
  const labels={TAUNT:'Taunt',DIVINE_SHIELD:'Divine Shield',WINDFURY:'Windfury',STEALTH:'Stealth',CHARGE:'Charge',POISONOUS:'Poisonous',LIFESTEAL:'Lifesteal'};
  sets.LOOTAPALOOZA='Kobolds & Catacombs';
  const texts={...periodText(season),...additionalText(season.preOctoberNerfs),...(seasonId==='kc'?koboldText():{})};
  for(const [key,name,id,cls,type,cost,atk,hp,race,set,rarity,tags,overload,magic,family] of seasonPrints){
    if(!legal.has(key))continue;
    const c=cards[key]={key,name,id,type,cost,atk,hp,race,set:sets[set],rarity:title(rarity),cls:title(cls),
      deck:cls.toLowerCase(),family:cardFamilies[family],generatedOnly:true,period:true,art:0};
    for(const t of tags)if(flags[t])c[flags[t]]=true;
    if(magic)c.magic=magic;
    if(c.family)c.cls=c.family.map(title).join(' / ');
    if(overload)c.overload=overload;
    const keywords=tags.filter(t=>labels[t]).map(t=>'<b>'+labels[t]+'</b>');
    if(magic)keywords.push('<b>Spell Damage +'+magic+'</b>');
    const prefix=type==='Trap'?'Secret':c.quest?'Quest':c.battlecry?'Battlecry':c.deathrattle?'Deathrattle':'';
    const extra=texts[key]||'';
    const desc=prefix&&extra?'<b>'+prefix+':</b> '+extra:extra;
    c.text=[keywords.join('. '),desc,overload?'<b>Overload:</b> '+overload:''].filter(Boolean).join(' ');
  }
  for(const [key,[cost,atk,hp,race]] of Object.entries(seasonChanges[seasonId]))Object.assign(cards[key],{cost,atk,hp,race});
  for(const c of Object.values(cards)){
    if(legal.has(c.key)&&c.token){delete c.token;delete c.secondary;c.cls=title(c.deck);c.rarity='Common';c.set='Basic';}
    if(!legal.has(c.key)&&!c.token)c.retired=true;
  }
  function apply(keys,fields){for(const k of keys.split(' '))if(cards[k])Object.assign(cards[k],fields);}
  if(seasonId==='classic')apply('bow',{text:'Gain 1 Durability whenever either player reveals a Secret.'});
  if(seasonId==='naxx')apply('undertaker',{text:'Gain +1/+1 when you summon a minion with Deathrattle.'});
  if(season.preStandard){
    apply('arcaneGolem',{swift:true,text:'<b>Charge</b>. <b>Battlecry:</b> Your opponent gains one Mana Crystal.'});
    apply('forceOfNature',{text:'Summon three 2/2 Treants with Charge. They die this turn.'});
    apply('ancientOfLore',{text:'<b>Choose One</b> – Draw 2 cards or heal for 5.',choices:{draw:'Draw 2 cards.',heal:'Restore 5 Health.'}});
  }
  apply('innerRage powerWordShield velensChosen shadowflame powerOverwhelming coldBlood blessingOfWisdom earthShock coneOfCold shadowstep silence purify innerFire divineSpirit moltenReflection handOfProtection humility meteor earthenScales spikeridgedSteed primalFusion polymorphBoar shatter flameLance mortalCoil blastcrystalPotion siphonSoul',{target:'minion'});
  apply('shadowstep shadowflame powerOverwhelming purify moltenReflection earthenScales primalFusion',{target:'ally'});
  apply('bloodfuryPotion',{target:'minion'});
  apply('rockbiterWeapon',{target:'friendlyCharacter'});
  apply('crackle darkbomb shadowBolt lavaBurst flashHeal lightOfTheNaaru mortalStrike lavaShock jadeLightning freezingPotion flameGeyser holySmite greaterHealingPotion pyroblast forbiddenFlame',{target:'character'});
  apply('healingWave layOnHands ultimateInfestation',{target:'character'});
  apply('greaterHealingPotion',{target:'friendlyCharacter'});
  apply('shadowBolt implosion forbiddenFlame',{target:'minion'});
  apply('baneOfDoom dragonsBreath',{target:'character'});
  apply('shadowWordPain',{target:'smallAttack'});apply('shadowWordDeath',{target:'fiveAttack'});
  apply('shatter',{target:'frozenMinion'});apply('potionOfMadness',{target:'steal'});apply('entomb',{target:'foeMinion'});
  apply('aldorPeacekeeper voljin shrinkmeister kabalSongstealer glacialShard golakkaCrawler kabalTalonpriest hotSpringGuardian jinyuWaterspeaker rockpoolHunter cracklingRazormaw vilespineSlayer gadgetzanFerryman bonemare',{optional:true,target:'minion'});
  apply('aldorPeacekeeper',{target:'foeMinion'});
  apply('glacialShard jinyuWaterspeaker hotSpringGuardian',{target:'character'});
  apply('kabalTalonpriest bonemare',{target:'ally'});
  apply('golakkaCrawler',{target:'pirate'});apply('rockpoolHunter',{target:'myMurloc'});
  apply('cracklingRazormaw',{target:'beast'});apply('vilespineSlayer',{target:'combo'});
  apply('gadgetzanFerryman',{target:'comboAlly'});
  apply('airElemental bearshark',{spellproof:true});
  apply('humongousRazorleaf',{stationary:true});
  apply('wickerflameBurnbristle',{lifesteal:true});
  apply('jadeIdol',{choices:{jade:'Summon a Jade Golem.',shuffle:'Shuffle three Jade Idols into your deck.'}});
  apply('druidOfTheSwarm',{choices:{sting:'1/2 with Poisonous.',shell:'1/5 with Taunt.'}});
  apply('malfurionThePestilent',{choices:{spiders:'Two 1/2 Poisonous Spiders.',scarabs:'Two 1/5 Scarabs with Taunt.'}});
  Object.assign(glossary,{Quest:'Starts in your opening hand. Play it to track progress and earn a reward.',
    Lifesteal:'Damage dealt restores health to your hero.',Adapt:'Choose one of three enhancements.',
    'Jade Golem':'Starts at 1/1 and grows by +1/+1 per summon, up to 30/30. Silence preserves its base size.'});
  registerPeriodPieces(cards,apply);
  registerExtras(cards,apply);
  if(seasonId==='kc')registerKobolds(cards,apply,glossary);
  apply('deadlyShot volcano breathOfSindragosa flamecannon',{needsMinions:true});
  apply('moltenReflection lostInTheJungle mirrorImage callOfTheWild livingMana spreadingPlague shadowEssence',{requiresSpace:true});
  apply('doomhammer',{windfury:true});
  if(seasonId!=='kara'){
    for(const key of Object.keys(decks))delete decks[key];
    for(const key of Object.keys(deckHistory))delete deckHistory[key];
    classes.priest={name:'Priest',heroClass:'priest',hero:'Anduin Wrynn',icon:'heart',tab:'Priest',power:'Lesser Heal',portraits:{classic:'Healer'},tone:'#f9edc3',ink:'#8d794d'};
  }
  for(const [id,h,style,player,event,date,url,feature,tip,encoded] of seasonLists[seasonId]){
    const hero=classes[h];
    const name=/Handlock$|Cubelock$/.test(style)?style:style+' '+hero.tab;
    const entries=encoded.split(' ').map(s=>[s.replace('*',''),s.endsWith('*')?2:1]);
    const list=entries.flatMap(([k,n])=>{
      if(!legal.has(k)||!cards[k])throw Error('Illegal print '+k+' in '+id);
      delete cards[k].generatedOnly;
      return Array(n).fill(k);
    });
    const deck={...hero,name,tab:style,tagline:player,feature,tip,list,player,event,date};
    deck.profile=/^(Pirate|Face|Hybrid|Mech|Aggro|Secret Face)/.test(style)?'face':/Control|Reno|N’Zoth|Highlander|Big|Ramp|Quest$/.test(style)?(h==='mage'?'freeze':'shtan'):({priest:'cthun',mage:'tempo'})[h]||h;
    if(style==='Mill'||style==='Handlock')deck.profile='shtan';
    if(style.endsWith('Cubelock'))deck.profile='nzoth';
    if(style==='Recruit'||style==='Kingsbane')deck.profile='shtan';
    decks[id]=deck;
    deckHistory[id]={name,hero:hero.hero,power:hero.power,by:player+' · '+event,source:url,tip,date,
      cards:entries.map(([key,n])=>[cards[key].name,n])};
  }
  const [event,...families]=tournamentFields[seasonId];
  season.event=event;
  season.sample=families.reduce((sum,[,count])=>sum+count,0);
  for(const [familyName,entriesInField,ids] of families){
    if(ids)for(const id of ids.split(' '))Object.assign(decks[id],{familyName,entriesInField});
  }
  if(seasonId==='kara'){
    decks.shaman.tip='Build a line of Totems and use Flametongue to trade up before Thunder Bluff Valiant.';
    decks.druid.tip='Grow your mana, then pair Malygos with low-cost damage spells.';
    decks.hunter.tip='Cloaked Huntress sets up free Secrets while your Beasts attack.';
  }
  for(const [h,c] of Object.entries(classes)){
    const variants=Object.values(decks).filter(d=>d.heroClass===h);
    if(!variants.length)delete classes[h];
    else c.tip=variants.length>1?'Choose a '+c.tab+' list below.':variants[0].tip;
  }
}
