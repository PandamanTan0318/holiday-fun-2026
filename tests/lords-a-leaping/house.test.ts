import { describe, expect, it } from 'vitest';
import { COURSES } from '../../lords-a-leaping/src/dishes';
import { box, HIGH } from '../../lords-a-leaping/src/ground';
import { type Dish, House, LATE, LORDS, replay } from '../../lords-a-leaping/src/house';
import { CONCLUSIONS, PEERS } from '../../lords-a-leaping/src/lords';
import { BLANK, cleared, merge, nextUp, open, reached, readMinutes, record } from '../../lords-a-leaping/src/store';
import { SITTINGS } from './sittings';

const flat = (more: Partial<Dish> = {}): Dish => ({
  shapes: [box(0, 150, 384, HIGH)],
  tureen: { x: 60, y: 130, way: 1 },
  door: { x: 370, y: 20 },
  titles: { seal: 9, rolls: 9, rod: 9, tin: 9, robes: 9, bath: 9, stool: 9, sack: 9 },
  ...more,
});
const wait = (house: House, until: () => boolean, most = 3000): void => {
  for (let i = 0; i < most && !until(); i++) house.step();
  expect(until()).toBe(true);
};
const landed = (house: House): void => wait(house, () => house.lords[0]!.state === 'walking');

describe('the dishes', () => {
  it.each(COURSES)('$name can be cleared with all ten', (course) => {
    const orders = SITTINGS[course.id]!;
    const house = replay(course, orders, LATE);
    expect(house.home).toBe(LORDS);
    expect(house.orders).toEqual(orders);
  });
  it.each(COURSES)('$name can’t be cleared by doing nothing', (course) => {
    expect(replay(course, [], 6000).home).toBeLessThan(course.quorum);
  });
  it('has something for everybody to conclude', () => {
    const said = COURSES.flatMap(({ id }) => CONCLUSIONS[id]);
    expect(said).toHaveLength(COURSES.length * PEERS.length);
    expect(new Set(said).size).toBe(said.length);
  });
});

describe('a lord', () => {
  it('turns round at a wall and at the edge of the dish', () => {
    const house = new House(flat({ shapes: [box(0, 150, 384, HIGH), box(100, 100, 110, 150)] }));
    landed(house);
    wait(house, () => house.lords[0]!.way === -1);
    expect(house.lords[0]!.x).toBeLessThan(100);
    wait(house, () => house.lords[0]!.way === 1);
    expect(house.lords[0]!.x).toBeLessThan(3);
  });
  it('goes home in a huff after a long fall, unless there’s wool or a lot of robe', () => {
    const cliff = flat({ shapes: [box(0, 50, 100, 60), box(0, 200, 384, HIGH)], tureen: { x: 60, y: 30, way: 1 } });
    const plain = new House(cliff);
    wait(plain, () => plain.lords[0]!.state === 'gone');
    expect(plain.lords[0]!.woe).toBe('fell');
    const robed = new House(cliff);
    landed(robed);
    robed.give(0, 'robes');
    wait(robed, () => robed.lords[0]!.y === 200 && robed.lords[0]!.state === 'walking');
    const wool = new House(cliff);
    (wool.sacks as { x: number; y: number }[]).push({ x: plain.lords[0]!.x, y: 200 });
    wait(wool, () => wool.lords[0]!.y === 200 && wool.lords[0]!.state === 'walking');
  });
  it('gets wet without a bath, and crosses with one', () => {
    const lake = flat({ shapes: [box(0, 150, 120, HIGH), box(120, 190, 200, HIGH), box(200, 150, 384, HIGH)], pools: [{ left: 120, right: 200, top: 156, bottom: 190 }] });
    const house = new House(lake);
    landed(house);
    house.give(0, 'bath');
    wait(house, () => house.lords[1]!.woe === 'wet');
    wait(house, () => house.lords[0]!.x > 210 && house.lords[0]!.state === 'walking');
  });
  it('is singed by a candle, which a bath puts out', () => {
    const house = new House(flat({ candles: [{ x: 120, y: 150 }] }));
    wait(house, () => house.lords[0]!.woe === 'singed');
    house.give(1, 'bath');
    wait(house, () => !house.candles[0]!.lit);
    wait(house, () => house.lords[2]!.x > 130);
  });
});

