import { describe, expect, it } from 'vitest';
import { cutout, look, SQUARES } from '../../let-us-draw-him/src/look';
import { NIBS, OLD_ONE } from '../../let-us-draw-him/src/nibs';
import { decode, encode, LONGEST, MOST_POINTS, pointsIn, RUBBER, simplify, type Drawing, type Stroke } from '../../let-us-draw-him/src/strokes';

const line = (colour: number, width: number, ...points: number[]): Stroke => ({ colour, width, points });
const ring = (gap = 0): Drawing => [line(0, 0, ...Array.from({ length: 41 }, (_, i) => {
  const turn = (i / 40) * (Math.PI * 2 - gap);
  return [500 + Math.round(Math.cos(turn) * 300), 500 + Math.round(Math.sin(turn) * 300)];
}).flat())];
const middle = (drawing: Drawing): number => cutout(drawing)[(SQUARES / 2) * SQUARES + SQUARES / 2]!;

describe('a drawing', () => {
  it('comes back as it was put away', () => {
    const drawing = [line(3, 1, 0, 0, 1000, 1000, 517, 64), line(RUBBER, 2, 12, 900)];
    expect(decode(encode(drawing))).toEqual(drawing);
    for (const each of [...Object.values(NIBS), OLD_ONE]) expect(decode(encode(each))).toEqual(each);
  });
  it.each([null, 7, '', '...', '31', '39AAAA', 'z1AAAA', '31AAA', '31AAA!'])('leaves out what it can’t read in %j', (text) => expect(decode(text)).toEqual([]));
  it('keeps what it can', () => {
    expect(decode(`junk.${encode([line(2, 0, 5, 6)])}`)).toEqual([line(2, 0, 5, 6)]);
    const long = line(1, 1, ...Array.from({ length: 3000 }, (_, i) => i % 1000));
    expect(pointsIn(decode(encode(Array.from({ length: 9 }, () => long))))).toBeLessThanOrEqual(MOST_POINTS + LONGEST * 2);
  });
  it('needs fewer points for a straight line, and none less for a corner', () => {
    expect(simplify([0, 0, 100, 1, 200, 0, 300, 1, 400, 0])).toEqual([0, 0, 400, 0]);
    expect(simplify([0, 0, 200, 0, 200, 200])).toEqual([0, 0, 200, 0, 200, 200]);
    expect(simplify([5, 5])).toEqual([5, 5]);
    // Back where it began.
    expect(simplify([0, 0, 300, 0, 300, 300, 0, 0])).toEqual([0, 0, 300, 0, 300, 300, 0, 0]);
  });
});

describe('looking at one', () => {
  it('sees nothing on an empty sheet, or one that’s been rubbed out', () => {
    expect(look([])).toBeNull();
    expect(look([line(1, 0, 400, 400, 600, 400), line(RUBBER, 2, 350, 400, 650, 400)])).toBeNull();
  });
  it('sees how big it is and what colour', () => {
    const seen = look([line(1, 1, 200, 300, 800, 300), line(0, 1, 200, 500, 800, 500), line(0, 1, 200, 600, 800, 600)])!;
    expect(seen.main).toBe(1);
    expect(seen.share).toBe(1);
    expect(seen.bits).toBe(3);
    expect(seen.colours).toEqual([0, 1]);
    expect(seen.box.w).toBeGreaterThan(600);
    expect(seen.box.w).toBeLessThan(660);
  });
  it('goes by what’s on top', () => expect(look([line(1, 1, 200, 300, 800, 300), line(4, 2, 100, 300, 900, 300)])!.colours).toEqual([4]));
});

describe('cutting one out', () => {
  it('keeps the inside of a circle, even one that isn’t quite closed', () => {
    expect(middle(ring())).toBe(1);
    expect(middle(ring(0.15))).toBe(1);
  });
  it('doesn’t keep the inside of a wide open one', () => expect(middle(ring(1.5))).toBe(0));
  it('leaves the rest of the sheet behind', () => expect(cutout(ring())[0]).toBe(0));
});
