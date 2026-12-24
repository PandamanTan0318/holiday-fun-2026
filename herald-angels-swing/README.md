# Hark! The Herald Angels Swing

A one-button rhythm game at `/herald-angels-swing/`, cut out of coloured paper. The shepherds were
told to expect a choir. They're getting a dance band, and you're the new angel, in yellow.

## How it plays

Press Space, click or tap, in time. A new number starts with a rehearsal: watch one go, then do two
in a row without a slip and you're on.

- **Seven acts:** clap on two and four, sing it back, hit snowballs with a pan, march on and off the
  beat, pop a popper for each ship, hold a trombone note, and count a silence.
- **Joy to the World** is all of them without stopping.
- **After hours** is all of them in any order, faster and faster. Three slips and it's home time.
- **The notes button** shows what's coming along the bottom. It's always there in rehearsals, and when
  the sound is off.
- **Tune up** measures how late your speakers are. M is the sound, and Escape or P stops for a breather.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/tunes.ts` | Eight old carols, as bars of notes and chords |
| `src/tempo.ts` | Beats into seconds and back, and where the "and" falls when it swings |
| `src/score.ts` | Turns a tune into parts for the band, with everything you and the others do |
| `src/programme.ts`, `numbers.ts` | The running order, what each act asks for, rehearsals and after hours |
| `src/judge.ts` | What every press was worth, and where to pick up from after a pause |
| `src/band.ts` | The band, made with Web Audio |
| `src/scissors.ts`, `angels.ts`, `scenes.ts` | Paper, angels, and a stage for each act |
| `src/words.ts` | Rules and reviews |
| `src/store.ts` | Best scores and settings |
| `src/main.ts` | The page |

A phrase is four bars, and writes hits for you, signs for everybody else and shouts. To
change one, edit it in `numbers.ts`. The tests play every number with a perfect robot and a sloppy
one, and check that no two hits are too close to tell apart.

The home page reads `store.ts` and `angels.ts`, so those must not import the tunes.

The fonts are Slackey, under the Apache License, and Familjen Grotesk, under the SIL Open Font License
(`fonts/`).
