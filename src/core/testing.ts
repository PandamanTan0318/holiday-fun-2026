/** Helpers for core's own tests. Not part of the public surface. */
import { CONFIG } from './config';
import { createGame, step } from './game';
import type { Bamboo, Course, GameEvent, GameState, Hazard } from './types';

/** A slope holding only what a test puts on it. */
export function courseOf(hazards: readonly Hazard[] = [], bamboo: readonly Bamboo[] = []): Course {
  return { hazards, bamboo, random: 1, nextId: 100, nextHazardAt: Infinity };
}

export const rock = (at: number, height: number, width = 40): Hazard => ({
  kind: 'rock',
  id: 1,
  at,
  width,
  height,
  crushed: false,
});

export const gap = (at: number, width = 90): Hazard => ({ kind: 'gap', id: 1, at, width });

export const shoot = (at: number, height: number, golden = false): Bamboo => ({
  id: 2,
  at,
  height,
  golden,
  caught: false,
});

/** A game rolling on an empty slope, with changes. */
export function gameWith(changes: Partial<GameState> = {}): GameState {
  return { ...createGame(), course: courseOf(), ...changes };
}

/** Step until `done` or for `seconds`, pressing whenever `press` says so. */
export function play(
  from: GameState,
  seconds: number,
  press: (state: GameState) => boolean = () => false,
  done: (state: GameState) => boolean = () => false,
): { state: GameState; events: GameEvent[] } {
  let state = from;
  const events: GameEvent[] = [];
  for (let i = 0; i < seconds / CONFIG.stepSeconds && !done(state); i++) {
    const result = step(state, { pressed: press(state) }, CONFIG.stepSeconds);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}
