import { describe, expect, it } from 'vitest';
import { height, onChart, route, sails, type Point } from '../../three-ships/src/chart';
import { behind, between, bodies, BUMPS, crossingsOf, Harbour, listens, NAMES, REACH, type Flag, type News, type Ship } from '../../three-ships/src/harbour';
import { ALWAYS, berthsOf, WATCHES, type Kind, type Watch } from '../../three-ships/src/watches';
import { SHIPS } from '../../three-ships/src/words';
import { seededRandom } from '../helpers/random';
import { pilot } from './pilot';

const every = [...WATCHES, ALWAYS].map((watch) => [watch.id, watch] as const);
const quiet: Watch = { ...WATCHES[3]!, ships: 0, passes: [], swans: 0 };

/** A harbour with only these in it, in open water. */
function put(...ships: readonly (Partial<Ship> & { kind: Kind; flag: Flag; x: number; y: number })[]): Harbour {
  const harbour = new Harbour({ ...quiet, ships: 99, gaps: [9999, 9999], sea: 200 }, seededRandom(4));
  harbour.step(0);
  ships.forEach((ship, i) => harbour.ships.push({ id: 100 + i, way: 0, line: [], bound: -1, wake: [[ship.x, ship.y]], grace: 0, arrived: true, name: i, ...ship }));
  return harbour;
}
function run(harbour: Harbour, seconds: number): News[] {
  const news: News[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    // Nobody else today.
    harbour.coming.length = 0;
    harbour.step(1 / 60);
    news.push(...harbour.tell());
  }
  return news;
}

describe.each(every)('%s', (_, watch) => {
  const berths = berthsOf(watch);
  it('has every jetty on the shore, on the chart, and clear of the others', () => {
    for (const { foot, end } of berths) {
      expect(height(...foot)).toBeGreaterThan(watch.sea - 3);
      expect(sails(watch.sea, ...end, 12)).toBe(true);
      expect(onChart(...end, 40)).toBe(true);
      for (const other of berths) if (other.end !== end) expect(Math.hypot(other.end[0] - end[0], other.end[1] - end[1])).toBeGreaterThan(REACH * 2);
    }
  });
  it('has a way straight through for the three ships', () => {
    expect(crossingsOf(watch.sea, berths).length).toBeGreaterThan(3);
  });
  it('has every jetty joined up by sea', () => {
    for (const { end } of berths) for (const other of berths) expect(route(watch.sea, end, other.end)).not.toBeNull();
  });
});

describe('the mornings', () => {
  it('get wetter', () => {
    WATCHES.forEach((watch, i) => i && expect(watch.sea).toBeGreaterThan(WATCHES[i - 1]!.sea));
    expect(NAMES).toBe(SHIPS.length);
  });

  it.each(WATCHES.map((watch) => [watch.id, watch] as const))('%s can be done, with care', (_, watch) => {
    for (const seed of [11, 12]) {
      const harbour = pilot(watch, seed);
      expect(harbour.over).toBe('won');
      expect(harbour.landed).toBe(watch.ships + Number(watch.id === 'eleven'));
      expect(harbour.time).toBeLessThan(240);
    }
  }, 30000);

  it('can’t be done by drawing everybody the shortest line, by the end', () => {
    const lost = [1, 2, 3, 4, 5, 6, 7, 8].filter((seed) => pilot(WATCHES[6]!, seed, false).over === 'lost');
    expect(lost.length).toBeGreaterThan(2);
  }, 30000);
});

describe('a line', () => {
  it('is followed to the jetty, and only the right one', () => {
    const harbour = put({ kind: 'ship', flag: 'berry', x: 400, y: 400 });
    const ship = harbour.ships[0]!;
    const right = harbour.berths.find(({ goods }) => goods === 'berry')!;
    const wrong = harbour.berths.find(({ goods }) => goods !== 'berry')!;
    expect(harbour.draw(ship, ...wrong.end)).toBe('on');
    harbour.begin(ship);
    expect(harbour.draw(ship, ...right.end)).toBe('done');
    expect(ship.line.at(-1)).toEqual(right.end);
    const news = run(harbour, 30);
    expect(news.map(({ what }) => what)).toEqual(['in']);
    expect(harbour.landed).toBe(1);
  });

  it('stops at the shore', () => {
    const harbour = new Harbour(quiet, seededRandom(1));
    const ship: Ship = { id: 1, kind: 'ship', flag: 'star', x: 290, y: 430, way: 0, line: [], bound: -1, wake: [[290, 430]], grace: 0, arrived: true, name: 0 };
    harbour.ships.push(ship);
    expect(harbour.draw(ship, 395, 430)).toBe('shore');
    for (const [x, y] of ship.line) expect(height(x, y)).toBeLessThan(quiet.sea + 0.01);
  });

  it('sends a ferry back out again, and home', () => {
    const harbour = put({ kind: 'ferry', flag: 'berry', x: 400, y: 600 });
    harbour.plot(harbour.ships[0]!, harbour.home(harbour.ships[0]!)!);
    const news = run(harbour, 30);
    expect(news.map(({ what }) => what)).toEqual(['in', 'out']);
    expect(harbour.landed).toBe(0);
    const [ferry] = harbour.ships;
    expect(ferry!.flag).toBe('home');
    expect(harbour.plot(ferry!, harbour.home(ferry!)!)).toBe(true);
    expect(run(harbour, 40).map(({ what }) => what)).toEqual(['gone']);
    expect(harbour.landed).toBe(1);
  });
});

