import { describe, expect, it } from 'vitest';
import { fortune, HOUSES, longWay } from '../../best-foot-forward/src/houses';
import { heightAt, Paving, under } from '../../best-foot-forward/src/street';
import { begin, behind, GIFTS, letGo, lift, tick, TICK, type Walker } from '../../best-foot-forward/src/walk';
import { fine, walk } from './walker';

const wait = (walker: Walker, seconds: number): void => {
  for (let i = 0; i < seconds / TICK; i++) tick(walker);
};
const flat = (): ReturnType<Paving['door']> => new Paving().snow(2000).door();

describe('every door', () => {
  HOUSES.forEach(({ who, street, bells, steps }, i) => {
    it(`${who} can be got to in time, with everything`, () => {
      const goes = [74, 66, 84].map((stride) => walk(begin(street(), 0, GIFTS, i / 8), { stride }));
      expect(goes.every(({ home }) => home)).toBe(true);
      expect(goes.filter(({ kept, time }) => kept === 4 && time < bells)).not.toEqual([]);
    });
    it(`${who} can be got to in few enough steps`, () => {
      const got = walk(begin(street(), 0, GIFTS, i / 8), { stride: 120, swing: 0.5, pause: 0.15, careful: false });
      expect(got.home).toBe(true);
      expect(got.steps).toBeLessThanOrEqual(steps);
    });
    it(`${who} has lamps you can get up at`, () => {
      const there = street();
      for (const thing of there.things) {
        if (thing.kind !== 'lamp') continue;
        const walker = begin(there, thing.x, GIFTS, i / 8);
        expect(walker.feet.every(({ x }) => fine(walker, x))).toBe(true);
        expect(walk(walker).home).toBe(true);
      }
    });
  });
});

describe('the long way home', () => {
  it('is the same for everybody, and different every day', () => {
    expect(longWay(20261231)).toEqual(longWay(20261231));
    expect(longWay(20261231)).not.toEqual(longWay(20270101));
  });
  it('can be walked, whatever the day', () => {
    for (let day = 0; day < 20; day++) {
      const goes = [74, 62, 88].map((stride) => walk(begin(longWay(20270101 + day), 0, GIFTS, 0.4), { stride, until: 6000, limit: 200 }));
      expect(Math.max(...goes.map(({ x }) => x)), `day ${day}: ${goes.map(({ state, x }) => `${state} ${Math.round(x)}`).join()}`).toBeGreaterThan(6000);
    }
  });
});

