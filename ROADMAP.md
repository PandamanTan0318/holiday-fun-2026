# Roadmap

Ordered by value within each lane. Check an item off when it is merged with
tests. Rules and architecture are in `DESIGN.md`.

## Core gameplay (`src/core/`)

- [x] **Hazards and losing.** Seeded rocks and gaps on the slope. Hitting one
      ends the run and loses the unbanked snowball. A burst clears it, and a big
      enough snowball crushes a rock. Adds a
      `wrecked` phase, a `crash` event and a restart.
- [x] **Difficulty curve.** Speed and hazard density rise with distance, always
      leaving a gap that can be cleared.
- [x] **Bamboo combo.** Bamboo shoots to catch in the air raise a score
      multiplier, which resets if the panda lands without catching one.
- [x] **Local best score.** A small storage interface in core, backed by
      `localStorage`, that still works when storage is blocked.
- [x] **Medals and run stats.** Score goals and totals for the game-over screen.
- [x] **Pause.** A run freezes when the tab is hidden, until the next press.

## Art and juice (`src/render/`, `src/ui/`)

- [ ] **Burst feedback.** Snow particles, a short screen shake and a floating
      points label, scaled by snowball size. Honours reduced motion.
- [ ] **Title and game-over screens.** Start and restart with the same one
      button. Game over shows score and best. Needs hazards and best score.
- [ ] **Panda animation.** Squash on landing, dizzy face on a crash, happier
      face as the snowball grows.
- [ ] **Sound.** Rolling rumble, burst and landing made with Web Audio, plus a
      mute button that is remembered. Needs best score's storage interface.

## Tests and CI (`tests/`, `.github/workflows/`)

- [ ] **CI workflow.** Run lint, typecheck, tests and build on every pull
      request and on `main`.
- [ ] **Browser smoke test.** Playwright loads the built game, presses the
      button and checks that the score changes with no console errors.
- [ ] **Simulation tests.** Seeded bots play thousands of steps to check that
      every hazard can be cleared and that patience outscores button mashing.
