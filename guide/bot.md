# Computer opponent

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

## How it plays

The bot checks for a win this turn, previews legal moves and compares the positions that follow. It considers visible threats, available attacks, armor, fatigue and its own cards. It replans after a draw or Discover choice. Its opponent’s hand and future draws stay hidden. It can estimate possible Secrets from the starting list.

Each deck has eight numbers. They control how much the bot values hero damage, opposing minions, its own health, cards in hand, finishing damage, its own board, weapons and pressure against Warrior. All training runs locally in Node.js. The game loads the selected numbers once and keeps its existing search budget.

## How the settings were chosen

| Stage | Games | Method |
|---|---:|---|
| [Training](../training/train-seasons.mjs) | 16,000 | Try opposite changes to the weights and trade seats on the same opening. Use the results to update each deck for 20 rounds. |
| [Selection](../training/compare-seasons.mjs) | 8,000 | Compare two candidates against the previous bot on the same 2,000 pairs. Pick settings by deck. |
| Final test | 4,000 | Lock the settings and play 2,000 new pairs at the normal search limit. |

Each update uses results from that deck, related decks and the full roster. The two candidates average rounds 5–10 and 15–20. Before selection, [tactical checks](../tests/bot-positions.mjs) reduce a deck’s update if a known play breaks. For example, a control deck should save Doomcaller to bring C’Thun back.

For selection, half the score comes from the change in results for the deck itself. Related decks supply 30% and the full roster supplies 20%. If neither candidate improves this score, the deck keeps the earlier settings. The early candidate was selected for 47 decks and the late candidate for 45. Eight decks kept their previous weights.

The three stages use separate sets of shuffles. The search budgets are 48, 80 and 240 previews respectively. Match tests disable the time limit for repeatability. In the browser, the background worker targets 25 ms per move. The fallback targets 8 ms and 80 previews. On a slow start, the bot now checks an untargeted hero power even if comparing the first few moves used up the time. This browser-only safeguard has no effect on untimed games.

In one offline Chrome run on this machine, the median time per move was 1.6 ms for both versions. The 95th percentile was 15.1 ms for the new bot and 14.5 ms for the previous one. This measures a round trip to a warmed worker on 400 identical positions per bot. It excludes animations. Other devices can take a different line.

## Reproducing the comparison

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
