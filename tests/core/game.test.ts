import { describe, expect, it } from 'vitest';
import { burstPoints, CONFIG, createGame, createSession, step, type GameState } from '../../src/core';

const DT = CONFIG.stepSeconds;

describe('step', () => {
  it('grows the snowball while rolling, up to the limit', () => {
    // An empty slope, so that no hazard can end the run.
    const course = { ...createGame().course, hazards: [], bamboo: [] };
    let state: GameState = { ...createGame(), course: { ...course, nextHazardAt: Infinity } };
    state = step(state, { pressed: false }, 1).state;
    expect(state.snow).toBeCloseTo(CONFIG.snowPerSecond);
    state = step(state, { pressed: false }, 1000).state;
    expect(state.snow).toBe(CONFIG.maxSnow);
    expect(state.score).toBe(0);
  });

  it('banks the snowball as score and launches the panda on a press', () => {
    const before = { ...createGame(), snow: 50 };
    const { state, events } = step(before, { pressed: true }, DT);
    expect(state.score).toBe(burstPoints(50));
    expect(state.snow).toBe(0);
    expect(state.phase).toBe('airborne');
    expect(events).toEqual([{ type: 'burst', snow: 50, points: burstPoints(50) }]);
  });

  it('ignores presses in the air and rolls again after landing', () => {
    let state = step({ ...createGame(), snow: 50 }, { pressed: true }, DT).state;
    const score = state.score;
    let landed = false;
    for (let i = 0; i < 2 / DT && !landed; i++) {
      const result = step(state, { pressed: true }, DT);
      state = result.state;
      landed = result.events.some((event) => event.type === 'land');
    }
    expect(landed).toBe(true);
    expect(state.phase).toBe('rolling');
    expect(state.height).toBe(0);
    expect(state.score).toBe(score);
  });
});

describe('burstPoints', () => {
  it('rewards one big snowball over two half-sized ones', () => {
    expect(burstPoints(60)).toBeGreaterThan(2 * burstPoints(30));
  });
});

describe('createSession', () => {
  it('keeps a press until a step runs, even on a very short frame', () => {
    const session = createSession();
    session.press();
    expect(session.advance(DT / 4)).toEqual([]);
    expect(session.advance(DT)).toHaveLength(1);
  });

  it('does not fast-forward after a long pause', () => {
    const session = createSession();
    session.advance(60);
    expect(session.state.distance).toBeLessThanOrEqual(CONFIG.speed * CONFIG.maxFrameSeconds);
  });
});
