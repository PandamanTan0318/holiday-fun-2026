# The First No L

A picture book of word puzzles at `/first-no-l/`. The angel's sign said NOEL when it left,
and the L has come off. Two shepherds, Certain and Poor, set out to find another one.

## How it plays

Everything in a picture has a name. Pick a thing, and its word lands on the desk:

- Take the **L** out and it goes in your pocket. A COLD becomes a COD.
- Put an **L** from your pocket into a gap. An ADDER becomes a LADDER, and where it goes
  matters: a SPIT can be SPLIT or SPILT.

Each page wants its things to be the right words, and one L left over to carry to the
next. Some things are out of reach until something else has changed. **Ask Poor** gives a
nudge, and asked again gives the move. **Words** opens everything found so far, 103 in all,
and every page you have reached.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/pages.ts` | The eleven pages as data: things, the words they can be, locks and goals |
| `src/rules.ts` | Moves, and a solver that the hints and the tests use |
| `src/words.ts` | What every word means |
| `src/ink.ts`, `art.ts`, `places.ts` | The drawings, all SVG: people and shapes, one for each word, backgrounds |
| `src/audio.ts` | A music box. Every page finished plays the next line of The First Nowell |
| `src/store.ts` | The words and pages found. Two tabs add to each other |
| `src/main.ts` | Everything on screen |

Every page is laid out twice, `wide` and `tall`, and the one that fits bigger is used.

To add a word, give its thing another form in `pages.ts`, a meaning in `words.ts` and a
drawing in `art.ts`. The tests check that nothing is missing, that every page can be
finished from any state, and that words only ever differ by one L.

The fonts are Alfa Slab One and Averia Serif Libre, under the SIL Open Font License
(`fonts/`).