describe('an honour', () => {
  it('runs out', () => {
    const house = new House(flat({ titles: { robes: 1 } }));
    landed(house);
    expect(house.give(0, 'bath')).toBe(false);
    expect(house.give(0, 'robes')).toBe(true);
    expect(house.left.robes).toBe(0);
    expect(house.refuses(house.lords[0]!, 'robes')).not.toBeNull();
  });
  it('is put off until there’s a floor, and nothing is wasted by asking twice', () => {
    const house = new House(flat());
    wait(house, () => house.lords[0]!.state === 'leaping');
    expect(house.give(0, 'seal')).toBe(true);
    expect(house.give(0, 'seal')).toBe(false);
    wait(house, () => house.lords[0]!.state === 'sealed');
  });
  it('turns everybody back at a seal until it goes home', () => {
    const house = new House(flat());
    wait(house, () => house.lords[0]!.x > 100);
    house.give(0, 'seal');
    wait(house, () => house.lords[1]!.way === -1);
    expect(house.relieve(1)).toBe(false);
    expect(house.relieve(0)).toBe(true);
    expect(house.lords[0]!).toMatchObject({ state: 'walking', way: -1 });
  });
  it('knocks through snow, and not through gold', () => {
    for (const [kind, through] of [['soft', true], ['gilt', false]] as const) {
      const house = new House(flat({ shapes: [box(0, 150, 384, HIGH), box(120, 90, 150, 150, kind)] }));
      landed(house);
      house.give(0, 'rod');
      wait(house, () => (through ? house.lords[0]!.x > 160 : house.lords[0]!.way === -1));
    }
  });
});

it('comes to the same thing every time, and can be wound back', () => {
  const course = COURSES[4]!;
  const orders = SITTINGS.rings!;
  const half = replay(course, orders, 900);
  const again = replay(course, half.orders, 900);
  expect(again.lords).toEqual(half.lords);
  expect(again.ground.cells).toEqual(half.ground.cells);
  expect(replay(course, half.orders.filter(({ tick }) => tick < 600), 600).left.rolls).toBe(2);
});

describe('the minutes', () => {
  const [first, second] = [COURSES[0]!, COURSES[1]!];
  it('opens the next dish on a quorum', () => {
    const short = record(BLANK, first, [0, 1], 3);
    expect(cleared(short, first)).toBe(false);
    expect(open(short, 1)).toBe(false);
    const enough = record(short, first, [2, 3, 4, 5, 6], 2);
    expect([open(enough, 1), open(enough, 2), nextUp(enough), reached(enough)]).toEqual([true, false, 1, 7]);
  });
  it('keeps the best of two windows', () => {
    const everybody = PEERS.map((_, i) => i);
    const both = merge(record(BLANK, first, everybody, 3), record(record(BLANK, first, everybody, 1), second, [4], 2));
    expect(both.dishes).toEqual({ partridge: { in: 1023, best: 10, fewest: 1 }, doves: { in: 16, best: 1, fewest: 0 } });
    expect(readMinutes(JSON.stringify(both))).toEqual(both);
  });
  it.each(['', 'null', '[]', '7', '{"dishes":4}', '{"dishes":{"partridge":{"in":-1,"best":"x"}}}'])('makes sense of %j', (text) => {
    expect(reached(readMinutes(text))).toBe(0);
  });
});

describe('honours that would be wasted', () => {
  it('has room for one in mid-air, and no more', () => {
    const house = new House(flat());
    wait(house, () => house.lords[0]!.state === 'leaping');
    expect(house.give(0, 'rolls')).toBe(true);
    expect(house.give(0, 'seal')).toBe(false);
    expect(house.left.seal).toBe(9);
  });
  it('keeps the rod for something softer than gold', () => {
    const house = new House(flat({ shapes: [box(0, 150, 384, HIGH), box(120, 90, 130, 150, 'gilt'), box(20, 90, 30, 150)] }));
    landed(house);
    house.give(0, 'rod');
    wait(house, () => house.lords[0]!.way === -1);
    expect(house.lords[0]!.rod).toBe(true);
    wait(house, () => house.lords[0]!.x < 15);
  });
  it('has no stairs where there’s no room for them', () => {
    const house = new House(flat({ shapes: [box(0, 150, 384, HIGH), box(120, 90, 130, 150)] }));
    wait(house, () => house.lords[0]!.x >= 117);
    expect(house.give(0, 'rolls')).toBe(false);
  });
  it('lets a stool down when somebody digs under it', () => {
    const house = new House(flat());
    wait(house, () => house.lords[0]!.x > 120);
    house.give(0, 'stool');
    wait(house, () => house.lords[1]!.x > house.stools[0]!.x - 4 && house.lords[1]!.state === 'walking');
    house.give(1, 'tin');
    wait(house, () => house.stools[0]!.y > 150);
  });
});

it('says when stairs run into a wall', () => {
  const house = new House(flat({ shapes: [box(0, 150, 384, HIGH), box(120, 90, 130, 150)] }));
  wait(house, () => house.lords[0]!.x >= 100);
  house.give(0, 'rolls');
  wait(house, () => house.news.some(({ what }) => what === 'bump'));
  expect(house.lords[0]!.way).toBe(-1);
});
