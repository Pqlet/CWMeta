// Shared by the deck browser, opening hand, draw piles and computer opponent.
// A deck is expanded from the actual counts. No substitutions or sample cards.
const CWData = (() => {
  const decks = {
    warrior:{name:'Control Warrior', icon:'shield', art:0, tone:'#fa8760', ink:'#9e351e', tagline:'Armor & endurance',
      tip:'Hold the lanes. Upgrade your armor and let fatigue finish the match.',ability:'Gain 2 armor.'},
    shaman:{name:'Midrange Shaman', icon:'bolt', art:1, tone:'#75d9ff', ink:'#1e609e', tagline:'Totems & lightning',
      tip:'Fill the lanes with Totems. Grow their attack with your power.',ability:'Call a basic Totem.'},
    druid:{name:'Malygos Druid', icon:'moon', art:2, tone:'#d9a2ff', ink:'#713aa0', tagline:'Growth & spellcraft',
      tip:'Grow your mana, then combine spell damage with cheap spells.',ability:'Hit an enemy for 1. Gain 1 armor.'},
    hunter:{name:'Secret Hunter', icon:'leaf', art:3, tone:'#95e69a', ink:'#337a40', tagline:'Secrets & beasts',
      tip:'Set Secrets and fill empty lanes with Beasts.',ability:'Deal 2 damage to the enemy hero.'}
  };
  const sets={CORE:'Basic',EXPERT1:'Classic',TGT:'The Grand Tournament',KARA:'One Night in Karazhan',
    BRM:'Blackrock Mountain',OG:'Whispers of the Old Gods',LOE:'League of Explorers'};
  const cards={};
  const secrets=new Set(['snipe','cat','snake','freezing']);
  const title=s=>s[0]+s.slice(1).toLowerCase();
  const byName=new Map();
  for(const [key,name,id,cls,kind,cost,atk,hp,rarity,set,race,art,reference] of records2016){
    const type=secrets.has(key)?'Trap':({MINION:'Unit',SPELL:'Spell',WEAPON:'Weapon'})[kind];
    cards[key]={key,name,id,type,cost,atk,hp,art,race,rarity:title(rarity),set:sets[set],cls:title(cls),
      deck:cls.toLowerCase(),reference,text:reference};
    byName.set(name,key);
  }
  for(const [k,d] of Object.entries(decks)){
    const source=deckHistory[k];
    d.power=source.power.split(' → ')[0];
    d.list=source.cards.flatMap(([name,n])=>{
      const key=byName.get(name);
      if(!key) throw Error('Missing 2016 record for '+name);
      return Array(n).fill(key);
    });
    if(d.list.length!==30) throw Error('Expected 30 entries for '+d.name);
  }
  // Existing non-collectible records used for the second-player bonus and generated pieces.
  const summoned=[
    ['misha','NEW1_032','Misha',3,4,4,79,'BEAST','Taunt.'],
    ['huffer','NEW1_034','Huffer',3,4,2,92,'BEAST','Charge.'],
    ['leokk','NEW1_033','Leokk',3,2,4,78,'BEAST','Other allies gain 1 attack.'],
    ['snakeToken','EX1_554t','Snake',1,1,1,61,'BEAST'],
    ['wolfToken','EX1_tk11','Spirit Wolf',2,2,3,70,null,'Taunt.'],
    ['slime','OG_202c','Slime',2,2,2,76],
    ['panther','KAR_004a','Cat in a Hat',3,4,2,95,'BEAST','Hidden until it attacks.'],
    ['hyena','EX1_534t','Hyena',2,2,2,77,'BEAST'],
    ['wolf','KAR_005a','Big Bad Wolf',2,3,2,93,'BEAST'],
    ['frog','hexfrog','Frog',0,0,1,21,'BEAST','Taunt.'],
    ['sapling','AT_037t','Sapling',1,1,1,72],
    ['spider','OG_216a','Spider',1,1,1,55,'BEAST'],
    ['stone','CS2_051','Stoneclaw Totem',1,0,2,69,'TOTEM','Taunt.'],
    ['heal','NEW1_009','Healing Totem',1,0,2,25,'TOTEM','Restore 1 health to your minions after your turn.'],
    ['fire','CS2_050','Searing Totem',1,1,1,20,'TOTEM'],
    ['air','CS2_052','Wrath of Air Totem',1,0,2,30,'TOTEM','Your spells deal 1 more damage.']
  ];
  for(const [key,id,name,cost,atk,hp,art,race,text=''] of summoned)
    cards[key]={key,id,name,cost,atk,hp,art,race,type:'Unit',text,token:true,deck:race==='TOTEM'?'shaman':'hunter'};
  for(const [key,id,name,art,text] of [['coin','GAME_005','The Coin',86,'Gain 1 mana for this turn.'],
      ['excess','CS2_013t','Excess Mana',72,'Draw 1 card.']])
    cards[key]={key,id,name,cost:0,art,type:'Spell',text,token:true,deck:'druid'};

  // Match rules are separate from the historical reference. Use symbols rather
  // than character portraits. Each lane supports two units and a gear effect.
  function assign(keys,options){for(const k of keys.split(' ')) Object.assign(cards[k],options);}
  assign('below misha wolfToken stone frog',{guard:true});
  assign('huffer horserider',{swift:true});
  assign('air thalnos azure kobold',{magic:1});
  assign('malygos',{magic:5});
  assign('bolt bash moonfire swipe kill quick roots',{target:'enemy'});
  assign('hex slam wrath',{target:'foe'});
  assign('execute',{target:'hurt'});
  assign('houndmaster',{target:'beast',optional:true});
  assign('roots rage wrath mire ancient nourish idol',{choice:true});
  assign('wolves maelstrom companion ironforge',{requiresSpace:true});
  // Summaries on the table describe the CWMeta resolution of each record.
  const adaptations={
    ancient:'Taunt and +5 health. Both bonuses with Fandral.',
    bane:'Keep hitting minions in this lane until clear or spent.',
    bow:'Auto-hit in this lane. +1 use on a friendly reveal.',
    reaper:'At turn end, strike in this lane for 5. Two uses.',
    axe:'At turn end, strike in this lane for 3. Two uses.',
    claws:'Lane strike. +2 attack with bonus spell damage.',
    gorehowl:'Lane strike. Lose 1 attack on minion hits.',
    emperor:'Your hand costs 1 less at each turn end.',
    flameTotem:'The other ally in this lane gets +2 attack.',
    justicar:'Upgrade and refresh Armor Up! It now gives 4 armor.',
    rage:'Gain 8 armor. With Fandral, also hit the rival for 4.',
    roots:'Hit an enemy for 2. Also get 2 Saplings with Fandral.',
    wrath:'Hit a minion for 3. Also draw with Fandral.',
    mire:'Grow 1 mana. At the cap or with Fandral, get a Slime.',
    nourish:'Draw 3. With Fandral, also grow 2 mana.',
    idol:'Find a spell in your deck. With Fandral, a minion too.',
    fandral:'Unlock both bonuses on your choice cards.',
    tracking:'Take the cheapest of your next 3. Discard the rest.',
    wolves:'Two 2/3 Taunts. Lock 2 mana next turn.',
    ironforge:'Get 4 armor. Call a 4-cost minion from these lists.',
    maelstrom:'Hit all enemy minions for 1. Call a 1-cost minion.',
    violet:'Ignore damage to your hero during your own turn.',
    keeper:'Gain +1/+1 when either player sets a Secret.',
    freezing:'Secret. Return an attacker to hand. It costs 2 more.',
    firelord:'No attacks. Hit a random enemy for 8 at turn end.',
    below:'Taunt. Costs 1 less per Totem you’ve summoned.',
    leokk:'Other allies gain 1 attack.',
    valiant:'Your power gives your Totems +2 attack.',
    cat:'Secret. An enemy spell calls a hidden 4/2 Beast.'
  };
  for(const [key,text] of Object.entries(adaptations)) cards[key].text=text;
  return {decks,cards};
})();
