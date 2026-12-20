// Shared by the deck browser, opening hand, draw piles and computer opponent.
// A deck is expanded from the actual counts. No substitutions or sample cards.
const CWData = (() => {
  const classes = {
    warrior:{name:'Warrior', icon:'shield', art:0, tone:'#fa8760', ink:'#9e351e', tagline:'Armor & endurance',
      tip:'Choose a Warrior deck below.'},
    shaman:{name:'Midrange Shaman', icon:'bolt', art:1, tone:'#75d9ff', ink:'#1e609e', tagline:'Totems & lightning',
      tip:'Build a row of Totems. Grow their attack with your power.'},
    druid:{name:'Malygos Druid', icon:'moon', art:2, tone:'#d9a2ff', ink:'#713aa0', tagline:'Growth & spellcraft',
      tip:'Grow your mana, then combine spell damage with cheap spells.'},
    hunter:{name:'Secret Hunter', icon:'leaf', art:3, tone:'#95e69a', ink:'#337a40', tagline:'Secrets & beasts',
      tip:'Set Secrets and summon Beasts.'},
    mage:{name:'Mage',icon:'frost',art:672,tone:'#89d9ff',ink:'#1665a0',tagline:'Frost & fire',tip:'Choose Freeze Mage or Tempo Mage.'},
    rogue:{name:'Miracle Rogue',icon:'mask',art:688,tone:'#b4edf0',ink:'#2b616f',tagline:'Spells & combos',tip:'Chain cards to activate Combo.'},
    warlock:{name:'Discard Zoo',icon:'fel',art:690,tone:'#deb5ff',ink:'#67428a',tagline:'Demons & discard',tip:'Trade health for cards and swarm the board.'},
    paladin:{name:'Anyfin Paladin',icon:'sun',art:689,tone:'#ffe591',ink:'#a36321',tagline:'Murlocs & healing',tip:'Revive fallen Murlocs and attack.'},
  };
  // Shared class options. Private rooms exchange only one of these IDs per player.
  const portraits={
    warrior:{classic:'Classic',swim:'Swim Cap',watermelon:'Watermelon',lion:'Lion Guard',leather:'Tanner',banya:'Banya'},
    shaman:{classic:'Stormcaller',tempest:'Thunderweaver'},
    druid:{classic:'Moonkeeper',oak:'Oakwarden'},
    mage:{classic:'Frostweaver'},rogue:{classic:'Nightblade'},
    warlock:{classic:'Felcaller',shaved:'Shaved'},paladin:{classic:'Dawnkeeper'},
    hunter:{classic:'Falconer',snow:'Snow Tracker',cowboy:'Cowboy'}
  };
  // Hero identity is shared by the opponent picker, portraits and class powers.
  // Only entries in decks can be dealt, chosen by the bot or submitted to a room.
  for(const [k,d] of Object.entries(classes)){
    d.heroClass=k;d.portraits=portraits[k];d.tab=k[0].toUpperCase()+k.slice(1);
    const source=deckHistory[{warrior:'shtan',mage:'freeze'}[k]||k];
    d.hero=source.hero;
    d.power=source.power.split(' → ')[0];
  }
  const decks={
    shaman:{...classes.shaman,tab:'Midrange',feature:'flameTotem',tagline:'Amnesiac'},
    druid:{...classes.druid,tab:'Malygos',feature:'malygos',tagline:'Thijs'},
    hunter:{...classes.hunter,tab:'Secret',feature:'huntress',tagline:'Thijs'},
    shtan:{...classes.warrior,name:'ShtanUdachi',tab:'ShtanUdachi',feature:'brave',
      tagline:'Fatigue combo',tip:'Hold Brann and Coldlight Oracle for the last draws. Violet keeps you safe.'},
    soggoth:{...classes.warrior,name:'Soggoth Warrior',tab:'Soggoth',feature:'soggoth',
      tagline:'SilverName · Control',tip:'Defend with Soggoth. Use Elise to fill your deck with Legendaries.'},
    cthun:{...classes.warrior,name:'C’Thun Warrior',tab:'C’Thun',feature:'cthun',
      tagline:'Pavel · C’Thun',tip:'Build C’Thun to 10 attack to power up your Shieldbearers and Twin Emperor.'},
    freeze:{...classes.mage,name:'Freeze Mage',tab:'Freeze',feature:'iceBlock',tagline:'Breath',
      tip:'Freeze enemy minions and save your burst for the last turn.'},
    tempo:{...classes.mage,name:'Tempo Mage',tab:'Tempo',feature:'flamewaker',tagline:'Pavel',
      tip:'Use cheap spells to trigger Flamewaker and grow Mana Wyrm.'},
    rogue:{...classes.rogue,name:'Malygos Miracle Rogue',tab:'Miracle',feature:'edwinVanCleef',tagline:'Pavel',
      tip:'Draw with Gadgetzan Auctioneer, then finish with Malygos and cheap spells.'},
    warlock:{...classes.warlock,name:'Discard Zoo Warlock',tab:'Discard Zoo',feature:'silverwareGolem',tagline:'Thijs',
      tip:'Build a board. Discard Silverware Golem with an Imp in play.'},
    nzoth:{...classes.warrior,name:'N’Zoth Control Warrior',tab:'N’Zoth',feature:'nzothTheCorruptor',tagline:'JasonZhou',
      tip:'Bring back your fallen Deathrattle minions with N’Zoth.'},
    paladin:{...classes.paladin,name:'Anyfin Paladin',tab:'Anyfin',feature:'anyfin',tagline:'ShtanUdachi',
      tip:'Trade your Murlocs and bring them back with Anyfin Can Happen.'},
    dragon:{...classes.warrior,name:'Dragon Warrior',tab:'Dragon',feature:'azure',tagline:'OmegaZero',
      tip:'Keep a Dragon in hand to activate your Battlecries.'},
    token:{...classes.druid,name:'Token Druid',tab:'Token',feature:'violetTeacher',tagline:'OmegaZero',
      tip:'Fill the board with Violet Apprentices and boost them with Power of the Wild.'},
    face:{...classes.hunter,name:'Face Hunter',tab:'Face',feature:'leeroyJenkins',tagline:'Ranked',
      tip:'Push early damage with cheap Beasts and finish with Kill Command.'},
    yogg:{...classes.druid,name:'Yogg Maly Druid',tab:'Yogg Maly',feature:'yoggsaronHopesEnd',tagline:'SilverName',
      tip:'Save Moonfire for Malygos. Play Yogg-Saron when you need a way back into the game.'}
  };
  const sets={CORE:'Basic',EXPERT1:'Classic',TGT:'The Grand Tournament',KARA:'One Night in Karazhan',
    BRM:'Blackrock Mountain',OG:'Whispers of the Old Gods',LOE:'League of Explorers'};
  const cards={};
  const secrets=new Set(['snipe','cat','snake','freezing','iceBarrier','iceBlock','explosiveTrap']);
  const title=s=>s[0]+s.slice(1).toLowerCase();
  const byName=new Map();
  for(const [key,name,id,cls,kind,cost,atk,hp,rarity,set,race,art,text] of [...records2016,...generated2016]){
    const type=secrets.has(key)?'Trap':({MINION:'Unit',SPELL:'Spell',WEAPON:'Weapon'})[kind];
    cards[key]={key,name,id,type,cost,atk,hp,art,race,rarity:title(rarity),set:sets[set],cls:title(cls),
      deck:cls.toLowerCase(),text};
    byName.set(name,key);
  }
  for(const row of generated2016)Object.assign(cards[row[0]],{generatedOnly:true},row[13]);
  for(const [k,d] of Object.entries(decks)){
    d.list=deckHistory[k].cards.flatMap(([name,n])=>{
      const key=byName.get(name);
      if(!key) throw Error('Missing 2016 record for '+name);
      return Array(n).fill(key);
    });
    for(const key of d.list)delete cards[key].generatedOnly;
    if(d.list.length!==30) throw Error('Expected 30 entries for '+d.name);
  }
  // Existing non-collectible records used for the second-player bonus and generated pieces.
  const summoned=[
    ['misha','NEW1_032','Misha',3,4,4,128,'BEAST',"<b>Taunt</b>"],
    ['huffer','NEW1_034','Huffer',3,4,2,129,'BEAST',"<b>Charge</b>"],
    ['leokk','NEW1_033','Leokk',3,2,4,130,'BEAST',"Your other minions have +1 Attack."],
    ['snakeToken','EX1_554t','Snake',1,1,1,131,'BEAST'],
    ['wolfToken','EX1_tk11','Spirit Wolf',2,2,3,132,null,"<b>Taunt</b>"],
    ['slime','OG_202c','Slime',2,2,2,133],
    ['panther','KAR_004a','Cat in a Hat',3,4,2,134,'BEAST',"<b>Stealth</b>"],
    ['hyena','EX1_534t','Hyena',2,2,2,135,'BEAST'],
    ['wolf','KAR_005a','Big Bad Wolf',2,3,2,136,'BEAST'],
    ['frog','hexfrog','Frog',0,0,1,137,'BEAST',"<b>Taunt</b>"],
    ['sapling','AT_037t','Sapling',1,1,1,138],
    ['spider','OG_216a','Spider',1,1,1,127,'BEAST'],
    ['stone','CS2_051','Stoneclaw Totem',1,0,2,139,'TOTEM',"<b>Taunt</b>"],
    ['heal','NEW1_009','Healing Totem',1,0,2,140,'TOTEM',"At the end of your turn, restore 1 Health to all friendly minions."],
    ['fire','CS2_050','Searing Totem',1,1,1,141,'TOTEM'],
    ['air','CS2_052','Wrath of Air Totem',1,0,2,142,'TOTEM',"<b>Spell Damage +1</b>"]
  ];
  for(const [key,id,name,cost,atk,hp,art,race,text=''] of summoned)
    cards[key]={key,id,name,cost,atk,hp,art,race,type:'Unit',text,token:true,deck:race==='TOTEM'?'shaman':'hunter'};
  for(const [key,id,name,art,text] of [['coin','GAME_005','The Coin',86,"Gain 1 Mana Crystal this turn only."],
      ['excess','CS2_013t','Excess Mana',72,"Draw a card. <i>(You can only have 10 Mana in your tray.)</i>"]])
    cards[key]={key,id,name,cost:0,art,type:'Spell',text,token:true,deck:'druid'};

  for(const [key,name,id,cost,atk,hp,art,text] of [
    ['ichorSlime','Slime','OG_314b',2,2,2,160,''],
    ['twin',"Twin Emperor Vek'nilash",'OG_319',7,4,6,157,"<b>Taunt</b>"],
    ['bananas','Bananas','EX1_014t',1,null,null,179,"Give a minion +1/+1."],
    ['map','Map to the Golden Monkey','LOE_019t',2,null,null,163,"Shuffle the Golden Monkey into your deck. Draw a card."],
    ['monkey','Golden Monkey','LOE_019t2',4,6,6,151,"<b>Taunt</b>\n<b>Battlecry:</b> Replace your hand and deck with <b>Legendary</b> minions."]
  ])cards[key]={key,name,id,cost,atk,hp,art,text,token:true,deck:key==='ichorSlime'?'warrior':'neutral',
    type:atk==null?'Spell':'Unit'};


  // The hero and minions can attack independently.
  function assign(keys,options){for(const k of keys.split(' ')) Object.assign(cards[k],options);}
  assign('below misha wolfToken stone frog brave soggoth twins twin monkey',{guard:true});
  assign('horserider chosen',{shield:true});
  assign('soggoth',{spellproof:true});
  assign('brave',{enrage:3});
  assign('grom',{enrage:6});
  assign('huffer horserider grom boar',{swift:true});
  assign('air thalnos azure kobold',{magic:1});
  assign('malygos',{magic:5});
  assign('swipe',{target:'enemy'});
  assign('hex slam wrath strikeSpell ichor bananas',{target:'minion'});
  assign('bolt bash moonfire kill quick roots disciple archer',{target:'character'});
  assign('execute',{target:'hurt'});
  assign('houndmaster',{target:'beast',optional:true});
  assign('azure barnes oracle houndmaster justicar ghoul elise harrison beckoner disciple chosen shieldbearer twins cthun doomcaller monkey mukla archer',{battlecry:true});
  assign('thalnos infested grandmother lion sylvanas',{deathrattle:true});
  const options={
    roots:{damage:"Deal $2 damage.",saplings:"Summon two 1/1 Saplings."},
    rage:{attack:"Give your hero +4 Attack this turn.",armor:"Gain 8 Armor."},
    wrath:{damage:"Deal $3 damage to a minion.",cycle:"Deal $1 damage to a minion. Draw a card."},
    mire:{grow:"Gain an empty Mana Crystal.",slime:"Summon a 2/2 Slime."},
    ancient:{attack:"+5 Attack.",guard:"+5 Health and <b>Taunt</b>."},
    nourish:{grow:"Gain 2 Mana Crystals.",draw:"Draw 3 cards."},
    idol:{spell:"<b>Discover</b> a spell.",minion:"<b>Discover</b> a minion."}
  };
  for(const [key,choices] of Object.entries(options))cards[key].choices=choices;
  assign('wolves companion',{requiresSpace:true});
  assign('ironforge',{portalCost:4});
  assign('maelstrom',{portalCost:1});

  // Generated minions and spells are linked from their parent, never counted in a deck.
  const related={
    infested:['spider'],grandmother:['wolf'],lion:['hyena'],cat:['panther'],
    snake:['snakeToken'],companion:['misha','huffer','leokk'],wolves:['wolfToken'],
    ichor:['ichorSlime'],elise:['map','monkey'],twins:['twin'],doomcaller:['cthun'],
    hex:['frog'],mire:['slime'],roots:['sapling'],growth:['excess'],mukla:['bananas']
  };
  for(const [key,links] of Object.entries(related))cards[key].related=links;
  const glossary={
    'Battlecry':'Happens when you play this minion from your hand. Summoning a copy does not trigger it.',
    'Deathrattle':'Happens when the minion dies.',
    'Taunt':'Enemy heroes and minions must attack a visible Taunt first. Spells ignore Taunt.',
    'Charge':'This minion can attack on the turn it enters play.',
    'Enrage':'Applies only while this minion is below its maximum health.',
    'Divine Shield':'Prevents the first instance of damage to this minion.',
    'Stealth':'Enemies cannot target this minion until it attacks. It can still take area damage.',
    'Spell Damage':'Adds damage to your damaging spells. It does not boost a Battlecry.',
    'Overload':'Locks that many mana crystals on your next turn.',
    'Inspire':'Triggers after you use your hero power.',
    'Secret':'A hidden effect that can trigger during the opponent’s turn.',
    'Immune':'Prevents all damage to the character.',
    'Choose One':'Pick one option as you play the card. With Fandral you get both.',
    'Discover':'Pick a card from three offered choices and add it to your hand.'
  };
  registerPoolCards(cards,assign,glossary);
  assign('iceLance frostbolt forgottenTorch fireball eviscerate shiv soulfire forbiddenHealing',{target:'character'});
  assign('polymorph arcaneBlast demonfire huntersMark',{target:'minion'});
  assign('shadowStrike',{target:'undamaged'});
  assign('backstab',{target:'undamagedMinion'});
  assign('si7Agent',{target:'comboCharacter',optional:true});
  assign('sap',{target:'foeMinion'});
  assign('unleash',{requiresSpace:true});
  assign('fierceMonkey',{guard:true});
  assign('forgottenTorch',{related:['roaringTorch']});
  assign('unleash',{related:['hound']});
  assign('polymorph',{related:['sheep']});
  assign('impGangBoss',{related:['littleImp']});

  const historic=typeof seasonLists!=='undefined';
  if(historic)installSeason(cards,classes,decks,glossary);
  // Choose the hero first, so adding a list never changes a class's odds.
  const heroKeys=Object.keys(classes);
  const byHero=Object.fromEntries(heroKeys.map(hero=>
    [hero,Object.keys(decks).filter(k=>decks[k].heroClass===hero)]));
  function opponentDeck(rival='random',random=Math.random){
    const sample=options=>options[Math.floor(random()*options.length)];
    const hero=rival==='random'?sample(heroKeys):rival;
    return sample(byHero[hero]);
  }
  // The archive uses [x] for layout and $ or # for dynamic values. Keep
  // the source unchanged and derive both the face and its accessible text.
  const printed=(rules,damage)=>rules.replace(/^\[x\]/,'').replace(/([$#])(\d+)/g,
    (_,marker,n)=>marker==='$'&&damage?damage(Number(n)):n);
  const plain=rules=>printed(rules).replace(/<\/?[bi]>/g,'');
  for(const c of Object.values(cards)){
    c.rules=c.text;
    c.text=c.reference=plain(c.rules);
    if(c.choices){
      c.choiceRules=c.choices;
      c.choices=Object.fromEntries(Object.entries(c.choiceRules).map(([mode,raw])=>[mode,plain(raw)]));
    }
  }
  // One entry per collectible ID, independent of how often the decks run it.
  const collectible=Object.values(cards).filter(c=>!c.token&&!c.retired);
  const minions=collectible.filter(c=>c.type==='Unit');
  const pools=historic?historicalPools(collectible):{
    portals:Object.fromEntries([1,2,4,5,6].map(n=>[n,minions.filter(c=>c.cost===n)])),
    minions,collectible,
    legendary:minions.filter(c=>c.rarity==='Legendary'),
    idol:{
      minion:minions.filter(c=>c.deck==='neutral'||c.deck==='druid'),
      spell:collectible.filter(c=>c.type==='Spell' && c.deck==='druid')
    }
  };
  return {seasonId:historic?seasonId:"kara",season:historic?season:null,classes,decks,byHero,opponentDeck,cards,glossary,pools,printed,plain};
})();
