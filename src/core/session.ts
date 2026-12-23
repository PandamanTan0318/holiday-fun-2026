import { CONFIG } from './config';
import { createGame, pause, step } from './game';
import { trackGoals, withGoals } from './goals';
import { createStore, loadRecords, saveRecords, type Store } from './storage';
import type { GameEvent, GameState } from './types';

export interface SessionOptions {
  /** Seed of the first slope. Pass something that varies, such as the time. */
  readonly seed?: number;
  /** Where the best score, distance and goals are kept. Defaults to memory only. */
  readonly store?: Store;
}

export interface Session {
  readonly state: GameState;
  /** Register a button press. It is applied on the next simulated step. */
  press(): void;
  /** Freeze a run in progress until the next press. */
  pause(): void;
  /** Simulate `frameSeconds` of play in fixed steps and return what happened. */
  advance(frameSeconds: number): GameEvent[];
}

/**
 * Runs the game at a fixed step, whatever the display's refresh rate is. Starts
 * in `ready`, and one button takes it through every run after that.
 */
export function createSession({ seed, store = createStore() }: SessionOptions = {}): Session {
  let state = withGoals(createGame({ seed, ...loadRecords(store), phase: 'ready' }));
  let pressed = false;
  let pending = 0;

  return {
    get state() {
      return state;
    },
    press() {
      pressed = true;
    },
    pause() {
      state = pause(state);
      // A press from before the pause must not end it.
      if (state.paused) pressed = false;
    },
    advance(frameSeconds) {
      const events: GameEvent[] = [];
      pending += Math.min(Math.max(frameSeconds, 0), CONFIG.maxFrameSeconds);
      while (pending >= CONFIG.stepSeconds) {
        pending -= CONFIG.stepSeconds;
        const result = trackGoals(step(state, { pressed }, CONFIG.stepSeconds));
        pressed = false;
        state = result.state;
        events.push(...result.events);
        // Goals are saved as they are reached, in case the tab is closed mid-run.
        if (result.events.some(({ type }) => type === 'crash' || type === 'goal')) {
          saveRecords(store, state);
        }
      }
      return events;
    },
  };
}
