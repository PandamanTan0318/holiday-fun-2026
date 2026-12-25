# They Grow Up So Fast

A virtual pet at `/grow-up-so-fast/`. The new year’s been left on your doorstep. It’s a small plastic toy, and it’s the only one we’ve got.

## How it plays

The year’s a baby in January and an old man by December, which takes about eight minutes. Keep it fed, rested and amused, and what you
feed it and say to it is what the year’s like, for everybody. The town behind the toy gets the weather, and the paper gets the headlines.

| Button | What it does |
| ------ | ------------ |
| Feed (F) | Good news, proper news or gossip |
| Play (P) | Skipping, Higher or lower, or Pots and pans |
| Talk (T) | “There, there”, a telling off, or a story. A telling off only works when it’s making a fuss about nothing |
| Sweep (S) | Clears up the Mondays |
| Lights (L) | Off for bed, on for morning |
| Dose (D) | For when it’s poorly |

The three round buttons, or 1, 2 and 3, choose an answer and play the games. M is the sound. Leave anything at nothing for eight seconds
and a fortnight goes missing. Once a month it asks you something. In August it gets a job, depending on how you’ve raised it, and at the end
there’s a review of the year. There are sixteen kinds to collect.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/life.ts` | The year itself: what it needs, what changes it, and what sort of year it was |
| `src/calendar.ts` | Days and months, leap years too |
| `src/headlines.ts`, `moments.ts`, `endings.ts` | The words |
| `src/games.ts` | The three games |
| `src/lcd.ts` | A screen of 96 by 80 dots, its letters, and how slowly they fade |
| `src/pet.ts`, `stage.ts` | Draws the year at every age, and what’s going on around it |
| `src/world.ts` | The town behind the toy |
| `src/sound.ts` | One very small speaker |
| `src/store.ts` | The year you’re on, and the years gone by |
| `src/main.ts` | The page |

`tests/grow-up-so-fast/nanny.ts` brings up a year by itself, quickly or slowly, with a favourite way of doing it. The tests use it to
check that every kind of year can be had, so run them after changing any number in `life.ts`.

The fonts are Chango and Domine, both under the SIL Open Font License (`fonts/`).
