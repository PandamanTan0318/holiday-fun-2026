import { describe, expect, it } from 'vitest';
import { Fuse, moment, path, PLAIN, ring, ROUND, SHELLS, STILL } from '../../home/src/fireworks';

describe('a firework', () => {
  it('goes up, opens, hangs there and goes out before the next', () => {
    expect(moment(-1).glow).toBe(0);
    expect(moment(0.5)).toMatchObject({ open: 0, glow: 1 });
    expect(moment(0.5).rise).toBeGreaterThan(0.5);
    expect(moment(STILL)).toMatchObject({ rise: 1, open: 1, glow: 1 });
    expect(moment(ROUND - 0.1).glow).toBe(0);
  });

  it('goes round for ever', () => {
    const fuse = new Fuse(0);
    for (let i = 0; i < 1000; i++) fuse.advance(0.05);
    expect(fuse.time).toBeGreaterThanOrEqual(0);
    expect(fuse.time).toBeLessThanOrEqual(ROUND);
  });

  it('stays open while somebody points at it, and goes up at once if it was out', () => {
    const fuse = new Fuse(3);
    fuse.lively = true;
    for (let i = 0; i < 400; i++) fuse.advance(0.05);
    expect(moment(fuse.time).glow).toBeGreaterThan(0.9);
    const out = new Fuse(ROUND - 0.5);
    out.lively = true;
    out.advance(0.05);
    expect(out.time).toBe(0);
  });
});

describe('a shell', () => {
  it('can be made of rings and paths', () => {
    const [top, right] = ring(4, 1, '#fff');
    expect([top!.x, top!.y]).toEqual([0, -1]);
    expect(right!.x).toBeCloseTo(1);
    expect(path([[0, 0], [1, 0], [1, 1]], 3, '#fff').map(({ x, y }) => [x, y])).toEqual([[0, 0], [1, 0], [1, 1]]);
  });

  it.each([['plain', PLAIN] as const, ...Object.entries(SHELLS)])('fits its place: %s', (_, stars) => {
    expect(stars.length).toBeGreaterThan(20);
    // More than this is slow on a phone.
    expect(stars.length).toBeLessThan(260);
    for (const { x, y, colour } of stars) {
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(1.1);
      expect(colour).toMatch(/^#[0-9a-f]{3,6}$/);
    }
  });
});
