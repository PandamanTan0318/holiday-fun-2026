# Design

## Genre

One-button, endless downhill arcade game with a push-your-luck core.

## The game

**Snowball Panda.** A panda tumbles down an endless snowy mountain, packed
inside a snowball that grows the longer it rolls. The only control is one
button: press it and the snowball bursts, banking its size as points and
launching the panda into the air, where it lands and starts a new snowball.
Points grow with the square of the size, so one huge snowball beats many small
ones. The mountain pushes back: rocks and gaps wreck a rolling panda, and the
burst that banks your points is also the only way to jump them. Every second is
the same question, "burst now, or hold on for more?", which takes one press to
learn and stays tense as the slope gets faster. A run should last about a
minute and end with the player wanting one more.

### Rules

- **Phases.** `ready` (title) → `rolling` ⇄ `airborne` → `wrecked` (game over)
  → `rolling`. One button moves through all of them.
- **Rocks** no taller than the snow under the panda's feet are crushed. Taller
  ones wreck the run, on the ground or in the air.
- **Gaps** swallow any snowball. They can only be jumped.
- **Combo.** Crushing a rock or catching bamboo in the air raises the score
  multiplier, up to 5. Landing a flight without bamboo resets it. So holding on
  through rocks multiplies an already big burst.
- **Close calls.** Bursting within 0.14 s of a crash adds half the burst again.
- **Golden bamboo.** Rare, and always the highest. Catching it makes snow grow
  three times faster for six seconds of rolling.
- **Zones.** The slope changes every 5,000 units: open slopes, a bamboo grove, a
  boulder field with few gaps, then crevasses. After that they repeat, harder.
- **Goals.** Three at a time, each done within one run. Done goals are saved and
  replaced in the next run. The furthest distance is saved too.
  After 21 set goals, harder ones keep coming. Goals done earn eight ranks.
- **Difficulty.** Speed doubles over a long run, while rocks get taller, gaps
  more common and hazards closer in time. The next hazard is always further
  away than the longest last-moment jump plus time to react.
- **Losing.** A crash loses the unbanked snow and ends the run.
- **Winning.** The slope never ends, so the goals are the best score and four
  medals (bronze, silver, gold, panda).

## Stack

| Part       | Choice                                             |
| ---------- | -------------------------------------------------- |
| Language   | TypeScript 6.0, strict                             |
| Runtime    | The browser. No backend, no runtime dependencies   |
| Drawing    | Canvas 2D, all art drawn in code                   |
| Screens    | Plain DOM and CSS layered over the canvas          |
| Dev, build | Vite 8                                             |
| Tests      | Vitest 5                                           |
| Lint       | ESLint 10 with type-aware typescript-eslint        |

Exact versions are pinned by `package-lock.json`. One command, `npm start`,
installs everything and opens the game.

## Architecture

| Path                      | Lane          | Job                                            |
| ------------------------- | ------------- | ---------------------------------------------- |
| `src/core/`, `src/main.ts` | Core gameplay | Rules, tuning, shared types, wiring            |
| `src/render/`             | Art and juice | Draws a `GameState` on the canvas              |
| `src/ui/`, `panda/index.html` | Art and juice | Screens, HUD, input                            |
| `tests/`, config files    | Tests and CI  | Cross-lane, simulation and browser tests       |

Rules that keep the lanes independent. ESLint enforces the first four.

1. Core imports nothing from render or ui, and does not touch the DOM.
2. Core is deterministic: no `Math.random` and no clock. Each slope comes from a seed.
3. Render and ui do not import each other. Both import core only.
4. Import core through `src/core/index.ts`, not its inner files.
5. Core never calls render or ui. It returns a state and a list of
   `GameEvent`s (`burst`, `crush`, `crash` and so on, see `src/core/types.ts`),
   and effects and sound react to those.
6. The game advances in fixed steps of 1/120 s, so it plays the same on every
   display. Tuning numbers live in `src/core/config.ts`.
