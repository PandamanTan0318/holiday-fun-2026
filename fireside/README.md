# A Long Winter's Nap

A screensaver. A fire crackles, two dogs and two cats nap in front of it, and it
snows outside. Leave it on, or poke around.

## Open it

`npm start` serves it at <http://localhost:5173/fireside/>, and it is the third
globe on the home page.

- **Leave it alone** for five seconds and everything but the room fades away.
- **F** or the corner button fills the screen, and keeps it from going to sleep
  where the browser allows that.
- **M** turns the sound off. Browsers allow sound only after a first click or key.
- **Drag** to look around on a narrow screen. Left alone, the view drifts.
- **Tab and Enter** reach everything that can be clicked.

The clock on the mantel shows the real time, and the window goes by it: night, dawn,
day and dusk.

## Surprises

Spoilers. Twelve things in the room each light a bulb on the garland the first
time: Pudding, Nutmeg, Soot, Fig, the biscuit jar, the fire, the yarn, the
cookies, the lumpy stocking, the clock, the window and the tree. When all are
lit, the panda climbs down from the painting to join the nap. Click the empty
painting to send it back and start again. Something else happens on every fourth
log.

## How it is made

No images, recordings or run-time dependencies: pictures are Canvas 2D and sound
is Web Audio.

| File | What it does |
| ---- | ------------ |
| `src/scene.ts` | What is where, what is happening, and the firelight over it all |
| `src/fire.ts` | Flames, sparks and when a log pops |
| `src/pets.ts` | When a pet sleeps, wakes, yawns and dreams |
| `src/dogs.ts`, `src/cats.ts`, `src/room.ts` | What is drawn |
| `src/toys.ts` | The yarn and flying biscuits |
| `src/finds.ts`, `src/captions.ts` | The bulbs, and what the page says |
| `src/audio.ts` | The sounds |
| `src/main.ts` | Camera, buttons, controls and saving |

Unit tests are in `tests/fireside/` and run with `npm test`. The browser tests
run against the built page:

```sh
npm run build && npx playwright test --project 'fireside-*'
```

The font is Fondamento, under the licence in `fonts/OFL.txt`.
