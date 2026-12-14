# Card behavior checks

[Results for all 626 entries](card-audit.csv) · [Test cases](../tests/audit) · [Game guide](reference.md)

The tests use CWMeta’s English card text for October 2016. They cover playable cards, summoned minions, generated cards and hero powers. Each test starts from a known position. It sends moves through the game’s normal validator and checks the result.

## October roster

The [card tests](../tests/card-effects.test.mjs) cover 665 entries. The [October cases](../tests/audit/october.mjs) include Ice Block, spell damage, Combo, discards, Murloc revivals and Explosive Trap. The CSV below records the earlier audit of 626 entries.

## Earlier comparison

| Measure | [Before](https://github.com/Pqlet/CWMeta/commit/bb4b68e3f8f23068c550c6b8424d98821ce0ab37) | After fixes |
|---|---:|---:|
| Entries with at least one failing check | 48 | 0 |
| Failing scenarios | 52 | 0 |
| Passing scenarios | 621 | 673 |

The CSV lists the previously failing entries first. A shared rule can affect several cards. For example, a Secret now triggers effects that respond to casting a spell.

## Examples

| Card | Expected result |
|---|---|
| Armorsmith | If it dies beside another friendly minion to the same 1 damage, gain 2 Armor. |
| Fadeleaf Toxin | Only eligible friendly minions can receive Stealth. |
| [Astral Communion](https://hearthstone.wiki.gg/wiki/Astral_Communion) | Cast at 4/4 mana, finish with 10/10 and an empty hand. |
| [Quick Shot](https://hearthstone.wiki.gg/wiki/Quick_Shot) | If the hit makes your Acolyte draw, the empty-hand bonus no longer applies. |
| [Prince Malchezaar](https://hearthstone.wiki.gg/wiki/Prince_Malchezaar) | Add five distinct eligible Legendaries after the opening swap. Generating the Prince mid-match adds none. |
| [Naga Sea Witch](https://blizzardwatch.com/2017/09/14/hearthstones-naga-sea-witch-rules-changed/) | Use the pre-2017 cost rule for Giants. |
| Hallazeal the Ascended | Heal for spell damage only. Damage from an Axe Flinger trigger is separate. |
| [Discover](https://hearthstone.wiki.gg/wiki/Discover) | Class restrictions follow the player who discovers the card. |

## Repeat the checks

- `node --test --test-reporter=spec tests/card-effects.test.mjs` runs one test per entry plus a coverage check. Some tests exercise several scenarios.
- `node --test tests/*.test.mjs` also tests 15 decks, the bot, multiplayer and all 225 pairings.
- `node tests/audit/stress.mjs 5000` runs 5,000 mixed positions with a fixed sequence of random choices. It checks board size, health, mana, unique IDs and history totals after each move.

The report compares the same scenarios against both versions. It covers the stated checks, including individual choices, trigger order and selected combinations. Further random effects use the [supported card pools](reference.md#october-2016-random-cards). Exhaustive combinations and exact probabilities for every sequence have not been verified.
