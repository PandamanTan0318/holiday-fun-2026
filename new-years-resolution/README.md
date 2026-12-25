# New Year’s Resolution

Picture guessing at `/new-years-resolution/`. Everybody on the street’s made a resolution, and nobody’s being very clear about it.

## How it plays

Each one’s a picture, and it starts as four squares. Tap a square and it splits into four smaller ones, so you choose which bit to clear up.
Say what it is as soon as you think you know. There’s one a month, and every one you get makes the year’s own resolution higher: the street
behind it starts at 16 × 9, and can get to 3840 × 2160, by which time you can read the notice.

| Squares split | Worth |
| ------------- | ----- |
| Up to 6 | 3 |
| Up to 16 | 2 |
| Up to 40, or after one wrong guess | 1 |

Two wrong guesses and they’ll tell you. Some pictures are hung upside down, some are in fog, and somebody’s been doing corners. At the end of
the year you stand back, and it turns out all the pictures are squares too. Three years gets round everybody.

With the keyboard, arrow keys move about the picture, Enter splits a square, number keys answer, and M is the sound. It says what colour each
square is.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/pictures.ts` | The thirty-six resolutions: who, what, what else it could be, how it went, and a drawing 64 across |
| `src/quad.ts` | Squares that split into four, and the average colour of every one |
| `src/year.ts` | Whose turn it is, what there is to choose from, and what it’s worth |
| `src/scene.ts` | The street, drawn properly every time and then shown as clearly as the year’s going |
| `src/wholes.ts` | What it all makes from a distance |
| `src/words.ts` | Everything else anybody says |
| `src/sound.ts` | A doorbell that turns into a piano |
| `src/store.ts` | The diary |
| `src/main.ts` | The page |

To add a resolution, put it in `PICTURES`. Give it three `fakes` that are the same sort of colours. The answers are the same every time you
come back to a month, and so are the squares, so reloading doesn’t help.

The fonts are Pixelify Sans and Instrument Sans, both under the SIL Open Font License (`fonts/`).
