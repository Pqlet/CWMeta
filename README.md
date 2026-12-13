# CWMeta

A single-player card game about surviving one more turn. Pick a deck, swap any opening cards, and face a computer opponent.

**[Play in your browser](https://pqlet.github.io/CWMeta/)** · [Download the offline game](https://pqlet.github.io/CWMeta/index.html?download)

## The four decks

| Deck | How to win | Picks |
| --- | --- | --- |
| Midrange Shaman | Build a line of spirits, then empower the whole row. | 16 |
| Combo Druid | Grow mana early. Save cheap spells for a big finish. | 13 |
| Control Warrior | Stockpile armor, clear the field and win on fatigue. | 11 |
| Secret Hunter | Hide traps, call beasts and keep up the pressure. | 10 |

These counts come from the 80 decks submitted by 16 players for the [October 2016 World Championship group stage on HearthPwn](https://www.hearthpwn.com/news/1810-blizzcon-2016-group-stage-decklists-groups). They count players who brought each strategy. We grouped C’Thun and N’Zoth control variants with Control Warrior, Malygos variants with Combo Druid, and aggressive and midrange Secret Hunters together.

The Warrior takes inspiration from the [October fatigue list](https://www.hearthpwn.com/decks/654724-fatigue). Its permanent power upgrade is a nod to Justicar Trueheart. The fantasy world, art, card designs and rules implementation are original. This project is independent of Blizzard Entertainment.

## Run locally

Open `docs/index.html` in a browser. All art and game logic are inside the file. No account, server or installation is required.

To rebuild from source, run `node build.mjs` with Node.js 22 or newer. Run `node --test tests/*.test.mjs` to test the rules. GitHub Pages serves the `docs` directory of the main branch.
