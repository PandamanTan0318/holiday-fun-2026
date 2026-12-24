# Shoebox Winter

A whole winter in a shoebox. Pour in snow, water, cocoa, corn and coal, let some
folk loose in it, and see what everything does to everything else. Then put the lid
on, and it’s night in there.

## Open it

`npm start` serves it at <http://localhost:5173/shoebox-winter/>, and it is the
eighth globe on the home page.

- **Pick something** on the label and pour it in with the mouse or your fingers,
  as many as you like at once. Lights go on as a string. Stars, rockets, pine
  seeds and whoever lives in the box go in one at a time.
- **From the keyboard**, move about the box with the arrow keys and pour with Space.
- **Lid on** (L) makes it dark, **Shake it** (S) turns the box over, and **Pause**
  (P) stops the clock while you build. Sound is on M.
- **Other boxes** has five to start from, and brings back the last one.
- **Copy a link to this box**, under Other boxes, holds everything in it. Whoever opens
  the link gets the box as it is, and their own is kept until they bring it back.
- **Found** lists 24 things to find out, with a hint for each.

The box, and what you have found out, are kept in the browser.

## How it is made

The box is a grid of 192 by 128 cells on a canvas. The rest is HTML and CSS, and
sound is Web Audio. No images or recordings, and nothing to install beyond the
site’s own tools.

| File | What it does |
| ---- | ------------ |
| `src/matter.ts` | What a cell can hold, how it looks and burns, and what is on the label |
| `src/world.ts` | The rules: falling, flowing, heat, fire, lights, trees and things in flight |
| `src/beings.ts` | Folk, penguins, reindeer, snowmen and rockets |
| `src/finds.ts` | The 24 finds |
| `src/scenes.ts` | The boxes to start from |
| `src/store.ts` | A box as text, and back |
| `src/sprites.ts` | Who looks like what |
| `src/picture.ts` | Drawing the box, and lighting it with the lid on |
| `src/audio.ts` | Every sound |
| `src/main.ts` | The page |

Each tick goes through the cells from the bottom up. A cell looks only at its
neighbours and at how warm its 4 by 4 patch is. To add a material, give it a line in
`matter.ts` and, if it does more than fall, flow or burn, a case in `World.change`.
The world never reads the clock or the page, and has its own random numbers, so the
unit tests can run it as fast as they like. They check that every find can be made.

Unit tests are in `tests/shoebox-winter/` and run with `npm test`. The browser tests
run against the built page:

```sh
npm run build && npx playwright test --project 'shoebox-winter-*'
```

The fonts are Bagel Fat One and Sofia Sans Extra Condensed, under the licence in
`fonts/OFL.txt`.
