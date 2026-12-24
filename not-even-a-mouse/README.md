# Not Even a Mouse

A stealth puzzle, one step at a time. Father Christmas does the children. You do the
mice: a sack of very small presents, a sleeping house, and fifteen rooms to tiptoe
through, from the attic down.

## Open it

`npm start` serves it at <http://localhost:5173/not-even-a-mouse/>, and it is the
fifteenth globe on the home page.

- **Bring a present** to every lit mouse hole, and go home to the red one. Nobody moves
  until you do.
- **Move** with the arrow keys or WASD, by swiping, or by pressing the floor on the side
  you want to go. Space, or a press on the mouse, keeps still for a turn.
- **Stay out of the light.** Whatever is lit is what somebody sees. Nobody sees into a
  slipper.
- **Everybody hears** a creaky board, and the clink of a bauble when it stops rolling. A cat
  gets up on the turn it hears it, walks there, and sleeps wherever that gets it.
  Children turn to look, whichever way is further, and go on looking.
- **Colin** the robot hoover goes straight on until something is in the way, and takes a
  turn to turn round.
- **Father Christmas** follows the footprints, waits for anything in his way, and leaves a
  parcel on each dotted square.
- **Take it back** (Z) as often as you like, start again (R), or ask which way (H).
  L describes the room in words, for screen readers. M is the sound, and Escape goes
  back to the house.

A room is done when everybody has a present. The cheese and the fewest possible steps are
for showing off. Every step plays the next note of a carol. What you have done is kept in
the browser.

## How it is made

The rooms are three.js, built from boxes and balls in code. Sound is Web Audio. No
images, models or recordings.

| File | What it does |
| ---- | ------------ |
| `src/rules.ts` | The rules, what everybody sees, and a solver |
| `src/rooms.ts` | The fifteen rooms: maps, furniture and words |
| `src/world.ts` | Shows a room and who is up in it, and takes the pictures for the house |
| `src/scenery.ts` | Walls, floors, windows and mouse holes |
| `src/furniture.ts`, `src/figures.ts`, `src/parts.ts` | Everything in the house, and everybody |
| `src/scout.ts` | Finds a hint in a worker, because big rooms take a second |
| `src/talk.ts` | What is said when it goes well, and when it doesn't |
| `src/audio.ts` | Notes, creaks and one cat |
| `src/store.ts` | What is saved, and which rooms are open |
| `src/main.ts` | The page |

To change a room, edit its map and run the tests, which solve every room and say if its
`best` is no longer right. Keep the ids, because they are what is saved.

Unit tests are in `tests/not-even-a-mouse/` and run with `npm test`. The browser tests run
against the built page:

```sh
npm run build && npx playwright test --project 'not-even-a-mouse-*'
```

The fonts are Cherry Swash and Rosario, under the licences in `fonts/`.
