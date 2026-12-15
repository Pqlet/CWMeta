# CWMeta illustrations

## Art direction

For new artwork, start with the [approved oil painting style and working prompt](../guide/art-direction/style.md) and [composition guide](../guide/art-direction/composition.md). Keep the scene in both the wide card window and the small board frame. Use a consistent fit across minions without centring on faces. The sheet prompts below are historical records.

Show status through the portrait itself when possible. Keep numbers and the Taunt silhouette clear. A brief transition should settle into a quiet, readable state. Frozen uses a cool tint and frost along the edge.

## Current art

The [original paintings](oil/) and [background](valley.webp) are the sources for the [compact WebP files](compact/) embedded in the game. Both sets share [one index](oil/index.json) and the same framing.

After replacing an original, run `node compress-art.cjs` with Sharp installed, then `node build.mjs`. The [production guide](../guide/art-direction/production/README.md) describes the compression settings and the scene and prompt for each painting.

## Earlier sheets

Made with the built-in ImageGen tool. These sheets are kept as references for the earlier look of the game.

## pool1.webp through pool7.webp

These seven original portrait sheets use the following common ImageGen prompt. Each sheet uses its own group of eight rows below, followed by the common ending.

Use case: stylized-concept. A single square sprite atlas of exactly SIXTY FOUR small square hand-painted fantasy character portraits. A precision 8 by 8 grid, EIGHT ROWS, EIGHT COLUMNS. Each cell has the same width and height, exactly 1/8 of image. Full bleed paintings abut directly edge to edge, straight boundary lines at 12.5% grid steps without any gaps, no framing lines or borders. Each tile shows one LARGE closeup centered character face or creature portrait, highly readable as a tiny game icon, sharp silhouette and gleaming eyes, colorful dramatic light with strong contrasts and dark contours, premium traditional painted RPG gouache style. Color varies per tile, fill every tile with its own separate lighting and background. All designs must be entirely original characters, NOT specific characters from any existing game or movie. The descriptions are concepts, never draw letters/numbers/typography or logos. First row at top, order left to right, exactly eight per row.

### pool1.webp

turquoise baby fishling, orb of blue soul fire with eyes, shouting moustached sergeant, furious white hen, violet energy sprite, gold-armored squire, talking spellbook, shrouded red cultist
scarlet imp, shark pirate, adult elven huntress, green bandana pirate, cracked dragon egg with eyes, sand tornado spirit, enchanted black raven, fiery winged bat
amber imp, sapling colossus, goggle-clad jouster, iron footman, black-fin fish prophet, huge red crab, injured sea raider, sickly green gnome
sun priestess, eager young squire, purple imp, blue mana serpent, fish pirate, tide shaman fish, tattooed first mate, white-robed healer
emerald viper, possessed farmer, ruin explorer, glimmering rune egg, helmetless paladin, iron shield guard, cosmic shapeshifter, amphibian scientist
crimson scarf sailor, sneaky pirate, single giant sea tentacle, grey wolf, cheering fan, baby purple dragon, stern finned judge, indigo smoke ghost
masked healer, lurking werewolf, red winged lizard, young adult priestess, amber novice, green slime beast, teal orc berserker, mossy stone gargoyle
silver watchman, toxic fish soldier, swift green raptor, pirate raider, bluegill fish warrior, armored skeleton officer, cackling alchemist, purple-leaf apprentice druid

### pool2.webp

fang-baring wolf, prophet shouting, saber-toothed cat druid, twilight wild boar, tiny butterfly dragon, fiery juggler, fur-clad orc, grey-haired commander
huge frog, scarab beetle with jewels, carnival acrobat, lance knight, grinning treasure looter, elder scholar, crazy goblin, blue-eyed sorceress
mana ghost, white beard blacksmith, eccentric mage in crimson vest, aquatic finned raider, jolly angler, undead angler, purple elf historian, cheerful inventor
small hooded summoner, theatrical actor, river crocodile, female sun elf in gold, purple geomancer, twisted wolfman, wild flame mage, beaming young brewer
confused grizzly bear, red alarm robot, ice spirit, arcane construct, black-wing goggle technician, blood red knight, glowing fish seer, arena manager
violet robed magician, catapult machine with eyes, red-feather rider, green poison serpent, fiery lynx druid, elder shaman, masked dark bandit, gold king cobra
midnight armored maiden, grizzled fencing coach, radiant warrior maiden, hunched ghoul, harvest automaton, ice elemental, imp sorceress, wounded blademaster
great horned owl, bearded mountain dwarf, grizzly bear, black jungle panther, white-haired cleric, lava elemental, elegant ringmaster, goggled tinkerer

### pool3.webp

ghostly butler, saddled velociraptor, armored fish chieftain, huge cellar spider, dashing adventurer, enraged werewolf, shouting military leader, boar hunter
masked saboteur, scarlet knight, elven sun priest, silent silver knight, violet insect, regal paladin, silverback gorilla, pirate captain
abyssal tentacled spawn, coiling tentacle monster, armored bull warrior, mystic shaman, wild-haired inventor, hooded elder, grim wolf rider, copper beast automaton
mutant berserker, elderly brewer, ancient wizard, dark shade, haunted plate armor, smith in red, purple runesmith, warhorse in barding
shadow priest, raging orc, dark pirate, white shaggy yeti, molten fire beast, laughing arena champion, masked cult master, one-eyed giant
arcane apprentice, coal-skinned dwarf, shielded blue knight, mad frost witch, totem sculptor, dragon mage, dragon engineer, scarred corsair
undead horse wreathed in fire, spell devouring beast, eerie winged statue, ghostly sorcerer, rude goblin, candle-crowned mole, faceless ooze, burning guardian
fire tentacle creature, snow mole, gnome inventor, mechanical gorilla, massive tusked ogre, glowing holy champion, deep hooded acolyte, hungry roaring dragon

### pool4.webp

undead minotaur, tropical owl bear, forest keeper, bearded sun guard, amber insect mage, charging orc, pure light spirit, mammoth centaur
water maiden, masked spy, toad shaman, midnight blue dragon, terracotta warden, armored fish knight, huge snapping turtle, two-headed ogre
green horned demon, sickly treasure hunter, portly holy priest, cheery fruit vendor, rumbling stone spirit, bear gladiator, blue-tusk guardian, shimmering shadow
elf in silver armor, squid-face pirate, shadow demon, silver-haired spellbreaker, blue royal knight, swirling violet portal with ghost eyes, tomb thief, black crypt spider
red cross healer, violet dragon, winged guardian, hooded summoner, violet teacher, water elemental, skull-masked doctor, wood nymph
air shaman, toxic mantis, stitched hulking monster, jackal guardian, raven sentry, bearded tracker, dark winged priest, goblin bodyguard
olive-skinned pirate captain, clockwork rider, purple repair robot, fanatical cultist, plague alchemist, dark fin healer, whispering shadow mage, wind genie
roaring bear druid, faceless squid, swamp treant, horned warlord, hearty dwarf tavern patron, tusked berserker, lightning elemental, undead sea raider

### pool5.webp

