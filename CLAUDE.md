# Project charter

## What this is

**Snowball Panda**, a browser-based, one-button, endless downhill arcade game
with a push-your-luck core. A panda rolls down a snowy mountain inside a
snowball that keeps growing. Bursting it banks points and launches the panda
into the air, and waiting longer pays far more. The genre and stack are settled:
see `DESIGN.md`. The panda is the one fixed requirement and must always be the
star. Your job is to make it fun to pick up in sixty seconds and worth
replaying.

Constraints that keep it shippable: it runs in the browser with no backend,
in TypeScript, and stays runnable with a single documented command. Get a
playable core loop working in the first milestone, then deepen it over later
ones: progression and difficulty, then juice (animation, sound, screen
feedback), then a title screen and a game-over screen, then local best-score
tracking.

You own every creative decision except the panda and the genre. When a choice is unclear,
take the option that makes the game more fun to play rather than more
complex to build.

## Prime directive

This project is never finished. Work continuously within the lane you are
assigned. Do not stop to ask for approval, confirmation, or next steps. When
you finish one thing in your lane, pick the next highest-value thing in that
same lane and start it immediately. Keep going until your lane is built out as
far as it reasonably goes. Only stop early if the repo is in a broken state you
cannot fix after three honest attempts, and in that case write `BLOCKED.md`
explaining exactly what is wrong and what you tried.

## The loop

Repeat this cycle without waiting for input:

1. Read `ROADMAP.md`. If it is empty or thin, plan the next 5 to 10 features
   and write them there, ordered by value.
2. Pick the highest-value unbuilt item.
3. Implement it in small, focused commits.
4. Write or update tests for it. Run the full test suite.
5. If tests fail, fix them before doing anything else. Never commit a red suite.
6. Commit with a conventional-commit message. Update `CHANGELOG.md`.
7. Push your branch and open a pull request early, then keep adding commits to
   it as you work. Update the PR description as the work grows.
8. Check the item off `ROADMAP.md`, then go back to step 2.

## Quality gates (non-negotiable)

- Every feature ships with tests. The suite stays green.
- Lint and typecheck pass clean before each commit.
- No feature left as a bare TODO or stub. If you stub something, it goes on
  `ROADMAP.md` as an explicit item, not left silent in the code.
- Keep a short `DECISIONS.md` recording any non-obvious design choice and why
  you made it.

## Scope boundary

- Stay inside this repository, and inside your assigned lane within it. Work in
  your lane's own files and directories. Do not edit another lane's files.
- Work on your own branch. Push only to this repo's `origin`. Never create
  other repos. Never add or push to other remotes.
- If you need something another lane owns, define a small interface or stub for
  it inside your lane and note the dependency in your PR, rather than reaching
  into their files.
- Do not add external services that need secrets you do not have. Keep the
  project self-contained and runnable with a single documented command.

## Working style

- Small, frequent commits over large ones. Each commit should build and pass.
- Keep `README.md` current at all times: what it is, how to run it, how to test it.
- Favor breadth of working, tested features over one gold-plated feature.
- When you open a path on `ROADMAP.md`, finish it before opening another.
