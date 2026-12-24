# Ten Lords A-Leaping to Conclusions

A puzzle at `/lords-a-leaping/`. Ten lords are loose on the good china, with no more sense than ten lords. Get them to the door.

## How it plays

The lords walk until something stops them, turn round at walls, and leap off anything they come to the end of. You can’t steer
them. You can give them honours, which they take literally:

| Honour | What it does |
| ------ | ------------ |
| Master of the Rolls | A staircase of thirteen bread rolls |
| Lord Privy Seal | Sits down with a seal, and everybody turns back. Tap the seal to send it home |
| Black Rod | Knocks through the next wall that isn’t gold |
| Lord Warden of the Stannaries | Digs a slope down |
| Master of the Robes | Floats down, a long way along |
| Groom of the Stool | A stool that sends everybody twice as far |
| Knight of the Bath | Floats on water, and puts out candles |
| Lord Chancellor | A woolsack to land on, from any height |

Choose an honour, then tap a lord. Everything waits while your finger’s down. A dish is cleared with a quorum, and every lord who
gets in reaches a conclusion, which goes in the minutes. All ten is a full House, and then it’s about how few honours it took.

Number keys choose an honour, left and right choose a lord, Enter gives it, Space pauses, F hurries, Z takes back five seconds,
R starts again and M is the sound.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/ground.ts` | What’s solid, square by square, and the shapes that dishes are made of |
| `src/house.ts` | One sitting: how lords walk, leap, dig and drown. Nothing in it is random |
| `src/titles.ts` | The honours |
| `src/dishes.ts` | The twelve dishes, what’s offered on each, and the Clerk’s hints |
| `src/lords.ts` | Who they are, and all 120 conclusions |
| `src/stage.ts` | Draws a sitting, and redraws the ground where it’s been dug |
| `src/scenery.ts`, `figures.ts`, `ink.ts` | The china, and everybody on it |
| `src/store.ts` | The minutes |
| `src/sound.ts` | A harpsichord and some furniture |
| `src/main.ts` | The page |

A sitting is a list of orders (who, what, which tick), so taking back five seconds is playing the list again and stopping sooner.

`tests/lords-a-leaping/sittings.ts` has orders for every dish that get all ten home. **Changing how lords move, or where anything
stands, can break them**, and then they need finding again: nudge the ticks at random, keep whatever gets more lords in, repeat.

The fonts are IM Fell Double Pica and Libre Caslon Text, both under the SIL Open Font License (`fonts/`).
