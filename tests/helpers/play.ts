import {
  canRollThrough,
  CONFIG,
  createGame,
  flightSeconds,
  step,
  type GameEvent,
  type GameState,
  type Hazard,
} from '../../src/core';

/** Decides on every step whether to press the button. */
export type Bot = (state: GameState) => boolean;

/** Play one run until it ends or `seconds` pass, calling `watch` every step. */
export function play(
  bot: Bot,
  seconds: number,
  seed: number,
  watch: (state: GameState, events: readonly GameEvent[], before: GameState) => void = () => {},
): GameState {
  let state = createGame({ seed });
  const steps = Math.round(seconds / CONFIG.stepSeconds);
  for (let i = 0; i < steps && state.phase !== 'wrecked'; i++) {
    const before = state;
    const result = step(before, { pressed: bot(before) }, CONFIG.stepSeconds);
    state = result.state;
    watch(state, result.events, before);
  }
  return state;
}

/** The next hazard that can still hurt the panda. */
export function nextHazard(state: GameState): Hazard | undefined {
  return state.course.hazards.find(
    (hazard) =>
      hazard.at + hazard.width + CONFIG.rockReach > state.distance &&
      !(hazard.kind === 'rock' && hazard.crushed),
  );
}

/** Seconds from now until the middle of the hazard is under the panda. */
const secondsUntil = (state: GameState, hazard: Hazard) =>
  (hazard.at + hazard.width / 2 - state.distance) / state.speed;

/** Jumps every hazard, with the middle of the flight over its middle. */
export const jumper: Bot = (state) => {
  const next = nextHazard(state);
  if (state.phase !== 'rolling' || !next) return false;
  return secondsUntil(state, next) <= flightSeconds(state.snow) / 2;
};

/** Jumps only what the snowball cannot crush. */
export const patient: Bot = (state) => {
  const next = nextHazard(state);
  return !!next && !canRollThrough(state.snow, next) && jumper(state);
};

/** Bursts as soon as the snowball holds `snow`, and also jumps every hazard. */
export const hasty =
  (snow: number): Bot =>
  (state) => {
    const next = nextHazard(state);
    if (state.phase !== 'rolling' || !next) return false;
    // Only burst when the flight ends well before the next hazard.
    const clear = secondsUntil(state, next) > 2 * flightSeconds(state.snow);
    return jumper(state) || (clear && state.snow >= snow);
  };
