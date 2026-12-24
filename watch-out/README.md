# You Better Watch Out

Driving lessons in a flying sleigh, at `/watch-out/`. Santa has lost his licence, and Brenda has
four hundred years of teaching behind her.

## How it plays

Steer with the arrow keys, or drag anywhere. Space, a click or the Drop button lets a parcel go.
Shift is giddy up and X is whoa.

- **Seven lessons**, open in any order: wreaths, chimneys, low bridges, the night mail and some
  boats, thick fog, parking on roofs, and the test.
- **The ring** on the ground shows where a parcel would land. When it's gold, it can't miss.
- **Minors** are marked on a form. A lesson is always passed by finishing it. The test has to be
  done before sunrise, with no more than fifteen.
- **Just go for a drive** opens all 45 chimneys, and there are ten odd things to come across.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/land.ts` | The hills, the river, the railway and the sea, worked out from a formula |
| `src/places.ts` | Every house, bridge and tree, and what is touching what |
| `src/sights.ts`, `syllabus.ts` | The odd things and where they are, and the names of the lessons |
| `src/drive.ts` | Flying, bumping, dropping and parking. Knows nothing about the screen |
| `src/lessons.ts` | What each lesson asks for |
| `src/mould.ts`, `models.ts` | Boxes, cones and balls, stuck together into everything you see |
| `src/world.ts` | The light, the camera and the drawing, with three.js |
| `src/audio.ts` | Wind, harness bells and Jingle Bells (James Pierpont, 1857) |
| `src/brenda.ts` | What Brenda says |
| `src/main.ts` | The page |

The home page reads `store.ts` and `syllabus.ts`, so those must not import the land.

The ground that is drawn is the ground that is hit: both come from one grid of heights. In the
tests a robot pupil (`tests/watch-out/robot.ts`) passes every lesson, so one that can't be done
fails a test. With `npm run dev`, `watchOut.fly(…)` in the console puts a robot at the reins, and
`#full` on the address draws shadows even without a graphics card.

The fonts are Overpass and Covered By Your Grace, under the SIL Open Font License (`fonts/`).