shouting red-haired adventurer, top hat magician, mighty gorilla, female sea serpent mage, cosmic champion, female night elf, scarred brawler, demonic prince
iridescent wasp queen, golden robot, recruiting officer, silver knight, angry blacksmith, stampeding horned beast, rugged commando, orange tiger
summoning monolith with eyes, mad purple prophet, green brute, ancient oracle, azure archmage, female gold commander, ram knight, bookish worm dragon
huge ogre, elder bison, corrupted fish seer, shadow bird mage, muscular dragonkin, frost elemental, white-haired paladin, hooded cosmic tentacle magician
hyena brute, midnight-winged forest demon, horned rhino rider, arena lord, jousting champion, jungle warden, moat serpent, large tusked bruiser
jungle ape tyrant, spider prophet, moon priestess, reckless goblin pilot, bearded treasure explorer, nightmare dragon, circus mask imp, purple mantis priest
sun knight, enraged great beast, onyx dark knight, sea mystic, skeletal knight, volcanic dragon, eccentric warlock, red-feathered harpy
imp acrobat, dark poisonous worm, wise treant, fire mage in dark blue, bog beast, deep sea worm, icy skeletal dragon, two-headed ogre mystic

### pool6.webp

radiant confessor, fiery hellhound, knight in gold, twisted dragon hawk, corrupted hyena, antlered elf knight, grey orc boss, holy elder
purple masked assassin, dark orc warlord, goggled pirate, silver commander, floating gold automaton, iron war golem, whirlwind lord, purple void sprite
two headed purple dragon, twisted tentacle horror, fossil tyrannosaurus, horned cave giant, ironbark treant, black raven wizard, golden sun titan, ginger flame mage
giant many-eyed beast, aging holy knight, ruby dragon, beetle monarch, cloth-wrapped treasure thief, white harpy queen, red slime monster, green forest demigod
white yeti, emerald tyrannosaurus, grand crimson demon, lava salamander priest, onyx dragon, deep sea kraken, bronze dragon, black and purple dragon
fiery tree giant, emerald dream dragon, molten dragon, obsidian dragon emperor, huge squid monster, frost giant, eldritch tentacle king, sea giant
bearded king in cobalt, smoke tendril god, huge cosmic eye, mountain giant, molten giant, flame elemental, violet shadow fiend, shadow witch
mysterious masked knight, ivory paladin, golden temple guard, faceless tentacle magician, green infernal giant, blue ice dragon, brutal sea reaver, hooded bandit

### pool7.webp

fallen spectral knight, horned red fiend, undead street thug, rugged shepherd, witch librarian, devious valet, young war elephant, invisible hooded assassin
masked pickpocket, female spell apprentice, goblin warrior, cloaked potion merchant, museum dwarf curator, winged shadow angel, dragon guard, small evil knight
black-robe bishop, dark grey dwarf, panda martial artist, harsh orc overseer, red demon sentinel, blue lightning elemental, glowing cloaked merchant, astral wizard
tusked walrus knight, female armorsmith, cult sorceress, silver armored defender, red scarf brigand, purple-robed healer, big vulture, red dragon warrior
spotted hyena, servant with many eyes, dragon matriarch, undead salesman, tundra rhinoceros, rock elemental, red-haired alchemist, shadow sorcerer
adult purple winged demoness, golden well of light, glowing lava fire portal, glowing silver city portal with golden light, cute red squirrel, winged purple apprentice, forest treant, tree with bark shield
tiny red whelp, tiny black dragon, blue sea serpent hatchling, green gelatinous slime, forest shadow lynx, bright jungle panther, broken farm robot, imp smiling
jolly steward in vest, kitchen spider, brown boar piglet, armored soldier recruit, red tyrannosaurus, enchanted floating shield, mechanical dragonling, towering violet monster

### Common ending

Render all eight rows. Exactly eight equally-sized portraits in each row. NO text, single square atlas, perfect 8x8, no spacing.

## pool-spells.webp

Use case: stylized-concept. A single square sprite atlas of 25 original fantasy spell paintings, EXACTLY five columns AND five rows, no gaps. Each of the 25 equal square cells fills precisely 20% each way. Hard edge-to-edge cuts on every 20% line. No grid lines, outlines, labels, letters, logos, text, watermarks or UI. Rich green and gold nature magic, saturated high-contrast brushwork, luminous painted RPG gouache, each motif large in its square, centered, simple and iconic, very different colors on adjacent tiles. No recognizable franchise designs.
Row 1: a large dark bear paw slashing three golden claw marks, a tree monster dissolving into white leaves, fierce amber tiger eyes amid orange lightning, glowing gold pawprint floating on green enchanted leaves, violet blossom with luminous crimson eye in middle.
Row 2: roaring midnight panther against sunrise with other faint beasts behind, a hand cradling a bright healing emerald flame, oak leaf icon in intricate vines, tree trunk crumbling into soil under a green beam, roaring bear silhouetted against brilliant red sun.
Row 3: teal stars converging into a tall arch of blue light, snarling open wolf jaws with white fangs, a sunlit forest of soul wisps, three living tree spirits marching, purple meteor shower in the night.
Row 4: a round portal of green light and vines opening in moonlit forest, brilliant cyan star crashing into blue ground in a splash of light, many tiny violet wisps circling a single glowing tree, a blazing orange fireball, spiky ice shard streaking with white frost.
Row 5: three small violet comet projectiles, a sunlit golden crown, dazzling yellow healing light from an open hand, a stylized silver rogue emblem on purple cloth, a dark magical wizard staff with a glowing raven.
No text. Exactly five separate square icons per row, all five rows together in one square.

## encounters.webp

Use case: stylized-concept
Make a single square high-quality 2 by 2 texture atlas for a fantasy tabletop game, four separately painted square illustrations. Hard straight cuts exactly halfway across and halfway down. Each quadrant is a complete, different square painting filling every pixel to its edges. No borders, frames, gutters, split lines, letters, logos, UI or watermark. Rich saturated magical gouache, chunky visible painterly strokes, dramatic edge lighting, crisp silhouettes, strong color separation. Center one iconic face or subject per quadrant for tiny circular crops. This is original fantasy art. No depictions or designs of existing fictional characters.
Top left: close portrait of a fierce adult female forest elf with long pointed ears, copper braids, a moss-green hood with leaf embroidery, drawing a simple bow; pale gold light through a deep pine forest. Keep her intense face in the center.
Top right: close portrait of a wild, bristly dark auburn boar with two ivory tusks, charging through a bright sunset mountain pass, flying sparks and dust, both tusks visible, proud and alive.
Bottom left: close portrait of an anatomically natural powerful silverback gorilla in a dense turquoise jungle beneath a pale burst of light from the treetops. Dark charcoal fur, silver temples, amber eyes, determined expression. Just a wild gorilla with no ornaments, no clothing and no props.
Bottom right: a bunch of curved ripe bright golden bananas, glossy magical light and sunlight, on jewel-blue tropical leaves with cool teal shadows. Colorful and simple, very clear shape. Fruit only.
Only these four scenes, touching in a clean, precisely aligned 2x2 grid. Each of the four images is full bleed, no rounded corners.

## warrior.webp

