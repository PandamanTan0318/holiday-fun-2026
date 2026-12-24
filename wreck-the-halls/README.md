# Wreck the Halls

A demolition game at `/wreck-the-halls/`. Everybody’s decked the halls with boughs of holly, and you’re the cat.

## How it plays

Drag back anywhere, like a catapult, and let go. You get nine pounces in a hall, one for every *fa* and *la*. Then
somebody opens the door, you look innocent, and they fill in an insurance claim.

- **Tap in the air** to puff up. It pushes everything away and you up, once a pounce.
- **Wreck 40%** of what’s there and they advertise for a new home for you, which is the next hall. 65% and 90% are two and
  three paws.
- **There’s one thing they asked you not to touch**, and three extras to try in each hall.
- Tablecloths come with you, drums and trampolines bounce, and most of what’s on the wall can come off it.
- Arrows aim, Space pounces and puffs, R starts again and M is the sound.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/things.ts` | Everything there is to break: size, weight, how tough and how dear |
| `src/halls.ts` | The nine halls, who owns them, what they say and the extras |
| `src/romp.ts`, `size.ts` | One go at a hall, with [planck](https://piqnt.com/planck.js/) for the physics |
| `src/stage.ts` | Draws it, with the bits that are only for show |
| `src/pictures.ts`, `cat.ts`, `people.ts`, `backdrop.ts`, `ink.ts` | The drawings |
| `src/claim.ts` | What goes on the form, and the tune |
| `src/store.ts` | Paws, extras and the bill so far |
| `src/sound.ts` | Crashes, and a cat who can carry a tune |
| `src/main.ts` | The page |

Nothing in `romp.ts` is random, so the same pounces always do the same damage. Something breaks when a knock changes its
speed by more than its `tough`, in metres a second. Things on nails and chains come down when a knock is harder than `hold`.

`tests/wreck-the-halls/evenings.ts` has nine pounces for every hall that earn three paws. **Changing a weight, a price or
where something stands can break them**, and then they need finding again: try a lot of pounces, keep the best, repeat.

The fonts are Rakkas, Alegreya Sans and Courier Prime, all under the SIL Open Font License (`fonts/`).
