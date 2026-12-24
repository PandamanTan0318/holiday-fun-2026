# Tin Omens

A Finnish New Year’s Eve. You melt a tin horseshoe, tip it into a bucket of cold water, and hold what comes out up to a
candle. The shadow tells you what’s coming. Your grandmother, Mummo, tells you what it means.

## Play

Drag the tin to turn it, and watch the wall. Two fingers, the round arrows, or Q and E lean it over. The arrow keys turn
it too. The candle’s flame stands up straight when you’re close.

- Every lump is two things at once. Keep the one you like for that month, or look for the other first.
- **Ask Mummo** gets a riddle, and then she’ll turn it part of the way for you. She never gets tired of it.
- The almanac keeps the year, and remembers all 24 omens across other years.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/shapes.ts` | The silhouettes, as a few overlapping ellipses, polygons and lines each |
| `src/lump.ts` | `cast` carves a lump with two given shadows, and `skin` puts a smooth surface on it |
| `src/turn.ts` | Turning, and how close a lump is to showing one of its shadows |
| `src/omens.ts` | What every omen means, the months, and what the months say about each other |
| `src/room.ts` | The tin, its shadow and the wall, in three.js. The shadow is the lump itself, drawn from the candle |
| `src/paint.ts` | The wall, the window, and everything on the table |
| `src/sound.ts` | A five string kantele, the hiss and the candle |

## Add an omen

Draw it in `SHAPES`, about 2 tall. The tests check that it’s in one piece and has something in every row, because a lump’s
two shadows have to be the same height all the way down. Then give it a line or two in `OMENS`, and a month.
