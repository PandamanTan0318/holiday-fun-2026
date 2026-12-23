# The Singing Street

A holiday page that has nothing to do with the game next door. It is a snowy
street that plays carols: every house is one bar, every window is a note, and a
sleigh passes over and plays whatever is lit beneath it.

## Open it

`npm start` serves it at <http://localhost:5173/holiday/>, beside the game.

To add it to the built site, build the game first, because that clears `dist/`:

```sh
npm run build
npx vite build holiday   # writes dist/holiday/
```

## Play it

- **Light a window** with a click or a tap. Higher floors sing higher. Drag with
  a mouse to light several.
- **Party hats** sing a semitone higher. Right-click a window, or hold it down.
- **Shops** hum the chords. Click one and it changes trade: the bakery is always
  the home chord, the toy shop the fourth, the candlemaker the fifth.
- **Move along the street** by dragging it, scrolling, or swiping. It is a loop.
- **Sung by** carolers, handbells, a music box or cats.
- **New carol** writes one that has never been sung. **Copy link** puts the
  whole street in the address, so there is nothing to upload.
- **Keyboard:** arrow keys move, Enter lights or changes a shop, H is a party
  hat, Space plays, and Ctrl+Z undoes.

The far view belongs to the carol. The menorah lights up as Ma'oz Tzur goes on,
and the clock reaches midnight as Auld Lang Syne ends.

## How it is made

There are no samples, images or run-time dependencies: the sound is Web Audio
and the pictures are Canvas 2D.

| File | What it does |
| ---- | ------------ |
| `src/song.ts` | The street as data: windows, shops, pitches and chords |
| `src/songs.ts` | The songbook, and the second singers added under a tune |
| `src/compose.ts` | Writes new carols from a seed |
| `src/share.ts` | Packs a street into a link, and refuses broken ones |
| `src/transport.ts` | The sleigh's clock |
| `src/audio.ts` | The singers, bells, cats, shops and harness |
| `src/scene.ts` | Draws a frame, and finds what is under the pointer |
| `src/houses.ts`, `residents.ts`, `travellers.ts`, `backdrop.ts`, `moods.ts` | What is drawn |
| `src/main.ts` | Pointer, keyboard, controls and saving |

Unit tests are in `tests/holiday/` and run with `npm test`. The browser tests
run against the built page:

```sh
npx vite build holiday && npx playwright test -c holiday
```

Every tune is traditional or out of copyright, and `src/songs.ts` credits each
one. The arrangements are this page's own. The fonts are Grenze and Grenze
Gotisch, under the licence in `fonts/OFL.txt`.
