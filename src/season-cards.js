function periodText(season){
  // Short play instructions for the extra printings. Mark damage for live Spell Damage previews.
  return {
    abyssalEnforcer:'Hit all other characters for 3.',airElemental:'Spells and powers cannot target this.',
    aldorPeacekeeper:'Set an enemy minion’s Attack to 1.',alleyArmorsmith:'Add Armor equal to the damage this deals.',
    alleycat:'Bring a 1/1 Tabbycat.',antiqueHealbot:'Heal your hero for 8.',arcaneExplosion:'Hit each enemy minion for $1.',
    arcanologist:'Draw a Secret from your deck.',avenge:'When an ally dies, another random ally gains +3/+2.',
    ayaBlackpaw:'Summon a Jade Golem. <b>Deathrattle:</b> Summon another.',
    baneOfDoom:'Hit a character for $2. A kill summons a random Demon.',battleRage:'Draw once per injured friendly character.',
    bearshark:'Spells and powers cannot target this.',beneathTheGrounds:'Hide 3 Ambushes in the enemy deck. Each summons a 4/4 for you when drawn.',
    bittertideHydra:'Each time this takes damage your hero takes 3.',bladeFlurry:season.preStandard?'Break your weapon. Hit every enemy for its Attack.':'Break your weapon. Hit enemy minions for its Attack.',
    blastcrystalPotion:'Destroy a minion and lose a Mana Crystal.',blessingOfWisdom:'Draw whenever the chosen minion attacks.',
    bloodfuryPotion:'Give +3 Attack. Demons also gain 3 Health.',bloodlust:'Your minions gain 3 Attack for this turn.',
    bloodreaverGuldan:'Gain 5 Armor and bring back fallen friendly Demons. Your power drains 3.',
    bloodsailCultist:'With another Pirate, improve your weapon by +1/+1.',boneDrake:'Add a random Dragon to hand.',
    bonemare:'Give a friendly minion Taunt and +4/+4.',breathOfSindragosa:'Hit a random enemy minion for $2 and Freeze it.',
    burglyBully:'Get a Coin each time your opponent casts a spell.',cabalistsTome:'Add 3 random Mage spells to hand.',
    callOfTheWild:'Call Huffer, Leokk and Misha.',circleOfHealing:'Heal every minion for 4.',clockworkGnome:'Get a Spare Part.',
    clutchmotherZavas:'Discarding this gives it +2/+2 and returns it to hand.',
    coghammer:'Give a random ally Taunt and Divine Shield.',cogmaster:'Has +2 Attack while you control a Mech.',
    coldBlood:'Add 2 Attack to a minion. <b>Combo:</b> Add 4 instead.',competitiveSpirit:'At the start of your turn, your minions gain +1/+1.',
    conceal:'Hide your minions until your next turn.',coneOfCold:'Freeze a minion and its neighbours. Hit each for $1.',
    corpsetaker:'Copy Taunt, Divine Shield, Lifesteal and Windfury from minions in your deck.',
    counterfeitCoin:'Get one extra mana this turn.',counterspell:'Cancel the next enemy spell.',crackle:'Hit a character for $3–$6.',
    cracklingRazormaw:'Adapt one of your Beasts.',cruelDinomancer:'Summon a random minion you discarded.',
    crystalweaver:'All Demons gain +1/+1.',curiousGlimmerroot:'Identify an enemy starting card to copy it.',
    curseOfRafaam:'Put a Curse into the opponent’s hand. It burns them for 2 on their turns.',
    darkCultist:'Give a random ally 3 Health.',darkbomb:'Hit a character for $3.',deadlyPoison:'Increase your weapon’s Attack by 2.',
    deadlyShot:'Destroy a random enemy minion.',deathsBite:'Hit all minions for 1 when this weapon breaks.',
    deathstalkerRexxar:'Gain 5 Armor and hit all enemy minions for 2. Unlock Build-A-Beast.',
    defile:'Hit every minion for $1. Repeat after any deaths.',demonwrath:'Hit each non-Demon minion for $2.',
    despicableDreadlord:'At the end of your turn hit each enemy minion for 1.',devolve:'Transform enemy minions into random ones costing 1 less.',
    direhornHatchling:'Shuffle a 6/9 Taunt into your deck.',dirtyRat:'Pull a random minion out of the opponent’s hand.',
    divineFavor:'Draw up to the opponent’s hand size.',divineSpirit:'Double a minion’s current Health.',doppelgangster:'Summon two copies of this minion.',
    drBoom:'Call two 1/1 Boom Bots.',dragonfirePotion:'Hit non-Dragon minions for $5 each.',dragonsBreath:'Hit for $4. Costs 1 less per death this turn.',
    drakonidOperative:'Holding a Dragon lets you Discover a copy from the enemy deck.',druidOfTheSwarm:'Choose a Poisonous 1/2 or a 1/5 Taunt.',
    duplicate:'When your minion dies, get two copies in hand.',earthShock:'Silence a minion, then hit it for $1.',
    earthenScales:'Give an ally +1/+1 and gain Armor equal to its Attack.',echoOfMedivh:'Copy your minions into your hand.',
    effigy:'Replace a fallen ally with a random minion of equal cost.',elementalDestruction:'Hit all minions for $4–$5.',
    eliseTheTrailblazer:'Shuffle an Un’Goro Pack into your deck.',emeraldHiveQueen:'Your minions cost 2 extra.',
    entomb:'Shuffle an enemy minion into your deck.',eternalServitude:'Discover a fallen ally and summon it.',
    evolve:'Transform your minions into random ones costing 1 more.',excavatedEvil:'Hit all minions for $3. Shuffle this into the enemy deck.',
    eyeForAnEye:'Return damage taken by your hero to the enemy hero.',felfirePotion:'Hit all characters for $5.',
    finjaTheFlyingStar:'Killing a minion on attack recruits 2 Murlocs from your deck.',fireFly:'Get a 1/2 Flame Elemental.',
    firePlumesHeart:'Play 7 Taunt minions to earn Sulfuras.',flameGeyser:'Hit for $2 and get a 1/2 Flame Elemental.',
    flameLance:'Hit one minion for $8.',flamecannon:'Hit a random enemy minion for $4.',flare:'Remove Stealth, destroy enemy Secrets and draw.',
    flashHeal:'Restore 5 Health.',forbiddenFlame:'Spend all your mana to damage a minion for that much.',
    freezingPotion:'Freeze a character.',frostLichJaina:'Gain 5 Armor and a Water Elemental. Your Elementals have Lifesteal. Unlock Icy Touch.',
    frozenClone:'Get two copies of the next enemy minion played.',gadgetzanFerryman:'<b>Combo:</b> Return a friendly minion to hand.',
    gentleMegasaur:'Adapt your Murlocs.',getawayKodo:'Return a fallen ally to your hand.',ghastlyConjurer:'Get Mirror Image.',
    glacialMysteries:'Put one of each Secret in your deck into play.',glacialShard:'Freeze a character.',
    glaivezooka:'Give a random ally 1 Attack.',gluttonousOoze:'Break the enemy weapon and gain its Attack as Armor.',
    goblinBlastmage:'With a Mech, split 4 damage randomly among enemies.',golakkaCrawler:'Eat a Pirate and gain +1/+1.',
    greaterArcaneMissiles:'Fire 3 missiles at random enemies for $3 each.',greaterHealingPotion:'Restore 12 Health to a friendly character.',
    grimscaleChum:'Give a random Murloc in your hand +1/+1.',hallucination:'Discover a card of the enemy class.',
    handOfProtection:'Give a minion Divine Shield.',hauntedCreeper:'Summon two 1/1 Spiders.',healingWave:'Heal for 7, or 14 if your revealed minion costs more.',
    hellfire:'Hit all characters for $3.',heroicStrike:'Your hero gains 4 Attack this turn.',holyNova:'Hit all enemies for $2. Heal your side for 2.',
    holySmite:'Hit a character for $2.',hotSpringGuardian:'Restore 3 Health.',humility:'Set a minion’s Attack to 1.',
    humongousRazorleaf:'Cannot attack.',hydrologist:'Discover a Paladin Secret.',iceWalker:'Your power also Freezes its target.',
    igneousElemental:'Get two 1/2 Flame Elementals.',implosion:'Hit a minion for $2–$4 and summon a 1/1 Imp per damage.',
    innerFire:'Set a minion’s Attack to its Health.',innerRage:'Hit a minion for $1 and increase its Attack by 2.',
    jadeBehemoth:'Call a Jade Golem.',jadeBlossom:'Gain an empty Mana Crystal and summon a Jade Golem.',
    jadeChieftain:'Summon a Jade Golem with Taunt.',jadeClaws:'Summon a Jade Golem.',jadeIdol:'Choose a Jade Golem or shuffle 3 Jade Idols into your deck.',
    jadeLightning:'Hit a character for $4 and call a Jade Golem.',jadeSpirit:'Summon a Jade Golem.',jeweledMacaw:'Get a random Beast.',
    jinyuWaterspeaker:'Restore 6 Health.',kabalCourier:'Discover a Mage, Priest or Warlock card.',
    kabalCrystalRunner:'Costs 2 less for each Secret you played.',kabalLackey:'Your next Secret this turn is free.',
    kabalSongstealer:'Silence a minion.',kabalTalonpriest:'Give another ally 3 Health.',kalimosPrimalLord:'If you played an Elemental last turn, choose an Invocation.',
    kazakus:'With no duplicates left in your deck, create a custom potion.',kirinTorMage:'Your next Secret this turn is free.',
    krulTheUnshackled:'If your deck has no duplicates, summon all Demons in hand.',lakkariFelhound:'Discard two random cards.',
    lavaBurst:'Hit a character for $5.',lavaShock:'Hit for $2 and clear Overload.',layOnHands:'Heal for 8 and draw 3 cards.',
    lightOfTheNaaru:'Heal for 3. If still injured, summon a Lightwarden.',lightbomb:'Each minion takes damage equal to its Attack.',
    livingMana:'Turn your crystals into 2/2s. Each returns a crystal on death.',loatheb:'Enemy spells cost 5 more next turn.',
    lostInTheJungle:'Summon two 1/1 Recruits.',lyraTheSunshard:'Get a random Priest spell for each spell you cast.',
    madScientist:'Put a Secret from your deck into play.',malGanis:'Your hero is Immune. Other friendly Demons have +2/+2.',
    malfurionThePestilent:'Gain 5 Armor. Choose two Poisonous Spiders or two Scarabs with Taunt.',
    manaBind:'Copy the next enemy spell into your hand. It costs 0.',markOfTheLotus:'Give your minions +1/+1.',
    mechanicalYeti:'Each player gets a Spare Part.',mechwarper:'Your Mechs cost 1 less.',meteor:'Hit a minion for $15 and its neighbours for $3.',
    mimicPod:'Draw one card and get an extra copy.',mirrorEntity:'Copy the next minion played by your opponent onto your board.',
    mirrorImage:'Summon two 0/2 Taunts.',mistressOfMixtures:'Heal both heroes for 4.',moltenReflection:'Summon a copy of a friendly minion.',
    mortalCoil:'Hit a minion for $1. Draw on a kill.',mortalStrike:'Hit for $4, or $6 at 12 Health or less.',musterForBattle:'Summon three 1/1 Recruits and equip a 1/4 weapon.',
    nagaCorsair:'Give your weapon 1 Attack.',nerubianEgg:'Summon a 4/4 Nerubian.',nestingRoc:'With two other allies, gain Taunt.',
    nobleSacrifice:'A 2/1 Defender intercepts the next attack.',obsidianStatue:'Destroy a random enemy minion.',
    openTheWaygate:'Cast 6 spells from outside your starting deck to earn Time Warp.',
    patchesThePirate:'Playing a Pirate recruits this from your deck.',pilotedShredder:'Summon a random 2-cost minion.',
    pilotedSkyGolem:'Summon a random 4-cost minion.',pintSizePotion:'Enemy minions lose 3 Attack this turn.',
    polymorphBoar:'Turn a minion into a 4/2 Boar with Charge.',potionOfMadness:'Borrow an enemy minion with at most 2 Attack until turn end.',
    potionOfPolymorph:'Turn the next enemy minion played into a 1/1 Sheep.',powerOverwhelming:'An ally gains +4/+4 and dies at turn end.',
    powerWordShield:'Give a minion 2 Health and draw.',powermace:'Give a random friendly Mech +2/+2 when this breaks.',
    primalFusion:'Give an ally +1/+1 per friendly Totem.',primalfinLookout:'With another Murloc, Discover a Murloc.',
    primalfinTotem:'Summon a 1/1 Murloc at turn end.',primordialDrake:'Hit all other minions for 2.',
    primordialGlyph:'Discover a Mage spell and reduce its cost by 2.',princeValanar:'With no other 4-cost cards in your deck, gain Taunt and Lifesteal.',
    purify:'Silence an ally and draw.',pyroblast:'Hit a character for $10.',pyros:'Get a larger version of Pyros in hand.',
    quartermaster:'Your Recruits gain +2/+2.',radiantElemental:'Your spells cost 1 less.',rallyingBlade:'Your minions with Divine Shield gain +1/+1.',
    ratPack:'Call one 1/1 Rat per point of Attack.',razaTheChained:'If your deck has no duplicates, your power costs 0 for this match.',
    razorpetalLasher:'Get a Razorpetal that deals 1.',redemption:'Revive a fallen ally with 1 Health.',
    repentance:'Reduce the next enemy minion played to 1 Health.',rockbiterWeapon:'Give a friendly character 3 Attack this turn.',
    rockpoolHunter:'Give another friendly Murloc +1/+1.',saroniteChainGang:'Summon a copy of this minion.',
    secondRateBruiser:'Costs 2 less against at least three enemy minions.',servantOfKalimos:'After an Elemental last turn, Discover an Elemental.',
    shadeOfNaxxramas:'Gain +1/+1 as your turn starts.',shadowBolt:'Hit one minion for $4.',shadowEssence:'Summon a 5/5 copy of a minion from your deck.',
    shadowVisions:'Discover a copy of a spell from your deck.',shadowWordDeath:'Destroy a minion with 5 or more Attack.',
    shadowWordHorror:'Destroy all minions with 2 or less Attack.',shadowWordPain:'Destroy a minion with 3 or less Attack.',
    shadowflame:'Destroy an ally. Hit enemy minions for its Attack.',shadowreaperAnduin:'Gain 5 Armor. Destroy minions with at least 5 Attack. Unlock Voidform.',
    shadowstep:'Return an ally to hand. It costs 2 less.',shakuTheCollector:'Get a random card of the enemy class after attacking.',
    shatter:'Destroy a Frozen minion.',sherazinCorpseFlower:'Go dormant. Playing 4 cards in one turn brings this back.',
    shieldmaiden:'Gain 5 Armor.',shrinkmeister:'A minion loses 2 Attack until turn end.',silence:'Remove the effects on a minion.',
    simulacrum:'Copy the cheapest minion in your hand.',siphonSoul:'Destroy a minion and heal your hero for 3.',
    skulkingGeist:'Remove 1-cost spells from both hands and decks.',sleepWithTheFishes:'Hit all injured minions for $3.',
    sludgeBelcher:'Summon a 1/2 Taunt.',smallTimeBuccaneer:'Has 2 extra Attack with a weapon.',snowchugger:'Freeze characters damaged by this.',
    spellbender:'Redirect an enemy spell targeting a minion to a new 1/3.',spikeridgedSteed:'Give +2/+6 and Taunt. On death, summon a 2/6 Taunt.',
    spiritEcho:'Your minions return to hand on death.',spiritLash:'Hit every minion for $1.',spreadingPlague:'Call 1/5 Taunts until you match the enemy row.',
    sprint:'Draw 4 cards.',stonehillDefender:'Discover a minion with Taunt.',sunkeeperTarim:'Set every other minion to 3/3.',
    tarCreeper:'Has 2 extra Attack on the opponent’s turn.',theCavernsBelow:'Play '+(season.patch>=20457?5:4)+' copies of one minion to earn Crystal Core.',
    theLichKing:'At turn end get a random Death Knight card.',thoughtsteal:'Copy 2 cards from the opponent’s deck into hand.',
    thrallDeathseer:'Gain 5 Armor. Transform your minions into random ones costing 2 more.',tinkersSharpswordOil:'Add 3 weapon Attack. <b>Combo:</b> A random ally gains 3 Attack.',
    tinkertownTechnician:'With a Mech, gain +1/+1 and get a Spare Part.',totemicMight:'Give your Totems 2 Health.',
    troggBeastrager:'Give a random Beast in hand +1/+1.',tuskarrTotemic:season.preOctoberNerfs?'Summon a random Totem.':'Summon a random basic Totem.',
    twistingNether:'Destroy all minions.',ultimateInfestation:'Hit for $5, draw 5, gain 5 Armor and call a 5/5.',
    unstableGhoul:'Hit every minion for 1.',unstablePortal:'Get a random minion with a 3 mana discount.',upgrade:'Improve a weapon by +1/+1 or equip a 1/3.',
    utherOfTheEbonBlade:'Gain 5 Armor and equip a 5/3 Lifesteal weapon. Unlock The Four Horsemen.',
    vanish:'Return every minion to its owner’s hand.',vaporize:'Destroy the next minion that attacks your hero.',
    velensChosen:'Give a minion +2/+4 and Spell Damage +1.',viciousFledgling:'Adapt after attacking the enemy hero.',
    vilespineSlayer:'<b>Combo:</b> Destroy a minion.',voidTerror:'Consume adjacent allies and absorb their Attack and Health.',
    voidcaller:'Summon a random Demon from your hand.',volcanicPotion:'Hit all minions for $2.',volcano:'Split $15 damage randomly among all minions.',
    voljin:'Swap Health with another minion.',warsongCommander:season.warsongCharge?'When you summon another minion with 3 or less Attack, it gains <b>Charge</b>.':'Your Charge minions have 1 extra Attack.',
    webspinner:'Get a random Beast.',whiteEyes:'Shuffle a 10/10 Taunt into your deck.',whirlwind:'Hit all minions for $1.',
    wickerflameBurnbristle:'Damage dealt heals your hero.',zombieChow:'Heal the enemy hero for 5.'
  };
}