describe('walking', () => {
  it('can stand about for as long as it likes', () => {
    const walker = begin(flat());
    wait(walker, 60);
    expect(walker.state).toBe('walking');
    expect(Math.abs(walker.lean)).toBeLessThan(0.02);
  });
  it('can’t stand on one leg for ever', () => {
    const walker = begin(flat());
    lift(walker);
    walker.want = { x: walker.feet[1].x + 90, y: 40 };
    wait(walker, 1);
    expect(walker.state).toBe('walking');
    wait(walker, 12);
    expect(walker.state).toBe('fallen');
    expect(walker.tray.some(({ on }) => on)).toBe(false);
  });
  it('gets its breath back with both feet down', () => {
    const walker = begin(flat());
    lift(walker);
    walker.want.y = 20;
    wait(walker, 1.5);
    letGo(walker);
    const { tired } = walker;
    wait(walker, 2);
    expect(tired).toBeGreaterThan(1);
    expect(walker.tired).toBe(0);
  });
  it('lifts one foot at a time, and the back one first', () => {
    const walker = begin(flat());
    expect(behind(walker)).toBe(0);
    lift(walker);
    lift(walker, 1);
    expect(walker.held).toBe(0);
    walker.want = { x: 120, y: 30 };
    wait(walker, 0.3);
    letGo(walker);
    // The other has to wait for it to land.
    lift(walker, 1);
    expect(walker.held).toBeNull();
    wait(walker, 0.4);
    expect(behind(walker)).toBe(1);
  });
  it('doesn’t put a foot through a wall, but can lift it over', () => {
    const street = new Paving().snow(90).over('wall', 40, 30).snow(500).door();
    const walker = begin(street);
    lift(walker);
    walker.want = { x: 100, y: 10 };
    wait(walker, 0.4);
    expect(walker.feet[0].x).toBeLessThan(90);
    walker.want = { x: 60, y: 60 };
    wait(walker, 0.2);
    walker.want = { x: 105, y: 60 };
    wait(walker, 0.4);
    letGo(walker);
    wait(walker, 0.4);
    expect(walker.feet[0].y).toBe(40);
  });
  it('slides on ice with its legs apart, and not with them together', () => {
    const street = new Paving().ice(3000).door();
    const apart = begin(street, 500);
    apart.feet[0].x -= 45;
    apart.feet[1].x += 45;
    const together = begin(street, 500);
    together.feet[0].x = 488;
    together.feet[1].x = 512;
    const gap = ({ feet }: Walker): number => feet[1].x - feet[0].x;
    const before = gap(apart);
    wait(apart, 0.8);
    wait(together, 3);
    expect(gap(apart)).toBeGreaterThan(before + 5);
    expect(gap(together)).toBeCloseTo(24, 0);
  });
  it('goes over if it puts a foot in the burn', () => {
    const walker = begin(new Paving().snow(100).burn([100, 100]).snow(300).door(), 50);
    lift(walker);
    walker.want = { x: 150, y: 20 };
    wait(walker, 0.4);
    letGo(walker);
    wait(walker, 1);
    expect(walker.state).toBe('fallen');
    expect(walker.said.map(({ kind }) => kind)).toContain('splash');
  });
  it('lands properly, however long the foot’s been pushed forwards', () => {
    for (let held = 0.3; held < 4; held += 0.1) {
      const walker = begin(flat());
      lift(walker);
      for (let i = 0; i < held / TICK; i++) {
        walker.want.x = Math.min(walker.feet[0].x + 70, walker.want.x + 250 * TICK);
        tick(walker);
      }
      letGo(walker);
      wait(walker, 0.5);
      expect(walker.state, `${held.toFixed(1)} s`).toBe('walking');
      expect(walker.feet.every(({ down }) => down)).toBe(true);
    }
  });
  it('gets over the first doorstep without being told to lift', () => {
    const walker = begin(HOUSES[0]!.street());
    for (let n = 0; n < 30 && walker.state === 'walking'; n++) {
      lift(walker);
      for (let i = 0; i < 0.35 / TICK; i++) {
        walker.want.x += (130 * TICK) / 0.35;
        tick(walker);
      }
      letGo(walker);
      wait(walker, 0.3);
    }
    expect(walker.state).toBe('home');
  });
  it('counts a step from where the foot was, even if it’s caught on the way down', () => {
    const walker = begin(flat());
    lift(walker);
    walker.want.x += 90;
    walker.want.y += 30;
    wait(walker, 0.3);
    letGo(walker);
    tick(walker);
    lift(walker, 0);
    letGo(walker);
    wait(walker, 0.4);
    expect(walker.said.find(({ kind }) => kind === 'down')).toMatchObject({ foot: 0, stubbed: false });
    expect(walker.said.flatMap((each) => (each.kind === 'down' ? [each.moved] : []))[0]).toBeGreaterThan(60);
  });
  it('only wakes a cat once', () => {
    const walker = begin(new Paving().snow(100).cat(60).snow(400).door(), 50);
    for (let i = 0; i < 2; i++) {
      lift(walker, 0);
      walker.want = { x: 125, y: 30 };
      wait(walker, 0.4);
      letGo(walker);
      wait(walker, 0.8);
    }
    expect(walker.said.filter(({ kind }) => kind === 'cat')).toHaveLength(1);
  });
  it('knows what a boot’s standing on', () => {
    const street = new Paving().snow(100).step(20, 100).door();
    expect(heightAt(street, 50)).toBe(0);
    expect(under(street, 70).y).toBe(0);
    expect(under(street, 85).y).toBe(20);
  });
});

describe('what it means for the year', () => {
  it('has something to say about any tray', () => {
    for (let bits = 0; bits < 16; bits++) expect(fortune(GIFTS.filter((_, i) => bits & (1 << i)))).not.toMatch(/undefined| {2}/);
    expect(fortune(GIFTS)).toBe('They’ll be warm, fed, tasty and merry the whole year.');
    expect(fortune(['coal'])).toContain('They’ll be warm this year. There’ll be a lot of toast.');
  });
});
