# Some Assembly Required

A toymaker's bench. Ten customers have ordered wind-up wooden toys, and none of them
works. Under each stage is a row of cams: carve them until the toy does what the letter
asks for, then turn the handle.

## Open it

`npm start` serves it at <http://localhost:5173/some-assembly-required/>, and it is the
sixteenth globe on the home page.

- **Carve** by dragging the rim of the big cam in or out, or all the way round. Further out
  lifts higher. The numbers are the hours on the handle's dial. With the keyboard, left and
  right go round the rim, and up and down cut it.
- **Pick another cam** by its name, or in the drawing.
- **Turn the handle** by dragging it, with the arrow keys, or let it run. Each turn plays two
  bars of a carol.
- **The list** ticks itself off. Hours in red are where the first wish still to do goes wrong,
  and there is a clue for every wish. When all of it is ticked, one whole turn sells the toy.
- **Things to watch for:** a rocker turns up into down, a roller on the side of a cam reads
  it three hours early or late, and a wheel marked ×2 goes round twice.
- **Something of your own** has four places, sixteen choices for each, and a link to send.

Undo is Ctrl+Z, M is the sound, and Escape goes back to the shelf. Everything is kept in the
browser.

## How it is made

The toys are SVG, drawn in code. Sound is Web Audio. No images or recordings.

| File | What it does |
| ---- | ------------ |
| `src/machine.ts` | Cams, how high they lift, and ways to check a turn |
| `src/toys.ts` | The ten orders: machinery, letters, wishes and clues |
| `src/figures.ts` | Everybody on the stages, the scenery, and bare wood |
| `src/contraption.ts` | Draws a toy with its works, and moves it |
| `src/dial.ts` | The cam in the vice |
| `src/tunes.ts`, `src/audio.ts` | The musical box, the knife and the animals |
| `src/store.ts` | What is saved, and links to a toy of your own |
| `src/main.ts` | The page |

To add an order, write it in `src/toys.ts` and put one way to do it in
`tests/some-assembly-required/solutions.ts`. The tests check that it can be done, that it
needs every cam, and that it doesn't matter at which hour it starts. Keep the ids and the
order of `CAST`, because they are what is saved and shared.

Unit tests are in `tests/some-assembly-required/` and run with `npm test`. The browser tests
run against the built page:

```sh
npm run build && npx playwright test --project 'some-assembly-required-*'
```

The fonts are Corben, Signika and Handlee, under the licences in `fonts/`.
