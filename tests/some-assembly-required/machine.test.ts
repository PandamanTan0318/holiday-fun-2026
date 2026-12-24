import { describe, expect, it } from 'vitest';
import { apart, climbsSlowly, drops, height, jumps, lift, MOMENTS, motion, neverEmpty, NOTCHES, plain, pops, rises, shuts, type Cam } from '../../some-assembly-required/src/machine';
import { drum, TUNE_IDS } from '../../some-assembly-required/src/tunes';

const cam = (text: string): Cam => [...text].map(Number);
const ride = (text: string) => motion({ cam: 0 }, cam(text), false);

describe('a cam', () => {
  it('is exactly as far out as it was cut, at every notch', () => {
    const rim = cam('014230044123');
    rim.forEach((v, i) => expect(lift(rim, i)).toBeCloseTo(v));
    expect(lift(rim, 12)).toBeCloseTo(rim[0]!);
    expect(lift(rim, -1)).toBeCloseTo(rim[11]!);
  });

  it('never goes past the notches on either side', () => {
    const rim = cam('014230044123');
    for (let at = 0; at < NOTCHES; at += 0.05) {
      const [a, b] = [rim[Math.floor(at)]!, rim[(Math.floor(at) + 1) % NOTCHES]!];
      expect(lift(rim, at)).toBeGreaterThanOrEqual(Math.min(a, b) - 1e-9);
      expect(lift(rim, at)).toBeLessThanOrEqual(Math.max(a, b) + 1e-9);
    }
  });

  it('works the other way up, from the side, and twice as fast', () => {
    const rim = cam('400000000000');
    expect(height({ cam: 0 }, rim, false, 0)).toBe(4);
    expect(height({ cam: 0, flip: true }, rim, false, 0)).toBe(0);
    expect(height({ cam: 0, ahead: 3 }, rim, false, 9 / 12)).toBeCloseTo(4);
    expect(height({ cam: 0, ahead: 9 }, rim, false, 3 / 12)).toBeCloseTo(4);
    expect(height({ cam: 0 }, rim, true, 0.5)).toBeCloseTo(4);
    expect(height({ cam: 0 }, rim, false, -5)).toBeCloseTo(4);
  });
});

describe('what a toy does', () => {
  it('counts the times it comes up, also across twelve o’clock', () => {
    expect(rises(ride('400004000000'))).toHaveLength(2);
    expect(rises(ride('440000000044'))).toHaveLength(1);
    expect(rises(ride('444444444444'))).toHaveLength(0);
    expect(rises(ride('343434343434'))).toHaveLength(0);
    expect(pops(ride('404040404040'), 6).ok).toBe(true);
  });

  it('knows slow from sudden', () => {
    expect(climbsSlowly(ride('012340000000')).ok).toBe(true);
    expect(climbsSlowly(ride('024000000000')).ok).toBe(false);
    expect(climbsSlowly(ride('222222222222')).ok).toBe(false);
    expect(drops(ride('012340000000')).ok).toBe(true);
    expect(jumps(ride('012340000000')).ok).toBe(false);
    expect(jumps(ride('432100004444')).ok).toBe(true);
  });

  it('says which hours are wrong', () => {
    expect(apart(ride('440000000000'), ride('044000000000')).wrong).toEqual([2]);
    expect(neverEmpty(ride('444444000000'), ride('000000444400')).wrong).toEqual([20, 21, 22]);
    expect(shuts(ride('420002400000')).ok).toBe(true);
    expect(shuts(ride('421112400000')).ok).toBe(false);
  });

  it('one may go down as the other comes up', () => {
    const [a, b] = [ride('444000000000'), ride('000444444444')];
    expect(apart(a, b).ok).toBe(true);
    expect(neverEmpty(a, b).ok).toBe(true);
  });

  it('starts from a plain round cam', () => expect(new Set(plain())).toEqual(new Set([2])));
});

describe('the musical box', () => {
  it.each(TUNE_IDS)('%s goes round in whole turns, with a bass note every half', (id) => {
    const pins = drum(id);
    expect(pins.length % MOMENTS).toBe(0);
    for (let i = 0; i < pins.length; i += MOMENTS / 2) expect(pins[i]!.some((pitch) => pitch < 48)).toBe(true);
    expect(pins.flat().every((pitch) => pitch >= 36 && pitch <= 72)).toBe(true);
  });
});
