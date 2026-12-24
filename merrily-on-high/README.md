# Ding Dong Merrily on High Score

A pinball table at `/merrily-on-high/`. It's Christmas Eve 1962, and Gloria, the biggest bell in
the tower, has dropped her clapper. It is round, it rolls, and you have to get it back up there.

## How it plays

Arrow keys work the flippers, the space bar the plunger, and the up arrow nudges the table. On a
touch screen, press either half. Three balls to a game.

- **Seven floors.** The stairs or the vestry door say what is wrong on a floor, and the arrows
  flash at whatever puts it right. Floors stay put right from one game to the next.
- **The belfry.** Each thing hit there sings the next note of the Gloria, all forty of them.
  Then the clapper goes up the stairs. The next Christmas asks for a bit more.
- **DING and DONG** both spelt give three balls, and the stairs pay out. Each word also wakes
  the mouse or the cat, who throw a lost ball back.
- **HIGH** multiplies the bonus. The flippers move its letters along.

The three small bells ring *Ding Dong Merrily on High* between them, a note for each knock.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/table.ts` | Every edge on the table, in millimetres |
| `src/physics.ts` | Balls, flippers and the wire, a thousand steps a second |
| `src/rules.ts` | Score, lamps, floors, and what happens to a lost ball |
| `src/tower.ts` | The seven floors and what each one wants |
| `src/robot.ts` | Plays the table before a game starts, and in the tests |
| `src/draw.ts`, `faces.ts` | The artwork, all drawn on a canvas |
| `src/audio.ts`, `tune.ts` | Chimes, coils and the carol, which is a dance from 1588 |
| `src/store.ts` | How far up the tower, and the five best scores. Two tabs add to each other |
| `src/main.ts` | The page: keys, fingers, the glass and the card |

What is drawn is what is there: move an edge in `table.ts` and the drawing follows for the lower
half, but check the islands in `draw.ts`. The tests find a flip for every shot on the table, so
they will say if one can no longer be made.

The fonts are Boogaloo and Salsa, under the SIL Open Font License (`fonts/`).
