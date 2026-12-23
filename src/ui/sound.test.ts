import { describe, expect, it } from 'vitest';
import { createSound, heartbeatGap, musicStep, rumbleFor, scaleNote } from './sound';

describe('scaleNote', () => {
  it('always rises, and repeats an octave up every five notes', () => {
    for (let n = 0; n < 12; n++) expect(scaleNote(n + 1)).toBeGreaterThan(scaleNote(n));
    expect(scaleNote(7)).toBeCloseTo(scaleNote(2) * 2);
  });
});

describe('rumbleFor', () => {
  it('gets louder and deeper with size, and stops off the ground', () => {
    expect(rumbleFor(true, 1).volume).toBeGreaterThan(rumbleFor(true, 0).volume);
    expect(rumbleFor(true, 1).cutoff).toBeLessThan(rumbleFor(true, 0).cutoff);
    expect(rumbleFor(false, 1).volume).toBe(0);
  });
});

describe('musicStep', () => {
  const heard = (combo: number, layer: 'bass' | 'bell' | 'sparkle') =>
    Array.from({ length: 32 }, (_, n) => musicStep(n, combo)[layer]).some((note) => note !== null);

  it('adds a layer as the combo grows', () => {
    expect([heard(1, 'bass'), heard(1, 'bell'), heard(1, 'sparkle')]).toEqual([true, false, false]);
    expect([heard(2, 'bell'), heard(2, 'sparkle')]).toEqual([true, false]);
    expect(heard(4, 'sparkle')).toBe(true);
  });
});

describe('heartbeatGap', () => {
  it('starts with a big snowball and quickens as it fills up', () => {
    expect(heartbeatGap(0.5)).toBeNull();
    expect(heartbeatGap(1)!).toBeLessThan(heartbeatGap(0.75)!);
    expect(heartbeatGap(1)!).toBeGreaterThan(0.3);
  });
});

describe('createSound', () => {
  it('stays quiet instead of failing where Web Audio is missing', () => {
    const sound = createSound();
    expect(() => {
      sound.unlock();
      sound.setMuted(true);
      sound.rumble(true, 1);
      sound.music(true, 5);
      sound.burst(1);
      sound.crash(1);
    }).not.toThrow();
  });
});
