import { describe, expect, it } from 'vitest';
import { createSound, rumbleFor, scaleNote } from './sound';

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

describe('createSound', () => {
  it('stays quiet instead of failing where Web Audio is missing', () => {
    const sound = createSound();
    expect(() => {
      sound.unlock();
      sound.setMuted(true);
      sound.rumble(true, 1);
      sound.burst(1);
      sound.crash(1);
    }).not.toThrow();
  });
});
