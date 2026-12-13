# CWMeta

[Play against the computer](https://pqlet.github.io/CWMeta/) · [Open the deck gallery](https://pqlet.github.io/CWMeta/?list=warrior) · [Download CWMeta.html](https://pqlet.github.io/CWMeta/?download)

CWMeta is a single-player tactics game played across three lanes. The deck gallery, your hand and the computer's hand all use the same four October 2016 lists. Each deck has 30 cards. Across the four decks there are 66 distinct cards.

## First battle

1. Choose **Control Warrior**. Pick a rival or keep **Random**. Press **Battle**.
2. Select the cards you want to exchange. Press **Swap** or **Keep all**.
3. Drag a glowing card to a lane or a highlighted target. Each lane holds two allies. A click chooses a lane automatically.
4. Drag a ready ally to attack. Clear its lane to reach the rival hero. Taunt protects allies in that lane. Gear strikes automatically in its lane at the end of the turn.
5. Spend 2 mana on **Armor Up!** for 2 armor. Play [Justicar Trueheart](https://pqlet.github.io/CWMeta/?list=warrior&card=AT_132) for 6 mana to refresh the power and upgrade it to **Tank Up!** for the rest of the match. Each use now grants 4 armor.

Bring the other hero to zero health to win. Armor absorbs damage first. Drawing from an empty deck deals 1 damage, then 2, then 3 and so on.

## October 2016 decks

Use **View deck** to see illustrations, costs and copy counts. Type a name to filter the cards. Select a card to enlarge it. Use the arrows to browse. During a match, select your draw pile to see the cards left in it.

| Deck gallery | HearthPwn list | Players who brought the archetype |
| --- | --- | --- |
| [Midrange Shaman](https://pqlet.github.io/CWMeta/?list=shaman) | [Amnesiac](https://www.hearthpwn.com/decks/654766-amnesiacs-midrange-shaman-blizzcon-2016-group) | 16 |
| [Malygos Druid](https://pqlet.github.io/CWMeta/?list=druid) | [Thijs](https://www.hearthpwn.com/decks/654715-thijs-malygos-druid-blizzcon-2016-group-stage) | 13 |
| [Control Warrior](https://pqlet.github.io/CWMeta/?list=warrior) | [Ranked Fatigue Warrior](https://www.hearthpwn.com/decks/654724-fatigue) | 11 |
| [Secret Hunter](https://pqlet.github.io/CWMeta/?list=hunter) | [Thijs](https://www.hearthpwn.com/decks/654731-thijs-midrange-secret-hunter-blizzcon-2016-group) | 10 |

The counts group similar decks among the 80 submissions from 16 players at the [2016 World Championship group stage](https://www.hearthpwn.com/news/1810-blizzcon-2016-group-stage-decklists-groups). Control Warrior includes the C’Thun and N’Zoth variants. The playable Warrior is a separate ranked fatigue list that includes one Justicar Trueheart.

**Oct 2016** shows historical effect summaries and numerical values from [HearthstoneJSON build 15181](https://api.hearthstonejson.com/v1/15181/enUS/cards.collectible.json). The enlarged view includes the archive ID. The [full archive](https://api.hearthstonejson.com/v1/15181/enUS/cards.json) includes the pieces summoned during play.

**CWMeta** shows how cards work on this board. Lanes change combat and equipment targeting. Some choices resolve automatically. For example, Tracking keeps the cheapest of three cards. Random portal draws use the minions in these four lists. The game uses independent rules, original illustrations and its own effect summaries. This project is unaffiliated with Blizzard Entertainment.

## Run locally

Open `CWMeta.html` or `docs/index.html` in a browser. All art and game logic are in the file. The game works offline. Source links require an internet connection.

## Development

- `src/archive.js` lists the four decks. `src/records.js` stores historical metadata. `src/cards.js` expands each list and defines the differences in match play.
- `src/engine.js` validates actions and resolves effects. `src/cpu.js` chooses moves without seeing the opponent's hidden cards.
- `node build.mjs` packs both standalone files. GitHub Pages serves the `docs` directory on `main`.
- `node --test tests/*.test.mjs` checks the decks, rules, armor upgrade, secrets, fatigue and all matchups.
- `node tests/matches.mjs 64` runs 64 seeded games for each of the 16 pairings on Node.js 24.
- The optional browser checks use Playwright and local Chrome. Run `node tests/gallery.cjs` for the gallery, `node tests/gestures.cjs` for mouse and touch controls and `node tests/browser.cjs` for four complete games offline.
- `node tests/upgrade.cjs` opens the Justicar Trueheart link, verifies the remaining deck and plays the 10-mana armor turn in Chrome.
- [Illustrations and prompts](assets/ART.md) document the art sheets.
