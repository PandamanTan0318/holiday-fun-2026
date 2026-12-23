import { CONFIG, createGame, step, type GameEvent, type GameState } from '../../src/core';

/** Decides on every step whether to press the button. */
export type Bot = (state: GameState) => boolean;

export interface Playthrough {
  /** The state after every step, starting with the new game. */
  readonly states: readonly GameState[];
  readonly events: readonly GameEvent[];
  readonly final: GameState;
}

/** Bursts as soon as the snowball holds `snow`. */
export const burstAt =
  (snow: number): Bot =>
  (state) =>
    state.phase === 'rolling' && state.snow >= snow;

export function play(bot: Bot, seconds: number): Playthrough {
  let state = createGame();
  const states = [state];
  const events: GameEvent[] = [];
  const steps = Math.round(seconds / CONFIG.stepSeconds);
  for (let i = 0; i < steps; i++) {
    const result = step(state, { pressed: bot(state) }, CONFIG.stepSeconds);
    state = result.state;
    states.push(state);
    events.push(...result.events);
  }
  return { states, events, final: state };
}
