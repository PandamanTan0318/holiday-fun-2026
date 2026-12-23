import { describe, expect, it } from 'vitest';
import { beside, EAST, isTree, Layout, NORTH, SOUTH, square, SQUARES, WEST } from '../../tinsel-line/src/layout';
import { dice, surprise } from '../../tinsel-line/src/surprise';

/** Lay track through squares given as [x, z]. */
function lay(...way: [number, number][]): Layout {
  const layout = new Layout();
  way.forEach(([x, z], i) => i > 0 && layout.connect(square(...way[i - 1]!), square(x, z)));
  return layout;
}

describe('laying track', () => {
  it('joins squares that touch, once', () => {
    const layout = new Layout();
    expect(layout.connect(square(5, 5), square(6, 5))).toBe(true);
    expect(layout.connect(square(6, 5), square(5, 5))).toBe(false);
    expect(layout.connect(square(5, 5), square(7, 5))).toBe(false);
    expect(layout.sides(square(5, 5))).toEqual([EAST]);
    expect(layout.sides(square(6, 5))).toEqual([WEST]);
  });

  it('does not wrap round the edge of the mat or run through the tree', () => {
    expect(new Layout().connect(square(11, 3), square(0, 4))).toBe(false);
    expect(new Layout().connect(square(1, 1), square(2, 1))).toBe(false);
  });

  it('goes straight over a crossing, and either way at points', () => {
    const layout = lay([5, 5], [6, 5], [7, 5]);
    layout.connect(square(6, 5), square(6, 6));
    const at = square(6, 5);
    expect(layout.isPoints(at)).toBe(true);
    expect(layout.exit(at, WEST)).toBe(EAST);
    layout.throwPoints(at);
    expect(layout.exit(at, WEST)).toBe(SOUTH);
    expect(layout.exit(at, SOUTH)).not.toBeNull();
    layout.connect(at, square(6, 4));
    expect(layout.isPoints(at)).toBe(false);
    expect(layout.exit(at, WEST)).toBe(EAST);
    expect(layout.exit(at, NORTH)).toBe(SOUTH);
  });

  it('lifts what is on the track before the track, and tells its neighbours', () => {
    const layout = lay([5, 5], [6, 5], [7, 5]);
    layout.place(square(6, 5), 'hill');
    layout.clear(square(6, 5));
    expect(layout.piece(square(6, 5))).toBeNull();
    expect(layout.hasTrack(square(6, 5))).toBe(true);
    layout.clear(square(6, 5));
    expect(layout.empty).toBe(true);
  });
});

describe('placing pieces', () => {
  it('keeps houses off the track, but lets it run through hills and arches', () => {
    const layout = lay([5, 5], [6, 5], [6, 6]);
    expect(layout.place(square(5, 5), 'cottage')).toBe(false);
    expect(layout.place(square(5, 5), 'arch')).toBe(true);
    expect(layout.place(square(6, 5), 'arch')).toBe(false);
    expect(layout.place(square(6, 5), 'hill')).toBe(true);
    expect(layout.place(square(2, 1), 'fir')).toBe(false);
  });

  it('takes a house away when track is laid there', () => {
    const layout = new Layout();
    layout.place(square(6, 5), 'cottage');
    layout.connect(square(5, 5), square(6, 5));
    expect(layout.piece(square(6, 5))).toBeNull();
  });

  it('turns a station towards straight track', () => {
    const layout = lay([4, 5], [5, 5], [6, 5]);
    layout.place(square(5, 6), 'station');
    expect(layout.platform(square(5, 6))).toBe(NORTH);
    expect(layout.stationsAt(square(5, 5))).toEqual([square(5, 6)]);
    layout.place(square(8, 6), 'station');
    expect(layout.platform(square(8, 6))).toBeNull();
  });
});

describe('saving', () => {
  it('reads back what it wrote', () => {
    for (let seed = 0; seed < 20; seed++) {
      const text = surprise(dice(seed)).encode();
      expect(text).toMatch(/^[\w-]+$/);
      expect(Layout.decode(text)?.encode()).toBe(text);
    }
  });

  it.each(['', 'nonsense', '%%%', 'AAAA'])('refuses %j', (text) => expect(Layout.decode(text)).toBeNull());

  it('mends damage', () => {
    const layout = Layout.decode(btoa('\xff'.repeat(SQUARES)))!;
    for (let at = 0; at < SQUARES; at++) {
      if (isTree(at)) expect(layout.hasTrack(at)).toBe(false);
      for (const side of layout.sides(at)) {
        expect(layout.leads(beside(at, side)!, ((side + 2) % 4) as 0)).toBe(true);
      }
    }
  });
});

describe('a surprise', () => {
  it('has no loose ends, somewhere to stop and plenty to see', () => {
    for (let seed = 0; seed < 300; seed++) {
      const layout = surprise(dice(seed));
      const squares = Array.from({ length: SQUARES }, (_, at) => at);
      expect(squares.filter((at) => layout.sides(at).length === 1), `seed ${seed}`).toEqual([]);
      expect(layout.tracks, `seed ${seed}`).toBeGreaterThan(20);
      expect(squares.filter((at) => layout.platform(at) !== null).length, `seed ${seed}`).toBeGreaterThan(0);
    }
  });
});
