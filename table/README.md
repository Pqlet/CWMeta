# CWMeta · One turn, three tables

[Original](https://cwmeta-table.pqlet-cwmeta.workers.dev/?view=a) · [Felt HTML](https://cwmeta-table.pqlet-cwmeta.workers.dev/?view=b) · [Felt Go](https://cwmeta-table.pqlet-cwmeta.workers.dev/?view=c) · [Measurements](results/measurements.json)

![Felt table running in Ebitengine on desktop](results/desktop-c.jpg)

Play Warrior against Shaman on turn 21. Both rows are full. You have 10 mana and 10 cards. Try dragging the 4/3 Violet Illusionist onto the 5/5 Taunt at the far left. Play Ravaging Ghoul in the space you just opened. You can also try other plays. **End turn** finishes the study. The circular arrow restores the same opening.

On a phone, swipe sideways through your hand. Drag up to play. Hold a card to read it. **Test → Compare all three** plays the benchmark on your device. Keep the tab visible. **Save results** exports a local JSON file. The prototype sends no gameplay telemetry.

| Table | Desktop | Phone layout |
|---|---|---|
| A · Original | [View](results/desktop-a.jpg) | [View](results/phone-a.jpg) |
| B · Felt HTML | [View](results/desktop-b.jpg) | [View](results/phone-b.jpg) |
| C · Felt Go | [View](results/desktop-c.jpg) | [View](results/phone-c.jpg) |

## Recommendation

**Use B as the starting point for the browser game.** Both new renderers reached the display cadence on this machine. B had the shorter input proxy, a smaller download and a smaller Chrome memory footprint after the ten rounds. C cut layout work sharply, from 2,772 layouts in B to 49 on desktop. A native client would need a separate test.

This comparison covers one crowded turn. It excludes bot planning, multiplayer, the deck gallery and subsequent turns. It does not establish the frame rate of a physical phone.

## Drag measurements

Chrome 159.0.8154.59 on Windows, AMD Radeon Graphics. Each row summarizes ten runs in an isolated browser. Phone means Chrome touch emulation on the **same PC**, at 390 × 844 and 2× pixel density. Desktop was 1366 × 768 at 1×. A frame is a browser animation callback. The Go build also counts completed calls to Draw per second.

| View | Table | Drag FPS | Frame p95 | Input proxy p95 | Worst frame | Pauses >100 ms | Local ready |
|---|---|---:|---:|---:|---:|---:|---:|
| Desktop | A | 103.3 | 13.9 ms | 13.5 ms | 145.8 ms | 2 | 580 ms |
| Desktop | B | 144.1 | 7.2 ms | 7.3 ms | 13.9 ms | 0 | 430 ms |
| Desktop | C | 144.1 | 7.2 ms | 13.2 ms | 7.6 ms | 0 | 632 ms |
| Phone | A | 92.2 | 20.8 ms | 16.5 ms | 104.1 ms | 1 | 583 ms |
| Phone | B | 144.1 | 7.2 ms | 7.2 ms | 7.6 ms | 0 | 430 ms |
| Phone | C | 144.1 | 7.2 ms | 13.3 ms | 7.5 ms | 0 | 618 ms |

The test sweeps Bash across the opposing row, cancels the drag, trades into Taunt, plays Ravaging Ghoul, then casts Revenge. The [round data](results/measurements.json) also covers idle frames, the attack, damage and shifting units. Separate browser tests use actual mouse and emulated touch events.

Each round's p95 is its nearest-rank 95th percentile. The table takes the median across rounds, with the two middle values averaged. Pauses are totals and worst frame is a maximum. The in-browser dashboard uses the nearest-rank 50th percentile for live summaries. Local ready measures ten cache-disabled iframe starts over localhost, including asset preparation. The first load can take longer.

The input proxy goes from the scripted move to the next animation callback after the DOM update or Go drawing submission. It includes scheduling differences. Physical input latency and screen presentation require separate hardware measurements.

## Downloads and memory

| Table | Files before HTTP compression | First online download | Private memory after ten rounds | GPU after ten rounds |
|---|---:|---:|---:|---:|
| A · Original | 13.33 MB | 9.80 MB | 649 MB | 254 MB |
| B · Felt HTML | 1.44 MB | 1.25 MB | 577 MB | 217 MB |
| C · Felt Go | 15.02 MB | 4.38 MB | 623 MB | 250 MB |

Downloads are one fresh load of each frame via Cloudflare with Zstandard in Chrome, excluding the shared toolbar. The live test can reuse cached resources. The memory columns show the desktop profile. Private bytes are for the isolated Chrome process group. GPU counts dedicated and shared allocations for those processes. These snapshots include browser overhead, vary with caching and collection, and can overlap. Do not add the columns. The browser memory API can omit GPU and image memory.

A embeds 718 illustrations and the old background as 60 WebP files. The same 9.63 MB of files occupy 12.83 MB as Base64. B and C fetch only the 12 sheets used by the opening, **1.17 MB of unchanged WebP files**. One fully decoded RGBA copy of those sheets would occupy 31.46 MB. Additional art loads on demand. The 13.57 MB Go binary accounts for most of the extra cost of C before compression. C also reserved 54.0 MB of WebAssembly linear memory on first load.

## How it works

The build makes an isolated copy of the original client with the bot and opening menu replaced by a one-turn entry point. All three use the existing JavaScript rules and the same seeded fixture. B and C share the felt background, controls, pointer interpretation, layout, browser WebP decoding and text shaping. Each piece texture is prepared once per visual state. B uses DOM layers and Web Animations. C uploads textures to Ebitengine, which performs hit testing, animation and WebGL composition. The experiment is isolated from the release build.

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
node table/measure.cjs http://127.0.0.1:8937/ 10
```

Screenshots go to `work/table-shots/` and data to `work/measurements/`. Only `work/table-site/` is served. The public study uses its own static deployment, separate from the game and its room server.
