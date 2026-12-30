# Computer opponent

[Play](https://pqlet.github.io/CWMeta/) · [Super meta](https://pqlet.github.io/CWMeta/meta.html) · [Matchup method](league.md) · [Compare 130 decks](https://pqlet.github.io/CWMeta/bots.html) · [Mill decks](https://pqlet.github.io/CWMeta/bots.html?q=mill) · [Final games](../training/release-results.json) · [Decision code](../src/cpu.js)

## The 130 additional decks

These lists had used the nearest available profile in [fc42368a](https://github.com/Pqlet/CWMeta/tree/fc42368a5125c2ef103c5f03fe2f9e9f91a8d3ed). We trained one set of eight scoring weights for each new list. The [first 100 sets](../src/season-strategy.js) stayed fixed. The game loads the [new table](../src/history-strategy.js) once, alongside the first one. Search depth and time limits stay the same.

| Policy on the evaluated side | Wins | Losses | Draws | Score | Change |
|---|---:|---:|---:|---:|---:|
| Previous settings | 2663 | 2671 | 6 | 49.93% | — |
| Trained candidate for every deck | 2768 | 2571 | 1 | 51.84% | +1.92 pp |
| Selected settings in the game | 2753 | 2580 | 7 | 51.62% | +1.69 pp |

The opponent always used the previous settings. Each row covers 5,340 evaluated seats on fresh deals, after all release decisions were locked. A win scores one point and a draw scores half. Change is in percentage points relative to the first row. The trained candidates gained points on 75 decks, tied on 16 and lost ground on 39. The selected settings gained on 60, tied on 44 and lost ground on 26.

The approximate 95% interval for the score change is 0.93 to 2.91 percentage points for all candidates and 0.77 to 2.62 for the selected settings. The estimate groups seats sharing a control game by opening deal. It describes uncertainty across these deals against this opponent. The 40–50 games per deck give a rough indication of individual performance.

### Method

| Stage | Games simulated | Preview limit | Purpose |
|---|---:|---:|---|
| [Training](../training/train-history.mjs) | 22,080 | 48 | Play 20 self-play rounds with opposite changes to scoring weights. |
| [Selection](../training/compare-history.mjs) | 13,510 | 80 | Compare two checkpoints and the previous settings. |
| [First comparison](../training/history-results.json) | 8,170 | 240 | Check the first 98 changes. |
| [Mill follow-up](../training/mill-results.json) | 1,872 | 240 | Recheck the five Mill decks on separate deals. |
| [Final comparison](../training/compare-release.mjs) | 8,170 | 240 | Play 2,830 control games and 5,340 challenger games on fresh opening deals. |

Each list trains on 160 paired openings, evenly split between going first and second. An update combines feedback from that deck (22%), similar decks (40%) and the whole roster (38%). Mill has its own group. All opponents come from the same historical period. In periods with an older roster, the opposing deck stays fixed during each training pair.

The checkpoints average rounds 5–10 and 15–20. We compare their score changes on validation deals, weighting the list itself at 50%, similar decks at 30% and all new lists at 20%. The stronger checkpoint advances to the test for each list. The initial selection accepted it only if the weighted change is positive and the list itself did at least as well on validation. The final release uses 44 early checkpoints, 52 late ones and 34 previous settings. The first comparison scored 49.89% for the previous settings, 51.69% for all trained candidates and 51.26% for the original selection of 98 updates. The Mill follow-up below changed four choices. The final test used new seeds throughout and had no bearing on the choices.

Each new deck faces every list of the same period, including itself, once from each starting position. All five stages use separate initial seeds. Each comparison holds the decks, starting player, shuffle and opposing policy fixed. A control game can evaluate both seats. Each challenger game replaces one seat. The in-game row uses the challenger outcome for an accepted update and the unchanged control outcome otherwise. The game itself still draws a random hero first.

The game uses the same planner as before. In a local, offline Chrome check, the median round trip to a warmed worker was 1.8 ms before and 1.7 ms after. The 95th percentiles were 10.9 and 10.9 ms. This check uses 520 identical positions per build. Device speed and browser load matter.

### Mill follow-up

The two Mill Warriors moved in opposite directions in the first comparison. We checked all five Mill lists again after the first comparison. Each trained candidate played four more sets of fresh deals against every same-period opponent. Its previous version played those same deals. These 936 deals are separate from the final scores above. Both Warriors improved on these extra deals. All three Rogues lost ground. We chose the better-scoring version of each Mill list here and kept the other 125 decisions fixed. The original choice changed for Dog and the three Rogues.

| Deck | Games per version | Previous | Trained | Change |
|---|---:|---:|---:|---:|
| [Mill Rogue · Kripp](https://pqlet.github.io/CWMeta/?list=brm2083) | 168 | 45.24% | 37.20% | -8.04 pp |
| [Mill Rogue · Ryzen](https://pqlet.github.io/CWMeta/?list=loe2903) | 168 | 42.26% | 36.31% | -5.95 pp |
| [Mill Warrior · Dog](https://pqlet.github.io/CWMeta/?list=kft19796) | 200 | 39.00% | 45.00% | +6.00 pp |
| [Mill Warrior · Cerwindhunt](https://pqlet.github.io/CWMeta/?list=kft20552) | 200 | 42.00% | 45.00% | +3.00 pp |
| [Mill Rogue · Senfglas](https://pqlet.github.io/CWMeta/?list=kft19030) | 200 | 29.25% | 24.00% | -5.25 pp |

[Extra games](../training/mill-results.json) · [Test code](../training/compare-mill.mjs). Run `node training/compare-mill.mjs` after the main comparison to repeat it.

### Reproduce the 130-deck comparison

Use Node.js 24. Results stay in the local work directory until explicitly copied into the game. The first two commands accept `--resume`. Set `CWM_WORKERS` to limit parallel work.

```sh
node training/train-history.mjs
node training/compare-history.mjs
node training/compare-mill.mjs
node training/compare-release.mjs
node --test tests/history-schedule.test.mjs tests/history-training.test.mjs tests/history-mill.test.mjs
node tools/history-bot-report.mjs
node build.mjs
node tests/bot-report.cjs
node tests/season-bot-browser.mjs --history CWMeta.html previous.html
```

For the last command, save the previous release as `previous.html`. The browser checks require Chrome and Playwright. Compare `work/history-play/release.js` with `src/history-strategy.js`. The first, Mill and final match files are `results.json`, `mill-results.json` and `release-results.json` in the same work directory. Their saved counterparts in `training/` are `history-results.json`, `mill-results.json` and `release-results.json`. Results use `0` or `1` for the winning seat and `D` for a draw. Validation and test records start with the control, followed by each challenger on the left and, when both lists are new, on the right.

## Earlier experiment on the original 100 decks

[Play](https://pqlet.github.io/CWMeta/) · [All 100 deck results](bot-results.md) · [Decision code](../src/cpu.js) · [Saved weights](../src/season-strategy.js) · [Match data](../training/season-results.json)

**53.68% wins** against the [previous release](https://github.com/Pqlet/CWMeta/tree/513031ec36bf60c8b181200af44107405149ae55). The final comparison used 4,000 new games across five dates. Each date had 20 decks and each deck faced every list, including itself.

| Date | Wins | Losses | Draws | Score |
|---|---:|---:|---:|---:|
| [September 2015](bot-results.md#september-2015) | 436 | 364 | 0 | 54.50% |
| [October 2016](bot-results.md#october-2016) | 426 | 374 | 0 | 53.25% |
| [February 2017](bot-results.md#february-2017) | 446 | 354 | 0 | 55.75% |
| [May 2017](bot-results.md#may-2017) | 431 | 369 | 0 | 53.88% |
| [September 2017](bot-results.md#september-2017) | 408 | 392 | 0 | 51.00% |
| **Total** | **2147** | **1853** | **0** | **53.68%** |

A draw counts as half a point. Both bots played the same opening from opposite seats. The decks, starting player and initial shuffle stayed fixed. The new bot won both games in 341 pairs. The previous bot won both in 194.

The new bot scored higher with 75 decks, tied with 10 and scored lower with 15. Each bot played only 40 games per deck. The opponent’s settings change when the bots swap seats, so even a deck with unchanged settings can have a different result. These results measure play against one computer opponent. Human opponents can play differently.

### How it plays

The bot checks for a win this turn, previews legal moves and compares the positions that follow. It considers visible threats, available attacks, armor, fatigue and its own cards. It replans after a draw or Discover choice. Its opponent’s hand and future draws stay hidden. It can estimate possible Secrets from the starting list.

Each deck has eight scoring weights. They control how much the bot values hero damage, opposing minions, its own health, cards in hand, finishing damage, its own board, weapons and pressure against Warrior. All training runs locally in Node.js. The game loads the selected numbers once and keeps its existing search budget.

### How the settings were chosen

| Stage | Games | Method |
|---|---:|---|
| [Training](../training/train-seasons.mjs) | 16,000 | Try opposite changes to the weights and trade seats on the same opening. Use the results to update each deck for 20 rounds. |
| [Selection](../training/compare-seasons.mjs) | 8,000 | Compare two candidates against the previous bot on the same 2,000 pairs. Pick settings by deck. |
| Final test | 4,000 | Lock the settings and play 2,000 new pairs at the normal search limit. |

Each update uses results from that deck, related decks and the full roster. The two candidates average rounds 5–10 and 15–20. Before selection, [tactical checks](../tests/bot-positions.mjs) reduce a deck’s update if a known play breaks. For example, a control deck should save Doomcaller to bring C’Thun back.

For selection, half the score comes from the change in results for the deck itself. Related decks supply 30% and the full roster supplies 20%. If neither candidate improves this score, the deck keeps the earlier settings. The early candidate was selected for 47 decks and the late candidate for 45. Eight decks kept their previous weights.

The three stages use separate sets of shuffles. The search budgets are 48, 80 and 240 previews respectively. Match tests disable the time limit for repeatability. In the browser, the background worker targets 25 ms per move. The fallback targets 8 ms and 80 previews. On a slow start, the bot now checks an untargeted hero power even if comparing the first few moves used up the time. This browser-only safeguard has no effect on untimed games.

In one offline Chrome run on this machine, the median time per move was 1.6 ms for both versions. The 95th percentile was 15.1 ms for the new bot and 14.5 ms for the previous one. This measures a round trip to a warmed worker on 400 identical positions per bot. It excludes animations. Other devices can take a different line.

### Reproducing the comparison

Use Node.js 24 from the repository root.

```sh
node training/train-seasons.mjs
node training/compare-seasons.mjs
node --test tests/season-training.test.mjs tests/bot.test.mjs
```

The first command saves every round in `work/season-play/`. Use `--resume` after an interrupted run. Set `CWM_WORKERS` to change the default of six workers. The second command writes `selected.js` and `results.json` in the same directory. Compare them with [the selected policy](../src/season-strategy.js) and [the saved results](../training/season-results.json). The training commands leave the live game untouched.

The saved results use one character per game in schedule order. `0` and `1` identify the winning seat and `D` means a draw. The tests rebuild the weights from these results and check the final score on separate deals.

Run `node tools/season-bot-report.mjs` to regenerate the deck table. With Playwright and Chrome installed, run `node build.mjs`, `node tests/bot-browser.cjs` and `node tests/season-bot-browser.mjs` to check the offline game. The last test samples four positions per deck and accepts two file paths to compare builds.

The [original seven-deck study](https://github.com/Pqlet/CWMeta/blob/513031ec36bf60c8b181200af44107405149ae55/guide/bot.md) used different opponents and rules. Its results are separate.
