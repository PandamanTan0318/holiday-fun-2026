# Contributing and coordination

This repo is built by several parallel Claude Code sessions, one per lane. This
file keeps them from colliding. Read it before opening or merging a PR.

## Lanes and ownership

Each lane works only in its own files. Do not edit another lane's files. If you
need something another lane owns, define a small interface or stub in your own
lane and note the dependency in your PR.

| Lane           | Branch        | Owns                                             |
| -------------- | ------------- | ------------------------------------------------ |
| Bootstrap      | `track/boot`  | Initial scaffold, stack choice, `DESIGN.md`, `ROADMAP.md` |
| Core gameplay  | `track/core`  | `src/core/`, shared types                        |
| Art and juice  | `track/art`   | `src/render/`, `src/ui/`, `assets/`              |
| Tests and CI   | `track/tests` | `tests/`, config files, `.github/workflows/`     |

Shared types are owned by the core lane. Other lanes read them and may stub
additions locally, but the real change to a shared type lands through core.

## Merge order

Merge in this order. Do not skip ahead.

1. Bootstrap. Everything builds on it, so it lands first and alone.
2. Core gameplay. Its interfaces must be on `main` before art builds against them.
3. Tests and CI. The workflow file can merge as soon as it is green so it starts
   gating later PRs. Tests themselves grow alongside core.
4. Art and juice. Lands last, on top of real interfaces, never on top of stubs.

The rule behind the order: never merge a lane that consumes an interface before
the lane that owns that interface has merged it.

## Branch and PR rules

- One lane per branch, named as in the table above.
- Open the PR early and keep adding commits to it. Keep the description current.
- `main` always builds and passes. Never merge a red PR.
- After any PR merges to `main`, rebase the other open branches on `main` before
  continuing, so conflicts surface early and stay small.

## Conflicts

- If two PRs touch the same shared type, the core PR wins. The other rebases and
  adapts to what core landed.
- If a test exposes a bug, the tests lane logs it in `ROADMAP.md`. The fix goes
  into the owning lane's files, not into the tests lane.

## Adding a lane

To scale up, add another lane (for example content and levels, or polish and
accessibility). Give it its own branch and its own directory, add a row to the
table above, and slot it into the merge order after every lane whose interfaces
it consumes.
