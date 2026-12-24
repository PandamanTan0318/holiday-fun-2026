import { describe, expect, it } from 'vitest';
import { ACES } from '../../par-three/src/aces';
import { gap, inside } from '../../par-three/src/geometry';
import { HOLES, PAR, ROUND } from '../../par-three/src/holes';
import { BALL, calling, leap, LORD, STEP, World, type Happening } from '../../par-three/src/world';
import { randoms } from './randoms';

const hole = (day: number) => HOLES[day - 1]!;

/** Run until the ball can be played or is in, and say what happened. */
function settle(world: World, seconds = 45): Happening[] {
  const all: Happening[] = [];
  for (let i = 0; i < seconds / STEP && !world.done; i++) {
    world.step();
    all.push(...world.happenings.splice(0));
    if (world.ready) break;
  }
  return all;
}
function wait(world: World, steps: number): World {
  for (let i = 0; i < steps; i++) world.step();
  return world;
}
/** A world with its ball lying somewhere in particular. */
function lying(day: number, x: number, y: number): World {
  const world = new World(hole(day));
  Object.assign(world.ball, { x, y });
  return wait(world, 40);
}

describe('the course', () => {
  it('has a hole for each day, and a par of 36', () => {
    expect(HOLES.map(({ day }) => day)).toEqual([...Array(13).keys()].map((i) => i + 1));
    expect(ROUND).toBe(12);
    expect(PAR).toBe(36);
  });

  it('counts as the song does', () => {
    expect(hole(2).turtles).toHaveLength(2);
    expect(hole(3).hens).toHaveLength(3);
    expect(hole(4).birds).toHaveLength(4);
    expect(hole(5).rings).toHaveLength(5);
    expect(hole(6).geese).toHaveLength(6);
    expect(hole(7).swans!.count).toBe(7);
    expect(hole(9).dances!.reduce((sum, { count }) => sum + count, 0)).toBe(9);
    expect(hole(10).lords).toHaveLength(10);
    expect(hole(11).pipes).toHaveLength(11);
    expect(hole(12).drums).toHaveLength(12);
  });

  it.each(HOLES)('$name has its tee and cup on the green', ({ tee, cup, edge }) => {
    expect(inside(tee, edge)).toBe(true);
    expect(inside(cup, edge)).toBe(true);
    expect(gap(tee, cup)).toBeGreaterThan(30);
  });

  it.each(HOLES)('$name can be done in one, and the partridge knows how', (one) => {
    const { wait: steps, angle, power } = ACES[one.day - 1]!;
    // Not by a hair either, since browsers may round differently.
    for (const nudge of [0, 1e-6, -1e-6]) {
      const world = wait(new World(one), steps);
      expect(world.putt(angle + nudge, power)).toBe(true);
      settle(world);
      expect(world.done).toBe(true);
      expect(world.strokes).toBe(1);
    }
  });

  it.each(HOLES)('$name never traps a ball or lets one out', (one) => {
    const random = randoms(one.day);
    for (let game = 0; game < 12; game++) {
      const world = wait(new World(one), Math.floor(random() * 900));
      for (let stroke = 0; stroke < 6 && !world.done; stroke++) {
        settle(world);
        if (world.done) break;
        expect(world.ready).toBe(true);
        world.putt(random() * Math.PI * 2, 0.1 + random() * 0.9);
        settle(world);
        expect(world.done || world.ready).toBe(true);
        expect(inside(world.ball, one.edge)).toBe(true);
      }
    }
  });
});

