import { describe, expect, it } from 'vitest';
import { covers, fits, grumbles, packings, settle, size, squares, turns, type Packed } from '../../driving-home/src/boot';
import { IDS, THINGS, type ThingId } from '../../driving-home/src/things';

const at = (id: ThingId, x: number, y: number, turn = 0): Packed => ({ id, x, y, turn });
const BOX = ['.ooo.', '.....', '.....', '.....'];
const rules = (...packed: Packed[]) => grumbles(BOX, packed).map(({ id, rule, other }) => [id, rule, other].filter(Boolean).join(' '));

describe('turning', () => {
  it('goes clockwise, and comes back after four', () => {
    expect(squares('hockey', 0).join(' ')).toBe('0,0 0,1 0,2 1,2');
    expect(squares('hockey', 1).join(' ')).toBe('0,0 1,0 2,0 0,1');
    expect(size('hockey', 1)).toEqual([3, 2]);
    for (const id of IDS)
      for (const turn of [0, 1, 2, 3]) {
        const [w, h] = size(id, turn);
        expect(squares(id, turn).every(([x, y]) => x >= 0 && y >= 0 && x < w && y < h)).toBe(true);
        expect(squares(id, turn)).toHaveLength(squares(id, 0).length);
      }
  });
  it('knows which turns make no difference', () => {
    expect(turns('cushion')).toEqual([0]);
    expect(turns('ladder')).toEqual([0, 1]);
    expect(turns('hockey')).toEqual([0, 1, 2, 3]);
    expect(turns('lamp')).toEqual([0]);
  });
});
describe('the boot', () => {
  it('has edges, corners and things in it', () => {
    expect(fits(['#.', '..'], [], at('sprout', 0, 0))).toBe(false);
    expect(fits(['#.', '..'], [], at('sprout', 1, 0))).toBe(true);
    expect(fits(['#.', '..'], [], at('sprout', 2, 0))).toBe(false);
    expect(fits(BOX, [at('sprout', 1, 3)], at('holdall', 0, 3))).toBe(false);
    expect(fits(BOX, [at('holdall', 1, 3)], at('holdall', 0, 3))).toBe(true);
  });
  it('lets things drop until they land', () => {
    const [case_, sprout] = settle(BOX, [at('suitcase', 0, 0), at('sprout', 2, 3)]);
    expect([case_!.y, sprout!.y]).toEqual([1, 3]);
    expect(settle(['...', '.#.', '...'], [at('sprout', 1, 0)])[0]!.y).toBe(0);
  });
  it('drops things that are only holding each other up', () => {
    // A horse and an upside down horse, hooked together with nothing under them.
    const down = settle(['.....', '.....', '.....', '.....', '.....', '.....'], [at('antlers', 0, 0), at('sprout', 1, 0)]);
    expect(down.map(({ y }) => y)).toEqual([4, 4]);
  });
});
describe('grumbling', () => {
  it('minds being the wrong way up, or underneath', () => {
    expect(rules(at('trifle', 0, 3))).toEqual([]);
    expect(rules(at('trifle', 0, 2, 1))).toEqual(['trifle up']);
    expect(rules(at('trifle', 0, 3), at('sprout', 1, 2))).toEqual(['trifle bare sprout']);
  });
  it('minds being on things', () => {
    expect(rules(at('cake', 0, 3))).toEqual([]);
    expect(rules(at('cake', 0, 2), at('suitcase', 0, 3))).toContain('cake floor suitcase');
  });
  it('minds the window', () => {
    expect(rules(at('penguin', 1, 0))).toEqual([]);
    expect(rules(at('penguin', 1, 1))).toEqual(['penguin at']);
    expect(rules(at('secret', 0, 1))).toEqual([]);
    expect(rules(at('secret', 0, 0))).toEqual(['secret away']);
  });
  it('minds the neighbours, but not round corners', () => {
    expect(rules(at('cat', 0, 2), at('goldfish', 2, 3))).toEqual(['goldfish apart cat']);
    expect(rules(at('cat', 0, 2), at('goldfish', 2, 1))).toEqual([]);
    expect(rules(at('grandad', 0, 2), at('teeth', 2, 2))).toEqual([]);
    expect(rules(at('grandad', 0, 2), at('teeth', 3, 3))).toEqual(['teeth beside grandad']);
  });
  it('always has something to say about it afterwards', () => {
    for (const id of IDS) {
      const { up, bare, floor, window, apart, beside, sorry } = THINGS[id];
      if (up || bare || floor || window || apart || beside) expect(sorry, id).toBeTruthy();
    }
  });
});
describe('finding a way to pack it', () => {
  it('fills the boot and upsets nobody', () => {
    const all = [...packings(['.oo.', '....', '....'], ['suitcase', 'holdall', 'hockey'])];
    expect(all).toHaveLength(6);
    for (const each of all) expect(new Set(each.flatMap(covers).map(String)).size).toBe(12);
  });
  it('gives up when there’s no way', () => {
    expect([...packings(['..', '..'], ['crackers'])]).toEqual([]);
    expect([...packings(['..', '..'], ['suitcase'])]).toEqual([]);
  });
});
