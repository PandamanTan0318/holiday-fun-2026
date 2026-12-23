import { describe, expect, it } from 'vitest';
import { buzzFor } from './haptics';

describe('buzzFor', () => {
  it('buzzes longer for bigger bursts, and longest for a crash', () => {
    const small = buzzFor({ type: 'burst', snow: 5, points: 3 });
    const big = buzzFor({ type: 'burst', snow: 70, points: 490 });
    const crash = buzzFor({ type: 'crash', cause: 'rock', hazardId: 1, lostSnow: 0, newBest: false });
    expect(big).toBeGreaterThan(small);
    expect(crash).toBeGreaterThan(big);
    expect(buzzFor({ type: 'land' })).toBe(0);
  });
});
