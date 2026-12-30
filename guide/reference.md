# CWMeta · Player and developer guide

[Quick start](../README.md) · [Computer opponent](bot.md) · [Rules](#combat-and-keywords) · [Decks](#october-2016-tournament-decks) · [Card pools](#october-2016-random-cards) · [Development](#development)

[Play CWMeta](https://pqlet.github.io/CWMeta/) · [Open the deck gallery](https://pqlet.github.io/CWMeta/?list=shtan) · [Download CWMeta.html](https://pqlet.github.io/CWMeta/?download)

Play against the computer or a friend. Both modes use the same 16 decks and 8 heroes, with 30 cards per deck and 173 distinct cards across the lists.

## Feedback

Open [**Feedback**](https://pqlet.github.io/CWMeta/?feedback) in the top bar or on the result screen. Choose **Bug**, **Idea** or **Other**. Write your note and press **Send feedback**. A number confirms it reached the private CWMeta backlog.

**Include match details** adds the game mode, match phase, turn, your deck and the opposing hero. Leave it unchecked to send only your category and message. Keep invitation links and personal information out of your note.

The computer waits while the form is open. Friend matches continue. Unsent drafts stay in the same browser when storage is available. If you lose your connection, reopen **Feedback** when online and press **Send feedback** again.

## Hero portraits

Open **Portraits** in the main menu. On small screens, tap the face with the pencil. Choose a class and select a picture. [Warrior](https://pqlet.github.io/CWMeta/?portraits=warrior) has six options. Pick **Tanner** for the arena champion or **Banya** for the warrior on the throne. **Swim Cap**, **Watermelon**, **Lion Guard** and **Classic** are still available.

[Hunter](https://pqlet.github.io/CWMeta/?portraits=hunter) offers **Falconer**, **Snow Tracker** and **Cowboy**. Select **Cowboy** for the wide-brimmed hat and dark glasses.

[Warlock](https://pqlet.github.io/CWMeta/?portraits=warlock) offers **Felcaller** and **Shaved**. The bandaged portrait stays in [Preview](https://pqlet.github.io/CWMeta/?portraits=preview) until it has a class.

The game remembers one choice per class in this browser when local storage is available. Solo opponents use the same local artwork. In friend matches, each player brings their own portrait. A rematch keeps both choices. Portraits have no effect on the cards or hero powers.

## Play a friend

Choose your deck, then press **Play a friend**. Press **Copy link** and send that link privately. Keep the tab open. Your friend opens the link, chooses a deck and presses **Join match**. No player accounts are required.

- The first guest to join takes the second seat. Each player can change their opening hand once. The match starts when both players confirm.
- The server checks every move and keeps the opposing deck identity, draw order, opposing hand, Secrets and Discover options private. Each player sees their own hero at the bottom.
- Reload the same tab to reconnect. The private key for your seat stays in that tab’s session storage. Leaving through the flag concedes. A rematch starts when both players accept.
- Rooms use Cloudflare Workers and SQLite-backed Durable Objects. The server deletes the room after four hours of inactivity or once both players leave through the menu.
- **Battle** still plays against the computer offline. Playing a friend always needs an internet connection. Invitations from the downloaded game open the GitHub Pages version.

## First battle

1. Select **Warrior**, then **ShtanUdachi**. Choose an opposing hero or keep **Random**. Press **Battle**.
2. Select the cards you want to exchange. Press **Swap** or **Keep all**.
3. Drag a minion to either end of your row or between two allies. The glowing preview shows its final spot. Click to play on the right. You can have up to [seven minions](https://hearthstone.wiki.gg/wiki/Minion).
4. Drag a ready minion onto the enemy hero or any visible enemy minion. If an enemy has visible [Taunt](https://hearthstone.wiki.gg/wiki/Taunt), you must attack a Taunt minion first. A regular Hyena cannot block your path.
5. Equip a weapon on the field or on your own portrait. Drag your glowing **hero portrait** to the target. You can also click your portrait and then an enemy. The same Taunt rule applies to your hero.
6. Release on **Armor Up!** to spend 2 mana and gain 2 armor. Slide off the button before releasing to cancel. Play [Justicar Trueheart](https://pqlet.github.io/CWMeta/?list=shtan&card=AT_132) for 6 mana to refresh the power and upgrade it to **Tank Up!** for the rest of the match. Every replay refreshes it again. With 10 mana and the upgrade in place, use Tank Up!, play a 6-mana Justicar, then use Tank Up! again for 8 armor in total.

For powers that need a target, such as **Fireblast**, drag the button to a character or tap the button and then the character.

Bring the other hero to zero health to win. Armor absorbs damage first. Drawing from an empty deck deals 1 damage, then 2, then 3 and so on.

**Hand** counts the cards you hold. **Deck** counts the cards left to draw. Select your counters to see the remaining deck. On a phone, swipe across the hand. The game remembers which cards you were looking at, including when a choice temporarily shrinks your hand.

**Created by** identifies the card that produced this copy. Look below the card in your hand or open its full preview. Hover over a minion on desktop, or tap a resting minion on your phone. The source also appears in **History** after a public play. Secrets stay hidden until they trigger.

Spell notices appear briefly in the same upper-left spot as the opponent’s cards. You can make your next move while the spell notice is visible. **Discover** and **Tracking** open immediately. Pick a card as soon as the choices appear.

When Yogg-Saron casts several spells, the game shows them in order. The counter shows how many spells will resolve. **Skip** takes you straight to the result. You can act as soon as the last effect lands. **2×** speeds up solo games only. Friend matches always run at **1×**.

The recent hits on the board show the source, damage and target from left to right. A skull marks a kill. Hover over a hit to see the result or select it to jump to that action in **History**. On a phone, the latest hit appears below the turn number.

Open **History** during a battle or on the result screen. The latest action appears first. Each attack shows the attacker, target and damage in both directions. **Killed** marks each defeat. Surviving minions show their remaining health. Hearts and shields show both heroes’ health and armor at that moment.

## Positioning

Each row closes up and recenters after a minion leaves. [Placement matters](https://news.blizzard.com/en-us/article/21295165/what-sets-the-pros-apart-board-positioning) for effects such as Flametongue Totem, which grants +2 attack to its immediate neighbors. Spells and hero powers summon on the right. Minions summon beside themselves, and Deathrattle minions leave their spots to their replacements.

A green attack number includes the current bonus. A small **+2** above it shows the extra attack from Flametongue Totem. Two neighboring Flametongues give **+4** together. Hover over a minion or inspect it to see its current stats and the source of the bonus. The deck gallery keeps the printed values.

For targeted Battlecries, drop the card directly on a highlighted target for a quick play. To choose both the position and the target, drop into an empty gap in your row, then choose the target. You can cancel before selecting the target.

## Combat and keywords

- You can attack immediately after equipping [Fiery War Axe](https://pqlet.github.io/CWMeta/?list=shtan&card=CS2_106). Its two charges last until used or replaced. End your turn without attacking to save a charge. An enemy minion hits back. The rival hero does not.
- A hero normally attacks once per turn, even after changing equipment. [Fool’s Bane](https://hearthstone.wiki.gg/wiki/Fool%27s_Bane) allows repeated attacks on minions only. [Gorehowl](https://hearthstone.wiki.gg/wiki/Gorehowl) spends attack instead of durability against a minion. [Shapeshift](https://hearthstone.blizzard.com/en-gb/cards/1123-shapeshift/) grants temporary attack and armor.
- **Battlecry** activates when you play the card from your hand. [Ravaging Ghoul](https://pqlet.github.io/CWMeta/?list=shtan&card=OG_149) hits every other minion for 1, including allies. Damage numbers appear before defeated minions leave. Brann doubles the effect. A copy summoned by Barnes skips it.
- A skull between Attack and Health marks an active **Deathrattle**. It triggers when the minion dies. [Infested Wolf](https://pqlet.github.io/CWMeta/?list=hunter&card=OG_216) summons two [1/1 Spiders](https://pqlet.github.io/CWMeta/?list=hunter&card=OG_216a) if there is space. Select a related card to inspect the summoned creature. These additional portraits are separate from the 30 cards in each deck.
- When minions die together, their Deathrattles trigger in summon order. If two opposing [Sylvanas Windrunners](https://hearthstone.wiki.gg/wiki/Sylvanas_Windrunner) kill each other with just one other minion in play, the player who summoned Sylvanas second ends up with that minion.
- Play a card to activate [Combo](https://hearthstone.wiki.gg/wiki/Combo) for the rest of your turn. Playable Combo cards glow gold. The Coin counts. Your hero power does not.
- **Choose One** shows the two effects as illustrated cards. Click or tap one, or use the arrow keys and Enter. Cancel, right-click or press Escape to return to your hand before spending mana. Fandral grants both effects.
- [Nourish](https://hearthstone.wiki.gg/wiki/Nourish) can refill two spent crystals even at the ten-crystal cap. Start with 9 mana, play Fandral and then Nourish. You draw three cards and have 2 mana left. Start with 10 and you have 3 left.
- Green damage numbers include your current **Spell Damage** bonus. With +1, **Wrath** deals 4 damage or deals 2 and draws a card. [Snipe](https://hearthstone.wiki.gg/wiki/Snipe) uses the bonus when the Secret triggers.
- In September 2015, play [Warsong Commander](https://www.hearthpwn.com/cards/193-warsong-commander?page=6) first. Frothing Berserker then gains Charge as it arrives. It keeps Charge when its Attack increases. Minions already in play gain nothing.
- A golden bubble marks **Divine Shield**. It absorbs one hit. With [Fandral](https://hearthstone.wiki.gg/wiki/Fandral_Staghelm) in play through May 2017, Wrath hits once for 4. Starfall hits the chosen minion once for 7, even on your side, and other enemy minions for 2. Spell Damage applies once per minion.
- In September 2017, [patch 9.0](https://hearthstone.wiki.gg/wiki/Patch_9.0.0.20457) applies. Fandral splits Wrath into 3 then 1. Starfall deals 5 to the target, then 2 to all enemy minions. Spell Damage applies to each hit. Against a shielded enemy, the second hit gets through. Wrath draws one card in both eras.
- **Shield Slam** and **Hex** can target friendly minions. [SilverName’s play](https://www.youtube.com/watch?v=qecnYoiuryU&t=592s) works with 9 armor. Play Sylvanas and cast Shield Slam on her to steal the lone 16/16. Use Tank Up! to finish with 13 armor and 1 mana. Check History for the new owner.
- Bash, Lightning Bolt, Moonfire, Living Roots, Quick Shot and Kill Command can target friendly characters. Soggoth is protected from targeted spells on either side. Execute and Swipe require enemy targets.
- **Portals** grant armor, deal damage, buff a minion or heal even with seven allies. Only the summon needs room. **The Coin** and **Innervate** still count as spells at 10 mana. A friendly Gadgetzan Auctioneer still draws a card.
- **Discover** adds one offered card to your hand. **Tracking** keeps one of the top three cards and discards the others. Once you see these cards, you must choose one.

## Deck sources

Choose a hero. Their decks appear below the portraits, with the selected deck marked in gold. Warrior has five decks. Druid has three. Mage and Hunter each have two. Shaman, Rogue, Warlock and Paladin each have one. Returning to a hero restores your last choice until you reload the page. **View deck** opens that list. An orange frame marks a Legendary card.

**Random** gives each hero a 1 in 8 chance. Decks for that hero are equally likely. A specific Warrior deck has a 1 in 40 chance overall and a 1 in 5 chance if you pick Garrosh. You can face your own deck.

**Play again** keeps your deck and rolls a new opponent in solo games. **Random** rolls both the hero and the deck. If you picked an opposing hero, only their deck is rolled again. The same matchup can happen twice. A private rematch keeps both players’ decks.

| Playable list | Historical source | What to try |
| --- | --- | --- |
| [ShtanUdachi’s Control Warrior](https://pqlet.github.io/CWMeta/?list=shtan) | [September 22, 2016, Fatigue Warrior attributed to ShtanUdachi](https://www.hearthpwn.com/decks/639337-writeup-fatigue-warrior-by-shtanudachi) | Hit your Acolyte of Pain with Blood To Ichor to draw a card and summon a Slime. Save Coldlight Oracle for the last draws. |
| [Soggoth Control Warrior](https://pqlet.github.io/CWMeta/?list=soggoth) | [November 3, 2016, community record of SilverName’s deck](https://www.hearthpwn.com/decks/662059-legend-silvername-soggoth-control-warrior) | Soggoth can block attacks and evade targeted spells. Elise puts a Map into your deck. Play it to shuffle in the Golden Monkey. |
| [C’Thun Control Warrior](https://pqlet.github.io/CWMeta/?list=cthun) | [Pavel’s BlizzCon 2016 group stage deck](https://www.hearthpwn.com/decks/654838-pavels-cthun-warrior-blizzcon-2016-group-stage) | Watch the purple counter. At 10 attack, Ancient Shieldbearer grants 10 armor and Twin Emperor summons another Taunt. If C’Thun dies, Doomcaller can put it back in the deck. |
| [N’Zoth Control Warrior](https://pqlet.github.io/CWMeta/?list=nzoth) | [JasonZhou](https://www.hearthpwn.com/decks/654744-jasonzhous-nzoth-control-warrior-blizzcon-2016) | Bring back your fallen Deathrattle minions with N’Zoth. |
| [Dragon Warrior](https://pqlet.github.io/CWMeta/?list=dragon) | [OmegaZero](https://www.hearthpwn.com/decks/654869-omegazeros-dragon-warrior-blizzcon-2016-group) | Keep a Dragon in hand to activate your Battlecries. |
| [Midrange Shaman](https://pqlet.github.io/CWMeta/?list=shaman) | [Amnesiac](https://www.hearthpwn.com/decks/654766-amnesiacs-midrange-shaman-blizzcon-2016-group) | Play Flametongue Totem between two ready minions. |
| [Malygos Druid](https://pqlet.github.io/CWMeta/?list=druid) | [Thijs](https://www.hearthpwn.com/decks/654715-thijs-malygos-druid-blizzcon-2016-group-stage) | Save Moonfire and Living Roots for Malygos. |
| [Token Druid](https://pqlet.github.io/CWMeta/?list=token) | [OmegaZero](https://www.hearthpwn.com/decks/654837-omegazeros-yogg-token-druid-blizzcon-2016-group) | Fill the board with Violet Apprentices and boost them with Power of the Wild. |
| [Yogg Maly Druid](https://pqlet.github.io/CWMeta/?list=yogg) | [SilverName · October 23, 2016](https://www.hearthpwn.com/decks/656093-silvernames-malygos-druid) | Save Moonfire for Malygos. Use Yogg-Saron as a last resort after casting spells. |
| [Secret Hunter](https://pqlet.github.io/CWMeta/?list=hunter) | [Thijs](https://www.hearthpwn.com/decks/654731-thijs-midrange-secret-hunter-blizzcon-2016-group) | Play Cloaked Huntress before your Secrets. |
| [Face Hunter](https://pqlet.github.io/CWMeta/?list=face) | [Ranked · October 7](https://www.hearthpwn.com/decks/647735-face-hunter) | Push early damage with cheap Beasts and finish with Kill Command. |
| [Freeze Mage](https://pqlet.github.io/CWMeta/?list=freeze) | [Breath](https://www.hearthpwn.com/decks/654819-breaths-freeze-mage-blizzcon-2016-group-stage) | Freeze enemy minions and save your burst for the last turn. |
| [Tempo Mage](https://pqlet.github.io/CWMeta/?list=tempo) | [Pavel](https://www.hearthpwn.com/decks/654832-pavels-tempo-mage-blizzcon-2016-group-stage) | Use cheap spells to trigger Flamewaker and grow Mana Wyrm. |
| [Malygos Miracle Rogue](https://pqlet.github.io/CWMeta/?list=rogue) | [Pavel](https://www.hearthpwn.com/decks/654840-pavels-malygos-miracle-rogue-blizzcon-2016-group) | Draw with Gadgetzan Auctioneer, then finish with Malygos and cheap spells. |
| [Discard Zoo Warlock](https://pqlet.github.io/CWMeta/?list=warlock) | [Thijs](https://www.hearthpwn.com/decks/654733-thijs-discardlock-blizzcon-2016-group-stage) | Build a board. Discard Silverware Golem with an Imp in play. |
| [Anyfin Paladin](https://pqlet.github.io/CWMeta/?list=paladin) | [ShtanUdachi](https://www.hearthpwn.com/decks/653853-shtanudachis-curator-murloc-paladin) | Trade your Murlocs and bring them back with Anyfin Can Happen. |

Other October ladder sources include [ShtanUdachi’s Curator Paladin](https://www.hearthpwn.com/decks/650784-shtanudachi-ladder-murloc-paladin) and [Face Hunter](https://www.hearthpwn.com/decks/647735-face-hunter). The [Group C image](https://games.sina.com.cn/o/z/hs/2016-10-24/fxwztrt0278111.shtml) shows one Ice Barrier and one Bloodmage Thalnos for Breath. The [alternate upload](https://www.hearthpwn.com/decks/654753-breath-2016-blizzcon-mage) shows two Barriers and omits Thalnos. CWMeta follows the tournament image.

Justicar appears in all four Control Warrior lists. Dragon Warrior relies on early attacks. The September and November Warrior lists use October card values.

## October 2016 tournament decks

Use **View deck** to see illustrations, costs and copy counts. Type a name to filter the cards. Select a card to enlarge it and read the keyword explanations. Use the arrows to browse. During a match, select your draw pile to see the cards left in it.

| Deck gallery | HearthPwn list | Players who brought the archetype |
| --- | --- | --- |
| [Midrange Shaman](https://pqlet.github.io/CWMeta/?list=shaman) | [Amnesiac](https://www.hearthpwn.com/decks/654766-amnesiacs-midrange-shaman-blizzcon-2016-group) | 16 |
| [Malygos Druid](https://pqlet.github.io/CWMeta/?list=druid) | [Thijs](https://www.hearthpwn.com/decks/654715-thijs-malygos-druid-blizzcon-2016-group-stage) | 13 |
| [Control Warrior](https://pqlet.github.io/CWMeta/?list=cthun) | [Pavel’s C’Thun Warrior](https://www.hearthpwn.com/decks/654838-pavels-cthun-warrior-blizzcon-2016-group-stage) | 11 |
| [Secret Hunter](https://pqlet.github.io/CWMeta/?list=hunter) | [Thijs](https://www.hearthpwn.com/decks/654731-thijs-midrange-secret-hunter-blizzcon-2016-group) | 10 |

The counts group similar decks among the 80 submissions from 16 players at the [2016 World Championship group stage](https://www.hearthpwn.com/news/1810-blizzcon-2016-group-stage-decklists-groups). Control Warrior includes the C’Thun and N’Zoth variants.

The deck viewer and the board use the same English card text from [HearthstoneJSON build 15181](https://api.hearthstonejson.com/v1/15181/enUS/cards.json), dated October 20, 2016. Select a card to see its archive ID. The game shows the original emphasis and leaves the rules area empty on cards with no printed text. Extra notes appear below the card.

The [hero attack rules](https://hearthstone.wiki.gg/wiki/Attack), [Battlecry damage](https://hearthstone.wiki.gg/wiki/Ravaging_Ghoul) and [Wolf summons](https://www.hearthpwn.com/cards/35215) follow the historical examples. The game uses independent rules and original illustrations. This project is unaffiliated with Blizzard Entertainment.

## October 2016 random cards

Open **Card pools** from the main menu. Pick a source and search by name, class, tribe or card ID. The eight lists contain 497 distinct cards in total. Some cards appear in several lists. The starting decks are unchanged.

| Source | Possible results | Count |
|---|---|---:|
| [Maelstrom Portal](https://pqlet.github.io/CWMeta/?pool=maelstrom) | 1-mana minion | 55 |
| [Silvermoon Portal](https://pqlet.github.io/CWMeta/?pool=silvermoon) | 2-mana minion | 74 |
| [Ironforge Portal](https://pqlet.github.io/CWMeta/?pool=ironforge) | 4-mana minion | 90 |
| [Firelands Portal](https://pqlet.github.io/CWMeta/?pool=firelands) | 5-mana minion | 61 |
| [Moonglade Portal](https://pqlet.github.io/CWMeta/?pool=moonglade) | 6-mana minion | 55 |
| [Golden Monkey](https://pqlet.github.io/CWMeta/?pool=monkey) | Legendary minion | 89 |
| [Raven Idol · Spells](https://pqlet.github.io/CWMeta/?pool=spells) | Druid spell | 27 |
| [Raven Idol · Minions](https://pqlet.github.io/CWMeta/?pool=minions) | Druid or neutral minion | 329 |

The reference is [HearthstoneJSON build 15181, October 2016](https://api.hearthstonejson.com/v1/15181/enUS/cards.collectible.json). The [Standard rotation](https://hearthstone.blizzard.com/en-gb/news/19995505/a-new-way-to-play-2-2-2016) includes Basic, Classic, Blackrock Mountain, The Grand Tournament, League of Explorers, Whispers of the Old Gods and One Night in Karazhan. Tokens and adventure-only cards are excluded.

- Portals give every eligible minion the same chance. The minion appears on the right and skips its Battlecry. A full board still allows the spell's other effect. Raven Idol can find Moonglade Portal. Other random effects can bring in Firelands and Silvermoon.
- Golden Monkey rolls independently for each remaining card in hand and deck. Duplicates are possible.
- Raven Idol offers three distinct choices. It can offer another Raven Idol. Each Druid minion has four times the weight of an individual neutral minion, using the [class bonus before 2019](https://hearthstone.blizzard.com/en-gb/news/23097372).

The table covers direct results. Random spells and other effects outside these eight pools use the cards implemented in CWMeta. This limits the possibilities for Yogg-Saron, Babbling Book, Swashburglar, Ivory Knight and Faceless Summoner. Some trigger timing is simplified.

## Run locally

Download [CWMeta.html](https://pqlet.github.io/CWMeta/?download) and open it in a browser. This file includes all art and game logic for offline play. The [web version](https://pqlet.github.io/CWMeta/) loads images as needed. If you open `docs/index.html` from a checkout, keep `docs/art/` alongside it. Source links, sending feedback and friend matches require an internet connection.

## Development

- [Private feedback backlog](feedback.md) covers reading reports, closing completed items and testing the form.
- `src/archive.js` lists the 16 decks. `src/records.js` stores historical metadata. `src/cards.js` expands each list and defines the differences in match play.
- `src/pool-cards.js` registers secondary cards and choices. `src/pool-rules.js` handles effects for generated cards.
- `src/engine.js` validates actions and resolves effects. `src/cpu.js` scores moves with saved settings for the [original 100 lists](../src/season-strategy.js) and [130 additions](../src/history-strategy.js). [Training and test results](bot.md) cover both groups. The bot cannot see opposing hands or future draws.
- `pnpm install` installs the development tools. Use Node.js 24 and a local Chrome installation for browser checks.
- `pnpm dev:rooms` starts the local Worker on 127.0.0.1:8794. In a second terminal, `pnpm test:friends` builds `work/rooms.html` and runs a complete two-browser match with a reconnect, rematch and concession.
- `node --test tests/rooms.test.mjs` checks private views, valid actions and the 256 player pairings. `server/build.mjs` assembles the server from the same rules as the offline game.
- `pnpm deploy:rooms` publishes the backend with Wrangler. For a fork, set your own Workers URL in `build.mjs` and your Pages address in `src/online.js` and `server/worker.mjs` before building. Keep credentials and the account ID out of the repository.
- `node compress-art.cjs` regenerates the [compact artwork](art-direction/production/README.md#compact-artwork) with Sharp. Run this only when the original images change.
- `node build.mjs` builds the web page, copies compact WebP sheets into `docs/art/` and writes the portable game to `CWMeta.html` and `docs/CWMeta.html`. GitHub Pages serves the `docs` directory on `main`.
- `node tests/performance.cjs docs/index.html msedge 1.25` measures startup, idle work, hover, aiming and a bot turn on a crowded board. Use `chrome` for Chrome and append `--software` to test without GPU acceleration. Compare the same browser and scale, with other workloads stopped.
- [Card behavior report](card-checks.md) explains the original 626-entry comparison. The [current tests](../tests/card-effects.test.mjs) cover 665 entries.
- `node --test tests/*.test.mjs` checks the decks, rules, armor upgrade, secrets, fatigue and all matchups.
- `node --test tests/pools.test.mjs` checks IDs, base stats and every random result against archived list fingerprints. `node tests/pools.cjs` checks all eight lists and plays a Raven Idol sequence on desktop and phone.
- `node tests/matches.mjs 64` runs 64 seeded games for each of the 256 pairings on Node.js 24.
- [Bot training and testing](bot.md#reproducing-the-comparison) covers self-play, matched games, missed wins and offline performance. Some browser tests use a fixed opponent to reproduce exact board positions. Full matches in `tests/browser.cjs` use the current bot.
- The optional browser checks use Playwright and local Chrome. Run `node tests/gallery.cjs` for the gallery, `node tests/gestures.cjs` for mouse and touch controls and `node tests/browser.cjs` for four complete games offline. Set `CW_WARRIORS=1` for three complete Warrior matches.
- `node tests/warriors.cjs` plays the Acolyte, Golden Monkey and C’Thun sequences from seeded starting hands on desktop and phone.
- `node tests/roster.cjs` starts all 16 decks, checks that the menu stays in place and uses all eight hero powers. `node tests/roster-rooms.cjs` checks six private matchups on the local server, including Yogg Maly against Thijs’s Druid.
- `node tests/power.cjs` checks a long press, sliding off to cancel, one use per release, and aiming with Fireblast and Lesser Heal on mouse and touch screens.
- `node tests/upgrade.cjs` opens the Justicar Trueheart link, verifies the remaining deck and plays the 10-mana armor turn in Chrome.
- `node tests/silvername.cjs` checks simultaneous Sylvanas Deathrattles, the Combo glow, a second Justicar from Golden Monkey, King Mukla, full-board Portals, friendly spells and Fandral in desktop and mobile Chrome. Each test supplies the initial position in an isolated tab and plays through the regular controls.
- `node tests/position.cjs` checks a hero attack past two Hyenas, insertion previews, targeted Battlecries and centered rows of up to seven minions on desktop and phone.
- `node tests/choices.cjs` checks all seven Druid choices, cancellation, both Wrath effects, Discover and Tracking on desktop and phone.
- `node tests/card-display.cjs` checks both counters, hand scroll, generated cards and notification placement across desktop and phone layouts.
- `node tests/casts.cjs` checks immediate card selection, bot timing, spell sequences, hidden Secrets and both seats in simulated friend matches.
- `node tests/combat.cjs` checks hero drag, Taunt, retaliation, lethal Battlecry damage, Spider portraits, Shapeshift, Discover and the battle history on mouse and touch.
- `node tests/history.cjs` checks Ragnaros against a minion, an armored hero and Divine Shield. It verifies the target on the board and in History after the turn changes.
- `node tests/opponent.cjs` checks hidden hand counts, deck totals and hero power use on nine screen sizes.
- [Illustrations and prompts](../assets/ART.md) document the art sheets.
