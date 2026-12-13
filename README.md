# CWMeta

A single-player card game about surviving one more turn. Pick a deck, swap any opening cards, and face a computer opponent.

**[Play in your browser](https://pqlet.github.io/CWMeta/)** · [Download the offline game](https://pqlet.github.io/CWMeta/index.html?download)

## First battle

1. Control Warrior is selected when you open the game. Choose an opponent or leave it on Random.
2. Press **Battle**. Select any cards you want to replace. Press **Keep all** or **Swap**.
3. Drag a glowing card onto the field or a highlighted target. Drag a ready ally to attack. Taunt blocks attacks on other targets.
4. Spend 2 mana on **Armor Up!** to gain 2 armor. Play **Sun Citadel** to get **Tank Up!** for the rest of the match. Each use gives 4 armor. The upgrade also makes the power available again that turn.

The blue number shows mana cost. Gold shows attack. Red shows health. Reach zero health and you lose. When your deck is empty, each new draw hurts more. Armor absorbs this damage too.

## The four decks

Choose [2016 decks](https://pqlet.github.io/CWMeta/?list=warrior) to see historical card counts, class heroes and powers. Each reference links to its source. The played decks use CWMeta rules and art. Familiar names such as Shield Block, Brawl, Execute and Swipe identify matching effects.

| Deck | How to win | Picks |
| --- | --- | --- |
| Midrange Shaman | Build a line of spirits, then empower the whole row. | 16 |
| Combo Druid | Grow mana early. Save cheap spells for a big finish. | 13 |
| Control Warrior | Stockpile armor, clear the field and win on fatigue. | 11 |
| Secret Hunter | Play secrets, call beasts and keep up the pressure. | 10 |

These counts come from the 80 decks submitted by 16 players for the [October 2016 World Championship group stage on HearthPwn](https://www.hearthpwn.com/news/1810-blizzcon-2016-group-stage-decklists-groups). They count players who brought each strategy. We grouped C’Thun and N’Zoth control variants with Control Warrior, Malygos variants with Combo Druid, and aggressive and midrange Secret Hunters together.

The Warrior takes inspiration from the [October fatigue list](https://www.hearthpwn.com/decks/654724-fatigue). Its permanent power upgrade is a nod to Justicar Trueheart. The fantasy world, art, card designs and rules implementation are original. This project is independent of Blizzard Entertainment.

## Run locally

Open `docs/index.html` in a browser. All art and game logic are inside the file. No account, server or installation is required.

To rebuild from source, run `node build.mjs` with Node.js 22 or newer. Run `node --test tests/*.test.mjs` to test the rules. GitHub Pages serves the `docs` directory of the main branch.

## Development

- `src/engine.js` validates every action and resolves all effects. `src/cpu.js` chooses moves without seeing hidden cards.
- `node tests/matches.mjs 64` runs 64 seeded games for each of the 16 pairings on Node.js 24.
- `node tests/browser.cjs` plays four full games in offline Chrome. This optional check needs the Playwright package and a local install of Chrome.
- `node tests/gestures.cjs` checks drag targeting, cancellations and badge placement in desktop and touch layouts.
- [Art assets and prompts](assets/ART.md) describe the six sheets included in the standalone file.