describe('two at once', () => {
  it('bump if they touch, and are let off for a moment after', () => {
    const harbour = put({ kind: 'ship', flag: 'berry', x: 300, y: 400 }, { kind: 'ship', flag: 'star', x: 400, y: 400, way: Math.PI });
    const news = run(harbour, 3);
    expect(news.map(({ what }) => what)).toEqual(['bump']);
    expect(harbour.bumps).toBe(1);
    expect(Math.cos(harbour.ships[0]!.way)).toBeLessThan(0);
  });

  it('near miss, once, if they only just don’t', () => {
    const harbour = put({ kind: 'ship', flag: 'berry', x: 300, y: 400 }, { kind: 'ship', flag: 'star', x: 420, y: 441, way: Math.PI });
    expect(run(harbour, 6).map(({ what }) => what)).toEqual(['near']);
    expect([harbour.nears, harbour.bumps]).toEqual([1, 0]);
  });

  it('are nobody’s business with room between them', () => {
    const harbour = put({ kind: 'ship', flag: 'berry', x: 300, y: 380 }, { kind: 'ship', flag: 'star', x: 420, y: 441, way: Math.PI });
    expect(run(harbour, 6)).toEqual([]);
  });

  it('counts the logs behind a tug', () => {
    const wake: Point[] = Array.from({ length: 30 }, (_, i) => [400 - i * 3, 400]);
    const harbour = put({ kind: 'tug', flag: 'berry', x: 400, y: 400, wake }, { kind: 'skiff', flag: 'star', x: 340, y: 420 });
    const [tug, skiff] = harbour.ships as [Ship, Ship];
    expect(behind(tug, 36)).toEqual([364, 400]);
    expect(bodies(tug)).toHaveLength(3);
    expect(between(tug, skiff).gap).toBeLessThan(0);
  });

  it(`stops after ${BUMPS}`, () => {
    const harbour = put({ kind: 'ship', flag: 'berry', x: 300, y: 400 });
    harbour.bumps = BUMPS;
    harbour.step(0.1);
    expect(harbour.over).toBe('lost');
  });
});

it('has nobody lost off the edge, and nobody with the same name, however badly it goes', () => {
  for (let seed = 0; seed < 12; seed++) {
    const harbour = new Harbour({ ...WATCHES[6]!, ships: 24 }, seededRandom(seed));
    const names = new Set<number>();
    let three = 0;
    for (let t = 0; t < 200 * 30; t++) {
      harbour.bumps = 0;
      harbour.step(1 / 30);
      for (const news of harbour.tell()) if (news.what === 'passing' && news.ship.kind === 'three') three++;
      for (const ship of harbour.ships.filter(listens)) {
        if (!onChart(ship.x, ship.y, -30)) throw new Error(`${ship.kind} at ${ship.x}, ${ship.y}`);
        names.add(ship.name);
        // Get rid of a few, so that there are always more.
        if (t % 300 === 0) harbour.plot(ship, harbour.home(ship)!);
      }
    }
    expect(names.size).toBeGreaterThan(8);
    expect(three).toBeGreaterThan(0);
  }
}, 20000);

it('never has the ones that won’t be told running into each other', () => {
  for (let seed = 0; seed < 25; seed++) {
    const harbour = new Harbour(WATCHES[3]!, seededRandom(seed));
    for (let t = 0; t < 100 * 30; t++) {
      harbour.step(1 / 30);
      for (const news of harbour.tell()) if (news.what === 'bump' && !listens(news.ship)) expect(listens(news.other)).toBe(true);
      expect(harbour.ships.filter((ship) => !listens(ship)).length).toBeLessThan(2);
      // Everybody else is let off, straight away.
      for (const ship of harbour.ships.filter(listens)) harbour.ships.splice(harbour.ships.indexOf(ship), 1);
    }
  }
});

it('knows which jetty’s meant by its flag', () => {
  const harbour = put({ kind: 'ship', flag: 'berry', x: 400, y: 400 });
  const right = harbour.berths.find(({ goods }) => goods === 'berry')!;
  const wrong = harbour.berths.find(({ goods }) => goods !== 'berry')!;
  expect(harbour.meant(harbour.ships[0]!, right.foot[0] + 12, right.foot[1] - 30)).toBe(right);
  expect(harbour.meant(harbour.ships[0]!, ...wrong.end)).toBeNull();
});

it('keeps anybody without a line on the chart and off the land', () => {
  const harbour = new Harbour({ ...WATCHES[2]!, passes: [], most: 4 }, seededRandom(9));
  let ashore = 0;
  let checks = 0;
  for (let t = 0; t < 90 * 60; t++) {
    harbour.bumps = 0;
    harbour.step(1 / 60);
    for (const ship of harbour.ships.filter((one) => listens(one) && one.arrived)) {
      checks++;
      if (!onChart(ship.x, ship.y) || !sails(harbour.sea, ship.x, ship.y, 0)) ashore++;
    }
  }
  expect(checks).toBeGreaterThan(5000);
  expect(ashore / checks).toBeLessThan(0.005);
});
