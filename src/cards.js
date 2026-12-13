// Data lives outside the DOM. A card key identifies a design, an id identifies one copy.
const CWData = (() => {
  const decks = {
    warrior: { name: 'Control Warrior', icon: 'shield', art: 0,
      tone: '#fa8760', ink: '#9e351e', tagline: 'Armor & endurance', power: 'Armor Up!',
      tip: 'Build armor. Clear the field. Let fatigue finish the fight.', ability: 'Gain 2 armor.' },
    shaman: { name: 'Midrange Shaman', icon: 'bolt', art: 1,
      tone: '#75d9ff', ink: '#1e609e', tagline: 'Spirits & lightning', power: 'Spark',
      tip: 'Fill your field with spirits. Empower them all at once.', ability: 'Summon a 1/1 Spark.' },
    druid: { name: 'Combo Druid', icon: 'moon', art: 2,
      tone: '#d9a2ff', ink: '#713aa0', tagline: 'Growth & spellcraft', power: 'Moonbeam',
      tip: 'Grow your mana. Cast cheap spells while the Starwyrm is alive.', ability: 'Deal 1 damage to an enemy. Gain 1 armor.' },
    hunter: { name: 'Secret Hunter', icon: 'leaf', art: 3,
      tone: '#95e69a', ink: '#337a40', tagline: 'Secrets & beasts', power: 'Steady Shot',
      tip: 'Hide secrets and swarm the enemy with quick beasts.', ability: 'Deal 2 damage to the enemy hero.' }
  };
  const cards = {};
  const add = (key, name, cost, art, text, settings) => {
    cards[key] = {key, name, cost, art, text, type:'Spell', ...settings};
  };
  const minion = (key, name, cost, art, atk, hp, text='', props={}) =>
    add(key, name, cost, art, text, {type:'Unit', atk, hp, ...props});
  const spell = (key, name, cost, art, text, target, props={}) => add(key,name,cost,art,text,{target,...props});
  const trap = (key, name, art, text) => add(key,name,2,art,text,{type:'Trap'});

  // Emberkeep
  spell('rebuke','Iron Rebuke',1,0,'Deal damage equal to your armor to an enemy minion.','foe');
  spell('eruption','Eruption',5,1,'Deal 4 damage to all minions.');
  minion('sentry','Gate Sentry',3,2,2,4,'Taunt.',{guard:true});
  minion('citadel','Sun Citadel',6,3,4,6,'Upgrade to Tank Up! Gain 4 armor per use. Refresh now.');
  minion('smith','Hearth Smith',2,16,2,2,'Gain 2 armor.');
  spell('ingot','Shield Block',3,17,'Gain 5 armor. Draw a card.');
  spell('rock','Molten Stone',3,18,'Deal 3 damage to an enemy. Gain 3 armor.','enemy');
  spell('collapse','Brawl',5,19,'Destroy all minions except one random survivor.');
  minion('brass','Brass Keeper',4,32,3,4,'Taunt. Gain 2 armor.',{guard:true});
  spell('fracture','Execute',2,33,'Destroy a damaged enemy minion.','hurt');
  minion('captain','Keep Captain',5,34,4,5,'Give your other minions +2 health.');
  minion('titan','Crag Titan',8,35,7,9,'Taunt. Gain 5 armor.',{guard:true});
  spell('ash','Ash Vortex',2,48,'Deal 1 damage to all minions. Gain 1 armor per minion hit.');
  minion('raven','Ashen Courier',2,49,2,1,'Each player draws a card.');
  minion('watcher','Kiln Watcher',4,50,4,3,'Deal 2 damage to an enemy minion.',{target:'foe',optional:true});
  minion('drake','Cinder Drake',7,51,6,6,'Deal 2 damage to all other minions.');

  // Cloudreach
  spell('zap','Lightning',1,4,'Deal 3 damage to an enemy. Lock 1 mana next turn.','enemy');
  minion('idol','Owl Totem',2,5,1,3,'At the end of your turn, summon a 1/1 Spark.');
  spell('pack','Ghost Pack',3,6,'Summon two 2/3 minions with Taunt. Lock 1 mana next turn.');
  minion('gale','Great Tempest',7,7,6,6,'Deal 3 damage to an enemy.',{target:'enemy'});
  minion('djinn','Zephyr',3,20,3,3,'Your spells deal 1 extra damage.',{magic:1});
  spell('wave','High Tide',4,21,'Deal 2 damage to all enemy minions.');
  minion('seer','Storm Caller',4,22,3,4,'Give your other minions +1 attack.');
  spell('chain','Forked Sky',3,23,'Deal 3 damage to a minion and 2 to each neighbor.','foe');
  minion('kraken','Deep Sovereign',8,36,7,7,'Summon two 2/3 minions with Taunt.');
  minion('fin','Skipper',1,37,1,2,'');
  spell('gem','Ocean Memory',3,38,'Draw 2 cards.');
  minion('ram','Cloud Ram',4,39,4,5,'Taunt.',{guard:true});
  minion('sprite','Bright Spark',1,52,1,1,'Summon another 1/1 Spark.');
  minion('eagle','Sky Screecher',3,53,3,2,'Charge. Can attack immediately.',{swift:true});
  minion('ice','Frostback',5,54,4,6,'Costs 1 less for each ally on the field. Taunt.',{guard:true});
  spell('beacon','Storm Beacon',5,55,'Give all your minions +2 attack and +1 health.');

  // Starfall
  spell('sprout','Quickening',2,8,'Gain an empty mana crystal. At 10 mana, draw instead.');
  spell('comet','Falling Star',0,9,'Deal 1 damage to an enemy.','enemy');
  minion('stag','Prism Stag',4,10,4,5,'Gain an empty mana crystal.');
  minion('wyrm','Starwyrm',8,11,5,7,'Your spells deal 4 extra damage.',{magic:4});
  spell('prism','Innervate',0,24,'Gain 2 mana this turn, up to 10.');
  spell('chart','Chart the Sky',3,25,'Draw 2 cards.');
  spell('shower','Swipe',4,26,'Deal 4 damage to an enemy and 1 to all other enemies.','enemy');
  minion('unicorn','Moon Runner',5,27,4,5,'Restore 5 health to your hero.');
  minion('moth','Stardust Moth',2,40,2,2,'Your spells deal 1 extra damage.',{magic:1});
  minion('giant','Grove Giant',10,41,8,8,'Costs 1 less for each spell you have cast.');
  minion('serpent','Sky Serpent',6,42,5,6,'Taunt. Draw a card.',{guard:true});
  spell('orchard','Wild Orchard',3,43,'Summon two 2/2 Saplings.');
  minion('dryad','Rose Dryad',4,56,2,6,'Taunt. Your spells deal 1 extra damage.',{guard:true,magic:1});
  minion('fae','Glimmer Fae',1,57,1,2,'');
  spell('elixir','Petal Elixir',1,58,'Draw a card. Restore 2 health to your hero.');
  spell('orbit','Night Orbit',2,59,'Deal 3 damage to an enemy minion. Draw a card.','foe');

  // Greenwood
  trap('ward','Still Circle',12,'When your hero is attacked, stop the hit. Deal 3 to all enemies.');
  trap('ambush','Lynx Ambush',13,'After an enemy spell, summon a 4/3 Lynx.');
  minion('hawk','Glade Hawk',1,14,2,2,'');
  minion('bear','Honey Bear',4,15,3,6,'Taunt.',{guard:true});
  minion('fox','Fleet Fox',2,28,3,2,'Charge. Can attack immediately.',{swift:true});
  trap('briar','Snipe',29,'After an enemy minion is played, deal 4 to it.');
  minion('ranger','Veil Stalker',3,30,3,3,'Your secrets cost 0 while this is in play.');
  spell('swarm','Bee Swarm',3,31,'Deal 3 damage to an enemy, or 5 if you have a minion.','enemy');
  minion('boar','Bristle Boar',3,44,4,4,'');
  minion('wolf','Pale Wolf',2,45,2,3,'');
  spell('ray','Sun Flash',2,46,'Deal 3 damage to an enemy. Draw if your hand is empty.','enemy');
  minion('panther','Shadow Prowler',5,47,5,4,'Charge. Can attack immediately.',{swift:true});
  minion('falconer','Falconer',3,60,2,3,'Summon a 2/2 Hawk.');
  spell('camp','Campfire',1,61,'Draw a card and one secret from your deck.');
  spell('stampede','Stampede',3,62,'Summon a 2/1 wolf with Charge per enemy minion. Min 1.');
  minion('oak','Old Heartroot',6,63,5,6,'On death, summon two 2/2 Saplings.');

  minion('spark','Spark',1,52,1,1);
  minion('guard','Mist Wolf',2,6,2,3,'Taunt.',{guard:true});
  minion('bud','Sapling',2,43,2,2);
  minion('lynx','Lynx',3,13,4,3);
  minion('pup','Running Wolf',1,45,2,1,'Charge.',{swift:true});
  spell('gift','The Coin',0,38,'Gain 1 mana this turn, up to 10.');

  // Fourteen pairs and two singletons per deck. The last two entries are singletons.
  const lists = {
    warrior:'rebuke eruption sentry smith ingot rock collapse brass fracture captain ash raven watcher drake titan citadel',
    shaman:'zap idol pack djinn wave seer chain fin gem ram sprite eagle ice beacon kraken gale',
    druid:'sprout comet stag prism chart shower moth giant serpent orchard dryad fae elixir orbit wyrm unicorn',
    hunter:'ward ambush hawk bear fox briar ranger swarm boar wolf ray falconer camp stampede panther oak'
  };
  for (const [k,d] of Object.entries(decks)) {
    const keys = lists[k].split(' ');
    d.list = [...keys,...keys.slice(0,14)];
    for (const key of keys) cards[key].deck = k;
  }
  return {decks,cards};
})();
