# CWMeta illustrations

The game uses **1,990 illustrations** across twelve dates. The [historical sheets](history.md) and [Kobolds paintings](kobolds.md) cover cards, tokens, choices and powers. The [Jade series](jade.md) shows all 30 Golem sizes and two coastal fighters. The [hero gallery](heroes.md) includes [five paintings](hero-parodies.md) for Warrior, Warlock and Mage. Each ID has its own image. The same card keeps its painting across dates and frames.

The first release used 718 illustrations. These include the [nine paintings from Study 02](study-02.md).

## Finding an illustration

[The index](../../../assets/oil/index.json) maps each game ID to one image. Read each sheet from left to right, then top to bottom. A `null` slot reserves a position once its image moves to a separate file. The `windows` values set the height of the centre of the wide opening as a percentage of the original painting. The default is 36% for minions and 47% for other cards. Move the opening to keep the gesture, object or horizon in view. The board fits the same square painting by height inside a round or shield-shaped frame.

- [Historical cards, tokens and powers · era-01 to era-43](history.md)
- [Deck cards · 1–10](sheets-1-10.md)
- [Summons, powers, items and spells · 11–18](sheets-11-18.md)
- [Card pools · 19–26](sheets-19-26.md)
- [Card pools · 27–34](sheets-27-34.md)
- [Card pools · 35–41](sheets-35-41.md)
- [Choices and Fireblast · 42–44](sheets-42-44.md)
- [Hero portraits](heroes.md)

## Painting references

Follow the [style](../style.md) and [composition](../composition.md) guides. The built-in ImageGen tool painted the sheets using [the rider at the ford](../../../assets/oil/justicar-trueheart.webp) and [the totem on the ridge](../../../assets/oil/flametongue-totem.webp) as references. The [source WebP files](../../../assets/oil/) retain their original dimensions.

## Compact artwork

Both HTML builds embed the [compact copies](../../../assets/compact/). A normal build reads these files directly. After changing the sources, install the development dependencies and run `node compress-art.cjs` followed by `node build.mjs`. Commit the updated sources, compact files and Pages build together.

For changes confined to hero portraits, run `node compress-art.cjs --heroes` followed by `node build.mjs`. The script uses Sharp with WebP quality 68 and effort 5. It scales each sheet as a whole so that the positions in the index remain valid.

| Artwork | Size in the game |
| --- | --- |
| Historical cards on 5 × 5 sheets | 220 × 220 per cell |
| Cards on 4 × 4 sheets | 256 × 256 per cell |
| Choices and power icons on the 2 × 2 card sheet | 384 × 384 per cell |
| Nine individual paintings and portraits on shared sheets | 512 × 512 each |
| Individual hero portraits | 1024 × 1024 each |
| Landscape | 1672 × 941 |

## Original prompt for the first 4 × 4 sheets

Use this introduction. Insert the sixteen scenes in the linked tables, labelled ROW 1 through ROW 4 with columns 1 through 4 in each row. Finish with the painting instructions below. The last sheet has its own prompt.

### Introduction

Use case: illustration-story. Produce ONE square 4 by 4 sprite atlas for a fantasy tabletop game, 16 different square paintings, four columns and exactly four equal-height rows. This sheet will be used directly as a texture. Hard straight seams at x=25%,50%,75% and y=25%,50%,75%. No spacing at all: adjacent paintings touch edge to edge, zero borders or gutters anywhere. Grid anchored exactly to the outermost edges of the square image. No labels, lettering, titles, symbols, numbers, UI or frames.
Images 1 and 2 are our own reference paintings for the oil medium, visible strokes, colour, detail and mood only. Fill the grid with entirely new original designs from these directions in strict reading order. Never repeat the reference characters.

### Painting instructions

Art direction for EVERY tile: mature narrative oil illustration from a serious sword-and-sorcery book. Large interlocking planes of light and dark. Natural anatomy, palpable weight, worn materials, expressive poses. Fine scumbled brush marks, a luminous sky or reflected light, clear midtones, thin glazes in shadow, a few thick highlights. One rich saturated accent per painting over restrained earth pigments, vary warm and cool across neighbors. Strong silhouettes, an actual environment behind each scene. The key action remains readable across the middle horizontal two-thirds of each cell even in a small round frame. Vary subject scale, viewpoint, pose, horizons, space and light. Leave room for movement, no centring on faces. No anime, cartoon proportions, glossy 3D, trading-card UI, writing, typographic marks, neon aura, collage overlaps, thick outlines or murky gloom. Highest detail square 4x4 atlas.

## Checks

Run `node build.mjs`, then `node --test tests/paintings.test.mjs`. With Playwright and Chrome installed, run `node tests/paintings.cjs` to decode each file and check every cell in the offline game.