The four Warrior decks share a static painted portrait inspired by SilverName. The reference was a [Team Spirit photo in Afisha Daily](https://daily.afisha.ru/games/21301-sformirovalsya-obraz-oruschego-psihopata-intervyu-s-hearthstone-strimerom-silvername/). Only the new illustration is included in the game. The other three classes use the champions sheet by default. Its first cell is also available as the Lion Guard option.

Use case: identity-preserve
Asset type: ONE static square 1:1 full-bleed digital painting for a fantasy strategy game's Warrior portrait.
Image 1 is the facial identity reference of Vladislav “SilverName” Sinotov from Team Spirit. Paint a new, striking heroic fantasy illustration with his unmistakable likeness. Preserve the precise facial proportions, the slightly hooded pale blue-grey eyes, understated asymmetrical light brows, short side-swept dark blond/light brown hair, broad cheekbones, soft full cheek contours, straight lips, subtle moles and rounded chin of this specific young adult man. Clean shaven as pictured. Keep the calm, stern and slightly skeptical gaze and the very slight head turn of the reference. Make him clearly look like this particular person, avoid generic chiseled model features.
Replace the modern clothes with imposing ornate burnished steel plate pauldrons with warm gold lion reliefs, deep oxblood red cloak, thick short tawny fur collar, high dark steel gorget below his chin. His bare head is the clear focal point. Dramatic scarlet orange forge glow behind his silhouette, a few burning embers against deep crimson smoke, cool steel blue shadows, golden rim light picking out the hair and armor. Handsome bold fantasy collectible-card illustration: richly painted gouache and oils, sculpted planes with confident broad textured brush strokes, luminous edges, rich dark values, crisp eyes and mouth, cohesive brushwork on both the skin and the armor. Fully illustrated, no photographic cutout.
Tight upper chest and head portrait facing the viewer. Head centered on x=50%, hair with a little air at the top at y=6%, eyes at y=37%, chin about y=65%, broad decorated shoulders filling the lower corners. Readable silhouette and strong value separation even shown in a tiny circular crop. Fill the entire SQUARE canvas to its edges with the painting. No frame or circle, no lettering or logo, no text, no watermark, no interface, no headset or modern clothing, no beard or moustache, no helmet, no facial scars, no extra people.

## champions.webp

Create one single SQUARE 1:1 painted game portrait atlas in an exact seamless 2 by 2 grid. It contains four equally sized SQUARE illustrations that touch at x=50% and y=50% with perfectly straight hard cuts. No gutters, no outlines, no text, no typography, no borders, no icons or UI. Each quarter is a different full bleed art for an original high-fantasy collectible card game. High budget splash illustration, expressive beautiful stylized anatomy, dramatic three-quarter view close-up busts, incredible painterly detail with chunky brush strokes, luminous eyes, brilliant magic particles, crisp silhouette against luminous atmospheric backlighting. Rich saturated colors. Center each face horizontally perfectly, eyes about 38 percent down its own square, all in frame.
TOP LEFT: imposing male human fortress keeper with rugged weathered face, fiery swept-back red hair, and tremendous auburn beard braided with golden rings, heavily engraved gold and black iron lion pauldrons, thick fur, red cloak. Intense gaze. Background is fiery scarlet orange forge glow, sparks.
TOP RIGHT: mysterious blue-skinned female storm oracle with glowing lightning-white eyes looking at us, indigo tribal markings, white flowing locks, horned silver headdress, ice-blue crystal jewelry, electric blue magic crackling and storm clouds.
BOTTOM LEFT: handsome violet-skinned male elven archdruid with white long hair, luminous purple eyes, branching tree antlers growing from an amethyst crown, a glowing violet wisp in his hand, dreamy lavender and magenta moonlit wood.
BOTTOM RIGHT: striking adult woman forest scout in an emerald green cloth hood with brass leaf embroidery, intense green eyes, dark auburn hair, a slash of green face paint, with a watchful white falcon perched on one shoulder in bright jade green dappled sunlit forest.
Entirely original world. No cards drawn on top, no game characters from existing IP, no labels. Exact four square composition.

## valley.webp

Create a cinematic 16:9 horizontal landscape, edge-to-edge hand painted enchanted-fantasy environment background for an original tabletop card game. Midnight in an overgrown high alpine valley under moonlight, viewed from a shadowy rocky terrace. On far left and far right edges, huge dark twisting branches of ancient trees, ivy, clumps of leaves, hanging warm golden lanterns, turquoise moss, glints of orange fireflies, shadowed ruins, candles on rocks at bottom corners. In the distance through the opening, teal mist, layer after layer of dark evergreen mountains, a tall faraway medieval castle with spires and a few luminous windows up on the ridge slightly right of center. Sapphire night sky with tiny stars, shards of cloud lit from behind, atmospheric fog and depth. The palette is deep DARK blue-green, inky blue shadows and particles of warm amber. The central 70% is quiet, subdued and uncluttered for UI overlay. Make upper center dark with no bright sun or moon or other hotspot. High budget painterly fantasy digital illustration, visible brush strokes, charming but mysterious adventurous atmosphere, high-quality desktop wallpaper. Absolutely no lettering, border, UI, cards or figures.

## arcana.webp

Draw a SQUARE 4x4 sprite sheet of sixteen separate high-end painted fantasy collectible card illustrations. HARD SQUARE GRID. Equal sized square pictures abutting, sharp straight cuts at exactly 25%,50%,75%, no borders or separators, no frames. Each tile is a full-bleed illustration of ONE clear bold subject centered, bright magic glow, high contrast, readable even tiny. Beautiful traditional gouache brushwork, crisp detail and rich light, original epic fantasy RPG art direction. No humans from existing franchises. NO writing, letters, numbers, UI or symbols.
Top row all fiery scarlet and golden: (1) shining gold lion-faced shield (2) explosion of fire and flying rocks (3) armored brass sentinel in closed red-plumed helmet (4) white-hot glowing golden citadel surrounded by a protective dome.
Second row all cyan and deep blue: (1) blue lightning striking the ground (2) a blue woodcarved owl totem with glowing eyes (3) white and blue spirit wolf (4) towering roaring storm elemental with a tornado for a body.
Third row all violet and magenta: (1) bright magical tree with purple roots (2) violet meteor soaring through space (3) gemstone antlered stag in dusk forest (4) enormous purple cosmic dragon roaring with stardust.
Bottom row all beautiful forest greens: (1) glowing emerald runed magic circle in grass (2) leaping spotted feral lynx (3) majestic green hawk in flight (4) shaggy bear with glowing green eyes. Each row has EXACTLY FOUR different images all the same size, each image square, all fully separate.

## runes.webp

Draw a SQUARE 4x4 sprite sheet of sixteen separate high-end painted fantasy collectible card illustrations. HARD SQUARE GRID. Equal sized square pictures abutting, sharp straight cuts at exactly 25%,50%,75%, no borders or separators, no frames. Each tile is a full-bleed illustration of ONE clear bold subject centered, bright magic glow, high contrast, readable even tiny. Beautiful traditional gouache brushwork, crisp detail and rich light, original epic fantasy RPG art direction. No humans from existing franchises. NO writing, letters, numbers, UI or symbols.
Top row fiery scarlet and golden: (1) friendly armored dwarf blacksmith with beard (2) molten golden ingot on anvil (3) fiery red boulder hurtling through the air (4) huge red volcano erupting.
Second row all cyan and deep blue: (1) graceful elemental made of wind (2) gigantic ocean wave crashing down (3) mystical blue-skinned storm caller channeling sky magic (4) forking electric chain blazing in the sky.
Third row all violet and magenta: (1) floating violet crystals giving off energy (2) unfurled star map under a pink moon (3) radiant purple star shower falling on great pines (4) a shimmering moonlit unicorn.
Bottom row all beautiful forest greens: (1) curious red fox among flowers (2) thorny vines bursting from the earth in green light (3) a mysterious hooded leopard-faced ranger (4) glowing golden bees swarming through the green forest. Each row has EXACTLY FOUR different images all the same size, each image square, all fully separate.

## wilds.webp

Draw a SQUARE 4x4 sprite sheet of sixteen separate high-end painted fantasy collectible card illustrations. HARD SQUARE GRID. Equal sized square pictures abutting, sharp straight cuts at exactly 25%,50%,75%, no borders or separators, no frames. Each tile is a full-bleed illustration of ONE clear bold subject centered, bright magic glow, high contrast, readable even tiny. Beautiful traditional gouache brushwork, crisp detail and rich light, original epic fantasy RPG art direction. No humans from existing franchises. NO writing, letters, numbers, UI or symbols.
Top row fiery scarlet and golden: (1) sturdy red and bronze biped clockwork automaton with glowing core (2) cracked iron shield on blazing rubble (3) tall female knight captain in gilded armor and a crimson cape giving a rally cry (4) towering colossal mountain giant made of iron with fire in its eyes.
Second row all cyan and deep blue: (1) kraken roaring in the surf (2) shiny blue flying fish (3) magical carved sapphire with a glowing center (4) majestic ram with horns of lightning.
Third row all violet and magenta: (1) brilliant luminous purple butterfly (2) ancient stone giant among glowing wisteria (3) purple celestial serpent coiled like an S (4) enchanted pink grove with pink blossoms.
Bottom row all beautiful forest greens: (1) a charging wild boar (2) close-up white timber wolf snarling against the deep green forest (3) brilliant sunbeam through canopy striking the ground (4) a sleek black panther with bright green eyes leaping. Each row has EXACTLY FOUR different images all the same size, each image square, all fully separate.

## legends.webp

Draw a SQUARE 4x4 sprite sheet of sixteen separate high-end painted fantasy collectible card illustrations. HARD SQUARE GRID. Equal sized square pictures abutting, sharp straight cuts at exactly 25%,50%,75%, no borders or separators, no frames. Each tile is a full-bleed illustration of ONE clear bold subject centered, bright magic glow, high contrast, readable even tiny. Beautiful traditional gouache brushwork, crisp detail and rich light, original epic fantasy RPG art direction. No humans from existing franchises. NO writing, letters, numbers, UI or symbols.
Top row fiery scarlet and golden: (1) swirling red tornado of flaming ashes (2) raven flying with golden letter in its talons against brilliant sunset (3) red stone guardian with flaming fists (4) enormous roaring scarlet dragon in gold fire.
Second row all cyan and deep blue: (1) a cute small ball of blue lightning with glowing eyes (2) spectacular cyan eagle made of wind (3) enormous ice bear with crystals growing from its back (4) great lighthouse illuminated with bright blue storm magic.
Third row all violet and magenta: (1) tall flowering dryad with silver feminine face and lavender petals (2) a radiant pink-winged faerie in moonlight (3) round alchemical violet potion bottle (4) spiraling vortex of lavender and pink energy.
Bottom row all beautiful forest greens: (1) an elven falconer in deep green with a bird perched on a gloved hand (2) warm magical campfire under green firs (3) a stampede of green-eyed wolves (4) towering ancient oak giant with a gruff face and leafy limbs. Each row has EXACTLY FOUR different images all the same size, each image square, all fully separate.

## October deck gallery

The new sheets illustrate historical references with original emblems, landscapes and creatures. They were created with the built-in ImageGen tool.

### citrine.webp

A single SQUARE 1:1 atlas of exactly sixteen independent, gorgeous, high-budget fantasy card illustration tiles. Perfect uniform grid 4 columns by 4 rows, sixteen equal sized squares. All tiles are full bleed, abutting with straight cuts at exactly 25%,50%,75%, no lines between tiles, NO BORDERS or card frames. Each image fills its square with bold dynamic shapes and dramatic cinematic light. Big readable central focal object taking up central 70 percent, details kept in the center band so that it can also be cropped in landscape ratio. Vivid epic colorful hand-painted fantasy gouache rendering, textured brushwork, glinting particles, contrast, beautifully rendered materials. Build new fantasy art with no famous characters from any existing work, no recognizable characters, no logos, absolutely NO letters, numerals, words or typography of any kind. Ember and gold theme with splashes of blue. Each item occupies exactly one square.
Top row left to right: (1) gleaming blue crystal crescent axe floating over an anvil, (2) golden brass gauntlet smashing into a red glowing rock, (3) explorer's leather helmet and glowing gold compass over an unmarked old parchment, (4) roaring brawl in a tavern with flying mugs and chairs, silhouettes only.
Second row: (1) a radiant blue pearl held by a little magical orange fish in an undersea cave, (2) a huge black iron royal crown with fire opal glowing over a lava throne, (3) a bright streak of steel cleaving through cracked red iron armor, (4) a single fiery orange axe set in black rock.
Third row: (1) a wildly spinning spiked iron flail with violet sparkles, (2) a monolithic elegant dark axe with ruby ridges silhouetted against the sunrise, (3) massive stone doorway glowing with a golden fiery magical vortex within a carved mountain hall, (4) glorious champion's golden shield engraved with a luminous heart and radiant white wings in a sunbeam, white and gold.
Bottom row: (1) green ghoulish claw emerging from the ground in a foggy graveyard, (2) blazing crimson fist rising up in an explosion of ash, (3) huge round silver shield smashing into rock with a shock wave of sparks, (4) three purple carnival masks in a cloud of sparkling violet illusion magic. The FINAL result is a clean FOUR by FOUR grid of 16 equal-sized different artworks. No gaps, text or frames.

### cobalt.webp

A single SQUARE 1:1 atlas of exactly sixteen independent, gorgeous, high-budget fantasy card illustration tiles. Perfect uniform grid 4 columns by 4 rows, sixteen equal sized squares. All tiles are full bleed, abutting with straight cuts at exactly 25%,50%,75%, no lines between tiles, NO BORDERS or card frames. Each image fills its square with bold dynamic shapes and dramatic cinematic light. Big readable central focal object taking up central 70 percent, details kept in the center band so that it can also be cropped in landscape ratio. Vivid epic colorful hand-painted fantasy gouache rendering, textured brushwork, glinting particles, contrast, beautifully rendered materials. Build new fantasy art with no famous characters from any existing work, no recognizable characters, no logos, absolutely NO letters, numerals, words or typography of any kind. Thunder, ocean and sapphire lighting theme with splashes of orange lava. Each item occupies exactly one square.
Top row left to right: (1) galloping white horse in silver pennant armor, sapphire sky, (2) elegant azure drake with dark blue feathers swooping above the clouds, (3) floating dark crimson ritual chalice wreathed in ghostly mist, (4) two glowing spectral wolves racing together across a dark forest.
Second row: (1) flaming carved totem pole with orange blazing wings, (2) comical bright green frog peering from a puddle of violet magic, (3) little red mining candle and glowing geodes in a mysterious cave, (4) tremendous blue thunderstorm with multiple forked lightning bolts striking the ground.
Third row: (1) a huge swirling water portal over a stormy sea, (2) eyecatching blue wooden totem carved like a fish with a glowing sapphire, (3) spectacular volcanic eruption breathing orange flames into a dark sky, (4) spectral glowing cyan claws in motion.
Bottom row: (1) massive purple tentacles rising from the depths of an abyss, (2) a tall golden storm banner on a cliff with white lightning behind it, (3) powerful chunky golem made of stacked cedar blocks with a carved wooden face, (4) mischievous small fantasy cave troll with a big nose peering out of a dark cave tunnel. The FINAL result is a clean FOUR by FOUR grid of 16 equal-sized different artworks. No gaps, text or frames.

### lilac.webp

A single SQUARE 1:1 atlas of exactly sixteen independent, gorgeous, high-budget fantasy card illustration tiles. Perfect uniform grid 4 columns by 4 rows, sixteen equal sized squares. All tiles are full bleed, abutting with straight cuts at exactly 25%,50%,75%, no lines between tiles, NO BORDERS or card frames. Each image fills its square with bold dynamic shapes and dramatic cinematic light. Big readable central focal object taking up central 70 percent, details kept in the center band so that it can also be cropped in landscape ratio. Vivid epic colorful hand-painted fantasy gouache rendering, textured brushwork, glinting particles, contrast, beautifully rendered materials. Build new fantasy art with no famous characters from any existing work, no recognizable characters, no logos, absolutely NO letters, numerals, words or typography of any kind. Ancient forest and cosmic magic theme, radiant violets, forest greens and glowing pinks. Each item occupies exactly one square.
Top row left to right: (1) gigantic ancient oak with a stern stone face and huge branch arms, (2) towering giant made from lavender glowing celestial boulders, (3) two crossed branching antlers around a floating violet moonstone over a purple forest, (4) a glowing pink spirit bear snarling with its fangs bared.
Second row: (1) old bronze merchant scales and a gavel surrounded by gold coins, (2) luminous amethyst crystal bursting with purple magic, (3) thick green tree roots springing up with new shoots, (4) ring of glowing blue dragon scales orbiting a starry celestial rift.
Third row: (1) beautiful green swamp creature with moss antlers, (2) ray of sharp lavender moonlight shining from a brilliant crescent moon, (3) a lush branch of golden magical fruit, (4) small purple obsidian raven statue on an altar of silver leaves.
Bottom row: (1) three bright diagonal claw slashes tearing through a purple sky, (2) a dark empty silver circlet draped in a tattered crimson hood on a tree stump, eerie blue moonlight, (3) a huge glowing pink blossoming tree with a magical root system, (4) green and amber hurricane of leaves and flying earth. The FINAL result is a clean FOUR by FOUR grid of 16 equal-sized different artworks. No gaps, text or frames.

### pine.webp

A single SQUARE 1:1 atlas of exactly sixteen independent, gorgeous, high-budget fantasy card illustration tiles. Perfect uniform grid 4 columns by 4 rows, sixteen equal sized squares. All tiles are full bleed, abutting with straight cuts at exactly 25%,50%,75%, no lines between tiles, NO BORDERS or card frames. Each image fills its square with bold dynamic shapes and dramatic cinematic light. Big readable central focal object taking up central 70 percent, details kept in the center band so that it can also be cropped in landscape ratio. Vivid epic colorful hand-painted fantasy gouache rendering, textured brushwork, glinting particles, contrast, beautifully rendered materials. Build new fantasy art with no famous characters from any existing work, no recognizable characters, no logos, absolutely NO letters, numerals, words or typography of any kind. Rich emerald forest greens with rich gold, ice blue and bright sunbeams. Each item occupies exactly one square.
Top row left to right: (1) a ferocious wild boar and a hawk together in a pine grove, (2) miniature golden theater stage with empty red curtains and two little marionette puppets, (3) a black panther with bright green eyes leaping out of the trees, (4) empty floating hooded green cloak with a golden leaf pin, mysterious golden sunbeams.
Second row: (1) ornate curved bow with eagle feather decoration on a mossy log, (2) glittering blue frost crystals erupting from a circular glyph on a forest floor, (3) a pair of magnificent brown hunting dogs with leather collars, (4) an eerie wolf with spiders and cobwebs around its fur.
Third row: (1) wolf pack charging out of the trees in an emerald blur, (2) friendly grey-haired grandmother with a red shawl and a wolf shaped shadow looming on the garden wall, (3) golden arrow racing through a sunlit glade, (4) proud roaring wild lion with a giant golden mane and a sunny savanna beyond.
Bottom row: (1) glowing golden padlock on a mysterious emerald chest, (2) three coiled green snakes emerging from leaves, (3) radiant green streak hitting a wooden archery target, (4) glowing golden animal paw prints on a leafy forest path. The FINAL result is a clean FOUR by FOUR grid of 16 equal-sized different artworks. No gaps, text or frames.

## Minion portraits

These three character sheets were drawn with the built-in ImageGen tool and encoded as WebP. Individual portraits are shown in the gallery, hand, field, history and card detail. The 47 minion records each have their own tile. The last ornament is unused.

### vanguard.webp

Create ONE square image, an atlas for an original fantasy strategy card game. EXACTLY sixteen distinct CHARACTER PORTRAITS. Lay out a seamless strict 4 columns by 4 rows grid of 16 equal squares, hard cuts exactly at 25%, 50%, 75%. Edge-to-edge full bleed tiles touching each other. No borders, no outlines separating tiles, no padding, no dividers, no numbers, no text, no letters, no symbols or logos. This is a regular texture atlas. A single vivid face or creature is clearly visible at the center of each square, NOT a landscape or emblem. Each face and especially eyes centered at the mid-height of its own tile, with colorful silhouettes and clear facial expression, framed for cropping into a circular close-up. The head and shoulders fill almost the whole square, with a bit of room around it. Distinct background colors per portrait. Polished hand-painted fantasy gouache illustrations with stylized expressive anatomy and vibrant contrast, striking rim light and clean brush strokes, rich shadows and catching glints, big simple forms readable even at 50 pixels. All subjects entirely new original designs, no existing characters or franchise likenesses. Only adult humanoids, outfitted in ornate fantasy clothing. Each numbered item below describes the single character in its tile. Read across each row left to right. Never draw the numbers or titles.
ROW 1
1. a grinning dark-skinned burly human scholar with a windswept copper beard braided with green glass, no hat, a turquoise scarf, warm sunset behind
2. curious teal amphibian sea creature with fluffy crimson external gills and huge luminous amber eyes, peering out of the deep
3. commanding elderly volcanic monarch with obsidian skin, short pure white beard and green crystalline crown, glow of a furnace
4. fierce adult woman knight of dawn, warm deep brown skin, natural short silver curls, a white and gold winged gorget with a bright heart gem, confident and smiling, radiant golden sunrise behind
ROW 2
5. furious undead ghoul snarling, long bony face, ragged grey hair, luminous chartreuse eyes, ashen greenish skin, claws in silhouette, eerie green fog
6. violet-haired human illusionist woman in a sparkling purple domino mask and high collar, lavender illusion echoes behind her
7. golden masked adult rider dressed in pearl white armor with a bright blue plume, leaning closely over a noble white horse whose head fills the lower quarter of the portrait
8. bright blue sapphire drake with curled ivory horns, yellow slit eyes, broad snout, lit by summer sunlight
ROW 3
9. undead mage with ivory skull, a red cowl trimmed with brass teeth, two bright crimson lights for eyes, deep garnet magic
10. a living anthropomorphic red wooden fire totem character, expressive angular face with orange eyes and tongue of flame in a laughing mouth, fire mane
11. a small excited mole-like sorcerer with rounded ears, tan fur, stone crystal headband and blue glowing crystal, underground
12. a living anthropomorphic ocean totem character with a rounded jade face, ornate carved eye spirals, flowing aqua waterfall beard and turquoise light
ROW 4
13. powerful volcanic elemental with face made of vivid cracked lava surrounded by jagged black glass horns, white-hot eyes, smoke, dramatic red glow
14. enormous dark indigo abyssal squid-like beast with one large central luminous green eye and writhing purple tentacles, horror of the deep sea
15. a noble bulky armored antelope champion with swept black horns, brown fur, streaming yellow scarf and bronze pauldrons, sunlit mountains
16. a giant friendly constructed stone creature with a square sandstone head, wide jaw, engraved teal shapes and sparkling blue eyes, moss and vines

### grove.webp

Create ONE square image, an atlas for an original fantasy strategy card game. EXACTLY sixteen distinct CHARACTER PORTRAITS. Lay out a seamless strict 4 columns by 4 rows grid of 16 equal squares, hard cuts exactly at 25%, 50%, 75%. Edge-to-edge full bleed tiles touching each other. No borders, no outlines separating tiles, no padding, no dividers, no numbers, no text, no letters, no symbols or logos. This is a regular texture atlas. A single vivid face or creature is clearly visible at the center of each square, NOT a landscape or emblem. Each face and especially eyes centered at the mid-height of its own tile, with colorful silhouettes and clear facial expression, framed for cropping into a circular close-up. The head and shoulders fill almost the whole square, with a bit of room around it. Distinct background colors per portrait. Polished hand-painted fantasy gouache illustrations with stylized expressive anatomy and vibrant contrast, striking rim light and clean brush strokes, rich shadows and catching glints, big simple forms readable even at 50 pixels. All subjects entirely new original designs, no existing characters or franchise likenesses. Only adult humanoids, outfitted in ornate fantasy clothing. Each numbered item below describes the single character in its tile. Read across each row left to right. Never draw the numbers or titles.
ROW 1
1. furious cave brute with a huge pale nose, angular jutting teeth, scraggly red hair, ochre rocky cavern background
2. wise living walking oak giant with warm glowing eyes, solemn bark face with heavy wooden eyebrows, deep green leaf beard in a forest
3. giant humanoid made from faceted floating purple crystals, dark hollow face with two blinding white eyes, starlight
4. an adult dark-haired forest mystic man with a leaf-shaped silver crown, short dark goatee, emerald and russet robes, amber sun disk behind
ROW 2
5. a cheerful olive green goblin auctioneer with round glasses and a gold-trimmed red velvet hat, exuberant open mouth, bright coins behind
6. an ancient star dragon, long silver face with a mane of ultraviolet starlight and slender dark crystalline antlers, turquoise nebula storm
7. a mossy swamp guardian creature with the face of a green frog, a spotted red mushroom cap, draped with ferns, yellow fireflies
8. an adult ghostly scout woman with cropped jet black hair, silver eyes, a worn sea-green hood, a teal scarf and an ethereal mist trail, full view of her face
ROW 3
9. a theatrical impresario with a pencil mustache, expressive eyebrows, plum velvet tailcoat, striped black top hat, surrounded by red stage curtains
10. adult woman tracker wearing a deep forest green hood with a copper leaf brooch, warm brown face, auburn ponytail, focused gaze, forest light
11. a laughing grey-haired broad-shouldered huntsman in a brown fur coat nuzzled by a white spotted hunting hound, orange autumn glow
12. a grey WOLF with snarling muzzle, amber eyes, wisps of silvery spiderweb caught in its fur, pine woods behind, clearly a wolf
ROW 4
13. kind elderly human grandmother with grey hair in a neat bun, bright spectacles, flower-patterned bonnet, friendly smile and a red shawl, warm cottage lights
14. enormous golden savannah lion with a magnificent flowing mane, roaring, sunlit amber grassland
15. a mysterious adult masked woman in a wine-red cowl, hazel eyes, one finger to her lips shushing a secret, mysterious gold glow
16. EXCLUSIVELY a black and hot orange striped SPIDER, close-up of round spider body, cluster of shiny little eyes and eight distinctly spread jointed legs on an icy white web against a blue background. NO FUR, NO WOLF or other animal in this square

### companions.webp

Create ONE square image, an atlas for an original fantasy strategy card game. EXACTLY sixteen distinct CHARACTER PORTRAITS. Lay out a seamless strict 4 columns by 4 rows grid of 16 equal squares, hard cuts exactly at 25%, 50%, 75%. Edge-to-edge full bleed tiles touching each other. No borders, no outlines separating tiles, no padding, no dividers, no numbers, no text, no letters, no symbols or logos. This is a regular texture atlas. A single vivid face or creature is clearly visible at the center of each square, NOT a landscape or emblem. Each face and especially eyes centered at the mid-height of its own tile, with colorful silhouettes and clear facial expression, framed for cropping into a circular close-up. The head and shoulders fill almost the whole square, with a bit of room around it. Distinct background colors per portrait. Polished hand-painted fantasy gouache illustrations with stylized expressive anatomy and vibrant contrast, striking rim light and clean brush strokes, rich shadows and catching glints, big simple forms readable even at 50 pixels. All subjects entirely new original designs, no existing characters or franchise likenesses. Only adult humanoids, outfitted in ornate fantasy clothing. Each numbered item below describes the single character in its tile. Read across each row left to right. Never draw the numbers or titles.
ROW 1
1. a huge wild brown grizzly bear roaring, head and shoulders in a mossy mountain stream with a leap of clear water
2. a stocky russet wild boar with a pink snout, arched ivory tusks and swept bristles charging through wheat
3. a regal tawny eagle-lion beast with huge yellow hooked eagle beak, proud white feathered crest and golden eyes, blue sky behind
4. a bright green forest cobra rearing on coils, green scales, open hood, glittering yellow eyes and little red forked tongue
ROW 2
5. a transparent ice-blue luminous spectral wolf howling, magical ghost fur swirling, midnight aurora behind
6. jolly round transparent lime gelatinous slime monster with two big button eyes and a wide silly smile, glowing green bubbles
7. a sleek black panther with bright topaz eyes and a tiny tilted crimson hat, secretive feline expression, violet midnight
8. a laughing spotted tan hyena with black muzzle, round ears, spotted bristly neck, red savannah sunset
ROW 3
9. a massive menacing dark charcoal werewolf with sharp teeth, amber eyes and ragged red scarf in front of pale full moon
10. a single tiny bright yellow-green tree frog with huge orange eyes on a glossy lily pad, close-up, water droplets
11. a smiling little sprout creature with round carved twig face, button eyes, two big green leaf ears and twig arms
12. a living shield-shaped angular basalt stone totem guardian, adorable but firm expression, two glowing golden eyes, chips of brown stone, blue bands
ROW 4
13. a living kindly white wooden healing totem with a smiling gentle face, green eyes, leaves, sprouting pink flowers, warm luminous pale green light
14. a living black volcanic stone totem with a floating flame for hair, stern carved face glowing with red hot embers, falling sparks
15. a living white cloud-colored wind totem with a birdlike expressive face, blue hawk eyes, soft feathered crest, bright windy clouds
16. a simple gold decorative compass rose on deep blue leather, bonus ornament for the back of a playing card, this last square is the only one with no face

## Autumn Warrior portraits

### guardians.webp

Create one square high quality sprite atlas for a fantasy strategy game. Sixteen equal SQUARE full-bleed character paintings in a strict 4 by 4 grid. The four rows and columns touch at exact 25%, 50%, 75% cuts. Hard straight cuts between scenes. No margins, gutters, frames, typography, logos or card designs. Each square shows one memorable closeup face with visible shoulders. Center each face near the upper middle of its own tile. Each is a completely ORIGINAL creature or person, designed for an independent fantasy world, absolutely no existing franchise likenesses. Stylized, colorful traditional painted fantasy illustrations, lush brushwork, sharply defined silhouettes, luminous eyes, dramatic magic backlight and sparks. Distinct expressions and materials. Readable at tiny size. Each cell has its own setting. EXACT ORDER left to right, then top to bottom.

ROW ONE
1. Young adult penitent monk with shaved head, pale face, dark navy hood and blue luminous cracks across his cheek, grimacing with determination in bright purple lightning.
2. Huge shaggy russet bison guardian with short curved ivory horns, iron nose ring, vermilion and gold heavy ceremonial armor, fiery red dusk.
3. Mighty furious human berserker queen with wild flame-red braided crown, broken iron collar, bright green warpaint under her eyes, roaring against a bonfire.
4. Adult female star cartographer with rich brown skin, silver spiral curls and a small star diadem, a fine golden sextant, bright blue constellation sky.
ROW TWO
5. Grinning elderly dark-skinned male jungle archaeologist and explorer with a short grey beard, round brass goggles and a pale sun helmet, glowing ruins and jungle vines.
6. A blazing volcano wraith with black cracked stone face, yellow burning eyes, floating jagged crown of obsidian, surging bright orange fire and ash.
7. A colossal sinuous deep sea slug guardian covered in protective dark iridescent blue shell plates, glowering pairs of cyan eyes, glowing frilled fins, sharp teeth, stormy ocean mist.
8. Cheeky little capuchin monkey come to life, bright expressive eyes, shiny golden fur and gold jewels, emerald temple and yellow sunlight.
ROW THREE
9. Ominous robed human cultist in a dark jade hood with a smooth ivory bird mask and glowing green eyeholes, gesturing toward us amid emerald witch fire.
10. A smiling male sorcerer devotee with white spiky hair, angular face and violet tattoos, hands summoning a magenta star on a background of pink arcane flames.
11. An indomitable figure in crystalline amethyst plate, fierce masked cat face, a curved translucent gold protective forcefield sparkling around its head.
12. Immense stoic ancient armored female sentinel, in full turquoise bronze armor with winged helm, rim of massive gold sun shield under her chin, a bright sandstorm behind.
ROW FOUR
13. A mysterious royal lion emperor with a striking cobalt-blue mane, fierce glowing blue eyes and tall carved brass solar crown, azure temples.
14. His golden-maned lion twin with a similar tall carved solar crown, fierce glowing amber eyes and royal crimson cape, scarlet temples.
15. A cosmic catastrophe monster, a huge six-eyed astral manta beast with a fanged maw and violet glowing spines rising amid a whirlpool of indigo stars, black holes and nebula, terrifying, brilliant pink rim lighting.
16. A doomsaying elder with green skin, curling ram horns, glowing lime eyes and mane of white beard, jeweled dark gold robes, raising emerald lightning on a dark teal sky.
Hard grid 4 rows and 4 columns. Original characters. No words, numbers, border lines, lettering or watermarks anywhere.

### relics.webp

Make a single SQUARE painting cut into FOUR separate, equal sized, full-bleed square illustrations for an original high-fantasy card game. Strict 2x2 grid with perfectly straight hard cuts at exactly 50% left and top. No gaps, no frames or borders, no text, no writing or watermark. Each quarter has ONE clear different subject in its center, big silhouette, vivid luminous color, premium traditional painted RPG gouache style.
TOP LEFT. The face of a tiny red-orange translucent slime creature with two expressive shiny yellow eyes, gleeful smile and jelly droplets exploding around it. Adorable, clearly living magical blob, backlit by coral light.
TOP RIGHT. A massive steel gauntlet slamming into a slab of stone, with glowing golden sparks and a circular shockwave of flying rock fragments. Diagonal impact from upper right into center, strong focal point. Dramatic midnight blue sky.
BOTTOM LEFT. A single tiny levitating bright crimson ruby droplet, translucent and fiery red, transforming into a swirling golden liquid splash, glowing red highlights, magical alchemy ritual in a dark violet swirling vortex. No creature here.
BOTTOM RIGHT. Close-up of a treasure map made of warm tan parchment, winding dotted trail through stylized tropical green jungle and a tiny red X, an embossed golden monkey-head medallion rests next to it, green glow and golden sun, no letters.
Original art with visible painterly brushstrokes, readable and dynamic, no existing game assets. All 4 cells tightly packed and square.

## portraits.webp

The built-in ImageGen tool created four static portrait options in a 2 × 2 sheet. The references were the game's [Warrior portrait](warrior.webp) and [original hero sheet](champions.webp). The blue swimming cap is an illustrated addition to the existing SilverName portrait. No photograph of him in that cap was used.

```
Create a single square, static four-portrait painting for a fantasy trading card game's portrait picker. Use the first supplied image as the precise identity reference for only the top-left painting. The second image is a composition and rendering style guide. Return a NEW atlas, not the two references. One exact 2x2 grid with four equal square paintings. HARD cuts at exactly 50% x and 50% y, no borders, no gutters, full bleed on all edges. No words, symbols, branding or signatures. Each of the four characters must have their own distinct original background. Match the reference’s rich gouache-oil texture, engraved armor, sharp eyes, expressive light and dense brushwork. Favor big clear faces for the small circular crops. Each head centered horizontally, top at 5%, eyes at 37-41%, chin near 65% of its own tile. All are fully clothed.
TOP LEFT ONLY: The exact same adult Vladislav “SilverName” Sinotov as in reference 1, same distinctive round broad face, same pale blue-grey slightly hooded eyes, light brows, soft cheeks, small moles, skin detail and skeptical serious deadpan stare. Same fur-trimmed crimson cloak, steel lion plate armor with gold scroll details. He now wears a very recognizable real modern competitive swimmer's bright cobalt BLUE tight, smooth silicone swimming cap, curving firmly from mid forehead over ears. Entire crown and sides covered with the cool blue elastic swim cap. Tiny horizontal stretchy wrinkles near temples, subtle vertical molding seam on cap, damp water beads, and a bright white-blue reflected glint. No visible hair. No goggles, no helmet, no fabric hat, no logos. Contrast the ice-blue cap with deep fiery orange-red sparks and backlit steam of a forge. Preserve his face carefully, his expression makes the contrast funny, without caricature.
TOP RIGHT: Completely new original shaman. A proud mature dark-skinned woman with ink navy curly hair interwoven with copper chains, white lightning face paint and an electric-blue halo of storm clouds with branching arcs, white luminous pupils, artfully sculpted deep blue mantle with large angular lapis beads. No horns.
BOTTOM LEFT: Completely new original druid. Strong mature dark olive-skinned man with wavy long auburn hair, a short full brown beard flecked with gold, amber eyes, a moss-green crown of gnarled oak branches covered in yellow autumn leaves. Motions of glowing green forest fireflies. Emerald shadows, gold forest backlighting.
BOTTOM RIGHT: Completely new original hunter. A dark-haired adult woman with warm tan skin, ice-blue eyes, fine scar on eyebrow, dark aubergine fur-lined hood, braided hair, a snow leopard companion close to her right shoulder. A cold snowy mountain ridge glowing in peach sunrise, warm leather and bronze. Both eyes very clear and unobstructed.
Center each face for a circular UI crop. Keep the four independent scenes perfectly divided at both midpoints. One square image, premium painted game portraits, no UI elements.
```

## portraits-trio.webp

Three static fantasy portraits drawn with the built-in ImageGen tool. The Warrior wears a watermelon helmet. The shaved Warlock and the unassigned bandaged traveler appear in Preview. Each cell is 724 × 724 pixels.

Visual references from SilverName’s streams include the [watermelon helmet](https://images.cybersport.ru/images/as-is/plain/d3/d39b75ff-bdc5-408c-82fe-2f754ffe79e6.jpg), [shaved head](https://images.cybersport.ru/images/as-is/plain/7b/7b91d48210c5a6a381926406706d7a4b.jpg) and [homemade bandages on the right](https://images.cybersport.ru/images/as-is/plain/51/5184d12069d2060ab59d2ad1ccb4e885.jpg). The first two photos informed the facial expressions in an intermediate painting. The final pass used that sketch and the game's own champions sheet. Only the finished illustrations ship with the game.

### Final illustration prompt

```
Reimagine the three portrait sketches in image 1 as finished ORIGINAL hand-painted fantasy collectible card hero illustrations. Reference 2 shows the desired level of stylization, big shapes, saturated colors and scale of the heroes in our game. Preserve the 3:1 WIDE triptych of EXACTLY THREE equal square illustrations, each square fills one third of the width, edges touching, hard seams. Same concepts left to right. Static head and upper chest portraits. NO lettering, logos, decorative frames or interface. No headphones, cables or modern electronics anywhere.
Essential art direction: these are fictional fantasy heroes first. A viewer who knows the streamer might notice a subtle family resemblance in the round face silhouette, distinctive eyelids, light slightly asymmetrical brows, small nose tip, characterful lower lip and sideways glance from image 1. Stylize and simplify the features. Do NOT paint an identifiable literal portrait, photographic likeness, face swap, live-action actor or cosplay. No glossy Hollywood perfection, no model jawline or smoothed airbrushed skin. Do not copy the excessive expressions in image 1. Close the mouths, give them a wry intelligent, unamused, quietly confident look with natural eyes gazing in the same direction. Aim for restrained humor through the costume alone. Do not make a meme, an unflattering cartoon, grimacing caricature or a photoreal painting.
Style: rich lively brush-painted digital gouache of a classic whimsical high-fantasy tavern card game. Chunky angular shape design with exaggerated fantasy shoulder and collar silhouettes. Carve faces from broad confident visible brushstrokes of warm ochre and peach and cool violet shadow. Clear readable accents, impasto at the focal point, soft painterly edges elsewhere. Give the figures depth through carefully staged magical bounced light and small foreground sparks. Jewel colors with rich deep shadows. Theatrical illustration, honest lived-in detail and asymmetry. No game-specific existing characters, names, emblems, copied artwork, or religious symbols. Three DIFFERENT 3/4 poses, fully dressed adult men. Allow breathing room above the head. All three have their eyes around 38-42% down their own tile; whole head within middle 72% horizontally. Faces legible in small circular crops.
LEFT: A stocky human warrior with a wry serious gaze, youthful full cheeks, a loose dark brown curl over one pale eyebrow. He wears a hollowed, crookedly cut HALF A REAL GREEN WATERMELON as an improvised helmet. Obvious dark and lime green rind stripes, roughly notched edge with a flash of red and white flesh. Rough black quilted gambeson under broad battered bronze shoulder plates, deep red wool cape fastened by a rough bronze clasp. Replace the entire modern jacket with believable old-world adventurer's clothing. Glints of warm gold among hot orange forge cinders and charcoal. Quietly determined gaze toward the viewer rather than looking down.
CENTER: A mysterious SHAVED, BALD young warlock, soft broad face, nearly bare head with faint scattered dark stubble from a recent uneven shave, restrained suspicious glance slightly to the side and a subtle arch to one pale brow. His mouth is closed. Make him believable, no goofy expression. Violet magical robes with a dramatically pointed worn velvet collar and chunky bronze trims, glowing green gemstone, luminous emerald soul-fire rising in curls around his shoulders. Green bounced light on one cheek and rich plum shadows. His scalp must clearly read as shaved.
RIGHT: A secretive human wanderer with his entire head and neck wrapped in broad layered loosely torn ivory linen bandages. A thin gap shows just the heavy eyelids, brows and calm watchful blue-grey human eyes. Rough indigo travel mantle, worn bronze fastenings and a little leather at the shoulders. Cool saturated blue and turquoise moonlit mist around old castle stones, a sliver of golden light brushing one side of the linen. No headdress, no ornaments on the head, no glowing eyes or mask. Original anonymous wanderer.
Preserve three separate, edge-to-edge equal squares in one 3:1 wide image. No fourth panel. No photographic textures or headset in any panel.
```

## cowboy.webp

The Cowboy is a static Hunter portrait. The hat and glasses follow the player's description. The built-in ImageGen tool used [the portrait trio](portraits-trio.webp) and [the four class portraits](champions.webp) as visual references.

```
Create ONE new original FANTASY HUNTER hero portrait, a single SQUARE painting 1:1, edge-to-edge without any borders or text, for a digital fantasy tavern card game. This is a new image. Reference 1 is our three-portrait painting: adopt the PAINTING STYLE, soft facial shape and reserved attitude of the LEFT portrait from that sheet, without copying its helmet, costume or pose. Reference 2 shows the desired level of stylization and our other heroes. Do not copy any game-specific character. One single square head-and-shoulders portrait of one man, NOT a triptych, grid or sheet.
The character: a quietly self-assured young adult western frontier scout in a fantasy pine forest. The two absolutely essential, bold and legible features are a rugged, unmistakable COWBOY HAT and DARK SUNGLASSES. A high pinched crown of weathered chestnut brown felt, characteristic curved upturned side brims, a thin woven hunter-green leather band with a dull brass oval clasp and one short russet hawk feather tucked in the band. The broad brim has an elegant sweep, slightly tipped to his right. Classic dark smoky green almost black AVIATOR SUNGLASSES with two separate teardrop lenses and a slim muted brass double bridge, set naturally on his face. At small size the glasses should read as very dark with two crisp gold glints and a subtle reflection of evergreen silhouettes. No goggles, no modern plastic helmet. No headphones or electronics.
A fictional human adventurer with a mere family resemblance to the man on the LEFT in reference 1. Subtle nod to his soft full cheeks, distinct small straight lips, understated asymmetric eyebrows, round chin and a few wayward dark brown locks. Slightly heavy eyelids concealed behind glasses, no beard or moustache, everyday human texture and a crooked, perfectly deadpan half-smirk, relaxed gaze in three-quarter view toward the viewer. Natural face, not a celebrity likeness or a literal photo. No chiseled Hollywood jaw, model looks, huge grin, caricature or meme. Rich rough-painted stylized fantasy card illustration. No slick render, no photo collage.
His HUNTER identity: deep emerald ranger mantle with big folded collar, tawny stitched leather shoulder armor, a sun-faded dull red neckerchief with a small gold leaf clasp. On the right edge beside his shoulder, behind him, a small russet and cream kestrel with sharp eyes in side profile, a subtle animal companion; no other human. Backlit pine woods, saturated emerald and teal shadows, shafts of honey-gold light through leaves, soft highlights on the hat and feather, painterly flecks of dust. Give the main silhouette a bold light/dark separation. Carve warm skin planes with chunky visible gouache strokes, ochre, russet and violet shadows, accents of bright brass. Detailed at the face and hat with a softer atmospheric background.
Make it beautifully readable in a tiny circular 70 px portrait. Center the HEAD within the central 65% of the square. Hat crown top at y=5%, eyes around y=44%, chin around y=73%, shoulders at bottom. Leave the entire crown and both lenses inside the central circular crop. NO weapons, words, numbers, letters, UI, logos, frame, watermark, or signature anywhere. Just one static square illustration.
```

## October roster

The new 6 × 6 sheet in `october.webp` uses original illustrations generated with ImageGen. Cells are numbered left to right from 688. The final two are unused. The Mage portrait and frost spells reuse the original 4 × 4 art in [frost.webp](../archive/2017-01-30-silvername-freeze-mage/frost.webp). No January deck is enabled.

- Row 1 · `rogue`, `paladin`, `warlock`, `flamewaker`, `arcaneBlast`, `sheep`
- Row 2 · `backstab`, `preparation`, `sinisterStrike`, `eviscerate`, `fanOfKnives`, `sap`
- Row 3 · `shiv`, `shadowStrike`, `si7Agent`, `soulfire`, `demonfire`, `darkshireCouncilman`
- Row 4 · `impGangBoss`, `silverwareGolem`, `forbiddenHealing`, `equality`, `consecration`, `truesilver`
- Row 5 · `solemnVigil`, `anyfin`, `fierceMonkey`, `frothingBerserker`, `huntersMark`, `explosiveTrap`
- Row 6 · `unleash`, `hound`, `polymorph`, `missiles`, `wisp`, `portal`
