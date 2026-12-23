import { describe, expect, it } from 'vitest';
import { strikes, Toss, Yarn } from '../../fireside/src/toys';

describe('the yarn', () => {
  it.each([900, -900])('stays on the rug and comes to rest when pushed at %d', (speed) => {
    const yarn = new Yarn({ left: -290, right: 62 });
    yarn.push(speed);
    for (let i = 0; i < 600; i++) {
      yarn.advance(1 / 60);
      expect(yarn.x).toBeGreaterThanOrEqual(-290);
      expect(yarn.x).toBeLessThanOrEqual(62);
    }
    expect(yarn.rolling).toBe(false);
    expect(yarn.x).not.toBe(Yarn.HOME);
  });
});

describe('a tossed biscuit', () => {
  it('goes up, and lands on the mouth', () => {
    const toss = new Toss({ x: 200, y: 0 }, { x: -100, y: 50 });
    expect(toss.place).toMatchObject({ x: 200, y: 0 });
    toss.advance(Toss.SECONDS / 2);
    expect(toss.place.y).toBeLessThan(-50);
    expect(toss.landed).toBe(false);
    toss.advance(Toss.SECONDS);
    expect(toss.landed).toBe(true);
    expect(toss.place.x).toBeCloseTo(-100);
    expect(toss.place.y).toBeCloseTo(50);
  });
});

it('strikes twelve at midnight and noon, and once at one', () => {
  expect([0, 1, 11, 12, 13, 23].map(strikes)).toEqual([12, 1, 11, 12, 1, 11]);
});
