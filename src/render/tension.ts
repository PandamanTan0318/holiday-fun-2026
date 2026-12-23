import { CONFIG, type GameState } from '../core';

/** Share of a full snowball at which it starts to feel dangerous. */
const NERVOUS_FROM = 0.6;

/** 0 while the snowball is comfortable, rising to 1 when it can grow no more. */
export function tensionFor(state: GameState): number {
  if (state.phase !== 'rolling') return 0;
  return Math.min(1, Math.max(0, state.snow / CONFIG.maxSnow - NERVOUS_FROM) / (1 - NERVOUS_FROM));
}

/** 0 at the starting speed, 1 at the top speed. */
export function rushFor(state: GameState): number {
  const share = (state.speed - CONFIG.speed) / (CONFIG.topSpeed - CONFIG.speed);
  return Math.min(1, Math.max(0, share));
}
