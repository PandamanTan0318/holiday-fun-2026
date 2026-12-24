import { describe, expect, it } from 'vitest';
import { tangles } from '../../knot-before-christmas/src/geometry';
import { BOARD, BOXES, CLEARANCE, joined, makeKnot, MARGIN, specOf } from '../../knot-before-christmas/src/knots';
import { STRINGS } from '../../knot-before-christmas/src/house';

const many = [...Array(120).keys()];

describe('boxes of lights', () => {
  it('has a place on the house for every box', () => {
    expect(STRINGS).toHaveLength(BOXES.length);
  });

  it.each(many)('box %i comes out knotted, joined, and can be undone', (index) => {
    const { wires, home, start, nailed } = makeKnot(index);
    const spec = specOf(index);
    expect(home).toHaveLength(spec.clips);
    expect(joined(spec.clips, wires)).toBe(true);
    expect(tangles(home, wires, CLEARANCE).wires).not.toContain(true);
    expect(tangles(start, wires, CLEARANCE).wires).toContain(true);
    expect(nailed.filter(Boolean)).toHaveLength(spec.nails);
    nailed.forEach((held, i) => {
      if (held) expect(start[i]).toEqual(home[i]);
    });
    start.forEach((a, i) => {
      for (const value of [a.x, a.y]) {
        expect(value).toBeGreaterThanOrEqual(MARGIN);
        expect(value).toBeLessThanOrEqual(BOARD - MARGIN);
      }
      for (const b of start.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(60);
    });
  });

  it('knots a box the same way every time', () => {
    expect(makeKnot(7)).toEqual(makeKnot(7));
  });
});
