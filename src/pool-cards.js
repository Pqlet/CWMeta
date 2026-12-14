// Secondary pieces have separate IDs, never a ticket in a random pool.
function registerPoolCards(cards,assign,glossary){
  // key, name, ID, cost, attack, health, tribe, kind, picture, flag/target, short rule
  const pieces=[
    ["bandit","Defias Bandit","EX1_131t",1,2,1,null,"MINION","defiasRingleader","",""],
    ["blackWhelp","Black Whelp","BRM_022t",1,2,1,"DRAGON","MINION",625,"",""],
    ["shadowbeast","Shadowbeast","OG_241a",1,1,1,null,"MINION",628,"",""],
    ["bileOoze","Ooze","OG_156a",1,1,1,null,"MINION",627,"guard","<b>Taunt</b>"],
    ["fishScout","Murloc Scout","EX1_506a",1,1,1,"MURLOC","MINION","murlocTinyfin","",""],
    ["wildPanther","Panther","EX1_160t",2,3,2,"BEAST","MINION",629,"",""],
    ["brokenGolem","Damaged Golem","skele21",1,2,1,"MECHANICAL","MINION",630,"",""],
    ["littleImp","Imp","EX1_598",1,1,1,"DEMON","MINION",631,"",""],
    ["steward","Steward","KAR_044a",1,1,1,null,"MINION",632,"",""],
    ["cellarSpider","Cellar Spider","KAR_030",3,1,3,"BEAST","MINION",633,"",""],
    ["piglet","Boar","CS2_boar",1,1,1,"BEAST","MINION",634,"",""],
    ["recruit","Silver Hand Recruit","CS2_101t",1,1,1,null,"MINION",635,"",""],
    ["devilsaur","Devilsaur","EX1_tk29",5,5,5,"BEAST","MINION",636,"",""],
    ["squirrel","Squirrel","EX1_tk28",1,1,1,"BEAST","MINION",620,"",""],
    ["shieldWall","Animated Shield","KAR_710m",2,0,5,null,"MINION",637,"guard","<b>Taunt</b>"],
    ["dragonling","Mechanical Dragonling","EX1_025t",1,2,1,"MECHANICAL","MINION",638,"",""],
    ["destroyer","Faceless Destroyer","OG_272t",4,5,5,null,"MINION",639,"",""],
    ["apprentice","Violet Apprentice","NEW1_026t",1,1,1,null,"MINION",621,"",""],
    ["whelp","Whelp","EX1_116t",1,1,1,"DRAGON","MINION",624,"",""],
    ["newSquire","Squire","CS2_152",1,2,2,null,"MINION","lowlySquire","",""],
    ["baine","Baine Bloodhoof","EX1_110t",4,4,5,null,"MINION","taurenWarrior","",""],
    ["gnoll","Gnoll","NEW1_040t",2,2,2,null,"MINION","hogger","guard","<b>Taunt</b>"],
    ["flameToken","Flame of Azzinoth","EX1_614t",1,2,1,null,"MINION","flameImp","",""],
    ["kodo","War Kodo","AT_099t",5,3,5,"BEAST","MINION","stampedingKodo","",""],
    ["finkle","Finkle Einhorn","EX1_finkle",3,3,3,null,"MINION","gnomishInventor","",""],
    ["runt1","Rascally Runt","LOE_089t",2,2,2,null,"MINION","gnomishInventor","",""],
    ["runt2","Wily Runt","LOE_089t2",2,2,2,null,"MINION","gadgetzanJouster","",""],
    ["runt3","Grumbly Runt","LOE_089t3",2,2,2,null,"MINION","ironforgeRifleman","",""],
    ["treant","Treant","EX1_158t",2,2,2,null,"MINION",622,"",""],
    ["treeGuard","Treant","EX1_573t",2,2,2,null,"MINION",623,"guard","<b>Taunt</b>"],
    ["nerubian","Nerubian","AT_036t",4,4,4,null,"MINION","nerubianProphet","",""],
    ["ancientOne","The Ancient One","OG_173a",9,30,30,null,"MINION","bloodOfTheAncientOne","",""],
    ["onyxiaWhelp","Whelp","ds1_whelptoken",1,1,1,"DRAGON","MINION",626,"",""],
    ["infernal","Infernal","EX1_tk34",6,6,6,"DEMON","MINION","dreadInfernal","",""],
    ["emeraldDrake","Emerald Drake","DREAM_03",4,7,6,"DRAGON","MINION","ysera","",""],
    ["laughingSister","Laughing Sister","DREAM_01",3,3,5,null,"MINION","druidOfTheSaber","spellproof","Can't be targeted by spells or Hero Powers."],
    ["mummy","Mummy Zombie","LOEA16_5t",3,3,3,null,"MINION","anubisathSentinel","",""],
    ["fishRecruit","Silver Hand Murloc","OG_006a",1,1,1,"MURLOC","MINION","murlocTinyfin","",""],
    ["staff","Atiesh","KAR_097t",3,1,3,null,"WEAPON",664,"","[x]After you cast a spell,\nsummon a random\nminion of that Cost.\nLose 1 Durability."],
    ["ash","Ashbringer","EX1_383t",5,5,3,null,"WEAPON",2,"",""],
    ["bloodFury","Blood Fury","EX1_323w",3,3,8,null,"WEAPON",0,"",""],
    ["battleAxe","Battle Axe","EX1_398t",1,2,2,null,"WEAPON",2,"",""],
    ["hook","Rusty Hook","OG_058",1,1,3,null,"WEAPON",0,"",""],
    ["dagger","Wicked Knife","CS2_082",1,1,2,null,"WEAPON",663,"",""],
    ["curse","Ancient Curse","LOE_110t",0,null,null,null,"SPELL",42,"-","When you draw this, take 7 damage and draw a card."],
    ["dream","Dream","DREAM_04",0,null,null,null,"SPELL",47,"minion","Return a minion to its owner's hand."],
    ["nightmare","Nightmare","DREAM_05",0,null,null,null,"SPELL",38,"minion","Give a minion +5/+5. At the start of your next turn, destroy it."],
    ["awakens","Ysera Awakens","DREAM_02",2,null,null,null,"SPELL",47,"-","Deal $5 damage to all characters except Ysera."],
    ["kingsblood","Kingsblood Toxin","OG_080b",1,null,null,null,"SPELL",43,"-","Draw a card."],
    ["bloodthistle","Bloodthistle Toxin","OG_080c",1,null,null,null,"SPELL",44,"ally","Return a friendly minion to your hand.\nIt costs (2) less."],
    ["briarthorn","Briarthorn Toxin","OG_080d",1,null,null,null,"SPELL",36,"minion","Give a minion +3 Attack."],
    ["fadeleaf","Fadeleaf Toxin","OG_080e",1,null,null,null,"SPELL",45,"ally","Give a friendly minion <b>Stealth</b> until your next turn."],
    ["firebloom","Firebloom Toxin","OG_080f",1,null,null,null,"SPELL",1,"character","Deal $2 damage."],
    ["lantern","Lantern of Power","LOEA16_3",10,null,null,null,"SPELL",14,"minion","Give a minion +10/+10."],
    ["mirror","Mirror of Doom","LOEA16_5",10,null,null,null,"SPELL",10,"-","Fill your board with 3/3 Mummy Zombies."],
    ["timepiece","Timepiece of Horror","LOEA16_4",10,null,null,null,"SPELL",41,"-","Deal $10 damage randomly split among all enemies."],
    ["fireball","Fireball","CS2_029",4,null,null,null,"SPELL",658,"character","Deal $6 damage."],
    ["frostbolt","Frostbolt","CS2_024",2,null,null,null,"SPELL",659,"character","Deal $3 damage to a character and <b>Freeze</b> it."],
    ["missiles","Arcane Missiles","EX1_277",1,null,null,null,"SPELL",660,"-","Deal $3 damage randomly split among all enemies."],
    ["blessing","Blessing of Kings","CS2_092",4,null,null,null,"SPELL",661,"minion","Give a minion +4/+4. <i>(+4 Attack/+4 Health)</i>"],
    ["holyLight","Holy Light","CS2_089",2,null,null,null,"SPELL",662,"character","Restore #6 Health."],
    ["hpDruid","Shapeshift","CS2_017",2,null,null,null,"HERO_POWER",32,"-","<b>Hero Power</b>\n+1 Attack this turn.    +1 Armor."],
    ["hpWarrior","Armor Up!","CS2_102",2,null,null,null,"HERO_POWER",14,"-","<b>Hero Power</b>\nGain 2 Armor."],
    ["hpShaman","Totemic Call","CS2_049",2,null,null,null,"HERO_POWER",20,"-","<b>Hero Power</b>\nSummon a random Totem."],
    ["hpHunter","Steady Shot","DS1h_292",2,null,null,null,"HERO_POWER",57,"-","<b>Hero Power</b>\nDeal $2 damage to the enemy hero."],
    ["hpPriest","Lesser Heal","CS1h_001",2,null,null,null,"HERO_POWER",13,"character","<b>Hero Power</b>\nRestore #2 Health."],
    ["hpWarlock","Life Tap","CS2_056",2,null,null,null,"HERO_POWER",34,"-","<b>Hero Power</b>\nDraw a card and take $2 damage."],
    ["hpMage","Fireblast","CS2_034",2,null,null,null,"HERO_POWER",1,"character","<b>Hero Power</b>\nDeal $1 damage."],
    ["hpPaladin","Reinforce","CS2_101",2,null,null,null,"HERO_POWER",2,"-","<b>Hero Power</b>\nSummon a 1/1 Silver Hand Recruit."],
    ["hpRogue","Dagger Mastery","CS2_083b",2,null,null,null,"HERO_POWER",0,"-","<b>Hero Power</b>\nEquip a 1/2 Dagger."],
    ["hpDemon","INFERNO!","EX1_tk33",2,null,null,null,"HERO_POWER",17,"-","<b>Hero Power</b>\nSummon a 6/6 Infernal."],
    ["hpFire","DIE, INSECT!","BRM_027p",2,null,null,null,"HERO_POWER",1,"-","<b>Hero Power</b>\nDeal $8 damage to a random enemy."]
  ];
  for(const [key,name,id,cost,atk,hp,race,kind,picture,tag,description] of pieces){
    const type={MINION:'Unit',SPELL:'Spell',HERO_POWER:'Power',WEAPON:'Weapon'}[kind];
    const art=typeof picture==='string'?cards[picture].art:picture;
    const card=cards[key]={key,name,id,cost,atk,hp,race,art,type,text:description,token:true,secondary:true,deck:'neutral'};
    if(tag && tag!=='-'){
      if(type==='Unit')card[tag]=true;
      else card.target=tag;
    }
  }
  // Class checks also apply to cards generated during a match.
  assign('fireball missiles frostbolt hpMage',{deck:'mage'});
  assign('wolfToken hpShaman',{deck:'shaman'});
  assign('slime sapling wildPanther treant treeGuard hpDruid',{deck:'druid'});
  assign('frog coin',{deck:'neutral'});
  assign('bandit nerubian dagger kingsblood bloodthistle briarthorn fadeleaf firebloom hpRogue',{deck:'rogue'});
  assign('shadowbeast infernal bloodFury hpWarlock hpDemon',{deck:'warlock'});
  assign('recruit fishRecruit ash hpPaladin',{deck:'paladin'});
  assign('emeraldDrake laughingSister dream nightmare awakens',{deck:'dream'});
  assign('battleAxe hook hpWarrior',{deck:'warrior'});
  assign('hpHunter',{deck:'hunter'});
  assign('hpPriest',{deck:'priest'});
  assign('blessing holyLight',{deck:'paladin'});
  assign('moongladePortal',{portalCost:6});
  assign('silvermoonPortal',{portalCost:2,target:'minion'});
  assign('firelandsPortal',{portalCost:5,target:'character'});
  assign('forceOfNature mirror',{requiresSpace:true});
  assign('naturalize savagery markOfTheWild markOfYShaarj markOfNature mulch starfall',{target:'minion'});
  assign('healingTouch moongladePortal starfire ancientOfLore',{target:'character'});
  // A minion with no suitable Battlecry target can still be played.
  function target(tag,names){assign(names,{target:tag,optional:true});}
  target('minion','sparringPartner cruelTaskmaster');
  target('ally','argentProtector shadowcaster');
  target('comboCharacter','undercityValiant');
  target('secretCharacter','medivhsValet');
  target('character','darkshireAlchemist voodooDoctor earthenRingFarseer ironforgeRifleman keeperOfTheGrove stormpikeCommando frostElemental northSeaKraken fireElemental');
  target('minion','abusiveSergeant crazedAlchemist ironbeakOwl darkIronDwarf keeperOfUldaman spellbreaker facelessManipulator moatLurker');
  target('ally','lanceCarrier youthfulBrewmaster shatteredSunCleric ancientBrewmaster facelessShambler masterOfDisguise masterOfEvolution windspeaker darkspeaker templeEnforcer');
  target('murloc','hungryCrab');target('demon','lightsChampion');target('mech','clockworkKnight');
  target('big','bigGameHunter');target('legend','rendBlackhand');target('hero','alexstrasza');
  target('fourAllies','gormokTheImpaler');target('dragonInHand','blackwingCorruptor');
  target('smallFoe','bookWyrm');target('death','princessHuhuran');target('guard','theBlackKnight');
  target('beast','wildwalker menagerieWarden');target('steal','cabalShadowPriest');target('combo','kidnapper');
  const choices={
    druidOfTheSaber:{charge:"<b>Charge</b>",stealth:"+1/+1 and <b>Stealth</b>"},
    druidOfTheFlame:{attack:"Transform into a 5/2 minion.",guard:"Transform into a 2/5 minion."},
    druidOfTheClaw:{charge:"<b>Charge</b>",guard:"+2 Health and <b>Taunt</b>."},
    keeperOfTheGrove:{damage:"Deal 2 damage.",silence:"<b>Silence</b> a minion."},
    ancientOfLore:{draw:"Draw a card.",heal:"Restore 5 Health."},
    cenarius:{buff:"Give your other minions +2/+2.",trees:"Summon two 2/2 Treants with <b>Taunt</b>."},
    powerOfTheWild:{buff:"Give your minions +1/+1.",panther:"Summon a 3/2 Panther."},
    markOfNature:{attack:"+4 Attack.",guard:"+4 Health and <b>Taunt</b>."},
    starfall:{damage:"Deal $5 damage to a minion.",area:"Deal $2 damage to all enemy minions."},
    wispsOfTheOldGods:{wisps:"Summon seven 1/1 Wisps.",buff:"Give your minions +2/+2."}
  };
  for(const [key,modes] of Object.entries(choices))cards[key].choices=modes;
  const links={
    onyxia:['onyxiaWhelp'],leeroyJenkins:['whelp'],harvestGolem:['brokenGolem'],cairneBloodhoof:['baine'],
    forceOfNature:['treant'],soulOfTheForest:['treant'],cenarius:['treeGuard'],powerOfTheWild:['wildPanther'],
    wispsOfTheOldGods:['wisp'],violetTeacher:['apprentice'],tirionFordring:['ash'],ysera:['dream','nightmare','awakens','emeraldDrake','laughingSister'],
    archthiefRafaam:['mirror','timepiece','lantern'],xarilPoisonedMind:['bloodthistle','kingsblood','firebloom','briarthorn','fadeleaf']
  };
  for(const [key,related] of Object.entries(links))cards[key].related=related;
  Object.assign(glossary,{
    'Windfury':'Allows a second attack during the same turn.',
    'Poisonous':'Kills a minion if the attack deals damage to it.',
    'Silence':'Removes a minion’s abilities and enchantments.',
    'Freeze':'Stops the next opportunity to attack.',
    'Combo':'Requires an earlier card this turn.'
  });
}
