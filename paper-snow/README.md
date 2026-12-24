# Paper Snow

Fold a sheet of paper, cut bits out, and unfold a snowflake. Hang it in the
window and it snows in that shape.

## Open it

`npm start` serves it at <http://localhost:5173/paper-snow/>, and it is the fourth
globe on the home page.

- **Scissors**: draw across an edge and the piece comes off. Loop round a bit and
  it falls out. Whatever is no longer attached falls too. A cut that would leave
  the snowflake in pieces is refused.
- **Punches**: click to punch a shape. Half a shape on a fold opens into a whole
  one. With the paper focused, arrow keys move the punch, Enter punches, and
  plus and minus change its size.
- **Snip for me** (S) makes a cut that suits the paper.
- **Undo** (Z), **Unfold** (U), **sound** (M).
- **In the window**, drag a snowflake to move it. Pick one to cut more, copy a
  link, print a pattern for real paper, save a picture or take it down. Twelve fit.
  With none picked, **Save a picture** takes in the whole window.

A link holds the whole snowflake, still folded, for someone else to open. What is
on the table and in the window is kept in the browser.

## How it is made

No images or recordings: pictures are Canvas 2D and sound is Web Audio.
[polygon-clipping](https://github.com/mfogel/polygon-clipping) (MIT) works out what
is left after a cut.

| File | What it does |
| ---- | ------------ |
| `src/shape.ts` | The folded wedge, cutting it, and laying out its layers |
| `src/flake.ts` | A sheet with its cuts, undo, and packing it into a link |
| `src/snips.ts` | Punch shapes, and cuts for "Snip for me" |
| `src/papers.ts` | Papers, and drawing any part of a sheet |
| `src/table.ts` | The table, scraps and unfolding |
| `src/window.ts` | The window, the country outside and the snow |
| `src/keep.ts` | The picture and the printed pattern |
| `src/store.ts` | What is saved, and where a snowflake hangs |
| `src/main.ts` | Pointer, keys, buttons and the two views |

Unit tests are in `tests/paper-snow/` and run with `npm test`. The browser tests
run against the built page:

```sh
npm run build && npx playwright test --project 'paper-snow-*'
```

The font is Londrina Solid, under the licence in `fonts/OFL.txt`.
