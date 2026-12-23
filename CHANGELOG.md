# Changelog

## Unreleased

- Rocks and gaps that end the run, and restarting with the same button.
- Snowballs crush rocks that are no taller than their snow is thick.
- Combo multiplier from crushing rocks and catching bamboo in the air.
- Speed and hazards that build up with distance on seeded slopes.
- Best score saved in the browser, medals, run totals and pause.
- Playable skeleton: a panda rolls downhill in a growing snowball, and one
  button bursts it for points and a hop.
- Project scaffold with dev, build, test, lint and typecheck commands.
- Design, roadmap and decision records.
- CI on every pull request and on `main`: lint, typecheck, tests with coverage,
  and a browser smoke test of the built game on desktop and phone.
- Tests for the hop physics, session timing, input and seeded playthroughs.
- Lint now also catches imports of core's inner files and clock use in core.
- Simulated players check that every hazard leaves time to jump it, that no slope
  forces a crash, and that patience outscores hopping and mashing.
