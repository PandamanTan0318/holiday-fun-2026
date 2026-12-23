# Holiday fun

Five things to play with in the browser, and a home page to pick between them.

| Page | Address | Code |
| ---- | ------- | ---- |
| Home: five snow globes on a mantelpiece | `/` | `index.html`, `home/` |
| Snowball Panda, an arcade game | `/panda/` | `panda/index.html`, `src/` |
| The Singing Street, a street that plays carols | `/holiday/` | `holiday/` ([more](holiday/README.md)) |
| A Long Winter's Nap, a fireside screensaver | `/fireside/` | `fireside/` ([more](fireside/README.md)) |
| Paper Snow, cut your own snowflakes | `/paper-snow/` | `paper-snow/` ([more](paper-snow/README.md)) |
| The Grand Humbug, twelve nights of whodunits | `/grand-humbug/` | `grand-humbug/` ([more](grand-humbug/README.md)) |

Point at a globe and it comes to life. Drag it to shake up the snow, and click
or tap it to step inside. The tags show your best score, the last carol,
how many surprises you have found by the fire, how many snowflakes you have cut
and how many pudding thieves you have caught.

## Snowball Panda

A one-button arcade game for the browser. A panda rolls down a snowy mountain
inside a snowball that keeps growing. Burst it to bank points and leap into the
air. Bigger snowballs are worth far more, so how long do you dare to wait?

Rocks wreck a snowball that is too small, and gaps wreck any snowball. Burst to
jump them, or hold on until you are big enough to crush the rocks. Crushing rocks
and catching bamboo in the air multiply your points.

Pale, cracked rocks are ones you can crush. Dark rocks outlined in red are not,
yet: the mark on the snow meter shows how big you need to be. See
[ROADMAP.md](ROADMAP.md) for what comes next.

## Play

You need [Node.js](https://nodejs.org) 20.19 or later (22.12 or later on 22).

```sh
npm start
```

This installs what it needs and opens the home page. In the game, press **Space**, **click** or
**tap** to start, to burst the snowball and to try again. Press **M** or the
speaker button to turn the sound off.

## Add a page

1. Give it a folder with its own `index.html`, and list that file in
   `vite.config.ts` so that the build includes it.
2. Add its link to the `<nav>` in `index.html`, copying one that is there. The
   page has room for six globes. Five or more stand on two shelves.
3. Write what is inside its globe as a `Scene` (`home/src/scene.ts`), and bring
   it to life in `home/src/main.ts`.
4. Put its browser tests in `playwright.config.ts`, and its address in the table
   at the top of this file.

## Develop

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Dev server with live reload               |
| `npm test`          | Run the tests once                        |
| `npm run test:coverage` | Run the tests and check core's coverage |
| `npm run test:smoke` | Try every page of the built site in Chromium. Run `npm run build` first |
| `npm run lint`      | Lint                                      |
| `npm run typecheck` | Check types                               |
| `npm run check`     | Lint, typecheck and test. Run before a commit |
| `npm run build`     | Typecheck, then build a static site in `dist/` |
| `npm run preview`   | Serve the built site                      |

The smoke test needs a browser once: `npx playwright install chromium`. Every
pull request runs lint, typecheck, the tests with coverage, and the smoke test.

[DESIGN.md](DESIGN.md) explains the game and the architecture,
[CONTRIBUTING.md](CONTRIBUTING.md) the lanes, and [DECISIONS.md](DECISIONS.md)
the reasons behind the choices.
