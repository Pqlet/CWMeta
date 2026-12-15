# Computer opponent

[Play CWMeta](https://pqlet.github.io/CWMeta/) · [Results and training data](../training/results.json) · [Decision code](../src/cpu.js) · [Saved weights](../src/strategy.js)

The trained bot won **3,390 of 6,272 games (54.05%)** against the [previous release](https://github.com/Pqlet/CWMeta/blob/c7680783dc8355f7e53160d21655913ab19c4565/src/cpu.js). It lost 2,881 and drew once. Both bots used the same rules and had the same information. These results measure play against the previous bot. Human opponents may play differently.

## Results by deck

These are historical results from the [seven-deck build](https://github.com/Pqlet/CWMeta/tree/ea19f3e14df60bc064feff43392f5d8305ce568f). The current game keeps the six retained decks’ learned weights. Yogg Maly uses the Malygos Druid weights. The other nine additions use hand-tuned profiles. None of these ten decks was tested in this historical comparison. Use the linked build to reproduce the original totals.

Each bot played each deck 896 times against the same seven opposing lists. Both win totals use the same starting seats and shuffles. The last column shows how often the trained bot won when both sides played that deck.

| Deck | Trained wins | Previous wins | Difference | Same deck |
| --- | ---: | ---: | ---: | ---: |
| Fatigue Warrior (retired) | 316 | 268 | +48 | 70/128 (54.7%) |
| [ShtanUdachi](https://pqlet.github.io/CWMeta/?list=shtan) | 240 | 194 | +46 | 62/128 (48.4%) |
| [Soggoth Warrior](https://pqlet.github.io/CWMeta/?list=soggoth) | 532 | 469 | +63 | 75/128 (58.6%) |
| [C’Thun Warrior](https://pqlet.github.io/CWMeta/?list=cthun) | 600 | 586 | +14 | 59/128 (46.1%) |
| [Midrange Shaman](https://pqlet.github.io/CWMeta/?list=shaman) | 670 | 556 | +114 | 82/128 (64.1%) |
| [Malygos Druid](https://pqlet.github.io/CWMeta/?list=druid) | 396 | 282 | +114 | 77/128 (60.2%) |
| [Secret Hunter](https://pqlet.github.io/CWMeta/?list=hunter) | 636 | 526 | +110 | 85/128 (66.4%) |

Shaman and Druid gained the most wins across the field. In the 896 same-deck games, the trained bot won **510 (56.9%)**. It lost more than it won in two of those matchups, ShtanUdachi and C’Thun Warrior.

## All 49 matchups

Each cell gives the trained bot’s **wins out of 128 games**. The only draw was Fatigue Warrior against Soggoth Warrior.

| Trained vs. previous | Fatigue | ShtanUdachi | Soggoth | C’Thun | Shaman | Druid | Hunter |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fatigue Warrior | 70 | 92 | 34 | 6 | 33 | 61 | 20 |
| ShtanUdachi | 40 | 62 | 25 | 3 | 14 | 77 | 19 |
| Soggoth Warrior | 94 | 112 | 75 | 31 | 80 | 100 | 40 |
| C’Thun Warrior | 120 | 124 | 101 | 59 | 55 | 88 | 53 |
| Midrange Shaman | 112 | 120 | 64 | 81 | 82 | 113 | 98 |
| Malygos Druid | 74 | 76 | 35 | 49 | 30 | 77 | 55 |
| Secret Hunter | 118 | 116 | 92 | 81 | 46 | 98 | 85 |

## How the bot plays

1. **Look for a win this turn.** Two Bashes can finish a hero at 6 health before the bot spends mana on an armor upgrade.
   Against Taunt, the bot checks whether a small attacker can clear the way. For example, after Hex it can send a 1/1 into the Frog and save a 5/5 for the opposing hero.
2. **Plan several moves.** Keep up to four promising lines. Check what happens at the end of the turn. Replan after every action.
   The bot checks Hex or Polymorph followed by an area spell before narrowing the choices. That lets the same spell clear the transformed minion and its neighbors.
3. **Check survival.** Count visible threats, equipment and hero powers. Include armor, Taunt, shields and frozen characters.
4. **Preserve combos.** Save Moonfire for Malygos or pair Coldlight Oracle with Brann in fatigue.
5. **Account for uncertainty.** Use public clues to weigh possible Secrets. Try several outcomes for random effects.
6. **Score moves with learned weights.** Each deck has eight numbers for hero damage, pressure against Warriors, finishing damage, survival, hand size, friendly board, enemy board and equipment.

In one [replay](../tests/bot-browser.cjs), Shaman had two mana, two Lightning Bolts and a Wrath of Air Totem. The previous bot cast both spells at a Warrior with 28 health. The trained bot used Totemic Call and saved both spells.

The search covers up to ten actions per line and can miss stronger plays. The bot cannot see the opposing hand, Secret identities, future draws or the actual random seed. Solo play works offline. The game loads about 1 KB of saved weights. Training runs separately and uses no player data.

## Training and evaluation

| Stage | Games | Method |
| --- | ---: | --- |
| [Self-play](../training/train.mjs) | 15,680 | 20 rounds of 784 games. Two versions try opposite changes to the weights and swap seats on the same opening. Only changes in outcomes contribute to the update. |
| [Selection](../training/select.mjs) | 4,704 | Compare round 8, round 20 and the average of rounds 11–20 against the previous release. Each candidate plays the same 1,568 games. Pick the best score per deck, counting a draw as half a win. |
| [Final test](../tests/duel.mjs) | 6,272 | Lock all seven sets of weights. Use 64 fresh shuffles per ordered deck pairing and swap the bots for the second game. |

Round 8 supplied Fatigue Warrior, Shaman, Druid and Hunter. Round 20 supplied Soggoth and C’Thun. ShtanUdachi used the average.

Of 3,136 paired openings, the trained bot won both games in 535 pairs. The previous bot won both in 281. They split 2,319 pairs. One pair included a draw. Replaying a pair keeps the starting player and shuffled decks fixed.

## Timing

A background worker starts during the existing 230 ms or 1,050 ms pause. The search targets 25 ms per move. If the worker is unavailable or late, a smaller search runs locally. Both paths check a few moves even when browser startup takes the whole time budget.

| Offline Chrome test | Decisions | Median | 95th percentile | Slowest |
| --- | ---: | ---: | ---: | ---: |
| Six positions per matchup | 588 | 0.7 ms | 4.1 ms | 8.0 ms |
| Most legal moves per matchup | 98 | 3.1 ms | 7.5 ms | 13.5 ms |
| Full boards and ten cards in hand | 98 | 17.2 ms | 20.4 ms | 25.1 ms |

These times include sending the position to the worker and receiving its reply after warm-up on one desktop. Slower devices may explore fewer moves.

## Reproducing the comparison

Run from the repository root with Node.js 24. The match runner uses the in-game limits on actions and previews. It disables the wall clock so that processor speed does not affect the results.

```sh
node tests/duel.mjs 64 20000
node --test tests/*.test.mjs
```

To repeat training, run the two commands below in order. The scripts write checkpoints, validation scores and `selected.js` to `work/self-play/`. Compare `selected.js` with `src/strategy.js` to check the published weights. The scripts leave the playable version unchanged.

```sh
node training/train.mjs
node training/select.mjs
```

For offline timing, install the [browser tools](reference.md#development) and run the Chrome test. It also checks the Shaman replay and a two-spell win with and without a background worker.

```sh
node build.mjs
node tests/bot-browser.cjs --bench
```

The [earlier comparison](https://github.com/Pqlet/CWMeta/blob/c7680783dc8355f7e53160d21655913ab19c4565/guide/bot.md) tested the planner against the original single-move bot. Reproduce it with `node tests/duel.mjs 64 100 --legacy`. The [tactical tests](../tests/bot.test.mjs) keep 41 positions where that original bot missed a win.
