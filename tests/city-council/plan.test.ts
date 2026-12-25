import { describe, expect, it } from 'vitest';
import { BUILDINGS, building, EYESORE } from '../../city-council/src/buildings';
import { APPLICATIONS, begin, BRIBES, can, COWSHED, free, HAND, lowliest, make, near, opensIn, PLANS, says, SHED, TARGETS, TREE, WIDE, worthAt, type City, type Move } from '../../city-council/src/plan';
import { ENDINGS, night, rank, verse } from '../../city-council/src/words';

const at = (city: City): number[] => city.plots.flatMap((_, i) => (free(city, i) ? [i] : []));
/** Somebody sensible, who takes the best thing going each time. Another go starts somewhere else. */
function sensible(seed: number, keep: boolean, go = 0): City {
  let city = begin(seed);
  if (go) city = make(city, { do: 'build', card: 0, at: at(city)[go]! }, seed);
  while (city.plan < PLANS && !city.lost) {
    let best: Move = { do: 'shed', keep };
    let most = -Infinity;
    if (!city.asking)
      city.hand.forEach((id, card) => {
        for (const plot of at(city)) {
          const worth = worthAt(city, id, plot);
          if (worth > most) [most, best] = [worth, { do: 'build', card, at: plot }];
        }
      });
    city = make(city, best, seed);
  }
  return city;
}
const empty = (some: Record<number, string>): City => ({ ...begin(1), plots: begin(1).plots.map((_, i) => some[i] ?? null) });

describe('the map', () => {
  it('starts with a shed in it and somewhere to build', () => {
    const city = begin(3);
    expect(city.plots[SHED]).toBe(COWSHED);
    expect(city.hand).toHaveLength(HAND);
    expect(city.hand.length + city.pile.length).toBe(APPLICATIONS[0]);
    expect(at(city).length).toBeGreaterThanOrEqual(APPLICATIONS[0] + 1);
  });
  it('has corners in what’s next to what, and doesn’t go round the edges', () => {
    expect(near(0)).toEqual([1, WIDE, WIDE + 1]);
    expect(near(WIDE + 1)).toHaveLength(8);
  });
});

describe('what things are worth', () => {
  it('starts at 1, and adds what each neighbour’s worth', () => {
    expect(worthAt(empty({}), 'terrace', 9)).toBe(1);
    const likes = building('terrace').likes.green!;
    expect(worthAt(empty({ 0: TREE }), 'terrace', 9)).toBe(1 + likes);
    expect(says(empty({ 0: TREE, 63: TREE }), 'terrace', 9)).toEqual([{ at: 0, worth: likes }]);
  });
  it('is spoilt by the shed, unless it’s green', () => {
    expect(says(empty({ 0: COWSHED }), 'terrace', 9)).toEqual([{ at: 0, worth: EYESORE }]);
    expect(says(empty({ 0: COWSHED }), 'olives', 9)).toEqual([]);
  });
});

describe('deciding', () => {
  it('builds, and brings the next application', () => {
    const city = begin(3);
    const [plot] = at(city);
    const next = make(city, { do: 'build', card: 1, at: plot! }, 3);
    expect(next.plots[plot!]).toBe(city.hand[1]);
    expect(next.score).toBe(worthAt(city, city.hand[1]!, plot!));
    expect(next.hand).toHaveLength(HAND);
    expect(can(next, { do: 'build', card: 0, at: plot! })).toBe(false);
  });
  it('sends one back in each plan', () => {
    const city = make(begin(3), { do: 'refuse', card: 0 }, 3);
    expect(city.refused).toBe(true);
    expect(can(city, { do: 'refuse', card: 0 })).toBe(false);
  });
  it('won’t build off the plan, on the shed, or with a card that isn’t there', () => {
    const city = begin(3);
    const later = city.plots.findIndex((_, i) => opensIn(i) > 0);
    for (const move of [{ do: 'build', card: 0, at: later }, { do: 'build', card: 0, at: SHED }, { do: 'build', card: 7, at: at(city)[0]! }, { do: 'shed', keep: false }] as const) expect(can(city, move)).toBe(false);
  });
  it('stops when a plan falls short', () => {
    let city = begin(3);
    // The worst of everything, all the way.
    while (!city.lost && !city.asking && city.plan < PLANS) {
      const all = city.hand.flatMap((id, card) => at(city).map((plot) => ({ card, plot, worth: worthAt(city, id, plot) })));
      const { card, plot } = all.reduce((a, b) => (b.worth < a.worth ? b : a));
      city = make(city, { do: 'build', card, at: plot }, 3);
    }
    expect(city.lost).toBe(true);
    expect(city.score).toBeLessThan(TARGETS[0]);
  });
});

describe('a whole city', () => {
  it('can be finished by somebody sensible, shed or no shed', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      for (const keep of [true, false]) {
        const city = [0, 1, 2].map((go) => sensible(seed, keep, go)).find((each) => !each.lost) ?? sensible(seed, keep);
        expect({ seed, keep, lost: city.lost }).toEqual({ seed, keep, lost: false });
        expect(city.plots[SHED] === COWSHED).toBe(keep);
      }
    }
  });
  it('ends at the shed if there is one, and never at the inn', () => {
    expect(lowliest(sensible(3, true))).toBe(SHED);
    for (let seed = 1; seed <= 25; seed += 1) expect(ENDINGS).toContain(sensible(seed, false).plots[lowliest(sensible(seed, false))]);
    expect(ENDINGS).not.toContain('inn');
  });
  it('offers more for the shed each time', () => expect([...BRIBES].sort((a, b) => a - b)).toEqual([...BRIBES]));
});

describe('the words', () => {
  it('has something for everywhere it could end up', () => {
    for (const id of ENDINGS) {
      expect(night(id, 2).every((line) => line.length > 10)).toBe(true);
      expect(verse(id)).toMatch(/^stood a lowly \w/);
    }
    expect(new Set(ENDINGS.map(verse)).size).toBe(ENDINGS.length);
  });
  it('knocks on every inn there is, up to three', () => {
    expect([0, 1, 2, 3, 4].map((inns) => night('shed', inns).length)).toEqual([5, 5, 6, 7, 7]);
  });
  it('has letters for everything', () => {
    for (const { cheer, moan, pitch } of BUILDINGS) expect([cheer, moan, pitch].every(Boolean)).toBe(true);
    expect(rank(TARGETS[4])).toBe('a perfectly good town');
    expect(rank(300)).toBe('New Town of the Year');
  });
});
