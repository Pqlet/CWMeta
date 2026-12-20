// Shared path set for the interface, including one sigil for each deck.
const CWArt = (() => {
  const paths = {
    eye:'<path d="M1.5 12S5.4 4.8 12 4.8 22.5 12 22.5 12 18.6 19.2 12 19.2 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.3"/>',
    feedback:'<path d="M5 3.5h14A2.5 2.5 0 0 1 21.5 6v9a2.5 2.5 0 0 1-2.5 2.5h-8L5.5 21v-3.5H5A2.5 2.5 0 0 1 2.5 15V6A2.5 2.5 0 0 1 5 3.5ZM7 9h10M7 12.5h6"/>',
    lock:'<rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.5v2"/>',
    pencil:'<path d="m4 15 11-11 5 5L9 20l-6 1 1-6ZM13 6l5 5M4 15l5 5" stroke-width="2.1"/>',
    friends:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 2c2.6.7 4 2.4 4 5v1"/>',
    copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H4a1 1 0 0 0-1 1v11h2"/>',
    cards:'<path d="M8 3H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h1M9 5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="m14 9 3 4-3 4-3-4Z" fill="currentColor" stroke="none"/>',
    shield:'<path d="M12 1 3 5v6c0 5 5 10 9 12 4-2 9-7 9-12V5L12 1Zm0 3 6.5 3v4c0 3-3.5 7-6.5 9V4Z" fill="currentColor" stroke="none"/>',
    tankUp:`<g stroke="none">
      <path fill="#ffe997" d="M1 3.8 7 6v10l-4.3-4 3.1.5L2 8.7l3.8 1.1L1 6.5ZM23 3.8 17 6v10l4.3-4-3.1.5L22 8.7l-3.8 1.1L23 6.5Z"/>
      <path fill="#ce7821" d="M12 .6 20 4v7q0 7-8 12.5Q4 18 4 11V4Z"/>
      <path fill="#fff3a7" d="M12 .6 20 4l-1.6 1.6L12 3 5.6 5.6 4 4Z"/>
      <path fill="#ffce55" d="M12 2.4 19 5v6q0 6-7 11Q5 17 5 11V5Z"/>
      <path fill="#163462" d="M12 4 17.5 6v5q0 5-5.5 9.1Q6.5 16 6.5 11V6Z"/>
      <path fill="#36739b" d="M12 4v16.1Q6.5 16 6.5 11V6Z"/>
      <path fill="#fff9dc" fill-rule="evenodd" d="M12.1 6.7h2.7v5.5h1.3v2h-1.3v2.5h-2.2v-2.5H8v-2Zm.5 2.6-2.2 2.9h2.2Z"/>
    </g>`,
    frost:'<path d="M12 1v22M2.5 6.5l19 11M2.5 17.5l19-11M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>',
    mask:'<path d="M2 5c7 5 13 5 20 0l-2 10-5 3-3-3-3 3-5-3Z"/><path d="m6 11 3 2m9-2-3 2"/>',
    fel:'<path d="M8 9Q3 8 3 2c-2 10 0 11 3 13l1 4 5 3 5-3 1-4c3-2 5-3 3-13 0 6-5 7-5 7l-4-4Z"/><path d="m8 13 2 1m6-1-2 1m-2 3v4"/>',
    sun:'<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    bolt:'<path fill="currentColor" stroke="none" d="M14 1 3 14h7L7 24 22 9h-8l5-8Z"/>',
    moon:'<path d="M18 18A9 9 0 0 1 9 3a10 10 0 1 0 12 12 9 9 0 0 1-3 3Z" fill="currentColor" stroke="none"/><path d="m16 2 1.5 5L22 9l-4.5 1L16 15l-1.6-5L10 9l4.4-2Z" fill="currentColor" stroke="none"/>',
    leaf:'<path d="M4 19C0 7 13 5 22 2c-2 12-4 19-16 18L18 7Z" stroke="none" fill="currentColor"/><path d="M2 22 16 9"/>',
    volume:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    mute:'<path d="M2 9h4l5-5v16l-5-5H2z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
    full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
    exitfull:'<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
    help:'<path d="M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 6v14"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    tick:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',
    next:'<path d="M5 12h14m-6-6 6 6-6 6"/>', down:'<path d="m6 9 6 6 6-6" stroke-width="2.5"/>',
    dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><g fill="currentColor" stroke="none"><circle cx="7.5" cy="7.5" r="1.55"/><circle cx="16.5" cy="16.5" r="1.55"/><circle cx="12" cy="12" r="1.55"/><circle cx="7.5" cy="16.5" r="1.55"/><circle cx="16.5" cy="7.5" r="1.55"/></g>',
    battle:'<g stroke-width="1.3" fill="currentColor"><path d="m2 2 4 1 12 13-2 2L3 6Z"/><path d="m22 2-4 1-6 6 2 2 7-5Zm-12 12-2-2-3 4 2 2Z"/></g><path d="m14 20 6-6m-3 3 5 5M4 14l6 6m-3-3-5 5" stroke-width="2.5"/>',
    heart:'<path fill="currentColor" d="M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6Z"/>',
    drop:'<path d="M12 1 3 12l9 11 9-11Z" fill="currentColor"/><path d="m12 4-6 8h6Z" fill="white" opacity=".65" stroke="none"/>',
    back:'<path d="M10 5 3 12l7 7M3 12h18"/>',
    reply:'<path d="m9 4-6 6 6 6M3 10h10q8 0 8 10" stroke-width="2.2"/>',
    deathrattle:`<path fill="currentColor" stroke="none" fill-rule="evenodd" d="
      M12 1C5.7 1 2 4.9 2 10.1c0 3.1 1.5 5.3 4.6 6.7l.5 4.2 2.4.8v-3.3h1.4v3.7h2.2v-3.7h1.4v3.3l2.4-.8.5-4.2c3.1-1.4 4.6-3.6 4.6-6.7C22 4.9 18.3 1 12 1Z
      M4.8 10.2c0-1.9 1.1-2.6 2.9-2l3.2 1.1c.1 2.5-1.1 4-3.4 4-1.8 0-2.7-1.3-2.7-3.1Z
      M19.2 10.2c0-1.9-1.1-2.6-2.9-2l-3.2 1.1c-.1 2.5 1.1 4 3.4 4 1.8 0 2.7-1.3 2.7-3.1Z
      M12 12.9l-1.8 3.5h3.6Z"/>`,
    skull:'<path d="M7 16a8.6 8.6 0 1 1 10 0v5H7Zm3 1v4m4-4v4"/><g fill="currentColor" stroke="none"><circle cx="8.5" cy="10" r="2.2"/><circle cx="15.5" cy="10" r="2.2"/><path d="m12 12 1.5 3h-3Z"/></g>',
    replay:'<path d="M4 5v6h6M4 11a8 8 0 1 1 2 7"/>',
    flag:'<path d="M5 22V3m0 1c6-5 9 5 16 0v11c-8 5-10-5-16 0"/>',
    log:'<path d="M6 4h15v14m-3-1H3v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2Zm0 0V6a2 2 0 1 1 4 0v3h-3M6 4v13m3-8h6m-6 4h4"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    speed:'<path d="m3 6 7 6-7 6m10-12 7 6-7 6" stroke-width="2.4"/>',
    trap:'<path d="M8 8a4 4 0 1 1 6 3.5q-2 1-2 3M12 18v1" stroke-width="2.5"/>'
  };
  const icon = (key,cl='')=>'<svg class="icon '+cl+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">'+paths[key]+'</svg>';
  // Reflections sit on the glass. The glow and the translucent rim scale with the portrait.
  const divineShield=`<svg class="divine-shield" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#fffbd4" opacity=".8" d="M6 38Q14 5 49 4C29 8 15 23 6 38Z"/>
    <path fill="#fff5aa" opacity=".45" d="M11 45C15 22 37 6 54 9Q29 19 11 45Z"/>
    <path fill="none" stroke="#fffad1" stroke-width="1.6" stroke-linecap="round" d="M65 6Q76 9 83 18M94 61Q91 76 75 87"/>
    <path fill="#ffef82" d="M90 69Q79 94 48 95Q74 91 90 69Z"/>
    <g class="shield-glints" fill="#ffffec">
      <path d="M17 7C18 17 19 18 28 19Q18 20 17 31Q16 20 6 19Q16 18 17 7ZM90 47Q91 54 98 55Q91 56 90 64Q89 56 82 55Q89 54 90 47Z"/>
      <circle cx="30" cy="17" r="1.5"/><circle cx="13" cy="59" r="1.2"/><circle cx="85" cy="68" r="1.3"/>
    </g>
  </svg>`;
  // Fine fractures stay near the rim, clear of the face and the stat badges.
  const frostShell=`<svg class="frost-shell" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M15 5 21 20 33 25 36 33M21 20 30 17 35 6M102 39 88 47 79 46 72 53M88 47 85 57 93 65M48 101 54 88 51 77M54 88 63 84"
      fill="none" stroke="#f1fbff" stroke-width=".92" opacity=".77"/>
  </svg>`;
  const crest = `<svg class="crest" width="54" height="56" viewBox="0 0 60 64" aria-hidden="true">
    <defs>
      <linearGradient id="gold" x2="0.15" y2="1"><stop stop-color="#fff5c3"/><stop offset=".46" stop-color="#bf863b"/><stop offset=".7" stop-color="#ffdf84"/><stop offset="1" stop-color="#886031"/></linearGradient>
      <linearGradient id="blue" x2=".75" y2="1"><stop stop-color="#bffbff"/><stop offset=".5" stop-color="#47bde3"/><stop offset="1" stop-color="#103970"/></linearGradient>
    </defs><g stroke="url(#gold)" stroke-width="2.4" fill="#162233">
    <path d="M30 4 45 16 56 13 53 35 44 50 30 60 15 50 7 35 4 13 15 16Z"/>
    <path d="M4 13 16 24 9 22 18 34 8 30M56 13 44 24 51 22 42 34 52 30"/>
    <path d="M30 3 48 30 30 57 12 30Z" fill="#583820"/><path d="M30 11 42 30 30 49 18 30Z" fill="url(#blue)"/>
    </g><path fill="#f1ffff" d="M30 15 29 30 20 30Z"/><path fill="#183f80" d="M30 46V30h10Z"/>
    <path fill="url(#gold)" d="m30 0 4 6-4 5-4-5Zm0 53 4 5-4 6-4-6Z"/></svg>`;
  const ornament='<span class="orn" aria-hidden="true"><i></i><b></b><i></i></span>';
  const corners='<i class="edge tl"></i><i class="edge tr"></i><i class="edge bl"></i><i class="edge br"></i>';
  // Index by card or portrait ID. The old numeric art field can be shared by unrelated cards.
  const paintings=new Map();
  for(const [sheet,keys] of Object.entries(CWPaintings.sheets)){
    const cols=keys.length===3?3:Math.sqrt(keys.length),rows=keys.length/cols;
    // Leave a narrow safety edge inside shared sheets when the browser scales the texture.
    const inset=keys.length===1?0:.024;
    const axis=(cell,n)=>n===1 ? .5 : +((cell+inset)/(n-1+2*inset)).toFixed(7);
    keys.forEach((key,i)=>{
      const x=axis(i%cols,cols),y=axis(Math.floor(i/cols),rows);
      // Only the wide card window shifts. Keep upright figures clear of the top edge.
      const shift=CWPaintings.windows[key]??(CWData.cards[key]?.type==='Unit'?36:null);
      const style='--paint-x:'+x+';--paint-y:'+y+';--sheet-height:'+(100*rows/(1-2*inset)).toFixed(4)+'%'+
        (shift?';--card-shift:-'+shift+'%':'');
      paintings.set(key,{sheet,style});
    });
  }
  // Reuse the game's oil library. Every alias refers to an existing sheet cell.
  const scene={
    'hero-priest-classic':'priestOfTheFeast',
    hotSpringGuardian:'priestOfTheFeast',
    warsongCommander:'silverHandRegent',
    quartermaster:'silverHandRegent',
    shieldmaiden:'garrisonCommander',
    voidcaller:'twilightSummoner',
    lightbomb:'consecration',
    holyNova:'consecration',
    firePlumesHeart:'consecration',
    musterForBattle:'recruit',
    lostInTheJungle:'recruit',
    nobleSacrifice:'recruit',
    mechwarper:'alarmobot',
    targetDummy:'alarmobot',
    flyingMachine:'alarmobot',
    whirlingZapomatic:'psychotron',
    annoyoTron:'psychotron',
    tinkersSharpswordOil:'bloodthistle',
    deadlyPoison:'bloodthistle',
    kazakus:'crazedAlchemist',
    shrinkmeister:'crazedAlchemist',
    krulTheUnshackled:'pitLord',
    abyssalEnforcer:'pitLord',
    jadeClaws:'claws',
    whiteEyes:'icehowl',
    patchesThePirate:'bloodsailCorsair',
    shakuTheCollector:'masterOfDisguise',
    jadeIdol:'markOfYShaarj',
    'choice-jadeIdol-jade':'markOfYShaarj',
    drakonidOperative:'dragonkinSorcerer',
    razaTheChained:'prophetVelen',
    velensChosen:'prophetVelen',
    ratPack:'runt1',
    rat:'runt1',
    volcanicPotion:'flamestrike',
    volcano:'flamestrike',
    openTheWaygate:'timepiece',
    timeWarp:'timepiece',
    simulacrum:'timepiece',
    arcanologist:'etherealArcanist',
    livingMana:'soulOfTheForest',
    theCavernsBelow:'map',
    'choice-jadeIdol-shuffle':'map',
    sunkeeperTarim:'tirionFordring',
    utherOfTheEbonBlade:'tirionFordring',
    kalimosPrimalLord:'alakirTheWindlord',
    humongousRazorleaf:'ancientWatcher',
    jadeLightning:'bolt',
    crackle:'bolt',
    lavaShock:'bolt',
    evolve:'markOfNature',
    primalFusion:'markOfNature',
    markOfTheLotus:'markOfNature',
    frostLichJaina:'dementedFrostcaller',
    bloodreaverGuldan:'lordJaraxxus',
    thrallDeathseer:'thrallmarFarseer',
    shadowreaperAnduin:'cabalShadowPriest',
    shadowEssence:'shadowStrike',
    shadowBolt:'shadowStrike',
    dkGrip:'shadowStrike',
    counterspell:'iceBarrier',
    spellbender:'iceBarrier',
    deathsBite:'reaper',
    doomhammer:'reaper',
    heavyAxe:'battleAxe',
    powermace:'gorehowl',
    lightJustice:'truesilver',
    graveVengeance:'truesilver',
    rallyingBlade:'truesilver',
    frostmourne:'truesilver',
    coghammer:'bane',
    sulfuras:'bane',
    glaivezooka:'bow',
    upgrade:'axe',
    aldorPeacekeeper:'silverHandKnight',
    tinkertownTechnician:'clockworkKnight',
    cogmaster:'clockworkKnight',
    antiqueHealbot:'corruptedHealbot',
    mechanicalYeti:'chillwindYeti',
    pilotedShredder:'harvestGolem',
    clockworkGnome:'harvestGolem',
    pilotedSkyGolem:'warGolem',
    forceTankMAX:'warGolem',
    madScientist:'mindControlTech',
    drBoom:'madBomber',
    goblinBlastmage:'madBomber',
    boomBot:'brokenGolem',
    unstableGhoul:'flesheatingGhoul',
    ghoulFive:'flesheatingGhoul',
    sludgeBelcher:'abomination',
    oldSlime:'slime',
    zombieChow:'leperGnome',
    hauntedCreeper:'cellarSpider',
    spiderTank:'cellarSpider',
    venomSpider:'spider',
    webspinner:'spider',
    'choice-malfurionThePestilent-spiders':'spider',
    nerubianEgg:'dragonEgg',
    puddlestomper:'murlocRaider',
    darkCultist:'twilightElder',
    voljin:'wickedWitchdoctor',
    malGanis:'dreadInfernal',
    fearsomeDoomguard:'dreadInfernal',
    despicableDreadlord:'doomguard',
    voidTerror:'voidwalker',
    shieldedMinibot:'argentProtector',
    defender:'argentProtector',
    alleyArmorsmith:'taurenWarrior',
    shadeOfNaxxramas:'shiftingShade',
    loatheb:'bogCreeper',
    lostTallstrider:'oasisSnapjaw',
    snowchugger:'gorillabotA3',
    saltyDog:'southseaCaptain',
    tuskarrTotemic:'tuskarrJouster',
    gilblinStalker:'bandit',
    kirinTorMage:'dalaranMage',
    kabalLackey:'lowlySquire',
    kabalCourier:'etherealPeddler',
    kabalSongstealer:'violetTeacher',
    publicDefender:'frostwolfGrunt',
    saroniteChainGang:'frostwolfGrunt',
    secondRateBruiser:'frostwolfWarlord',
    gadgetzanFerryman:'cutpurse',
    hiredGun:'ironforgeRifleman',
    smallTimeBuccaneer:'bloodsailRaider',
    bloodsailCultist:'bloodsailRaider',
    nagaCorsair:'nagaSeaWitch',
    grimscaleChum:'murlocTinyfin',
    rockpoolHunter:'bluegillWarrior',
    primalfinLookout:'coldlightSeer',
    ghastlyConjurer:'archmage',
    kabalCrystalRunner:'sorcerersApprentice',
    worgenGreaser:'worgenInfiltrator',
    shadowRager:'mummy',
    jadeBehemoth:'earthElemental',
    jadeGolem:'earthElemental',
    stonehillDefender:'earthElemental',
    stormGuardian:'earthElemental',
    jadeChieftain:'twins',
    jadeSpirit:'golem',
    ayaBlackpaw:'ancientBrewmaster',
    mistressOfMixtures:'youngPriestess',
    crystalweaver:'darkshireAlchemist',
    jinyuWaterspeaker:'earthenRingFarseer',
    kabalTalonpriest:'darkArakkoa',
    ancientOfBlossoms:'ironbarkProtector',
    dirtyRat:'bootyBayBodyguard',
    alleycat:'wildPanther',
    tabby:'wildPanther',
    troggBeastrager:'savageCombatant',
    finjaTheFlyingStar:'sirFinleyMrrgglton',
    wickerflameBurnbristle:'theBlackKnight',
    carrionGrub:'fossilizedDevilsaur',
    boneDrake:'fossilizedDevilsaur',
    grookFuMaster:'pitFighter',
    razorpetalLasher:'darkPeddler',
    gluttonousOoze:'acidicSwampOoze',
    cracklingRazormaw:'bloodfenRaptor',
    lyraTheSunshard:'sunwalker',
    emeraldHiveQueen:'jeweledScarab',
    iceScarab:'jeweledScarab',
    'choice-malfurionThePestilent-scarabs':'jeweledScarab',
    'choice-druidOfTheSwarm-shell':'jeweledScarab',
    fireFly:'flameToken',
    igneousElemental:'fireElemental',
    pyrosTen:'fireElemental',
    pyros:'dragonling',
    pyrosSix:'dragonling',
    hydrologist:'vilefinInquisitor',
    glacialShard:'iceRager',
    curiousGlimmerroot:'hugeToad',
    druidOfTheSwarm:'tombSpider',
    swarmPoison:'tombSpider',
    swarmTaunt:'tombSpider',
    'choice-druidOfTheSwarm-sting':'tombSpider',
    stegodon:'devilsaur',
    steed:'devilsaur',
    gentleMegasaur:'devilsaur',
    primordialDrake:'chillmaw',
    sherazinCorpseFlower:'infested',
    giantMastodon:'kingsElekk',
    bearshark:'ironfurGrizzly',
    golakkaCrawler:'hungryCrab',
    ultrasaur:'mountainGiant',
    iceWalker:'frostElemental',
    bittertideHydra:'onyxia',
    tarCreeper:'bogCreeper',
    clutchmotherZavas:'dreadsteed',
    lakkariFelhound:'dreadsteed',
    sabretoothStalker:'direWolfAlpha',
    eliseTheTrailblazer:'elise',
    unGoroPack:'elise',
    viciousFledgling:'youngDragonhawk',
    jeweledMacaw:'enchantedRaven',
    nestingRoc:'enchantedRaven',
    flameElemental:'fire',
    ember:'fire',
    radiantElemental:'waterElemental',
    servantOfKalimos:'rumblingElemental',
    airElemental:'dustDevil',
    stormwatcher:'dustDevil',
    primalfinTotem:'heal',
    cruelDinomancer:'darkscaleHealer',
    direhornHatchling:'stampedingKodo',
    matriarch:'stampedingKodo',
    manaTreant:'treeGuard',
    theLichKing:'theSkeletonKnight',
    rider0:'theSkeletonKnight',
    rider1:'theSkeletonKnight',
    rider2:'theSkeletonKnight',
    rider3:'theSkeletonKnight',
    skulkingGeist:'theBlackKnight',
    corpsetaker:'theBlackKnight',
    deathstalkerRexxar:'huntress',
    obsidianStatue:'eerieStatue',
    bonemare:'stormwindKnight',
    princeValanar:'princeMalchezaar',
    righteousProtector:'argentSquire',
    venomancer:'pitSnake',
    malfurionThePestilent:'fandral',
    crystalCore:'iceBlock',
    frozenClone:'iceBlock',
    battleRage:'brawl',
    heroicStrike:'brawl',
    coneOfCold:'iceLance',
    freezingPotion:'iceLance',
    breathOfSindragosa:'iceLance',
    shatter:'iceLance',
    pyroblast:'fireball',
    flameLance:'fireball',
    flameGeyser:'fireball',
    implosion:'explosiveTrap',
    whirlwind:'storm',
    elementalDestruction:'storm',
    bloodlust:'savageRoar',
    powerOverwhelming:'savageRoar',
    innerRage:'savageRoar',
    counterfeitCoin:'coin',
    divineFavor:'coin',
    healingWave:'forbiddenHealing',
    layOnHands:'forbiddenHealing',
    flashHeal:'forbiddenHealing',
    greaterHealingPotion:'forbiddenHealing',
    lightOfTheNaaru:'forbiddenHealing',
    circleOfHealing:'forbiddenHealing',
    blessingOfWisdom:'silvermoonPortal',
    handOfProtection:'silvermoonPortal',
    redemption:'silvermoonPortal',
    powerWordShield:'holyLight',
    innerFire:'holyLight',
    divineSpirit:'holyLight',
    repentance:'holyLight',
    thoughtsteal:'arcaneIntellect',
    cabalistsTome:'arcaneIntellect',
    mimicPod:'arcaneIntellect',
    shadowVisions:'arcaneIntellect',
    greaterArcaneMissiles:'missiles',
    arcaneExplosion:'missiles',
    mortalStrike:'gorehowl',
    bladeFlurry:'fanOfKnives',
    vanish:'fanOfKnives',
    coldBlood:'backstab',
    shadowstep:'backstab',
    conceal:'backstab',
    sprint:'sap',
    unstablePortal:'firelandsPortal',
    forbiddenFlame:'firelandsPortal',
    shadowWordDeath:'sinisterStrike',
    shadowWordPain:'sinisterStrike',
    shadowWordHorror:'sinisterStrike',
    felfirePotion:'firebloom',
    lavaBurst:'firebloom',
    polymorphBoar:'polymorph',
    potionOfPolymorph:'polymorph',
    devolve:'hex',
    twistingNether:'awakens',
    dragonfirePotion:'awakens',
    darkbomb:'soulfire',
    mortalCoil:'soulfire',
    siphonSoul:'soulfire',
    demonwrath:'demonfire',
    shadowflame:'demonfire',
    hellfire:'demonfire',
    defile:'nightmare',
    dkDoom:'nightmare',
    dkDecay:'nightmare',
    silence:'maelstrom',
    purify:'maelstrom',
    earthShock:'maelstrom',
    meteor:'fireball',
    flamecannon:'fireball',
    entomb:'mulch',
    jadeBlossom:'growth',
    callOfTheWild:'companion',
    spikeridgedSteed:'markOfTheWild',
    earthenScales:'markOfTheWild',
    razorpetal:'moonfire',
    spreadingPlague:'naturalize',
    ultimateInfestation:'naturalize',
    spiritLash:'ironforge',
    mirrorImage:'frostNova',
    mirrorEntity:'frostNova',
    moltenReflection:'frostNova',
    primordialGlyph:'idol',
    eternalServitude:'idol',
    dragonsBreath:'roaringTorch',
    totemicMight:'stone',
    humility:'blessing',
    effigy:'mirror',
    duplicate:'mirror',
    deadlyShot:'quick',
    flare:'firebloom',
    echoOfMedivh:'mirror',
    rockbiterWeapon:'claw',
    holySmite:'holyLight',
    beneathTheGrounds:'nerubian',
    eyeForAnEye:'blessing',
    avenge:'consecration',
    baneOfDoom:'curse',
    vaporize:'roaringTorch',
    competitiveSpirit:'blessing',
    bloodfuryPotion:'bloodthistle',
    excavatedEvil:'curse',
    doppelgangster:'defiasRingleader',
    sleepWithTheFishes:'anyfin',
    blastcrystalPotion:'kingsblood',
    burglyBully:'ogreMagi',
    getawayKodo:'kodo',
    potionOfMadness:'fadeleaf',
    pintSizePotion:'briarthorn',
    curseOfRafaam:'curse',
    manaBind:'missiles',
    spiritEcho:'dream',
    hallucination:'nightmare',
    vilespineSlayer:'patientAssassin',
    glacialMysteries:'blizzard',
    snowflipperPenguin:'iceLance',
    frozenSoul:'shiftingShade',
    ambush:'nerubian',
    rafaamCurse:'curse',
    demonPotion:'littleImp',
    imageGuard:'shieldWall',
    bend:'etherealConjurer',
    wildBoar:'boar',
    plant:'sapling',
    scarabChoice:'stone',
    clawChoice:'claw',
    dkCoil:'curse',
    dkObliterate:'execute',
    dkArmy:'anyfin',
    dkShell:'markOfNature'
  };
  function painting(key,classes,skin=''){
    const symbol=key.startsWith('choice-')?key.split('-')[1]:
      key.startsWith('part')?'alarmobot':key.startsWith('adapt')?'markOfNature':
      key.startsWith('invoke')?['storm','fireball','healingTouch','stone'][key.at(-1)]:
      ['fadeleaf','kingsblood','bloodthistle','briarthorn'][Number(key.at(-1))%4];
    const art=paintings.get(key)||paintings.get(scene[key])||paintings.get(symbol);
    if(!art)throw new Error('No painting for '+key);
    const id=skin?' data-portrait="'+skin+'"':'';
    return `<span class="${classes} oil-${art.sheet}" data-art="${key}"${id} style="${art.style}"></span>`;
  }
  function paintedPortrait(id){
    return painting('hero-preview-'+id,'portrait still-portrait',id);
  }
  function portrait(k,id='classic'){
    const {heroClass,portraits}=CWData.classes[k]||CWData.decks[k];
    if(!Object.hasOwn(portraits,id))id='classic';
    const still=(heroClass==='warrior'&&id!=='lion')||id==='shaved'||id==='cowboy';
    const extra=(still?' still-portrait':'')+(id==='cowboy'?' cowboy-portrait':'');
    return painting('hero-'+heroClass+'-'+id,'portrait'+extra,id);
  }
  function tile(key){
    return painting(key,'tile');
  }
  // Center the visible shape of a number instead of the font's line box.
  // Measuring once at a large size keeps rounding below one screen pixel.
  const numerals=new Map();
  const measure=document.createElement('canvas').getContext('2d');
  const font='700 512px Cambria, Georgia, serif';
  function number(value){
    if(numerals.has(value)) return numerals.get(value);
    if(!measure) return String(value);
    measure.font=font;
    measure.textAlign='left';
    const m=measure.measureText(String(value));
    const box=[-m.actualBoundingBoxLeft,-m.actualBoundingBoxAscent,
      m.actualBoundingBoxLeft+m.actualBoundingBoxRight,
      m.actualBoundingBoxAscent+m.actualBoundingBoxDescent].join(' ');
    const html=`<svg class="badge-value" viewBox="${box}" preserveAspectRatio="xMidYMid meet"><text x="0" y="0" text-rendering="geometricPrecision" style="font:${font}">${value}</text></svg>`;
    numerals.set(value,html);
    return html;
  }
  // A cloth standard with mirrored brass finials, shared by both card pickers.
  const choiceBanner=`<svg class="choice-standard" viewBox="0 0 600 124" aria-hidden="true">
    <defs>
      <linearGradient id="braid" x2="0" y2="1">
        <stop stop-color="#fff5b4"/><stop offset=".18" stop-color="#da993f"/><stop offset=".43" stop-color="#985222"/>
        <stop offset=".63" stop-color="#ffe49a"/><stop offset=".8" stop-color="#d29542"/><stop offset="1" stop-color="#8f4c20"/>
      </linearGradient>
      <radialGradient id="silk" cx=".5" cy=".2" r=".7">
        <stop stop-color="#356b91"/><stop offset=".68" stop-color="#143c60"/><stop offset="1" stop-color="#0b1c34"/>
      </radialGradient>
      <g id="fold" stroke="#351f12" stroke-linejoin="round">
        <path d="M92 54 7 42l29 36-21 39 113-17-1-51Z" fill="#121d35" stroke-width="5"/>
        <path d="M92 54 7 42l29 36-21 39 113-17-1-51Z" fill="url(#silk)" stroke="url(#braid)" stroke-width="4"/>
        <path d="m19 51 24 26-18 32 64-14-14-17 10-18Z" fill="none" stroke="#dea055"/>
        <path d="M84 91l44 9-30 10-17-8Z" fill="#060b17" stroke="url(#braid)" stroke-width="2"/>
      </g>
      <g id="clasp">
        <path d="M113 25 86 31 68 19l7 25-16-2 16 22-13 9 15 3-5 30 20-15 17 2-17-24Z" fill="url(#braid)" stroke="#532f1a" stroke-width="2"/>
        <path d="m76 29 9 7 17-6-16 17 1 11-7-8Z" fill="#fff6ad"/>
        <path d="m93 39-21 25 20 24 20-25Z" fill="#53341e" stroke="url(#braid)" stroke-width="3"/>
        <path d="m93 45-14 18 13 18 14-18Z" fill="#12bcd8"/><path d="m93 45 13 18-14 18 1-13Z" fill="#12588b"/>
        <path d="m93 45-14 18 13-6Z" fill="#cbffff"/><path d="m79 63 13 18 1-13Z" fill="#127eb5"/>
      </g>
    </defs>
    <use href="#fold"/><use href="#fold" transform="translate(600) scale(-1 1)"/>
    <path d="M83 28Q300 -13 517 28L504 61l12 40q-216-25-432 0l12-40Z" fill="url(#silk)" stroke="#27180c" stroke-width="10"/>
    <path d="M83 28Q300 -13 517 28L504 61l12 40q-216-25-432 0l12-40Z" fill="none" stroke="url(#braid)" stroke-width="6"/>
    <path d="M106 34Q300 -1 494 34M104 91Q300 70 496 91" stroke="#fed181" opacity=".8" fill="none"/>
    <use href="#clasp"/><use href="#clasp" transform="translate(600) scale(-1 1)"/>
  </svg>`;
  return {icon,crest,ornament,corners,portrait,paintedPortrait,tile,number,choiceBanner,divineShield,frostShell};
})();
