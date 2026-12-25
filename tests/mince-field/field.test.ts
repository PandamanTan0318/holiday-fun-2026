import { describe, expect, it } from 'vitest';
import { clearing, count, KINDS, lay, says, sees, think, walk, type Field, type Kind } from '../../mince-field/src/field';
import { LAST, SIZES, STOPS } from '../../mince-field/src/words';

const seeds = Array.from({ length: 40 }, (_, i) => i * 7717 + 3);
const every = [...STOPS.map(({ spec }) => spec), ...SIZES.map(({ spec }) => spec)];
const bare = (wide: number, high: number, kind: Kind, pies: readonly number[]): Field => {
  const all = Array.from({ length: wide * high }, (_, at) => pies.includes(at));
  return { wide, high, pies: all, who: all.map((pie) => (pie ? null : kind)), clear: [0] };
};

describe('who counts what', () => {
  it('goes by the animal', () => {
    const middle = (kind: Kind) => sees({ wide: 5, high: 5 }, kind, 12);
    expect(middle('robin')).toEqual([6, 7, 8, 11, 13, 16, 17, 18]);
    expect(middle('sheep')).toEqual(middle('robin'));
    expect(middle('mole')).toEqual([7, 11, 13, 17]);
    expect(middle('hare')).toEqual([1, 3, 5, 9, 15, 19, 21, 23]);
    expect(middle('fox')).toEqual([2, 7, 10, 11, 13, 14, 17, 22]);
    expect(middle('owl')).toHaveLength(24);
  });
  it('stops at the hedge, and doesn’t come round the other side', () => {
    expect(sees({ wide: 4, high: 3 }, 'robin', 3)).toEqual([2, 6, 7]);
    expect(sees({ wide: 4, high: 3 }, 'mole', 4)).toEqual([0, 5, 8]);
  });
  it('lets a fox see right to the hedge in every field', () => {
    for (const { wide, high } of every) {
      for (let at = 0; at < wide * high; at += 1) {
        const line = Array.from({ length: wide * high }, (_, i) => i).filter((i) => i !== at && (i % wide === at % wide || Math.floor(i / wide) === Math.floor(at / wide)));
        expect(sees({ wide, high }, 'fox', at)).toEqual(line);
      }
    }
  });
  it('has sheep who can’t count past one', () => {
    expect([[], [0], [0, 1], [0, 1, 2]].map((pies) => says(bare(3, 3, 'sheep', pies), 4))).toEqual(['0', '1', 'lots', 'lots']);
    expect(count(bare(3, 3, 'sheep', [0, 1, 2]), 4)).toBe(3);
  });
});

describe('fields', () => {
  it('can always be crossed without guessing', () => {
    for (const { seed, spec } of STOPS) expect(walk(lay(spec, seed)).open.size, seed.toString()).toBe(spec.wide * spec.high - spec.pies);
    for (const { spec } of SIZES) for (const seed of seeds) expect(walk(lay(spec, seed)).open.size).toBe(spec.wide * spec.high - spec.pies);
  });
  it('are the same every time', () => {
    for (const { spec, seed } of STOPS) expect(lay(spec, seed)).toEqual(lay(spec, seed));
  });
  it('have the right number of pies, and somebody everywhere else', () => {
    for (const spec of every) {
      const field = lay(spec, 11);
      expect(field.pies.filter(Boolean)).toHaveLength(spec.pies);
      field.pies.forEach((pie, at) => expect(field.who[at] === null).toBe(pie));
      for (const at of field.clear) expect(field.pies[at]).toBe(false);
      for (const kind of field.who) if (kind) expect(spec.kinds).toContain(kind);
    }
  });
  it('introduces everybody, one at a time, before they turn up', () => {
    const met = new Set<Kind>();
    for (const { meets, spec, seed } of STOPS) {
      if (meets) met.add(meets);
      const here = new Set(lay(spec, seed).who.filter((kind) => kind !== null));
      for (const kind of here) expect(met).toContain(kind);
      if (meets) expect(here).toContain(meets);
    }
    expect([...met].sort()).toEqual([...KINDS].sort());
  });
  it('says something in the last one', () => {
    const { spec, seed } = STOPS[LAST]!;
    const field = lay(spec, seed);
    const rows = Array.from({ length: field.high }, (_, y) => Array.from({ length: field.wide }, (_, x) => (field.pies[y * field.wide + x] ? '#' : '.')).join(''));
    expect(rows.filter((row) => row.includes('#'))).toEqual(['.#..#.#.', '.#..#.#.', '.####.#.', '.#..#.#.', '.#..#.#.']);
  });
  it('clears everything round a nought, and carries on from any others', () => {
    expect(clearing(bare(4, 4, 'robin', [15]), new Set(), 0).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    expect(clearing(bare(4, 4, 'robin', [5]), new Set(), 0)).toEqual([0]);
  });
});

describe('the shepherd', () => {
  it('is right, whatever’s gone off and whoever’s been listened to', () => {
    for (const { spec } of SIZES) {
      for (const seed of seeds.slice(0, 15)) {
        const field = lay(spec, seed);
        const known: (boolean | null)[] = field.pies.map((pie, at) => (pie && (at * 31 + seed) % 5 === 0 ? true : null));
        const open = new Set<number>();
        for (const at of field.clear) for (const each of clearing(field, open, at)) open.add(each);
        for (let i = 0; i < 200; i += 1) {
          for (const at of open) known[at] = false;
          const next = think(field, known, [...open]);
          if (!next) break;
          expect(next.safe.length + next.pies.length).toBeGreaterThan(0);
          for (const at of next.safe) expect([field.pies[at], known[at]]).toEqual([false, null]);
          for (const at of next.pies) expect([field.pies[at], known[at]]).toEqual([true, null]);
          for (const at of next.pies) known[at] = true;
          if (next.safe.length) for (const each of clearing(field, open, next.safe[0]!)) open.add(each);
        }
        expect(open.size).toBe(spec.wide * spec.high - spec.pies);
      }
    }
  });
});
