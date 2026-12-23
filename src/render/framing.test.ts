import { describe, expect, it } from 'vitest';
import { CONFIG } from '../core';
import { framingFor, lookAhead } from './framing';

describe('framingFor', () => {
  it('comes closer on a tall screen without hiding what is ahead', () => {
    const tall = framingFor(390, 844);
    const wide = framingFor(1280, 720);
    expect(tall.minWidth).toBeLessThan(wide.minWidth);
    expect(lookAhead(tall)).toBeGreaterThanOrEqual(lookAhead(wide) * 0.99);
  });

  it('keeps the biggest snowball on the screen', () => {
    for (const { minWidth, pandaX } of [framingFor(390, 844), framingFor(1280, 720)]) {
      expect(minWidth * pandaX).toBeGreaterThanOrEqual(CONFIG.pandaRadius + CONFIG.maxSnow);
    }
  });
});
