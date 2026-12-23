# Snowball Panda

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

This installs what it needs and opens the game. Press **Space**, **click** or
**tap** to start, to burst the snowball and to try again. Press **M** or the
speaker button to turn the sound off.

## Develop

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Dev server with live reload               |
| `npm test`          | Run the tests once                        |
| `npm run test:coverage` | Run the tests and check core's coverage |
| `npm run test:smoke` | Play the built game in Chromium. Run `npm run build` first |
| `npm run lint`      | Lint                                      |
| `npm run typecheck` | Check types                               |
| `npm run check`     | Lint, typecheck and test. Run before a commit |
| `npm run build`     | Typecheck, then build a static site in `dist/` |
| `npm run preview`   | Serve the built game                      |

The smoke test needs a browser once: `npx playwright install chromium`. Every
pull request runs lint, typecheck, the tests with coverage, and the smoke test.

[DESIGN.md](DESIGN.md) explains the game and the architecture,
[CONTRIBUTING.md](CONTRIBUTING.md) the lanes, and [DECISIONS.md](DECISIONS.md)
the reasons behind the choices.
