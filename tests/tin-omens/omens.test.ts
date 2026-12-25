import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ECHOES, echoes, MONTHS, OMENS, SPIEL, verdict, type OmenName } from '../../tin-omens/src/omens';
import { BLANK, readAlmanac } from '../../tin-omens/src/store';
import { comesUp, compare, isThere, isUpsideDown, nearest, push, warmth } from '../../tin-omens/src/turn';
import { seededRandom } from '../helpers/random';

const DEGREE = Math.PI / 180;
const monthOf = (name: OmenName): number => MONTHS.findIndex(({ front, side }) => front === name || side === name);

describe('the omens', () => {
  it('each belong to one month, which offers two different kinds of year', () => {
    expect(MONTHS.flatMap(({ front, side }) => [front, side]).sort()).toEqual(Object.keys(OMENS).sort());
    for (const { name, front, side } of MONTHS) expect(OMENS[front].kind, name).not.toBe(OMENS[side].kind);
    expect(SPIEL).toHaveLength(MONTHS.length);
  });

  it('only talk about earlier months', () => {
    for (const [before, after] of ECHOES) expect(monthOf(before), `${before} and ${after}`).toBeLessThan(monthOf(after));
    // Nobody should reach December without one.
    expect(new Set(ECHOES.map(([, after]) => after)).size).toBeGreaterThan(14);
  });

  it('remember what you kept, latest first and never more than twice', () => {
    const kept: (OmenName | null)[] = MONTHS.map(() => null);
    kept[1] = 'heart';
    kept[11] = 'cat';
    expect(echoes(kept, 11)).toEqual(['It was the cat, in February.']);
    kept[3] = 'fish';
    kept[10] = 'house';
    expect(echoes(kept, 11)).toEqual(['It turns out it’s her house.', 'So that’s where the fish went.']);
    expect(echoes(kept, 5)).toEqual([]);
  });

  it('name the year after the commonest kind, unless there’s a tie', () => {
    expect(verdict(['boot', 'boat', 'key']).title).toBe('A year of going away');
    expect(verdict(['boot', 'key']).title).toBe('A year of a bit of everything');
    const titles = new Set<string>();
    for (let n = 0; n < 4096; n++) titles.add(verdict(MONTHS.map(({ front, side }, i) => ((n >> i) & 1 ? front : side))).title);
    expect(titles.size).toBe(6);
  });
});

describe('turning the tin', () => {
  it('knows both shadows, from in front and from behind', () => {
    for (const [degrees, side, behind] of [[0, 'front', false], [180, 'front', true], [90, 'side', false], [-90, 'side', true]] as const) {
      const close = nearest(push(new Quaternion(), degrees * DEGREE, 0))!;
      expect([close.side, close.behind]).toEqual([side, behind]);
      expect(close.off).toBeCloseTo(0);
      expect(close.lean).toBeCloseTo(0);
      expect(isThere(close)).toBe(true);
    }
    // The lump's own z axis has to point right for the side shadow to be the right way round.
    const { turn } = compare(new Quaternion(), ['side'])[0]!;
    expect(new Vector3(0, 0, 1).applyQuaternion(turn).x).toBeCloseTo(1);
  });

  it('forgives a little, and more for a lean', () => {
    const at = (across: number, down: number, round: number) => nearest(push(new Quaternion(), across * DEGREE, down * DEGREE, round * DEGREE))!;
    expect(isThere(at(6, 5, 0))).toBe(true);
    expect(isThere(at(0, 0, 15))).toBe(true);
    expect(at(0, 0, 15).lean).toBeCloseTo(-15 * DEGREE);
    expect(isThere(at(11, 0, 0))).toBe(false);
    expect(isThere(at(0, 0, 25))).toBe(false);
    expect(isUpsideDown(at(0, 0, 180))).toBe(true);
    expect(isUpsideDown(at(0, 0, 0))).toBe(false);
  });

  it('gets warmer all the way in', () => {
    const warm = [45, 35, 25, 15, 5].map((degrees) => warmth(nearest(push(new Quaternion(), degrees * DEGREE, 0), ['front'])!));
    expect([...warm].sort((a, b) => a - b)).toEqual(warm);
    expect(new Set(warm).size).toBe(5);
    expect(warm[4]).toBeGreaterThan(0.95);
  });

  it('starts well away from both, and further off as the year goes on', () => {
    const chance = seededRandom(9);
    const leans = MONTHS.map((_, month) => {
      let sum = 0;
      for (let n = 0; n < 60; n++) {
        const close = nearest(comesUp(month, chance))!;
        expect(close.off).toBeGreaterThan(29 * DEGREE);
        sum += Math.abs(close.lean);
      }
      return sum;
    });
    expect(leans[0]).toBeCloseTo(0);
    expect(leans[11]).toBeGreaterThan(leans[2]!);
  });

  it('can always be read by asking', () => {
    const chance = seededRandom(4);
    for (let n = 0; n < 200; n++) {
      let turn = comesUp(n % 12, chance);
      for (let asked = 0; asked < 5; asked++) turn = turn.clone().slerp(nearest(turn, ['side'])!.turn, 0.62);
      expect(isThere(nearest(turn, ['side'])!)).toBe(true);
    }
  });
});

describe('the almanac', () => {
  it('keeps what makes sense and drops the rest', () => {
    expect(readAlmanac(JSON.stringify({ kept: ['key', 'heart', 'cat', 'fish'], last: 'chair', found: ['cat', 'nonsense', 4], years: 2 }))).toEqual({ kept: ['key', 'heart'], last: null, found: ['key', 'heart', 'cat'], years: 2 });
    const kept = MONTHS.map(({ front }) => front);
    expect(readAlmanac(JSON.stringify({ kept, last: 'chair' })).last).toBe('chair');
    expect(readAlmanac(JSON.stringify({ kept: [...kept, 'cat'], last: 'cat', years: -1 }))).toMatchObject({ kept, last: null, years: 0 });
  });

  it.each([null, '', 'null', '[]', '7', '{"kept":{}}', '{"kept":[["key"]],"found":"key"}'])('starts again from %j', (saved) => expect(readAlmanac(saved)).toEqual(BLANK));
});
