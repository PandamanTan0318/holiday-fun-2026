import { describe, expect, it } from 'vitest';
import {
  burstPoints,
  CONFIG,
  createGame,
  flightSeconds,
  step,
  type Course,
  type GameState,
} from '../../src/core';

const DT = CONFIG.stepSeconds;

/** A slope with nothing on it. */
const EMPTY: Course = { hazards: [], bamboo: [], random: 1, nextId: 1, nextHazardAt: Infinity };
const newGame = (changes: Partial<GameState> = {}): GameState => ({
  ...createGame(),
  course: EMPTY,
  ...changes,
});

/** Burst with `snow` packed on and follow the hop until it lands. */
function hop(snow: number, dt = DT) {
  const start = newGame({ snow });
  let state = step(start, { pressed: true }, dt).state;
  let peak = 0;
  let steps = 0;
  while (state.phase === 'airborne') {
    if (++steps > 10 / dt) throw new Error('The panda never landed');
    state = step(state, { pressed: false }, dt).state;
    peak = Math.max(peak, state.height);
  }
  return { peak, seconds: steps * dt };
}

describe('hopping', () => {
  it.each([0, 20, CONFIG.maxSnow])('follows the launch speed and gravity (snow %i)', (snow) => {
    const speed = CONFIG.baseHopSpeed + snow * CONFIG.hopSpeedPerSnow;
    const { peak, seconds } = hop(snow);
    // Within 5% of the textbook arc: steps are discrete, so not exact.
    expect(Math.abs(seconds / flightSeconds(snow) - 1)).toBeLessThan(0.05);
    expect(Math.abs(peak / (snow + speed ** 2 / (2 * CONFIG.gravity)) - 1)).toBeLessThan(0.05);
  });

  it('goes higher and longer from a bigger snowball', () => {
    const small = hop(10);
    const big = hop(60);
    expect(big.peak).toBeGreaterThan(small.peak);
    expect(big.seconds).toBeGreaterThan(small.seconds);
  });

  it('gains no snow in the air', () => {
    let state = step(newGame({ snow: 30 }), { pressed: true }, DT).state;
    for (let i = 0; i < 10; i++) state = step(state, { pressed: false }, DT).state;
    expect(state.phase).toBe('airborne');
    expect(state.snow).toBe(0);
  });

  it('lands on the snow even when one step covers the whole fall', () => {
    const falling = newGame({ phase: 'airborne', height: 5, verticalSpeed: -900 });
    const { state, events } = step(falling, { pressed: false }, 0.1);
    expect(state).toMatchObject({ phase: 'rolling', height: 0, verticalSpeed: 0 });
    expect(events).toContainEqual({ type: 'land' });
  });
});

describe('rolling', () => {
  it('turns a big snowball more slowly than a small one', () => {
    const turned = (snow: number) => step(newGame({ snow }), { pressed: false }, DT).state.roll;
    expect(turned(CONFIG.maxSnow)).toBeLessThan(turned(0));
    expect(turned(CONFIG.maxSnow)).toBeGreaterThan(0);
  });

  it('does not change the state it is given', () => {
    const rolling = Object.freeze(newGame({ snow: 30 }));
    const airborne = Object.freeze(newGame({ phase: 'airborne', height: 40 }));
    for (const state of [rolling, airborne]) {
      const copy = { ...state };
      step(state, { pressed: true }, DT);
      step(state, { pressed: false }, DT);
      expect(state).toEqual(copy);
    }
  });
});

describe('burstPoints', () => {
  it('gives whole points, none for no snow, and never fewer for more snow', () => {
    expect(burstPoints(0)).toBe(0);
    for (let snow = 0; snow < CONFIG.maxSnow; snow++) {
      expect(Number.isInteger(burstPoints(snow))).toBe(true);
      expect(burstPoints(snow + 1)).toBeGreaterThanOrEqual(burstPoints(snow));
    }
  });
});
