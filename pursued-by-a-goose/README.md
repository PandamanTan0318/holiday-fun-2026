# Enter, Pursued by a Goose

A shadow puppet theatre, and you are the one behind the screen. There are five very
short Christmas plays in verse. The prompt book says what should happen next, and you
make it happen with the puppets, the lamp and the noises. In the end there is always
a goose.

## Open it

`npm start` serves it at <http://localhost:5173/pursued-by-a-goose/>, and it is the
eleventh globe on the home page.

- **Drag** a puppet on from the bench, or **tap** it there and it walks on by itself.
- **Tap** a puppet on the stage and it does its act. **Shake** it and it dances. **Let
  go** of it in the air and it falls, unless it is something that flies.
- **Drag it off** the side, or back down to the bench, to take it off.
- **From the keyboard**, Tab goes to a puppet, Enter brings it on or makes it act, and
  the arrow keys carry it. S shushes the audience, M is the sound and Escape leaves.

The audience likes things that are not in the script. Seven kinds of liberty are worth a
rose each, and the next morning’s review hints at one that was missing. Every show can
be watched back from the stalls. The fifth play opens once the others have been put on,
and the empty stage has the whole cast and no script.

The most roses for each play are kept in the browser.

## How it is made

The stage is a canvas, the rest is HTML and CSS, and sound is Web Audio. No images or
recordings, and nothing to install beyond the site’s own tools.

| File | What it does |
| ---- | ------------ |
| `src/cast.ts` | Who there is, and the size of the stage |
| `src/plays.ts` | The five plays: what is said, what has to happen, and what comes of it |
| `src/stage.ts` | Where everybody is, falling, dancing, bumping, and the goose |
| `src/director.ts` | Takes a stage through a play, and gives hints |
| `src/critic.ts` | The liberties, the audience’s reactions and the review |
| `src/film.ts` | Records a show and shows it again |
| `src/store.ts` | What is saved |
| `src/shapes.ts`, `src/puppets.ts`, `src/scenery.ts` | Everything that is cut out of card |
| `src/rig.ts` | Cuts the puppets out, and lets every part of them swing |
| `src/house.ts` | The front of the theatre, the curtain, the audience and the roses |
| `src/view.ts` | Puts the picture together |
| `src/audio.ts` | The band, the voices and the noises off |
| `src/main.ts` | The page |

To write a play, add it to `plays.ts`. The unit tests put every play on from beginning to
end, doing exactly what each direction says, so one that cannot be finished fails.

Unit tests are in `tests/pursued-by-a-goose/` and run with `npm test`. The browser tests
run against the built page:

```sh
npm run build && npx playwright test --project 'pursued-by-a-goose-*'
```

The fonts are Ultra, under the licence in `fonts/ULTRA-LICENSE.txt`, and Old Standard TT,
under the one in `fonts/OFL.txt`.
