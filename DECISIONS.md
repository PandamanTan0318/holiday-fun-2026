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
- **Big snowballs crush small rocks.** If every hazard had to be jumped, holding
  on would only ever mean waiting for the next one. Now a rock asks "am I big
  enough yet?", and crushing it raises the combo. In simulation, a patient
  player scores about twice as much as one who jumps everything.
- **Everything that screens need is in `GameState`.** Best score, pause and run
  totals live there, so render and ui need only the state and the events.
- **Every hazard can be cleared by construction.** The generator spaces them by
  the longest possible flight, instead of testing slopes and rejecting bad ones.
- **Medals stand in for winning.** An endless run has no finish, and fixed goals
  give new players something to reach before their own best score matters.
- **Core's unit tests sit beside the code in `src/core/`.** `tests/` belongs to
  another lane.
- **Nothing is drawn in front of the panda** except snowfall and the crash
  flash. Big bursts used to hide it at the best moment of a run.
- **Rock danger is shown by shape as well as colour.** Cracks against a dark
  outline still read for colour-blind players.
- **Effects keep no canvas and take their random numbers from outside.** That
  makes the juice testable without a browser.
- **All sound is synthesised.** No files to load or license.
