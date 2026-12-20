// Additional collectible effects. Targets on Battlecries are optional if no legal target exists.
const extraRows=`
betrayal foeMinion The target hits its neighbors for its Attack.
sealOfLight - Heal your hero for 4. Gain 2 Attack this turn.
holyFire character Hit for $5 and heal your hero for 5.
mindControl foeMinion Move an enemy minion to your side.
fistOfJaraxxus - On play or discard, hit a random enemy for $4.
ancestorsCall - Each side summons a random minion from hand.
recycle foeMinion Shuffle an enemy back into its deck.
commandingShout - Draw one. Your minions survive damage at 1 Health this turn.
ancestralHealing minion Fully heal a minion and grant Taunt.
sealOfChampions minion Grant Divine Shield and 3 Attack.
callPet - Draw one. A Beast drawn costs 4 less.
treeOfLife - Fully heal both heroes and all minions.
burgle - Get two random cards of the opposing class.
poisonedBlade - Dagger Mastery raises this weapon’s Attack by 1 instead.
frostShock enemy Freeze an enemy and hit it for $1.
cogmastersWrench - Controlling a Mech adds 2 Attack.
feignDeath - Activate your minions’ Deathrattles.
rampage injured Give an injured minion +3/+3.
explosiveShot minion Hit a minion for $5 and each neighbor for $2.
enterTheColiseum - Each side keeps only its strongest minion.
demonheart minion Give a friendly Demon +5/+5 or hit another minion for $5.
farSight - Draw one at a discount of 3 mana.
bouncingBlade - Hit random minions for $1 until one dies.
lockAndLoad - Your subsequent spells this turn produce random Hunter cards.
misdirection - Redirect an attack on your hero to a random other character.
crush minion Destroy the target. An injured ally discounts this by 4.
demonfuse demon Grant +3/+3. Give the other side a Mana Crystal.
headcrack - Hit the enemy hero for $2. Combo: Recover this next turn.
gangUp minion Shuffle three copies of the target into your deck.
avengingWrath - Split $8 damage at random among enemies.
assassinate foeMinion Remove one enemy minion.
cleave - Hit two random opposing minions for $2 each.
confuse - Exchange Attack and Health on every minion.
ogreWarmaul - Half your attacks can stray to another enemy.
powershot minion Hit the target and both neighbors for $2.
senseDemons - Draw up to two Demons. Missing draws give Worthless Imps.
blessingOfMight minion Add 3 to a minion’s Attack.
bolster - Your Taunt minions get +2/+2.
ballOfSpiders - Call three Webspinners.
bestialWrath beast Your Beast gains immunity and 2 Attack this turn.
massDispel - Silence the enemy row and draw one.
blessedChampion minion Double the selected minion’s Attack.
drainLife character Hit for $2. Heal yourself for 2.
kingsDefender - A friendly Taunt adds 1 Durability.
forkedLightning - Hit two random enemy minions for $2 each.
stormforgedAxe -
ancestralKnowledge - Draw two.
shadowMadness weak Borrow a foe with at most 3 Attack for this turn.
sabotage - Destroy a random enemy minion. Combo: Break their weapon too.
sacrificialPact demon Sacrifice a Demon and heal yourself for 5.
argentLance - Win a joust to add 1 Durability.
resurrect - Return a random fallen ally to play.
poisonSeeds - Destroy each minion. A 2/2 Treant replaces it.
windfury minion Grant a minion Windfury.
hammerOfWrath character Hit for $3 and draw one.
arcaneShot character Hit any character for $2.
darkWispers minion Choose One – Five Wisps or +5/+5 and Taunt on a minion.
chargedHammer - Replace your power with a 2 damage shot.
swordOfJustice - Spend 1 Durability to give each new ally +1/+1.
gladiatorsLongbow - You are immune during your attacks.
mindBlast - Hit the opposing hero for $5.
powerWordGlory minion Heal yourself for 4 each time this minion attacks.
darkBargain - Remove two random enemy minions. Discard two.
reincarnate minion Destroy a minion and summon it afresh.
holyWrath character Draw one. Hit for its mana cost.
corruption foeMinion Destroy the target as your next turn begins.
mindgames - Summon a copy of a random minion from the enemy deck.
perditionsBlade character Hit for 1. Combo: Hit for 2 instead.
ancestralSpirit minion Grant a Deathrattle that resummons this minion.
convert foeMinion Get a copy of an enemy minion.
shadowform - Replace your power with 2 damage, or 3 if already in shadow.
multiShot - Hit two random opposing minions for $3 each.
mindVision - Copy one random card in your rival’s hand.
cobraShot minion Hit a minion and the opposing hero for $3 each.
bearTrap - When your hero is attacked, call a 3/3 Taunt Bear.
charge ally Grant Charge. It cannot hit heroes this turn.
hammerOfTwilight - Leave a 4/2 Elemental.
cursedBlade - Your hero takes twice as much damage.
tentaclesForArms - Bring this weapon back to hand.
thistleTea - Draw one and get two more copies.
explorersHat minion Give +1/+1. Recover this hat when the target dies.
journeyBelow - Discover a Deathrattle.
divineStrength minion Grant +1/+2 to the target.
dartTrap - When the enemy uses their power, hit a random enemy for $5.
onTheHunt character Hit for $1 and call a 1/1 Mastiff.
dOOM - Destroy the whole board. Draw once per minion.
renounceDarkness - Switch your power and Warlock cards to a random class. Replacements cost 1 less.
spreadingMadness - Scatter $9 damage among all characters.
protectTheKing - Call a 1/1 Taunt for each opposing minion.
stormcrack minion Hit a minion for $4.
embraceTheShadow - Healing becomes damage this turn.
forbiddenShaping - Spend all mana. Call a random minion of that cost.
sacredTrial - Destroy a minion played beside three or more enemies.
powerWordTentacles minion Grant +2/+6 to one minion.
everyfinIsAwesome - Buff your row +2/+2. Pay 1 less per friendly Murloc.
infest - Each ally gives a random Beast on death.
forbiddenRitual - Spend all mana on 1/1 Tentacles, one per mana.
bloodWarriors - Get a copy of each wounded ally.
aLightInTheDarkness - Discover a minion with a +1/+1 buff.
karaKazham - Call a Candle, Broom and Teapot.
standAgainstDarkness - Call five 1/1 Recruits.
smallTimeRecruits - Draw three minions costing 1 each.
smugglersRun - All minions in hand gain +1/+1.
stolenGoods - A random Taunt minion in hand gains +3/+3.
hiddenCache - The next enemy minion played gives a random minion in your hand +2/+2.
callInTheFinishers - Summon four 1/1 Murlocs.
iKnowAGuy - Discover a minion with Taunt.
piranhaLauncher - Your attacks call a 1/1 Piranha.
brassKnuckles - After attacking, buff a random minion in hand +1/+1.
lunarVisions - Draw two. Minions drawn cost 2 less.
jadeShuriken character Hit for $2. Combo: Call a Jade Golem.
findersKeepers - Discover an Overload card.
smugglersCrate - A random Beast in hand gains +2/+2.
pilferedPower - Get an empty crystal per friendly minion.
tidalSurge minion Hit a minion for $4 and heal yourself for 4.
razorpetalVolley - Get two Razorpetals.
grievousBite minion Hit a minion for $2 and its neighbors for $1.
uniteTheMurlocs - Summon ten Murlocs to receive Megafin.
obsidianShard - Each card played from another class discounts this by 1.
theMarshQueen - Play seven 1-mana minions for Queen Carnassa.
bloodbloom - Pay Health for your next spell this turn.
corruptingMist - Destroy current minions when your next turn begins.
dinomancy - Change your power to give a Beast +2/+2.
feedingTime minion Hit a minion for $3 and call three 1/1 Pterrordaxes.
stampede - Playing Beasts grants random Beasts this turn.
awakenTheMakers - Summon seven Deathrattle minions to earn Amara.
theLastKaleidosaur - Cast six spells on allies to receive Galvadon.
lakkariSacrifice - Discard six cards to earn Nether Portal.
ironHide - Add 5 Armor.
moltenBlade - Changes to a random weapon each turn in hand.
evolvingSpores - Adapt your whole row.
bindingHeal minion Heal a minion and your hero for 5 each.
suddenGenesis - Make copies of all your wounded minions.
freeFromAmber - Discover and summon a minion costing at least 8.
dinosize minion Make the target a 10/10.
envenomWeapon - Grant your weapon Poisonous.
exploreUnGoro - Turn every card left in your deck into a Discover spell.
jungleGiants - Summon five minions with 5 or more Attack for Barnabus.
vinecleaver - Your attacks call two Recruits.
adaptation ally Adapt the chosen ally.
doomerang minion Strike a minion with your weapon, then take it back in hand.
devourMind - Copy three cards from the opposing deck.
lightsSorrow - Gain 1 Attack when an ally loses Divine Shield.
venomstrikeTrap - When an ally is attacked, call a 2/3 Poisonous Cobra.
rollTheBones - Draw until the card drawn lacks Deathrattle.
iceBreaker - Shatter Frozen minions hit by this.
bloodRazor - On equip and break, hit each minion for 1.
toxicArrow minion Hit for $2. Grant Poisonous to a survivor.
forgeOfSouls - Draw two weapons.
valeeraTheHollow - Gain 5 Armor and hide for a turn. Gain a temporary copy of a card each turn.
embraceDarkness foeMinion Take this minion as your next turn starts.
shadowblade - Your hero becomes immune this turn.
avalanche minion Freeze a minion. Hit both its neighbors for $3.
treachery ally Hand an ally to the opponent.
cryostasis minion Freeze a minion and give it +3/+3.
leechingPoison - Give your weapon Lifesteal.
scourgelordGarrosh - Gain 5 Armor and a 4/3 axe that hits neighbors. Your power hits all minions.
drainSoul minion Hit one minion for $2.
iceFishing - Draw two Murlocs.
desperateStand minion Return this minion with 1 Health on death.
gnash - Gain 3 Armor and 3 Attack this turn.
darkConviction minion Change a minion to 3/3.
webweave - Summon two 1/2 Poisonous Spiders.
deadMansHand - Shuffle copies of your hand into your deck.
unwillingSacrifice ally Destroy this ally and a random enemy minion.
playDead death Activate a friendly Deathrattle.
bringItOn - Gain 10 Armor. Minions in the other hand cost 2 less.
junkbot - Grow +2/+2 when an allied Mech falls.
guardianOfKings - Heal your hero for 6.
siegeEngine - Gain 1 Attack when your hero gains Armor.
unboundElemental - Gain +1/+1 per Overload card played.
undertaker - Summoning a Deathrattle minion grants this +1 Attack.
wailingSoul - Silence the rest of your row.
mogorTheOgre - Every minion can miss its intended target half the time.
kingOfBeasts - Gain 1 Attack per other friendly Beast.
animaGolem - At either turn end, die if alone on your side.
warbot - While hurt, gain 1 Attack.
enhanceoMechano - Grant each other ally Taunt, Divine Shield or Windfury at random.
madderBomber - Scatter 6 damage among all other characters.
felguard - Lose one Mana Crystal.
screwjankClunker mech Give one friendly Mech +2/+2.
oneeyedCheat - Summoning a Pirate hides this.
jeeves - The player ending their turn refills to three cards.
clockworkGiant - Pay 1 less per card in the enemy hand.
shadowbomber - Hit both heroes for 3.
ogreBrute - Half its swings may hit a different enemy.
kezanMystic - Steal one opposing Secret at random.
neptulon - Get four random Murlocs.
cobaltGuardian - Gain Divine Shield when you summon a Mech.
weeSpellstopper - Protect neighbors from targeted magic and powers.
flameLeviathan - On draw hit everyone for 2.
eliteTaurenChieftain - Each player gets a random Power Chord.
goblinSapper - Gain 4 Attack against a hand of six or more.
metaltoothLeaper - Your other Mechs gain 2 Attack.
anubarAmbusher - Recall another random ally.
blingtron3000 - Give each hero a random weapon.
arcaneNullifierX21 - Protected from targeted magic and powers.
floatingWatcher - During your turn, grow +2/+2 when your hero is hurt.
feugen - Call Thaddius if Stalagg has fallen.
gelbinMekkatorque - Construct a random invention.
mechBearCat - Get a Spare Part each time this gets hit.
gnomishExperimenter - Draw one. A drawn minion turns into a Chicken.
stalagg - Call Thaddius if Feugen has fallen.
malorne - Shuffle this back into your deck.
spectralKnight - Protected from targeted magic and powers.
steamwheedleSniper - Your hunter power may aim at minions.
nerubarWeblord - Both sides pay 2 extra for Battlecry minions.
toshley - Get a Spare Part on play and again on death.
shadowfiend - Cards you draw cost 1 less.
deathlord - Pull a random minion from the opposing deck for them.
explosiveSheep - Hit each minion for 2.
anodizedRoboCub - Choose One – Gain 1 Attack or 1 Health.
hobgoblin - Grant +2/+2 when you play a 1-Attack minion.
oldMurkEye - Gain 1 Attack per other Murloc on either side.
maexxna - Lethal to minions it damages.
recombobulator ally Replace an ally with a random minion of equal cost.
upgradedRepairBot mech Add 4 Health to an allied Mech.
felReaver - Every opposing play burns three cards from your deck.
groveTender - Choose One – Both sides gain a crystal or draw one.
shadyDealer - Gain +1/+1 with a friendly Pirate.
druidOfTheFang - With a friendly Beast become a 7/7 snake.
gahzrilla - Double Attack each time this is hurt.
stonesplinterTrogg - Gain 1 Attack per opposing spell.
dunemaulShaman - Half its swings can hit the wrong enemy.
ironSensei - At turn end grant another friendly Mech +2/+2.
spellslinger - Each side gets a random spell.
orgrimmarAspirant - Using your power adds 1 Attack to your weapon.
gazlowe - Casting a spell for 1 mana gives a random Mech.
siltfinSpiritwalker - Draw once when another allied Murloc dies.
kelThuzad - Each turn end, restore your fallen minions from that turn.
hemetNesingwary anyBeast Kill a Beast.
echoingOoze - Duplicate this at the end of the turn you play it.
sneedsOldShredder - Call a random Legendary minion.
vitalityTotem - Heal yourself for 4 at turn end.
stoneskinGargoyle - Heal fully at the start of your turn.
mistressOfPain - Heal your hero for damage dealt.
stablemaster beast Protect a friendly Beast from damage this turn.
microMachine - Gain 1 Attack as either turn begins.
ironJuggernaut - Plant a Mine in the opposing deck. It hits for 10 on draw.
foeReaper4000 - Strike the target’s neighbors too.
ogreNinja - Half its swings can hit a different enemy.
goblinAutoBarber - Add 1 to your weapon’s Attack.
dancingSwords - The opponent draws one.
mimironsHead - Start your turn with three Mechs to merge them into V-07-TR-0N.
bombLobber - Hit a random enemy minion for 4.
illuminator - End your turn with a Secret to heal yourself for 4.
felCannon - At turn end hit a random non-Mech minion for 2.
bolvarFordragon - While held, gain 1 Attack per fallen ally.
lilExorcist - Gain +1/+1 per opposing Deathrattle minion.
baronRivendare - Double your minions’ Deathrattles.
mekgineerThermaplugg - When an opposing minion falls, call a Leper Gnome.
scarletPurifier - Hit all Deathrattle minions for 2.
burlyRockjawTrogg - Opposing spells add 2 Attack to this.
captainsParrot - Draw a Pirate.
tradePrinceGallywix - Copy opposing spells and give the caster a Coin.
troggzorTheEarthinator - Each opposing spell summons a Burly Rockjaw Trogg.
shipsCannon - Each Pirate you summon fires at a random enemy for 2.
shadowboxer - Each heal fires at a random enemy for 1.
warhorseTrainer - Recruits on your side gain 1 Attack.
unearthedRaptor death Inherit an allied Deathrattle.
nightbaneTemplar - With a Dragon in hand, call two Whelps.
stewardOfDarkshire - Grant Divine Shield to each 1-Health minion you summon.
giantSandWorm - Killing a minion on attack allows another attack.
forlornStalker - Buff Deathrattle minions in hand +1/+1.
twilightFlamecaller - Hit the enemy row for 1.
desertCamel - Each player fields a 1-mana minion from their deck.
obsidianDestroyer - Call a 1/1 Taunt Scarab at turn end.
deadlyFork - Receive a 3/2 weapon.
bladeOfCThun minion Destroy the target. C’Thun absorbs its stats.
grimestreetSmuggler - A random minion in hand gains +1/+1.
hobartGrapplehammer - All weapons in hand and deck gain 1 Attack.
inkmasterSolia - With no duplicates in your deck, your next spell this turn is free.
backstreetLeper - Hit the rival hero for 2.
luckydoBuccaneer - Gain +4/+4 with a weapon of 3 or more Attack.
blubberBaron - In hand, gain +1/+1 for each friendly Battlecry summon.
felOrcSoulfiend - Suffer 2 damage when your turn starts.
donHanCho - One random minion in hand gains +5/+5.
spikedHogrider - An enemy Taunt grants Charge.
blowgillSniper character Hit any character for 1.
toxicSewerOoze - Reduce enemy weapon Durability by 1.
shadowSensei stealthAlly Give +2/+2 to a hidden ally.
weaselTunneler - This goes into your opponent’s deck.
meanstreetMarshal - With at least 2 Attack, draw one.
gadgetzanSocialite character Heal for 2.
fightPromoter - An ally with 6 or more Health lets you draw two.
kunTheForgottenKing - Choose One – Refill mana or gain 10 Armor.
knuckles - Attacking a minion also hits the rival hero.
kabalTrafficker - Get a random Demon at turn end.
grimestreetPawnbroker - A random weapon in hand gains +1/+1.
redManaWyrm - Gain 2 Attack per spell you cast.
hozenHealer minion Fully heal a minion.
sergeantSally - Hit the opposing row for this minion’s Attack.
lotusIllusionist - Strike a hero to become a random 6-mana minion.
unlicensedApothecary - Your hero takes 5 when you summon another minion.
shakyZipgunner - A random minion in hand gains +2/+2.
windupBurglebot - Draw after surviving an attack on a minion.
kabalChemist - Get a random Potion.
grimestreetEnforcer - Buff minions in hand +1/+1 at turn end.
leathercladHogleader - Gain Charge against a hand of six or more.
streetwiseInvestigator - Reveal all hidden enemy minions.
madamGoya ally Exchange an ally with a minion in your deck.
virmenSensei beast Give a friendly Beast +2/+2.
grimestreetProtector - Grant Divine Shield to neighbors.
seadevilStinger - Spend Health on your next Murloc this turn.
backroomBouncer - Gain 1 Attack when an ally dies.
friendlyBartender - Heal your hero for 1 at turn end.
grimestreetOutfitter - Your minions in hand gain +1/+1.
lotusAgents - Discover from the three Jade Lotus classes.
grimyGadgeteer - At turn end buff a random minion in hand +2/+2.
bigTimeRacketeer - Call a 6/6 Ogre.
daringReporter - Opposing draws grant +1/+1.
bombSquad foeMinion Hit an enemy minion for 5. Deathrattle: Your hero takes 5.
wrathion - Keep drawing through the first non-Dragon.
auctionmasterBeardo - Your spells refresh your power.
celestialDreamer - A friendly minion with at least 5 Attack grants +2/+2.
jadeSwarmer - Call a Jade Golem.
tanarisHogchopper - Gain Charge against an empty hand.
lotusAssassin - Kill a minion on attack to regain Stealth.
mayorNoggenfogger - Target selection is random.
defiasCleaner anyDeath Silence a Deathrattle minion.
dispatchKodo character Hit a character for this minion’s Attack.
grimestreetInformant - Discover from the three Grimy Goons classes.
cryomancer - If any enemy is Frozen gain +2/+2.
manaGeode - On healing this minion, call a 2/2 Crystal.
genzoTheShark - On attack, both sides draw up to three in hand.
kookyChemist minion Exchange a minion’s Attack and Health.
manicSoulcaster ally Shuffle a copy of an ally into your deck.
biteweed - Combo: Gain +1/+1 per earlier play this turn.
stoneSentinel - After an Elemental last turn, call two 2/3 Taunt Elementals.
elderLongneck - Holding a minion with 5 or more Attack lets this Adapt.
tyrantus - Protected from targeted magic and powers.
primalfinChampion - Retrieve the spells you cast on this.
chitteringTunneler - Discover a spell and lose Health equal to its cost.
lightfusedStegodon - Adapt your Recruits.
verdantLongneck - Adapt once.
orneryDirehorn - Adapt once.
volatileElemental - Hit a random enemy minion for 3.
satedThreshadon - Call three 1/1 Murlocs.
tarLord - Gain 4 Attack during the opposing turn.
mirageCaller ally Create a 1/1 copy of an ally.
shimmeringTempest - Get a random Mage spell.
blazecaller elementalLast After an Elemental last turn, hit for 5.
theVoraxx - Each spell you cast on this also creates and targets a new 1/1 Plant.
devilsaurEgg - Hatch a 5/5 Devilsaur.
ravasaurRunt - With two other allies, Adapt.
ozruk - Gain 5 Health per Elemental played last turn.
tortollanPrimalist - Discover a spell to cast at random.
volcanosaur - Adapt twice.
ravenousPterrordax ally Sacrifice an ally to Adapt twice.
corneredSentry - The opponent gets three 1/1 Raptors.
chargedDevilsaur - Cannot attack heroes this turn.
eggnapper - Hatch two 1/1 Raptors.
tortollanForager - Get a random minion with 5 or more Attack.
emeraldReaver - Hit each hero for 1.
frozenCrusher - Freeze after attacking.
raptorHatchling - Add a 4/3 Raptor to your deck.
kingMosh - Destroy all wounded minions.
tolvirStoneshaper - After an Elemental last turn, gain Taunt and Divine Shield.
tarLurker - Gain 3 Attack during the opposing turn.
giantAnaconda - Call a minion from hand with 5 or more Attack.
spiritsingerUmbra - Activate the Deathrattles of your summoned minions.
shellshifter - Choose One – A hidden 5/3 or a 3/5 with Taunt.
firePlumeHarbinger - Elementals in hand cost 1 less.
terrorscaleStalker death Activate an ally’s Deathrattle.
brightEyedScout - Draw one and make it cost 5.
swampKingDred - Attack each minion played by the opponent.
steamSurger - After an Elemental last turn, get Flame Geyser.
hemetJungleHunter - Clear cards costing 3 or less from your deck.
tolvirWarden - Draw two 1-mana minions.
tortollanShellraiser - A random ally gains +1/+1.
crystallineOracle - Get a copy of a random card from the opposing deck.
thunderLizard - Adapt after playing an Elemental last turn.
firePlumePhoenix character Hit a character for 2.
pterrordaxHatchling - Adapt once.
arfus - Get a random Death Knight card.
phantomFreebooter - Add your weapon’s Attack and Durability to this.
furnacefireColossus - Discard the weapons in hand and absorb their stats.
graveShambler - Your broken weapons grant this +1/+1.
princeTaldaram noThree Without 3-mana cards in your deck, become a 3/3 copy of the target.
boneBaron - Get two Skeletons.
acherusVeteran ally Grant 1 Attack to an ally.
tuskarrFisherman ally Grant an ally 1 Spell Damage.
cobaltScalebane - At turn end grant another ally 3 Attack at random.
tombLurker - Get a random fallen Deathrattle minion from either side.
fatespinner - Secretly choose a Deathrattle. Hit the board for 3 or grant +2/+2 to all.
rotface - Survive damage to call a random Legendary minion.
voodooHexxer - Freeze characters this hurts.
happyGhoul - Free if your hero received healing this turn.
arrogantCrusader - On the enemy turn, call a 2/2 Ghoul.
hyldnirFrostrider - Freeze your other allies.
hadronox - Revive fallen friendly Taunts.
stitchedTracker - Discover a copy from the minions left in your deck.
mindbreaker - Neither hero can use their power.
abominableBowman - Bring back a random fallen friendly Beast.
brrrloc enemy Freeze an opposing character.
sanguineReveler ally Sacrifice an ally for +2/+2.
vryghoul - During the enemy turn, leave a 2/2 Ghoul.
doomedApprentice - Enemy spells cost 1 extra.
wretchedTiller - Hit the rival hero for 2 each time this attacks.
lilianVoss - Replace held spells with random spells of the rival class.
keeningBanshee - Your plays each burn three cards from your deck.
corpseRaiser ally Grant an ally a Deathrattle that resummons it.
runeforgeHaunter - Your weapon keeps its Durability during your turn.
snowfuryGiant - Pay 1 less per crystal Overloaded this game.
strongshellScavenger - Buff your Taunts +2/+2.
explodingBloatbat - Hit the enemy row for 2.
princeKeleseth - Without 2-mana cards in your deck, give its minions +1/+1.
professorPutricide - Playing a Secret sets a random Hunter Secret too.
gnomeferatu - Burn the rival deck’s top card.
shadowAscendant - Buff another random ally +1/+1 at turn end.
coldwraith - Draw one if an enemy is Frozen.
necroticGeist - Your other fallen minions leave 2/2 Ghouls.
drakkariEnchanter - Repeat your end-of-turn effects.
howlfiend - When hurt, discard one.
deathspeaker ally Shield an ally from damage this turn.
corpseWidow - Discount your Deathrattle cards by 2.
fallenSunCleric ally Grant an ally +1/+1.
rattlingRascal - Call a 5/5 Skeleton. Deathrattle: The opponent gets one too.
blackguard - When your hero heals, hit a random opposing minion for the same amount.
tickingAbomination - Hit your row for 5.
sindragosa - Call a Frozen Champion on each side.
shallowGravedigger - Get a random Deathrattle minion.
cryptLord - Gain 1 Health when you summon another minion.
moorabi - Copy other minions into your hand when they Freeze.
deathaxePunisher - A random Lifesteal minion in hand gains +2/+2.
grimNecromancer - Call two Skeletons.
skelemancer - Dying on their turn leaves an 8/8 Skeleton.
valkyrSoulclaimer - Survive a hit to summon a 2/2 Ghoul.
plagueScientist comboAlly Combo: Grant an ally Poisonous.
spectralPillager comboCharacter Combo: Hit for the number of earlier plays this turn.
nerubianUnraveler - Both sides pay 2 extra for spells.
bloodQueenLanathel - Gain 1 Attack per card discarded this game.
wickedSkeleton - Gain +1/+1 per death this turn.
sunborneValkyr - Both neighbors gain 2 Health.
meatWagon - Pull a minion with lower Attack from your deck.
bolvarFireblood - Gain 2 Attack when an allied shield breaks.
animatedBerserker - Minions you play take 1 damage.
mountainfireArmor - On the opposing turn gain 6 Armor.
howlingCommander - Draw a Divine Shield minion.
archbishopBenedictus - Shuffle a copy of the rival deck into yours.
nightHowler - Each hit taken grants 2 Attack.
deathRevenant - Gain +1/+1 per wounded minion.
`.trim().split('\n').map(line=>line.split(' '));
function additionalText(first){
  const text=Object.fromEntries(extraRows.map(([key,tag,...words])=>[key,words.join(' ')]));
  if(first)text.charge='Grant 2 Attack and Charge to an ally.';
  return text;
}
function registerExtras(cards,apply){
  for(const [key,tag] of extraRows){
    const c=cards[key];if(!c)continue;
    if(tag!=='-'){c.target=tag;c.optional=c.type==='Unit'||c.type==='Weapon';}
  }
  // Ball of Spiders outlived the Naxxramas rotation. It can still summon
  // Webspinners, but a rotated Webspinner must never enter a general pool.
  if(cards.ballOfSpiders&&!cards.webspinner)cards.webspinner={key:'webspinner',id:'FP1_011',name:'Webspinner',
    type:'Unit',race:'BEAST',token:true,period:true,deathrattle:true,deck:'hunter',cls:'Hunter',
    cost:1,atk:1,hp:1,text:'Deathrattle: Get a random Beast.'};
  apply('warbot',{enrage:1});
  apply('tyrantus arcaneNullifierX21 spectralKnight',{spellproof:true});
  apply('maexxna',{poison:true});
  apply('mistressOfPain',{lifesteal:true});
  apply('anodizedRoboCub',{choices:{strike:'Gain 1 Attack.',life:'Gain 1 Health.'}});
  apply('groveTender',{choices:{mana:'Each player gains a Mana Crystal.',draw:'Each player draws one.'}});
  apply('darkWispers',{choices:{wisps:'Call five Wisps.',guard:'Grant a minion +5/+5 and Taunt.'}});
  apply('kunTheForgottenKing',{choices:{armor:'Gain 10 Armor.',mana:'Refill mana.'}});
  apply('shellshifter',{choices:{cat:'Become a 5/3 with Stealth.',turtle:'Become a 3/5 with Taunt.'}});
  apply('fatespinner',{choices:{harm:'On death hit all minions for 3.',grow:'On death buff all minions +2/+2.'},deathrattle:true});
  apply('cleave multiShot darkBargain forkedLightning',{enemyCount:2});
  apply('sabotage unwillingSacrifice protectTheKing',{needsMinions:true});
  apply('ballOfSpiders standAgainstDarkness callInTheFinishers mindgames suddenGenesis webweave forbiddenShaping forbiddenRitual karaKazham freeFromAmber mindControl shadowMadness',{requiresSpace:true});
  apply('envenomWeapon doomerang leechingPoison',{requiresWeapon:true});
  for(const line of `
bearGuardian|Bear|3|3|3|BEAST|guard|Taunt
mastiff|Mastiff|1|1|1|BEAST
pawn|Pawn|1|1|1||guard|Taunt
scarabPawn|Scarab|1|1|1|BEAST|guard|Taunt
tentacleSmall|Tentacle|1|1|1
candleToken|Candle|1|1|1
broomToken|Broom|2|2|2
potToken|Teapot|3|3|3
fishFinisher|Murloc Razorgill|1|1|1|MURLOC
piranha|Piranha|1|1|1|BEAST
shadowBeast|Shadow of Nothing|0|0|1
worthlessImp|Worthless Imp|1|1|1|DEMON
twilightElemental|Twilight Elemental|3|4|2|ELEMENTAL
venomCobra|Emperor Cobra|3|2|3|BEAST|poison|Poisonous
tinyPtero|Pterrordax|1|1|1|BEAST
frozenChampion|Frozen Champion|1|0|1||deathrattle|Deathrattle: Get a random Legendary minion.
largeSkeleton|Skeletal Enforcer|5|5|5
giantSkeleton|Skeletal Flayer|8|8|8
skeleton|Skeleton|1|1|1
zombieToken|Ghoul|2|2|2
raptorSmall|Raptor|1|1|1|BEAST
raptorBig|Raptor Patriarch|1|4|3|BEAST
devilFive|Devilsaur|5|5|5|BEAST
littleElemental|Rock Elemental|2|2|3|ELEMENTAL|guard|Taunt
crystalSmall|Crystal|2|2|2
ogreSix|Little Friend|6|6|6
thaddius|Thaddius|10|11|11
chicken|Chicken|1|1|1|BEAST
fangSnake|Druid of the Fang|5|7|7|BEAST
v07|V-07-TR-0N|8|4|8|MECHANICAL|swift|Charge. Can attack four times each turn.
repairInvention|Repair Bot|1|0|3|MECHANICAL||At turn end heal a random injured character for 6.
poultryInvention|Poultryizer|1|0|3|MECHANICAL||Turn a random minion into a Chicken on your turn start.
buffInvention|Emboldener 3000|1|0|4|MECHANICAL||A random minion gains +1/+1 at turn end.
drawInvention|Homing Chicken|1|0|1|MECHANICAL||Self-destruct at turn start to draw three.
megafin|Megafin|5|8|8|MURLOC|battlecry|Battlecry: Fill your hand with random Murlocs.
carnassa|Queen Carnassa|5|8|8|BEAST|battlecry|Battlecry: Shuffle fifteen Broods into your deck.
brood|Carnassa’s Brood|1|3|2|BEAST|battlecry|Battlecry: Draw one.
amara|Amara, Warden of Hope|5|8|8||guard,battlecry|Taunt. Battlecry: Set your hero to 40 Health.
galvadon|Galvadon|5|5|5|BEAST|battlecry|Battlecry: Adapt five times.
barnabus|Barnabus the Stomper|5|8|8|BEAST|battlecry|Battlecry: Minions in your deck become free.
netherImp|Nether Imp|2|3|2|DEMON
netherPortal|Nether Portal|5|||||Open a permanent gate. Call two 3/2 Imps at turn end.
exploreCard|Choose Your Path|1|||||Discover a card.
mine|Burrowing Mine|6|||||When drawn, suffer 10 damage.
powerHorde|Power of the Horde|4|||||Call a random Horde fighter.
powerRogues|Rogues Do It...|4|||||Hit for $4 and draw one.
powerMurloc|I Am Murloc|4|||||Call three to five 1/1 Murlocs.
shadowReflection|Shadow Reflection|0|||||Becomes a copy of the last card played this turn.
shadowmourne|Shadowmourne|7|4|3||weapon|Strike neighbors of the defender.
sharpFork|Sharp Fork|3|3|2||weapon|
wildHunt|Shellshifter|4|5|3|BEAST|hidden|Stealth
turtleForm|Shellshifter|4|3|5|BEAST|guard|Taunt
gallywixCoin|Gallywix’s Coin|0|||||Gain 1 mana this turn.
`.trim().split('\n')){
    const [key,name,cost,a,h,race,flags,text='']=line.trim().split('|');
    const type=flags==='weapon'?'Weapon':a?'Unit':'Spell';
    const c=cards[key]={key,name,id:key,cost:+cost,atk:a?+a:null,hp:h?+h:null,race:race||null,text,period:true,token:true,type,deck:'neutral',cls:'Neutral'};
    if(flags&&flags!=='weapon')for(const f of flags.split(','))c[f]=true;
  }
  apply('powerRogues',{target:'character'});
  for(const [key,reward] of Object.entries(extraQuests))apply(key,{related:[reward[1]]});
}
const extraQuests={
  uniteTheMurlocs:[10,'megafin'],theMarshQueen:[7,'carnassa'],awakenTheMakers:[7,'amara'],
  theLastKaleidosaur:[6,'galvadon'],lakkariSacrifice:[6,'netherPortal'],jungleGiants:[5,'barnabus']
};
