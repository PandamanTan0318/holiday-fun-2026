# Knot Before Christmas

The fairy lights came out of the box in a knot. Drag the clips until no two
wires cross. Twelve boxes light the house a string at a time, and after that the
shed has as many as you like.

- A wire lights as soon as it is free. A wire is caught if another crosses it,
  or if a clip that is not its own lies on it.
- Grey clips are nailed down. The cat (H) bats one clip to where it belongs.
- With the board focused, Space or Enter picks a clip, and the arrow keys move
  it (Shift for small steps).
- Undo (Z) puts the last clip back. The tug still counts.
- A box done without the cat, in no more tugs than it has loose clips, makes a gold
  string. The house's card opens any box again, to try for one. A box done over is not
  saved half way, so the one you were on is still there afterwards.

## Code

| File | What is in it |
| --- | --- |
| `src/geometry.ts` | Crossings, and what counts as caught |
| `src/knots.ts` | The boxes, and how each is knotted. Every one is laid out flat first, so it can always be undone |
| `src/game.ts`, `src/store.ts` | One box being played, and what is saved |
| `src/board.ts`, `src/house.ts` | The pictures |
| `src/main.ts` | The page |

Unit tests are in `tests/knot-before-christmas/`, browser tests in `e2e/`.
