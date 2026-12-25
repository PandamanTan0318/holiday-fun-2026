import { describe, expect, it } from 'vitest';
import { FAMILY, PICTURES } from '../../everybody-in/src/family';
import { lookOf } from '../../everybody-in/src/looks';
import { allIn, cross, empty, granted, happy, put, solve, spotsOf } from '../../everybody-in/src/places';

const [first, second] = [PICTURES[0]!, PICTURES[1]!];

describe.each(PICTURES.map((picture) => [picture.year, picture] as const))('%i', (year, picture) => {
  it('has a place for everybody, and in the last one, for you', () => {
    expect(spotsOf(picture)).toHaveLength(picture.people.length + (year === 2026 ? 1 : 0));
    expect(new Set(picture.people.map(({ who }) => who)).size).toBe(picture.people.length);
    for (const { who, wants } of picture.people) {
      expect(FAMILY[who].born).toBeLessThanOrEqual(year);
      expect(wants.length, who).toBeGreaterThan(0);
      if (who !== 'dog') expect(lookOf(who, year).age).toBe(year - FAMILY[who].born);
    }
  });

  it('can be done, but not by accident', () => {
    const ways = solve(picture, 1000);
    expect(ways.length).toBeGreaterThan(0);
    expect(ways.length).toBeLessThan(40);
    for (const places of ways) {
      expect(allIn(picture, places)).toBe(true);
      for (const { who } of picture.people) expect(happy(picture, places, who), who).toBe(true);
    }
  });

  it('has nobody asking for something that’s bound to happen, or for somebody who isn’t there', () => {
    const here = [...picture.people.map(({ who }) => who), ...(year === 2026 ? ['jean'] : [])];
    for (const { who, wants } of picture.people) for (const { wish } of wants) for (const [kind, whom] of Object.entries(wish)) {
      if (['beside', 'notBeside', 'awayFrom', 'behind'].includes(kind)) expect(here, `${who} ${kind}`).toContain(whom);
    }
  });
});

describe('putting people in places', () => {
  it('swaps two people, and sends somebody back to wait', () => {
    let places = put(put(empty(first), 'nan', 0), 'mum', 1);
    places = put(places, 'nan', 1);
    expect(places.slice(0, 2)).toEqual(['mum', 'nan']);
    places = put(places, 'dad', 1);
    expect(places).toEqual(['mum', 'dad', null, null, null]);
    expect(put(places, 'dad', null)).toEqual(['mum', null, null, null, null]);
    expect(put(places, 'dad', 1)).toEqual(places);
  });

  it('gives nobody an answer too soon', () => {
    const places = put(empty(second), 'mum', 3);
    expect(granted(second, places, 'mum', { beside: 'gary' })).toBeNull();
    expect(cross(second, places, 'mum')).toEqual([]);
    expect(happy(second, places, 'mum')).toBe(false);
    expect(happy(second, put(places, 'gary', 4), 'mum')).toBe(true);
    expect(cross(second, put(places, 'gary', 5), 'mum')).toHaveLength(1);
  });

  it('knows who’s in front of whom, when the rows don’t line up', () => {
    // Three at the back, and one on the rug in the middle.
    const places = put(put(empty(first), 'dad', 0), 'nan', 2);
    expect(granted(first, places, 'dad', { behind: 'nan' })).toBe(true);
    expect(granted(first, put(places, 'nan', 3), 'dad', { behind: 'nan' })).toBe(false);
    expect(granted(first, places, 'nan', { behind: 'dad' })).toBe(false);
  });

  it('counts the last gap as yours', () => {
    const last = PICTURES[PICTURES.length - 1]!;
    const places = solve(last)[0]!;
    expect(places.filter((who) => !who)).toHaveLength(1);
    expect(granted(last, places, 'len', { beside: 'jean' })).toBe(true);
    const joined = put(places, 'jean', places.indexOf(null));
    for (const { who } of last.people) expect(happy(last, joined, who)).toBe(true);
  });
});
