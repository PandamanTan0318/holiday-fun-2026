# I Wished It Could Be Christmas Every Day

A time loop at `/every-day/`. It’s 1973, you’re Robin, you’re nine, and you wished on the fairy. Now it’s the
same Christmas Day every day, until one goes right.

## How it plays

Pick a room to walk to it, or something to do. Everything takes ten minutes except talking, and the clock only
moves when you do. At six o’clock Dad takes the photograph, and whatever went wrong is in it.

- **Eight things go wrong.** Seven of them anybody would notice.
- **You have two hands.** Most things can be carried, and put down anywhere.
- **Outlines** are people you’ve seen there at this time on another day.
- **The slider** goes back, or forward again to where you’d got to. The day is lived again up to then.
- **The diary** keeps what goes wrong (with hints, if you ask), where everybody goes and what you know happens.
- **The album** keeps one of every different photograph. Eight kinds are daft.
- M is the sound.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/day.ts` | A day, the rooms, where everybody is at any time, and what the photograph shows |
| `src/happenings.ts` | What happens when, how it looks and how it sounds from another room |
| `src/acts.ts` | Everything you can do, and what ten minutes of it leads to |
| `src/words.ts` | What people are up to, what they say, hints and captions |
| `src/store.ts` | The diary: today so far, what you know, and the album |
| `src/dolls.ts`, `rooms.ts`, `house.ts` | Peg dolls, wallpaper and the doll’s house |
| `src/photo.ts` | The photograph |
| `src/sound.ts` | Small noises, and an organ |
| `src/main.ts` | The page |

Nothing is random. A day is the list of what you did, and `relive` works out the rest from it, which is how
the slider and the save both work. **A change to the rules changes days people have saved**: they are followed as
far as they still make sense.

`e2e/perfect.ts` is one way through a perfect day, and the tests live it. They also put each thing right on its own,
and live three hundred days at random.

The fonts are Spicy Rice and Albert Sans, under the SIL Open Font License, and Schoolbell, under the Apache License
(`fonts/`).
