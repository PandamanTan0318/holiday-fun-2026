# Away in a Mangle

Folding puzzles at `/in-a-mangle/`. It’s Christmas Eve, you’re on nights at the laundry, and everybody wants something folded so
that it shows what they’d like and nothing they wouldn’t.

## How it plays

- **Drag the cloth** to fold it. It creases along the squares, or across their corners.
- **Turn it over** to tuck things underneath. Turning doesn’t count as a fold.
- **Just the flap** picks up only what’s under your finger, with whatever’s joined to it or lying on it. That’s how you make a
  pleat, and lose the middle of a word.
- **I’m stuck** shows the next fold.
- When everything on the ticket’s ticked, **put it through the mangle** and turn the handle, by the button or the wheel.

With the keys: left and right choose which way, up and down move the crease, and Enter folds. F, T, U, S and H are flap, turn
over, undo, shake out and help.

There are twenty tickets. The next two are always open, so nobody’s stuck on one. After five there’s a lost property basket,
which makes new ones for ever.

## The end (this gives it away)

Every ticket gets one line of “Away in a Manger”, and Mrs Lowing upstairs writes to complain that it’s never finished. The last
ticket is a cot for her baby, who only stops crying while the mangle’s singing, so you turn the handle through the whole carol.
Don’t give it away on the home page or in pictures.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/fold.ts` | Cloth: where every quarter of a square has got to, what a fold picks up, and what shows |
| `src/goals.ts` | What a ticket can ask for, and whether it’s been met |
| `src/jobs.ts` | The twenty tickets, each with its fewest folds and one way of doing it, and the notes |
| `src/lost.ts` | Lost property: folds a random cloth and asks for the same again |
| `src/solve.ts` | Finds the shortest way. Only the tests use it, because it’s slow |
| `src/motifs.ts`, `src/cloth.ts`, `src/mangle.ts` | The printing, the cloth on the table, and the mangle |
| `src/tune.ts`, `src/sound.ts` | The carol, as Murray printed it in 1887, and a squeak to play it on |
| `src/store.ts`, `src/main.ts` | What’s kept, and the page |

To add a ticket, write its print a letter to a square (the letters are in `motifs.ts`, and capitals are themselves), give it
goals, and put a `way` that works. The tests check it.

The fonts are Chicle, Hind and Mansalva, all under the SIL Open Font License (`fonts/`).
