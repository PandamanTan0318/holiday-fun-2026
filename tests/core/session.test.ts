import { describe, expect, it } from 'vitest';
import { CONFIG, createSession, createStore } from '../../src/core';
import { patient } from '../helpers/play';

const DT = CONFIG.stepSeconds;

/** A session past the title screen, with a run just begun. */
function startedSession() {
  const session = createSession({ seed: 1 });
  session.press();
  session.advance(DT);
  expect(session.state.phase).toBe('rolling');
  return session;
}

describe('createSession', () => {
  it('plays the same at any refresh rate', () => {
    const playAt = (hz: number) => {
      const session = startedSession();
      for (let i = 0; i < hz; i++) session.advance(1 / hz);
      return session.state;
    };
    for (const hz of [30, 60, 75, 120, 144, 240]) {
      // Rounding may leave one step waiting for the next frame.
      expect(Math.abs(playAt(hz).stats.seconds - 1)).toBeLessThanOrEqual(DT * 1.01);
    }
  });

  it('carries leftover time into the next frame', () => {
    const session = startedSession();
    for (let i = 0; i < 4; i++) session.advance(DT * 0.375);
    expect(session.state.distance).toBeCloseTo(CONFIG.speed * DT);
  });

  it('ignores a frame that goes back in time', () => {
    const session = startedSession();
    const before = session.state;
    expect(session.advance(-1)).toEqual([]);
    expect(session.state).toEqual(before);
    session.advance(DT);
    expect(session.state.distance).toBeGreaterThan(before.distance);
  });

  it('counts several presses in one frame as one burst', () => {
    const session = startedSession();
    session.advance(0.05);
    session.press();
    session.press();
    const bursts = session.advance(0.05).filter((event) => event.type === 'burst');
    expect(bursts).toHaveLength(1);
  });

  it('forgets a press made long before the landing', () => {
    const session = startedSession();
    session.press();
    session.advance(DT);
    expect(session.state.phase).toBe('airborne');
    session.press();
    const types: string[] = [];
    for (let i = 0; i < 60; i++) types.push(...session.advance(1 / 60).map((event) => event.type));
    expect(types).toEqual(['land']);
  });

  it('keeps separate sessions apart', () => {
    const first = startedSession();
    const second = startedSession();
    first.press();
    first.advance(0.05);
    second.advance(0.05);
    expect(first.state.phase).toBe('airborne');
    expect(second.state.phase).toBe('rolling');
  });
});

describe('a whole visit', () => {
  it('goes from title to run to crash to run, and keeps the best score', () => {
    const saved = new Map<string, string>();
    const open = () => ({
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    });
    const session = createSession({ seed: 5, store: createStore(open) });
    const crash = () => {
      for (let i = 0; i < 60 * 120 && session.state.phase !== 'wrecked'; i++) session.advance(1 / 60);
      expect(session.state.phase).toBe('wrecked');
    };

    expect(session.state.phase).toBe('ready');
    session.press();
    for (let i = 0; i < 60; i++) session.advance(1 / 60);
    session.press();
    crash();
    const best = session.state.score;
    expect(best).toBeGreaterThan(0);
    expect(session.state).toMatchObject({ best, newBest: true });

    for (let i = 0; i < 60; i++) session.advance(1 / 60);
    session.press();
    expect(session.advance(DT * 1.5)).toEqual([{ type: 'start' }]);
    expect(session.state).toMatchObject({ phase: 'rolling', score: 0, best });

    // A later visit reads the same storage.
    expect(createSession({ store: createStore(open) }).state.best).toBe(best);
  });
});

describe('many runs in a row', () => {
  it('only ever adds goals, once each, and keeps the records', () => {
    const session = createSession({ seed: 11 });
    const reached: string[] = [];
    let runs = 0;
    let before = session.state;
    // Skilled for 40 seconds, then careless, so that runs end and restart.
    for (let i = 0; i < 60 * 60 * 6; i++) {
      const { state } = session;
      const careless = state.stats.seconds > 40;
      if (state.phase === 'ready' || state.phase === 'wrecked' || (!careless && patient(state))) {
        session.press();
      }
      for (const event of session.advance(1 / 60)) {
        if (event.type === 'goal') reached.push(event.goalId);
        if (event.type === 'start') runs++;
      }
      const now = session.state;
      if (now.goalsDone !== before.goalsDone) {
        expect(now.goalsDone.slice(0, before.goalsDone.length)).toEqual(before.goalsDone);
      }
      if (now.best < before.best || now.bestDistance < before.bestDistance) {
        expect.fail(`A record went down in run ${runs}`);
      }
      before = now;
    }
    expect(runs).toBeGreaterThan(4);
    expect(reached.length).toBeGreaterThan(3);
    expect(before.goalsDone).toEqual(reached);
    expect(new Set(reached).size).toBe(reached.length);
  });
});