describe('a ball', () => {
  it('goes further the harder it is hit', () => {
    const [soft, hard] = [0.2, 0.4].map((power) => {
      const world = wait(new World(hole(1)), 60);
      world.putt(0, power);
      settle(world);
      return world.ball.x;
    });
    expect(hard).toBeGreaterThan(soft!);
  });

  it('cannot be putted while it is rolling', () => {
    const world = wait(new World(hole(1)), 60);
    expect(world.putt(0, 0.5)).toBe(true);
    expect(world.putt(0, 0.5)).toBe(false);
    expect(world.strokes).toBe(1);
  });

  it('skips over the cup when it is much too fast', () => {
    const world = lying(1, 122, 50);
    world.putt(0, 1);
    const seen = settle(world);
    expect(seen.some(({ what }) => what === 'lip' || what === 'knock')).toBe(true);
  });

  it('costs a stroke in the water, and goes back', () => {
    const world = lying(10, 70, 30);
    world.putt(0, 0.5);
    const seen = settle(world);
    expect(seen.map(({ what }) => what)).toContain('splash');
    expect(world.strokes).toBe(2);
    expect(world.ball.x).toBeCloseTo(70);
  });
});

describe('the birds and the rest', () => {
  it('hens pass the ball on, all the way to the cup', () => {
    const world = lying(3, 43, 74);
    world.putt(0, 0.03);
    const seen = settle(world);
    expect(seen.filter(({ what }) => what === 'hen')).toHaveLength(3);
    expect(world.done).toBe(true);
    expect(world.strokes).toBe(1);
  });

  it('a hen leaves a ball alone that nobody has played yet', () => {
    const world = lying(3, 43, 74);
    wait(world, 600);
    expect(world.ball).toMatchObject({ x: 43, y: 74 });
  });

  it('a turtle hides when she is hit, then goes on', () => {
    const world = wait(new World(hole(2)), 10);
    const turtle = world.turtle(0);
    Object.assign(world.ball, { x: turtle.x - 12, y: turtle.y });
    wait(world, 40);
    world.putt(0, 0.5);
    wait(world, 60);
    expect(world.turtles[0]!.hiding).toBeGreaterThan(0);
    wait(world, 240 * 4);
    expect(world.turtles[0]!.hiding).toBe(0);
  });

  it('birds call one at a time, in order', () => {
    const order = Array.from({ length: 48 }, (_, i) => calling(4, i * 0.1)).filter((which) => which >= 0);
    expect([...new Set(order)]).toEqual([0, 1, 2, 3]);
  });

  it('five rings take a ball round the bend', () => {
    const { wait: steps, angle, power } = ACES[4]!;
    const world = wait(new World(hole(5)), steps);
    world.putt(angle, power);
    const counts = settle(world).flatMap((seen) => (seen.what === 'ring' ? [seen.count] : []));
    expect(counts).toEqual([1, 2, 3, 4, 5]);
  });

  it('a lord does not squeeze a ball through the kerb', () => {
    const lord = hole(10).lords![0]!;
    for (let x = -4; x <= 4; x++) {
      const world = new World(hole(10));
      Object.assign(world.ball, { x: lord.at.x + x, y: 24 + BALL });
      for (let i = 0; i < LORD.every * 2 * 240; i++) {
        world.step();
        expect(world.lie).not.toBe('lost');
      }
    }
    expect(leap(0, LORD.leap / 2)).toBeCloseTo(LORD.height);
  });

  it('pipes come out where their partner is, except one', () => {
    const { pipes } = hole(11);
    const alone = pipes!.filter(({ to }, i) => to === i);
    expect(alone).toHaveLength(1);
    pipes!.forEach(({ to }, i) => expect(pipes![to]!.to).toBe(i));
  });

  it('cows stay on the course and off the cup', () => {
    const random = randoms(8);
    const world = wait(new World(hole(8)), 60);
    for (let i = 0; i < 12 && !world.done; i++) {
      world.putt((random() - 0.5) * 1.5, 1);
      settle(world);
    }
    wait(world, 240 * 8);
    for (const cow of world.loose) {
      expect(inside(cow, hole(8).edge)).toBe(true);
      expect(gap(cow, hole(8).cup)).toBeGreaterThan(cow.size);
    }
  });
});
