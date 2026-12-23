import { describe, expect, it } from 'vitest';
import { encode } from '../../paper-snow/src/flake';
import { FOLDS, layers } from '../../paper-snow/src/shape';
import { freeSpot, MOST_HUNG, readWindow, writeWindow, type Hung } from '../../paper-snow/src/store';
import { stages } from '../../paper-snow/src/table';
import { pictureFor } from '../../paper-snow/src/window';
import { seededRandom } from '../helpers/random';

const code = encode({ folds: 6, colour: 0, cuts: [] });

describe('the window', () => {
  it('comes back as it was left', () => {
    const hung: Hung[] = [{ code, u: 0.25, v: 0.5 }, { code, u: 1, v: 0 }];
    expect(readWindow(writeWindow(hung))).toEqual(hung);
  });

  it('keeps what it can of damaged storage', () => {
    expect(readWindow(null)).toEqual([]);
    expect(readWindow('{')).toEqual([]);
    expect(readWindow(JSON.stringify([['bad', 0, 0], [code, -3, 9], 7]))).toEqual([{ code, u: 0, v: 1 }]);
    expect(readWindow(JSON.stringify(Array(40).fill([code, 0, 0])))).toHaveLength(MOST_HUNG);
  });

  it.each([1, 4, 8, MOST_HUNG])('snows all %i snowflakes that hang there', (count) => {
    const seen = new Set(Array.from({ length: 100 }, (_, i) => pictureFor(i, count)));
    expect([...seen].filter((picture) => picture !== undefined).sort((a, b) => a - b)).toEqual([...Array(count).keys()]);
    expect(pictureFor(1, 0)).toBeUndefined();
  });

  it('spreads snowflakes out', () => {
    const random = seededRandom(3);
    const hung: Hung[] = [];
    while (hung.length < 6) hung.push({ code, ...freeSpot(hung, 900, 400, random) });
    const gaps = hung.flatMap((a, i) => hung.slice(i + 1).map((b) => Math.hypot((a.u - b.u) * 900, (a.v - b.v) * 400)));
    expect(Math.min(...gaps)).toBeGreaterThan(200);
  });
});

describe('unfolding in stages', () => {
  it.each(FOLDS)('opens every layer of a sheet with %i points exactly once', (folds) => {
    const all = stages(folds);
    for (const [i, stage] of all.entries()) {
      const flaps = stage.flaps.reduce((sum, flap) => sum + flap.to - flap.from, 0);
      const next = all[i + 1];
      expect(stage.to - stage.from + flaps).toBe(next ? next.to - next.from : layers(folds));
      // A flap swings about the fold it shares with the paper that is already flat.
      for (const flap of stage.flaps) expect([stage.from, stage.to]).toContain(flap.fold);
    }
  });
});
