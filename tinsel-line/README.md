# The Tinsel Line

A toy train set round the Christmas tree. Lay the track, build a village, turn
the lights out and ride along behind the panda who drives.

## Open it

`npm start` serves it at <http://localhost:5173/tinsel-line/>, and it is the sixth
globe on the home page.

- **Track**: drag across the mat. Lines that meet make points, and lines that
  cross make a crossing. Click a set of points to change them. They also change
  by themselves behind the train, so it finds its way all over the line.
- **Stations** need straight track beside them. The train stops, toys get off, and
  others get on, one to a wagon.
- **Tunnels** go over any track, and join up when they touch. **Arches** go over
  straight track. Everything else stands beside it.
- **Rubber** lifts what is on the track first, and the track the next time.
- **Surprise me** makes up a whole line, always without loose ends.
- **Ride along** (R), then drag to look around. **Whistle** (W), **lights** (L),
  **speed** (0, 1, 2), **undo** (Z), **sound** (M).
- Drag beside the mat, or with two fingers, to walk round the room. The cat and
  the tree can be pressed too.
- With the mat focused, arrow keys move over it and Enter uses the chosen piece.
  With track chosen, Enter starts and stops laying it.

A link holds the whole layout. The layout and the number of toys carried are kept
in the browser. With reduced motion, the train waits for you to start it.

## How it is made

No images, models or recordings: every toy is glued together in code from simple
shapes, and sound is Web Audio. [three.js](https://threejs.org) (MIT) draws it.

| File | What it does |
| ---- | ------------ |
| `src/layout.ts` | What lies on each square, how track joins, and packing it into a link |
| `src/train.ts` | The train's way over the track, stops, passengers and turning back |
| `src/surprise.ts` | Layouts made up from a seed |
| `src/parts.ts` | Gluing painted shapes into toys |
| `src/models.ts` | The toys: track, houses, train and passengers |
| `src/house.ts` | The room, the tree and the cat |
| `src/world.ts` | The scene: camera, lights, and moving what the rules say |
| `src/store.ts` | What is saved |
| `src/main.ts` | Pointer, keys and buttons |

The first three know nothing of the screen. Unit tests are in
`tests/tinsel-line/` and run with `npm test`. The browser tests run against the
built page:

```sh
npm run build && npx playwright test --project 'tinsel-line-*'
```

The fonts are Bowlby One and Cabin, under the licence in `fonts/OFL.txt`.
