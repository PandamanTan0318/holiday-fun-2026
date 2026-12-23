import { CONFIG } from './config';
import type { GameInput, GameState, StepResult } from './types';

export function createGame(): GameState {
  return {
    phase: 'rolling',
    distance: 0,
    height: 0,
    verticalSpeed: 0,
    snow: 0,
    roll: 0,
    score: 0,
  };
}

/**
 * Points for bursting a snowball. Quadratic, so one big snowball is worth
 * more than several small ones: that is the reason to wait.
 */
export function burstPoints(snow: number): number {
  return Math.round((snow * snow) / 10);
}

/** Advance the game by `dt` seconds. Pure: the given state is not changed. */
export function step(state: GameState, input: GameInput, dt: number): StepResult {
  const distance = state.distance + CONFIG.speed * dt;
  const roll = state.roll + (CONFIG.speed * dt) / (CONFIG.pandaRadius + state.snow);

  if (state.phase === 'airborne') {
    const verticalSpeed = state.verticalSpeed - CONFIG.gravity * dt;
    const height = state.height + verticalSpeed * dt;
    if (height > 0) {
      return { state: { ...state, distance, roll, height, verticalSpeed }, events: [] };
    }
    return {
      state: { ...state, phase: 'rolling', distance, roll, height: 0, verticalSpeed: 0 },
      events: [{ type: 'land' }],
    };
  }

  if (input.pressed) {
    const points = burstPoints(state.snow);
    return {
      state: {
        phase: 'airborne',
        distance,
        roll,
        height: 0,
        verticalSpeed: CONFIG.baseHopSpeed + state.snow * CONFIG.hopSpeedPerSnow,
        snow: 0,
        score: state.score + points,
      },
      events: [{ type: 'burst', snow: state.snow, points }],
    };
  }

  const snow = Math.min(CONFIG.maxSnow, state.snow + CONFIG.snowPerSecond * dt);
  return { state: { ...state, distance, roll, snow }, events: [] };
}
