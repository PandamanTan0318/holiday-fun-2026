import { describe, expect, it } from 'vitest';
import { eveningOf } from '../../seen-gerald/src/evenings';
import { describe as inWords, fits } from '../../seen-gerald/src/looks';
import { EVERYBODY, SUNDAYS } from '../../seen-gerald/src/lost';
import { HIDES, Market, PICKLES, type Person } from '../../seen-gerald/src/market';
import { CAROUSEL, hidden, onIce, WIDE } from '../../seen-gerald/src/places';

const open = (number: number): Market => new Market(eveningOf(number), number);
const numbers = Array.from({ length: 24 }, (_, i) => i + 1);

/** Find everyone who is lost, in the order they are asked after. */
function findAll(market: Market): void {
  for (let i = 0; market.wanted.length && i < 20; i++) {
    const { id } = market.wanted[0]!;
    expect(market.spot(market.whereIs(id)!)).toBe(true);
    market.sendHome(id);
  }
}

describe.each(numbers)('evening %i', (number) => {
  const market = open(number);
  const lost = market.people.filter((person): person is Person & { lost: NonNullable<Person['lost']> } => !!person.lost);

  it('has eight people to find, and only one who answers to each description', () => {
    expect(lost).toHaveLength(8);
    for (const { lost: { traits, id } } of lost) {
      expect(market.people.filter(({ look }) => fits(look, traits)).map((person) => person.lost?.id)).toEqual([id]);
    }
  });

  it('hides nobody completely', () => {
    for (const person of lost) {
      if (person.move.kind !== 'stand') continue;
      expect(hidden(person), person.lost.id).toBe(false);
      const inFront = market.people.filter(({ move, x, y }) => move.kind === 'stand' && y > person.y && y < person.y + 50 && Math.abs(x - person.x) < 22);
      expect(inFront.map((other) => other.role), person.lost.id).toEqual([]);
    }
  });

  it('starts with nobody in the way, for those who see it stand still', () => {
    for (const { x, y } of [...market.dens, ...lost.filter(({ move }) => move.kind !== 'ride')]) {
      expect(market.people.filter((other) => !other.bust && other.move.kind !== 'ride' && other.y > y && other.y < y + 50 && Math.abs(other.x - x) < 22)).toHaveLength(0);
    }
  });

  it('is crowded, with pickles, and Gerald in the open', () => {
    expect(market.people.length).toBeGreaterThan(480);
    expect(market.pickles).toHaveLength(PICKLES);
    for (const den of market.dens) expect(hidden(den) || onIce(den)).toBe(false);
  });
});

describe('the lost', () => {
  it('are never under the roof of the carousel, or behind it', () => {
    for (let number = 1; number <= 120; number++) {
      const market = open(number);
      const all = [...market.dens, ...market.people.filter(({ lost, move }) => lost && move.kind === 'stand')];
      for (const { x, y } of all) expect(Math.abs(x - CAROUSEL.x) < 225 && y > 640 && y < 820, `evening ${number}`).toBe(false);
    }
  });

  it('only say what makes sense that evening', () => {
    for (let number = 1; number <= 120; number++) {
      const { lost, twist } = eveningOf(number);
      for (const { only } of lost) expect(only ?? twist).toBe(twist);
    }
  });

  it('have names and descriptions of their own', () => {
    expect(new Set(EVERYBODY.map(({ id }) => id)).size).toBe(32);
    for (const { lost } of SUNDAYS) {
      expect(lost).toHaveLength(8);
    }
  });

  it('are asked after three at a time, and Gerald last', () => {
    const market = open(1);
    const last = market.whereIs(market.evening.lost[7]!.id)!;
    expect(market.wanted).toHaveLength(3);
    expect(market.spot(last)).toBe(false);
    expect(market.spotGerald()).toBe(false);
    findAll(market);
    expect(market.foundCount).toBe(8);
    expect(market.geraldWanted).toBe(true);
  });
});

describe('Gerald', () => {
  it('runs off twice, leaving prints that lead to him, and then comes home', () => {
    const market = open(2);
    findAll(market);
    for (let i = 1; i < HIDES; i++) {
      expect(market.spotGerald()).toBe(true);
      expect(market.spotGerald()).toBe(false);
      for (let t = 0; market.gerald.running && t < 2000; t++) market.advance(1 / 60);
      expect(market.gerald.running).toBe(false);
      const end = market.trail().at(-1)!;
      expect(Math.hypot(end.x - market.gerald.x, end.y - market.gerald.y)).toBeLessThan(40);
      expect(market.at({ x: market.gerald.x, y: market.gerald.y - 10 })).toBe('gerald');
    }
    expect(market.finished).toBe(false);
    market.spotGerald();
    expect(market.finished).toBe(true);
    expect(market.lateness).toBe(1);
  });
});

describe('an evening', () => {
  it('can be picked up where it was left', () => {
    const market = open(3);
    const [first, second] = market.evening.lost;
    market.restore({ found: [first!.id, second!.id, 'nobody'], sightings: 2, pickles: [0, 99] });
    expect(market.foundCount).toBe(2);
    expect(market.sightings).toBe(0);
    expect(market.pickles.filter(({ found }) => found)).toHaveLength(1);
    expect(market.wanted.map(({ id }) => id)).not.toContain(first!.id);
  });

  it('is the same every time', () => {
    const sketch = (market: Market) => market.people.map(({ x, y, look }) => [x, y, inWords(look)]);
    expect(sketch(open(7))).toEqual(sketch(open(7)));
    expect(sketch(open(7))).not.toEqual(sketch(open(8)));
  });

  it('keeps everyone inside the market', () => {
    const market = open(5);
    for (let t = 0; t < 600; t++) market.advance(0.1);
    for (const person of market.people) {
      if (person.role === 'flyer') continue;
      expect(person.x).toBeGreaterThan(0);
      expect(person.x).toBeLessThan(WIDE);
    }
  });
});

describe('excitement', () => {
  it('passes without anyone moving', () => {
    const market = open(1);
    const [person] = market.people;
    person!.joy = 0.4;
    const { x } = person!;
    expect(market.calmDown(0.3)).toBe(true);
    market.calmDown(0.3);
    expect(market.calmDown(0.3)).toBe(false);
    expect(person!.x).toBe(x);
  });
});
