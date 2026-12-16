# CWMeta · One turn, three tables

[Original](https://cwmeta-table.pqlet-cwmeta.workers.dev/?view=a) · [Valley HTML](https://cwmeta-table.pqlet-cwmeta.workers.dev/?view=b) · [Valley Go](https://cwmeta-table.pqlet-cwmeta.workers.dev/?view=c) · [Measurements](results/measurements.json)

![Valley table running in Ebitengine on desktop](results/desktop-c.jpg)

Play Warrior against Shaman on turn 21. Both rows are full. You have 10 mana and 10 cards. Try dragging the 4/3 Violet Illusionist onto the 5/5 Taunt at the far left. Play Ravaging Ghoul in the space you just opened. You can also try other plays. **End turn** finishes the study. The circular arrow restores the same opening.

Green edges mark available plays and attackers. The hand follows the original layout. Cards overlap when space is tight. On desktop, a hovered card rises 9 px over 200 ms and comes to the front. Pause for 190 ms to inspect it. The [Tunnel Trogg preview](results/trogg-c.jpg) shows the reserved space below the rules.

On a phone, swipe sideways through your hand. Drag up to play. Hold a card to read it. **Test → Compare all three** plays the benchmark on your device. Keep the tab visible. **Save results** exports a local JSON file. The prototype sends no gameplay telemetry.

| Table | Desktop | Phone layout |
|---|---|---|
| A · Original | [View](results/desktop-a.jpg) | [View](results/phone-a.jpg) |
| B · Valley HTML | [View](results/desktop-b.jpg) | [View](results/phone-b.jpg) |
| C · Valley Go | [View](results/desktop-c.jpg) | [View](results/phone-c.jpg) |

## Recommendation

**Use B as the starting point for the browser game.** Both new renderers approached the display cadence on this machine. B had the shorter input proxy and a smaller download. Chrome recorded 2,771 layouts in B and 49 in C on desktop. A native client would need a separate test.

This comparison covers one crowded turn. It excludes bot planning, multiplayer, the deck gallery and subsequent turns. It does not establish the frame rate of a physical phone.

## Drag measurements

These measurements predate the return to the original hand spacing and hover timing.

Chrome 159.0.8154.59 on Windows, AMD Radeon Graphics. Each row summarizes ten runs in an isolated browser. B was measured again after its layer cache changed. A and C retain their results from the same valley layout. Phone means Chrome touch emulation on the **same PC**, at 390 × 844 and 2× pixel density. Desktop was 1366 × 768 at 1×. A frame is a browser animation callback. The Go build also counts completed calls to Draw per second.

| View | Table | Drag FPS | Frame p95 | Input proxy p95 | Worst frame | Pauses >100 ms | Local ready |
|---|---|---:|---:|---:|---:|---:|---:|
| Desktop | A | 102.3 | 13.9 ms | 13.6 ms | 138.7 ms | 2 | 577 ms |
| Desktop | B | 144.1 | 7.2 ms | 7.2 ms | 7.5 ms | 0 | 485 ms |
| Desktop | C | 144.1 | 7.2 ms | 13.2 ms | 7.7 ms | 0 | 639 ms |
| Phone | A | 92.1 | 20.8 ms | 16.6 ms | 104.1 ms | 1 | 558 ms |
| Phone | B | 144.1 | 7.2 ms | 7.2 ms | 13.9 ms | 0 | 479 ms |
| Phone | C | 144.1 | 7.2 ms | 13.2 ms | 7.6 ms | 0 | 627 ms |

The test sweeps Bash across the opposing row, cancels the drag, trades into Taunt, plays Ravaging Ghoul, then casts Revenge. The [round data](results/measurements.json) also covers idle frames, the attack, damage and shifting units. Separate browser tests use actual mouse and emulated touch events. The hand test compares placement with A at nine window sizes. It checks all 665 descriptions, including empty ones, hover timing, overlapping cards, a fast sweep in both directions, cancellation and mana visibility.

Each round's p95 is its nearest-rank 95th percentile. The table takes the median across rounds, with the two middle values averaged. Pauses are totals and worst frame is a maximum. The in-browser dashboard uses the nearest-rank 50th percentile for live summaries. Local ready measures ten cache-disabled iframe starts over localhost, including asset preparation. The first load can take longer.

The input proxy goes from the scripted move to the next animation callback after the DOM update or Go drawing submission. It includes scheduling differences. Physical input latency and screen presentation require separate hardware measurements.

## Downloads and memory

| Table | Files before HTTP compression | First online download | Private memory after ten rounds | GPU after ten rounds |
|---|---:|---:|---:|---:|
| A · Original | 13.33 MB | 9.80 MB | 659 MB | 261 MB |
| B · Valley HTML | 1.55 MB | 1.36 MB | 486 MB | 144 MB |
| C · Valley Go | 15.14 MB | 4.49 MB | 746 MB | 285 MB |

Downloads are one fresh load of each frame via Cloudflare with Zstandard in Chrome, excluding the shared toolbar. The live test can reuse cached resources. The memory columns show the desktop profile. Private bytes are for the isolated Chrome process group. GPU counts dedicated and shared allocations for those processes. These snapshots include browser overhead, vary with caching and collection, and can overlap. Do not add the columns. The browser memory API can omit GPU and image memory.

A embeds 718 illustrations and the old background as 60 WebP files. The same 9.63 MB of files occupy 12.83 MB as Base64. B and C fetch only the 12 sheets used by the opening, **1.17 MB of unchanged WebP files**, plus the 105 KB valley background. One fully decoded RGBA copy of the sheets would occupy 31.46 MB. The background adds 6.29 MB at the same depth. Additional art loads on demand. The 13.57 MB Go binary accounts for most of the extra cost of C before compression. C also reserved 54.0 MB of WebAssembly linear memory on first load.

## How it works

The build makes an isolated copy of the original client with the bot and opening menu replaced by a one-turn entry point. All three use the existing JavaScript rules and the same seeded fixture. B and C share the valley background, controls, pointer interpretation, layout, browser WebP decoding and text shaping. Each piece texture is prepared once per visual state. B reuses its DOM canvas layers across position changes and uses Web Animations for attacks. C uploads textures to Ebitengine, which performs hit testing, animation and WebGL composition. The experiment is isolated from the release build.

## Reproduce

Use Node.js 24, Chrome, the project's npm dependencies and Go 1.25 or newer on PATH. The measured build used Go 1.27.5 and Ebitengine 2.10.7. Run from the project root.

```sh
node table/build.mjs
node --test table/turn.test.mjs
node node_modules/wrangler/bin/wrangler.js dev --config table/wrangler.jsonc --local --ip 127.0.0.1 --port 8937
```

In a second terminal run the interaction checks and the isolated measurements. The latter enables Chrome's eager memory measurement for testing. Windows exposes additional process counters when available.

```sh
node table/check.cjs http://127.0.0.1:8937/
node table/hand.cjs http://127.0.0.1:8937/
node table/measure.cjs http://127.0.0.1:8937/ 10
```

Screenshots go to `work/table-shots/` and data to `work/measurements/`. Only `work/table-site/` is served. The public study uses its own static deployment, separate from the game and its room server.
