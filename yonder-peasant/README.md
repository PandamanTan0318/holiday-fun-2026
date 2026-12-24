# Yonder Peasant, Who Is He?

A text adventure from 1983, more or less, at `/yonder-peasant/`. Good King Wenceslas looked out, saw a
poor man gathering winter fuel, and asked his page who that was. You're the page.

## How it plays

Type what you do next (`take the cushion`, `go down`, `ask him his name`), or press a word that's lit
up and pick a line from the ones it offers. Every puzzle comes out of the carol. There are fifteen
places, a hundred points, a proper ending and a sadder one.

- **HINT** asks the minstrel, who already knows how it goes. Ask again and he's plainer.
- **UNDO** takes back anything, the ending included. Nobody can die or get stuck.
- **The map** draws itself. Press a place to walk back there.
- The story saves itself after every line.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/world.ts` | Rooms, things, points and what is known |
| `src/words.ts` | Reading what was typed: verbs, nouns, slips of the finger, several commands at once |
| `src/play.ts` | What happens, what people say, and what a pressed word offers |
| `src/hints.ts` | The minstrel's verses, in the order they're wanted |
| `src/easel.ts` | Pixels, dots and the machine's colours |
| `src/pictures.ts` | A picture for every room, and how it changes |
| `src/map.ts` | The map in biro |
| `src/tune.ts`, `audio.ts` | The carol, the beeper and the wind |
| `src/store.ts` | The saved story and the best score |
| `src/main.ts` | The page |

`play(state, typed)` is the whole game, with no browser in it. In its texts, `{king}` is a word to
press, and `{window seat|seat}` shows one thing and means another. To add a puzzle, give it a hint in
`hints.ts` and a cure in `tests/yonder-peasant/robot.ts`, and the tests check that it can't be got
stuck in.

The fonts are VT323, Pixelify Sans, Reenie Beanie and Uncial Antiqua, under the SIL Open Font License
(`fonts/`).
