# A Partridge in a Par Three

Crazy golf in the snow. There are twelve holes, and each is a line of The Twelve Days
of Christmas that somebody has taken at its word. A partridge does the commentary.

## Open it

`npm start` serves it at <http://localhost:5173/par-three/>, and it is the thirteenth
globe on the home page.

- **Putt** by pulling back from anywhere on the screen and letting go. The further
  back, the harder. To change your mind, go back to where you started, press Escape or
  put down a second finger.
- **From the keyboard**, left and right aim, up and down set how hard, and Space putts.
  Hold Shift to aim finely. M is the sound.
- **A round** is all twelve holes, for one to four players taking turns on one screen.
  Everybody finishes a hole before the next one starts, and a round can be left and
  carried on later. Any hole can also be played by itself.
- **After eight strokes** the partridge picks the ball up.
- **A hole in one** gets fireworks.
- **Stuck?** After a hole, the partridge will show you how to do it in one.

The nineteenth hole opens once all twelve have been played. The best score at each hole,
the best round and the round being played are kept in the browser.

## How it is made

The course is a canvas, the rest is HTML and CSS, and sound is Web Audio. No images or
recordings, and nothing to install beyond the site’s own tools.

| File | What it does |
| ---- | ------------ |
| `src/hole.ts` | What a hole can have on it |
| `src/holes.ts` | The twelve holes, and the nineteenth |
| `src/world.ts` | The ball, and everybody it can run into |
| `src/aces.ts` | How the partridge does each hole in one |
| `src/geometry.ts` | Points, curves and shapes |
| `src/figures.ts` | Everybody and everything that stands on the course |
| `src/view.ts` | Puts the picture together, by the time of day |
| `src/audio.ts` | The knocks, the honks and the song |
| `src/talk.ts` | What the partridge says |
| `src/store.ts` | The scorecard, and what is saved |
| `src/main.ts` | The page |

The course moves in steps of 1/240 of a second and uses no chance, so the same putt at
the same moment always does the same. The unit tests rely on that: they play the
partridge’s hole in one on every hole, and then putt at random to see that no ball gets
stuck or out. If you change a hole or the physics, a putt in `aces.ts` may need finding
again.

Unit tests are in `tests/par-three/` and run with `npm test`. The browser tests run
against the built page:

```sh
npm run build && npx playwright test --project 'par-three-*'
```

The fonts are Yesteryear and Josefin Sans, under the licences in `fonts/`.
