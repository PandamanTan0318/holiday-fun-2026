# Decisions

- **One button, push your luck.** It is learnable in one press and works the
  same on keyboard, mouse and touch. The same press banks points and dodges, so
  a single input still creates a real choice.
- **Quadratic burst points.** With linear points, mashing would be as good as
  waiting and there would be no tension.
- **No game engine.** The game needs circles, a slope and some particles. Canvas
  2D covers that with nothing to download and nothing to learn.
- **Screens in the DOM, not on the canvas.** Text stays sharp, accessible and
  easy to style.
- **TypeScript 6.0, not 7.** typescript-eslint 8 supports TypeScript below 6.1
  only. Upgrade when it supports 7.
- **Fixed simulation step.** Results do not depend on the display's refresh
  rate, which also makes tests and seeded replays reliable.
- **`src/main.ts` belongs to core.** `CONTRIBUTING.md` does not assign it, and
  one owner avoids conflicts over the wiring.
- **The skeleton went straight to `main`.** The repository was empty, and Andrew
  chose this over a bootstrap pull request.
- **Unit tests may sit beside the code.** Each lane can then test its own files
  without editing another lane's folder. `tests/` holds cross-lane, simulation
  and browser tests.
- **The smoke test plays the built game.** It checks what players get, and it
  presses the button repeatedly so that a title screen will not break it.
- **Coverage is gated for core only.** Core is pure logic. Drawing is better
  checked in a real browser.
