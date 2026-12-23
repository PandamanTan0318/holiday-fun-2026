import { describe, expect, it } from 'vitest';
import { CONFIG, createSession } from '../../src/core';

const DT = CONFIG.stepSeconds;

describe('createSession', () => {
  it('plays the same at any refresh rate', () => {
    const distanceAt = (hz: number) => {
      const session = createSession();
      for (let i = 0; i < hz; i++) session.advance(1 / hz);
      return session.state.distance;
    };
    for (const hz of [30, 60, 75, 120, 144, 240]) {
      // Rounding may leave one step waiting for the next frame.
      expect(Math.abs(distanceAt(hz) - CONFIG.speed)).toBeLessThanOrEqual(CONFIG.speed * DT * 1.01);
    }
  });

  it('carries leftover time into the next frame', () => {
    const session = createSession();
    for (let i = 0; i < 4; i++) session.advance(DT * 0.375);
    expect(session.state.distance).toBeCloseTo(CONFIG.speed * DT);
  });

  it('ignores a frame that goes back in time', () => {
    const session = createSession();
    const before = session.state;
    expect(session.advance(-1)).toEqual([]);
    expect(session.state).toEqual(before);
    session.advance(DT);
    expect(session.state.distance).toBeGreaterThan(0);
  });

  it('counts several presses in one frame as one burst', () => {
    const session = createSession();
    session.advance(0.05);
    session.press();
    session.press();
    const bursts = session.advance(0.05).filter((event) => event.type === 'burst');
    expect(bursts).toHaveLength(1);
  });

  it('does not save up a press made in the air for the landing', () => {
    const session = createSession();
    session.press();
    session.advance(DT);
    expect(session.state.phase).toBe('airborne');
    session.press();
    const types: string[] = [];
    for (let i = 0; i < 60; i++) types.push(...session.advance(1 / 60).map((event) => event.type));
    expect(types).toEqual(['land']);
  });

  it('keeps separate sessions apart', () => {
    const first = createSession();
    const second = createSession();
    first.press();
    first.advance(0.05);
    second.advance(0.05);
    expect(first.state.phase).toBe('airborne');
    expect(second.state.phase).toBe('rolling');
  });
});
