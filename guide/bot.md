# Computer opponent

[Play CWMeta](https://pqlet.github.io/CWMeta/) · [Match rules](reference.md) · [Decision code](../src/cpu.js)

The new bot won **4,275 of 6,272 games (68.2%)** against the [previous version](https://github.com/Pqlet/CWMeta/blob/bbf8635c8e4f6f52373353b089796f22fd02bfe5/src/cpu.js). It lost 1,997 games and drew none. In the 896 games where both sides used the same deck, it won **652 (72.8%)**.

## Results by deck

Each row shows the new bot playing 896 games, 128 against each opposing deck. The last column isolates decisions with the same deck on both sides.

| New bot’s deck | Wins | Losses | Win rate | Same deck |
| --- | ---: | ---: | ---: | ---: |
| [Fatigue Warrior](https://pqlet.github.io/CWMeta/?list=warrior) | 468 | 428 | 52.2% | 112/128 (87.5%) |
| [ShtanUdachi](https://pqlet.github.io/CWMeta/?list=shtan) | 445 | 451 | 49.7% | 96/128 (75.0%) |
| [Soggoth Warrior](https://pqlet.github.io/CWMeta/?list=soggoth) | 683 | 213 | 76.2% | 96/128 (75.0%) |
| [C’Thun Warrior](https://pqlet.github.io/CWMeta/?list=cthun) | 723 | 173 | 80.7% | 99/128 (77.3%) |
| [Midrange Shaman](https://pqlet.github.io/CWMeta/?list=shaman) | 699 | 197 | 78.0% | 92/128 (71.9%) |
| [Malygos Druid](https://pqlet.github.io/CWMeta/?list=druid) | 545 | 351 | 60.8% | 76/128 (59.4%) |
| [Secret Hunter](https://pqlet.github.io/CWMeta/?list=hunter) | 712 | 184 | 79.5% | 81/128 (63.3%) |

ShtanUdachi’s Warrior won 75% of its mirror matches but only 49.7% across the field. Its hardest matchup was C’Thun Warrior, with 24 wins in 128 games.

## All 49 matchups

Each cell gives **wins out of 128** for the new bot. Rows show its deck. Columns show the old bot’s deck.

| New vs. old | Fatigue | ShtanUdachi | Soggoth | C’Thun | Shaman | Druid | Hunter |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fatigue Warrior | 112 | 108 | 50 | 20 | 49 | 86 | 43 |
| ShtanUdachi | 94 | 96 | 46 | 24 | 47 | 85 | 53 |
| Soggoth Warrior | 118 | 117 | 96 | 58 | 101 | 117 | 76 |
| C’Thun Warrior | 125 | 122 | 114 | 99 | 77 | 106 | 80 |
| Midrange Shaman | 100 | 105 | 86 | 101 | 92 | 111 | 104 |
| Malygos Druid | 108 | 89 | 96 | 69 | 46 | 76 | 61 |
| Secret Hunter | 121 | 113 | 119 | 112 | 66 | 100 | 81 |

## How the bot plays

1. **Check for lethal.** Look for a sequence that wins this turn before scoring other plays. Two Bashes against a hero at 6 health take priority over an armor upgrade.
2. **Plan the turn.** Keep up to four promising sequences at each step. Compare the results of ending the turn after each sequence, including end-of-turn triggers. Replan after every action.
3. **Check survival.** Estimate next-turn damage from the visible board, hero power and equipment. Account for armor, Taunt, shields and frozen characters.
4. **Preserve combos.** Value cards according to the deck and matchup. Examples include keeping Moonfire for Malygos, waiting for C’Thun to reach 10 Attack and pairing Coldlight Oracle with Brann in fatigue.
5. **Account for uncertainty.** Weigh possible Secrets using the deck list, public reveals and attacks that already tested for Freezing Trap. Sample several outcomes for random effects and continue from a representative board.

The search covers up to ten actions per sequence and uses a limited number of previews. It can miss a stronger line, especially after random effects. It cannot see the opposing hand, Secret identities, future draws or the actual random seed. It runs locally and makes no model or server calls.

## Timing

In offline Chrome, a background Web Worker starts planning during the existing 230 ms or 1,050 ms pause. The search targets 25 ms per move. If workers are unavailable or the reply is late, the browser runs a smaller search. The timing target is checked between simulations.

| Local Chrome test | Decisions | Median | 95th percentile | Slowest |
| --- | ---: | ---: | ---: | ---: |
| Six positions per matchup | 588 | 0.7 ms | 4.0 ms | 7.8 ms |
| Most legal moves per matchup | 98 | 3.0 ms | 7.4 ms | 13.2 ms |
| Synthetic full boards and ten cards in hand | 98 | 17.2 ms | 21.4 ms | 24.9 ms |

Times include sending the position to the worker and receiving its reply after warm-up. These measurements come from one desktop computer. Slower devices may explore fewer moves.

## Reproducing the comparison

The [match runner](../tests/duel.mjs) uses 64 shuffles per ordered deck pairing, separate from the shuffles used during development. For each shuffle, the two bots swap seats and replay the same opening. This keeps the decks, starting player and shuffle fixed. The game rules and mulligan policy are the same for both bots.

Of the 3,136 paired openings, the new bot won both games in 1,264 pairs and the old bot won both in 125 pairs. Each bot won once in the remaining 1,747 pairs. The results describe these automated games only. Human win rates may differ.

Run from the repository root with Node.js 24. The match runner uses the same search limits on actions and previews as the game, with the wall clock disabled for repeatability.

```sh
node tests/duel.mjs 64 100
node --test tests/bot.test.mjs
```

The [regression tests](../tests/bot.test.mjs) also rebuild 41 turns in which the old bot missed a win. The new bot won all 41 on that same turn. These earlier examples are separate from the head-to-head results.

For the timing test, install the browser dependencies described in the [development guide](reference.md#development) and run the standalone build in Chrome.

```sh
node build.mjs
node tests/bot-browser.cjs --bench
```
