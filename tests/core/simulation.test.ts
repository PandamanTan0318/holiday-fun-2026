import { describe, expect, it } from 'vitest';
import { burstPoints, CONFIG, createGame, step, type GameState } from '../../src/core';
import { burstAt, play } from '../helpers/play';
import { seededRandom } from '../helpers/random';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);

/** Presses at random, about `perSecond` times a second. */
function randomBot(seed: number, perSecond: number) {
  const random = seededRandom(seed);
  return () => random() < perSecond * CONFIG.stepSeconds;
}

describe('any playthrough', () => {
  it.each(SEEDS)('keeps the state valid (seed %i)', (seed) => {
    const { states } = play(randomBot(seed, 1 + (seed % 5)), 60);
    const broken = states.filter(
      (state) =>
        !Object.values(state).every((value) => typeof value !== 'number' || Number.isFinite(value)) ||
        state.snow < 0 ||
        state.snow > CONFIG.maxSnow ||
        state.height < 0 ||
        (state.phase === 'rolling' && (state.height !== 0 || state.verticalSpeed !== 0)),
    );
    expect(broken).toEqual([]);
  });

  it.each(SEEDS)('never loses distance or banked score (seed %i)', (seed) => {
    const { states } = play(randomBot(seed, 2), 60);
    const went = (key: 'distance' | 'roll' | 'score') =>
      states.filter((state, i) => i > 0 && state[key] < (states[i - 1]?.[key] ?? 0));
    expect(went('distance')).toEqual([]);
    expect(went('roll')).toEqual([]);
    expect(went('score')).toEqual([]);
  });

  it.each(SEEDS)('scores exactly the points of its bursts (seed %i)', (seed) => {
    const { events, final } = play(randomBot(seed, 2), 60);
    const bursts = events.filter((event) => event.type === 'burst');
    expect(bursts.length).toBeGreaterThan(0);
    expect(final.score).toBe(bursts.reduce((sum, burst) => sum + burst.points, 0));
    expect(bursts.every((burst) => burst.points === burstPoints(burst.snow))).toBe(true);
  });

  it('alternates bursts and landings', () => {
    const { events } = play(randomBot(7, 4), 60);
    const jumps = events.filter((event) => event.type === 'burst' || event.type === 'land');
    expect(jumps.length).toBeGreaterThan(10);
    jumps.forEach((event, i) => expect(event.type).toBe(i % 2 === 0 ? 'burst' : 'land'));
  });

  it('replays identically from the same presses', () => {
    expect(play(randomBot(3, 2), 30)).toEqual(play(randomBot(3, 2), 30));
  });
});

describe('push your luck', () => {
  it('makes patience outscore button mashing', () => {
    const score = (snow: number) => play(burstAt(snow), 60).final.score;
    const masher = play(() => true, 60).final.score;
    expect(score(20)).toBeGreaterThan(masher);
    expect(score(40)).toBeGreaterThan(score(20));
    expect(score(60)).toBeGreaterThan(score(40));
  });

  it('gives no reason to wait once the snowball is full', () => {
    let state: GameState = { ...createGame(), snow: CONFIG.maxSnow };
    for (let i = 0; i < 1000; i++) state = step(state, { pressed: false }, CONFIG.stepSeconds).state;
    expect(burstPoints(state.snow)).toBe(burstPoints(CONFIG.maxSnow));
  });
});
