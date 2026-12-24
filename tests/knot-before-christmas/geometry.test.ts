import { describe, expect, it } from 'vitest';
import { crossing, distanceToWire, tangles } from '../../knot-before-christmas/src/geometry';

const at = (x: number, y: number) => ({ x, y });

describe('wires', () => {
  it('finds where two cross', () => {
    expect(crossing(at(0, 0), at(10, 10), at(0, 10), at(10, 0))).toEqual({ x: 5, y: 5 });
  });

  it('does not count wires that miss or only touch', () => {
    expect(crossing(at(0, 0), at(10, 0), at(0, 5), at(10, 5))).toBeNull();
    expect(crossing(at(0, 0), at(10, 0), at(5, 0), at(5, 5))).toBeNull();
    expect(crossing(at(0, 0), at(10, 0), at(20, -5), at(20, 5))).toBeNull();
  });

  it('measures to the ends as well as the middle', () => {
    expect(distanceToWire(at(5, 3), at(0, 0), at(10, 0))).toBe(3);
    expect(distanceToWire(at(-3, 4), at(0, 0), at(10, 0))).toBe(5);
    expect(distanceToWire(at(3, 4), at(0, 0), at(0, 0))).toBe(5);
  });

  it('catches both of two crossed wires', () => {
    const clips = [at(0, 0), at(100, 100), at(0, 100), at(100, 0)];
    expect(tangles(clips, [[0, 1], [2, 3]], 10).wires).toEqual([true, true]);
  });

  it('catches a clip lying on a wire, with the wires of that clip', () => {
    // Three in a row: the long wire runs under the middle clip.
    const clips = [at(0, 0), at(100, 0), at(200, 0), at(100, 100)];
    const found = tangles(clips, [[0, 2], [1, 3], [0, 3]], 10);
    expect(found.wires).toEqual([true, true, false]);
    expect(found.knots).toEqual([clips[1]]);
  });

  it('leaves a flat triangle alone', () => {
    const clips = [at(0, 0), at(100, 0), at(50, 80)];
    expect(tangles(clips, [[0, 1], [1, 2], [2, 0]], 10)).toEqual({ wires: [false, false, false], knots: [] });
  });
});
