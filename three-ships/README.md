# I Saw Three Ships and a Near Miss

Bethlehem hasn’t got a harbour. It’s in the hills. This morning it’s got a sea as well, and you’re the harbourmaster.

## Play

Draw a line from a ship to the jetty with its colours and shape on, or tap the ship and then tap where it should go. Keep
them off each other. A near miss goes in the log, and three bumps end the hour. Ferries come out again, and want to leave by
any edge of the chart. Swans and the three ships don’t take orders.

- Space holds the tide, and you can draw while it’s held. F is full steam ahead.
- From the keyboard, comma and full stop choose a ship, Enter sends it to its jetty the shortest way, and the arrow keys draw
  it a line a bit at a time.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/chart.ts` | The hills, how far up the sea is, jetties, and the shortest way by water |
| `src/watches.ts` | The eight hours, and each sort of ship |
| `src/harbour.ts` | Everything that moves: arriving, following lines, near misses and bumps |
| `src/paper.ts` | The chart itself, drawn once for each hour |
| `src/ink.ts` | Ships, jetties and lines |
| `src/words.ts` | The log |
| `src/main.ts` | Drawing lines, the panel and the end |
| `src/sound.ts` | Horns, waves, and a tune that goes on a bit with every ship that gets in |

## Add an hour

Add it to `WATCHES` with how high the sea is, and where each jetty leaves a hill and in which direction. The tests check that
every jetty reaches water, that they’re all joined up, and that the pilot in `tests/three-ships/pilot.ts` can do it.

Fonts: Caudex and La Belle Aurore, both under the SIL Open Font License (see `fonts/`).
