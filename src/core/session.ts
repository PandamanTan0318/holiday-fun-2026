import { CONFIG } from './config';
import { createGame, step } from './game';
import type { GameEvent, GameState } from './types';

export interface Session {
  readonly state: GameState;
  /** Register a button press. It is applied on the next simulated step. */
  press(): void;
  /** Simulate `frameSeconds` of play in fixed steps and return what happened. */
  advance(frameSeconds: number): GameEvent[];
}

/** Runs the game at a fixed step, whatever the display's refresh rate is. */
export function createSession(): Session {
  let state = createGame();
  let pressed = false;
  let pending = 0;

  return {
    get state() {
      return state;
    },
    press() {
      pressed = true;
    },
    advance(frameSeconds) {
      const events: GameEvent[] = [];
      pending += Math.min(Math.max(frameSeconds, 0), CONFIG.maxFrameSeconds);
      while (pending >= CONFIG.stepSeconds) {
        pending -= CONFIG.stepSeconds;
        const result = step(state, { pressed }, CONFIG.stepSeconds);
        pressed = false;
        state = result.state;
        events.push(...result.events);
      }
      return events;
    },
  };
}
