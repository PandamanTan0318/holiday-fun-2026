import { describe, expect, it } from 'vitest';
import { SKY_LENGTH, skyAt } from './palette';

describe('skyAt', () => {
  it('starts at dusk, reaches night, and loops', () => {
    expect(skyAt(0).top).toBe('rgb(43 58 103)');
    expect(skyAt(SKY_LENGTH).night).toBe(1);
    expect(skyAt(SKY_LENGTH * 4)).toEqual(skyAt(0));
  });

  it('changes without a visible jump', () => {
    for (let d = 0; d < SKY_LENGTH * 5; d += 50) {
      expect(Math.abs(skyAt(d + 50).night - skyAt(d).night)).toBeLessThan(0.05);
    }
  });
});
