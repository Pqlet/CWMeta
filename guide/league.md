# Super meta

[December 2017](https://pqlet.github.io/CWMeta/meta.html?scope=kc) · [All 230 earlier decks](https://pqlet.github.io/CWMeta/meta.html) · [Top eight](https://pqlet.github.io/CWMeta/meta.html?scope=leaders) · [Frozen Throne](https://pqlet.github.io/CWMeta/meta.html?scope=kft) · [Mill Warrior](https://pqlet.github.io/CWMeta/meta.html?scope=world&deck=kft19796)

Select a deck to see its opponents. Use **By class** or **By era** to combine small samples. **First** and **Second** show the selected deck’s win rates with and without the first move. The CSV buttons export the full competition even when a search is active. The [report file](../docs/meta.html) also works offline.

## December 2017

This separate round robin covers the 20 [Kobolds lists](seasons.md). Each pair plays 40 games, with 20 starts per deck. Each deck plays 760 games. [posesi](https://pqlet.github.io/CWMeta/meta.html?scope=kc&deck=kc25131) and [Sjow](https://pqlet.github.io/CWMeta/meta.html?scope=kc&deck=kc25071) have separate Cubelock rows. The bots use the existing profiles from [revision 699efa3](https://github.com/Pqlet/CWMeta/tree/699efa3ba556b42029d746b5f959e4f5f25be7f2/src). Deck indices start at 230 to keep these 7,600 deals separate from the earlier tournament. These results have no effect on the earlier standings or final.

## June 2014 through September 2017

| View | Opponents | Games per pair |
|---|---|---:|
| All eras | Every other list, all 11 eras | 2 |
| By era | Every other list in the same era | 4 |
| Top 8 | The eight leaders play one another on fresh deals | 100 |

Each list starts half the games against each opponent. Every list gets the same weight. Each win counts once. Draws count towards games played. Tied win rates share a rank. The original catalogue order breaks ties at the top-eight cutoff.

**Use the large samples first.** Each deck plays 458 games in the overall ranking. A single 2–0 result tells you very little about that pairing. The final gives 700 new games per finalist against a much narrower field. Its winner can differ from the overall leader.

The overall table takes the first two games of every same-era series. Those games appear in both views and count only once in the file’s total. The final is independent of both rankings.

## Match rules

Both seats run the [released planner](https://github.com/Pqlet/CWMeta/tree/910f8386fb471ad8a4ac2ab7970b04575287d69b/src) with the published settings for each list. The bot chooses its mulligan and every move. It receives a masked view of the game. The search budget is 240 nodes per decision. There is no browser time limit in this test. The browser can stop a search earlier. These are CWMeta bot results. They cannot tell us historical human win rates.

Within an era, both seats use the same CWMeta rules as a solo match. For cross-era exhibitions each move uses the acting deck’s era, including effects triggered during that move and the transition to the next turn. Each side keeps its own random pools. The simulator imports missing definitions after creating those pools so it can resolve foreign cards. When a card changed between eras, the acting side uses its local version where available. This convention is specific to the experiment. Regular matches stay within one era.

## Reproduce the results

Use Node 24 and a Git checkout with the full history. The simulator loads revision `910f838` directly from Git. That field ends in September 2017, before the [December decks](seasons.md). The run can take hours. Set `CWM_WORKERS` to limit the number of workers. Running the same command resumes a compatible checkpoint in `work/league/`. Stop after each command if it reports an error.

```sh
node simulation/league.mjs 4
node simulation/league.mjs 2 --cross
node simulation/report.mjs 100
node simulation/kobolds.mjs
node --test tests/league.test.mjs
node tests/league.cjs
```

The last check needs Playwright and Chrome. To refresh the page from the saved games alone, run `node simulation/report.mjs --rebuild`.

The December results are in the separate `december` property. The page contains the raw outcomes in `script#series`. Pairs follow catalogue order, starting with the first deck against every later deck, then the second against every later deck, and so on. Each letter is a win, loss or draw for the earlier deck. That deck starts the even-numbered games, counting from zero. The [deal function](../simulation/league.mjs) derives the shuffle seed from both indices and the game number. Final series store both indices and start at game 200. Tests check the schedule, the totals and deterministic replays.
