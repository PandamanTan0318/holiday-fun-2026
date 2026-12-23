import { describe, expect, it } from 'vitest';
import { Snow } from '../../home/src/snow';
import { seededRandom } from '../helpers/random';

const FLOOR = 0.5;
const globe = (): Snow => new Snow(80, () => FLOOR, seededRandom(7));
const run = (snow: Snow, seconds: number): void => {
  for (let i = 0; i < seconds * 60; i++) snow.advance(1 / 60);
};

describe('snow in a globe', () => {
  it('starts spread through the air, inside the glass', () => {
    const { flakes } = globe();
    expect(new Set(flakes.map((flake) => flake.x.toFixed(3))).size).toBeGreaterThan(60);
    for (const { x, y } of flakes) expect(Math.hypot(x, y)).toBeLessThan(1);
  });

  it('mostly settles, but never stops falling', () => {
    const snow = globe();
    run(snow, 40);
    expect(snow.flying).toBeLessThan(0.5);
    expect(snow.flying).toBeGreaterThan(0);
  });

  it('flies up when shaken', () => {
    const snow = globe();
    run(snow, 40);
    const before = snow.flying;
    snow.shake(0.5, 0.1);
    expect(snow.flying).toBeGreaterThan(before + 0.3);
  });

  it('stays inside the glass and above the ground however hard it is shaken', () => {
    const snow = globe();
    for (let i = 0; i < 600; i++) {
      snow.shake(i % 2 ? 3 : -3, i % 3 ? 2 : -2);
      snow.advance(1 / 20);
      for (const { x, y } of snow.flakes) {
        expect(Math.hypot(x, y)).toBeLessThan(1);
        expect(y).toBeLessThanOrEqual(FLOOR);
      }
    }
  });

  it('ignores a pointer that hardly moves', () => {
    const snow = globe();
    run(snow, 40);
    const before = snow.flying;
    snow.shake(0.001, 0);
    expect(snow.flying).toBe(before);
  });
});