// A Jade's size belongs to its printed token. Copies, returns, Silence and
// resurrection therefore use the same stats and painting without ramping.
const jadeToken=size=>size===1?'jadeGolem':'jadeGolem'+size;
function registerPeriodPieces(cards,apply){
  function piece(key,name,cost,atk,hp,text='',fields={}){
    cards[key]={key,name,id:key,cost,atk,hp,text,period:true,token:true,deck:'neutral',cls:'Neutral',art:0,
      type:atk==null?'Spell':'Unit',...fields};
  }
  const spell=(key,name,cost,text,target,fields)=>piece(key,name,cost,null,null,text,{target,...fields});
  const gear=(key,name,cost,a,h,text='')=>piece(key,name,cost,a,h,text,{type:'Weapon'});
  spell('timeWarp','Time Warp',5,'Take another turn after this one.',null,{id:'UNG_028t',deck:'mage'});
  spell('crystalCore','Crystal Core',5,'Your minions become 5/5 for the rest of the game.',null,{id:'UNG_067t1',deck:'rogue'});
  gear('sulfuras','Sulfuras',3,4,2,'Replace your power with 8 damage to a random enemy.');
  gear('lightJustice','Light’s Justice',1,1,4);
  gear('heavyAxe','Heavy Axe',1,1,3);
  gear('graveVengeance','Grave Vengeance',9,5,3,'Lifesteal');
  apply('openTheWaygate',{related:['timeWarp']});apply('theCavernsBelow',{related:['crystalCore']});
  apply('firePlumesHeart',{related:['sulfuras']});
  for(let n=1;n<=30;n++)piece(jadeToken(n),'Jade Golem',Math.min(10,n),n,n,'',{jadeSize:n});
  piece('ember','Elemental',1,1,1,'',{race:'ELEMENTAL'});
  piece('manaTreant','Mana Treant',2,2,2,'Deathrattle: Return one Mana Crystal.',{deathrattle:true});
  piece('iceScarab','Scarab Beetle',2,1,5,'Taunt',{guard:true,race:'BEAST'});
  piece('venomSpider','Poisonous Spider',2,1,2,'Poisonous',{poison:true,race:'BEAST'});
  piece('flameElemental','Flame Elemental',1,1,2,'',{race:'ELEMENTAL'});
  piece('ghoulFive','Ghoul',5,5,5);
  piece('pyrosSix','Pyros',6,6,6,'Deathrattle: Get a 10/10 Pyros.',{deathrattle:true,race:'ELEMENTAL'});
  piece('pyrosTen','Pyros',10,10,10,'',{race:'ELEMENTAL'});
  piece('stormGuardian','The Storm Guardian',5,10,10,'Taunt',{guard:true});
  piece('matriarch','Direhorn Matriarch',5,6,9,'Taunt',{guard:true,race:'BEAST'});
  piece('oldSlime','Slime',1,1,2,'Taunt',{guard:true});
  piece('boomBot','Boom Bot',1,1,1,'Deathrattle: Deal 1–4 damage to a random enemy.',{deathrattle:true,race:'MECHANICAL'});
  piece('defender','Defender',1,2,1);
  piece('bend','Spellbender',1,1,3);
  piece('imageGuard','Mirror Image',0,0,2,'Taunt',{guard:true});
  piece('steed','Stegodon',4,2,6,'Taunt',{race:'BEAST',guard:true});
  piece('rat','Rat',1,1,1,'',{race:'BEAST'});
  piece('tabby','Tabbycat',1,1,1,'',{race:'BEAST'});
  piece('wildBoar','Boar',3,4,2,'Charge',{swift:true,race:'BEAST'});
  piece('demonPotion','Demon',3,2,2,'',{race:'DEMON'});
  piece('plant','Plant',1,1,1);piece('frozenSoul','Trapped Soul',1,2,6);
  piece('swarmPoison','Druid of the Swarm',2,1,2,'Poisonous',{poison:true,race:'BEAST'});
  piece('swarmTaunt','Druid of the Swarm',2,1,5,'Taunt',{guard:true,race:'BEAST'});
  spell('razorpetal','Razorpetal',1,'Hit a character for $1.','character');
  spell('unGoroPack','Un’Goro Pack',2,'Get five Un’Goro cards, including an Epic or Legendary.');
  spell('rafaamCurse','Cursed!',2,'While held, lose 2 Health at the start of your turn.');
  spell('ambush','Ambush!',3,'When drawn, summon a 4/4 Nerubian for your opponent.');
  spell('dkCoil','Death Coil',2,'Heal an ally for 5 or hit an enemy for $5.','character');
  spell('dkDecay','Death and Decay',3,'Hit all enemies for $3.');
  spell('dkObliterate','Obliterate',2,'Destroy a minion. Take damage equal to its Health.','minion');
  spell('dkShell','Anti-Magic Shell',4,'Give your minions +2/+2 and protection from spells and powers.');
  spell('dkDoom','Doom Pact',5,'Destroy all minions. Burn a card from your deck per death.');
  spell('dkArmy','Army of the Dead',6,'Remove the top 5 cards of your deck. Summon the minions.');
  spell('dkGrip','Death Grip',2,'Steal a random minion from the opposing deck.');
  gear('frostmourne','Frostmourne',7,5,3,'When this breaks, summon minions killed by it.');
  for(const [i,name] of ['Deathlord Nazgrim','Darion Mograine','Inquisitor Whitemane','Thoras Trollbane'].entries())
    piece('rider'+i,name,2,2,2,'Four different Horsemen win the game.');
  for(const [key,name,text] of [['clock','Time Rewinder','Return a friendly minion to hand.'],['plate','Armor Plating','Give a minion 1 Health.'],['switch','Reversing Switch','Swap a minion’s Attack and Health.'],['blades','Whirling Blades','Give a minion 1 Attack.'],['freeze','Emergency Coolant','Freeze a minion.'],['cloak','Finicky Cloakfield','Hide an ally until your next turn.'],['horn','Rusty Horn','Give a minion Taunt.']])
    spell('part'+key,name,1,text,['clock','cloak'].includes(key)?'ally':'minion');
  for(const [i,text] of ['Gain 3 Attack','Gain 3 Health','Gain +1/+1','Gain Windfury','Gain Divine Shield','Gain Taunt','Gain Poisonous','Hide until next turn','Summon two Plants on death','Spells and powers cannot target this'].entries())
    spell('adapt'+i,['Flaming Claws','Massive','Volcanic Might','Lightning Speed','Crackling Shield','Rocky Carapace','Poison Spit','Shrouding Mist','Living Spores','Liquid Membrane'][i],0,text+'.');
  for(const [i,text] of ['Hit enemy minions for 3','Hit their hero for 6','Heal your hero for 12','Fill your board with 1/1 Elementals'].entries())
    spell('invoke'+i,'Invocation of '+['Air','Fire','Water','Earth'][i],0,text+'.');
  for(const [i,cost] of [1,5,10].entries()){
    spell('kcost'+i,['Lesser','Greater','Superior'][i]+' Potion',cost,'Choose two ingredients.');
    const n=i+1,size=[2,5,8][i],plural=i?'s':'';
    const labels=['Deal $'+[3,5,8][i]+' damage','Gain '+[4,7,10][i]+' Armor','Draw '+n+' card'+plural,
      'Summon a '+size+'/'+size+' Demon','Revive '+n+' friendly minion'+plural,
      'Freeze '+n+' random enemy minion'+plural,'Give your minions +'+n*2+' Health',
      'Hit all minions for $'+n*2,'Get '+n+' random Demon'+plural,
      i===2?'Turn all minions into Sheep':'Turn a random enemy minion into a Sheep'];
    const names=['Heart of Fire','Stonescale Oil','Arcane Powder','Netherbloom','Ichor of Undeath','Icecap','Goldthorn','Felbloom','Shadow Oil','Mystic Wool'];
    for(const [j,label] of labels.entries())spell('ing'+i+j,names[j],cost,label+'.');
    // The recipe ID is stable across both pick orders. The same ordered
    // steps drive the text and the cast, including clears before summons.
    const order=[0,1,2,7,9,3,4,5,6,8];
    for(let a=0;a<10;a++)for(let b=a+1;b<10;b++){
      const steps=order.filter(j=>j===a||j===b);
      spell('potion'+i+a+b,'Kazakus Potion',cost,steps.map(j=>cards['ing'+i+j].text).join(' '),a===0?'character':null,{steps});
    }
  }
  spell('scarabChoice','Plague Lord',2,'Gain 3 Armor.');
  spell('clawChoice','Plague Lord',2,'Gain 3 Attack this turn.');
}
