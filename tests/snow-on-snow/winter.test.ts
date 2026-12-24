import { describe, expect, it } from 'vitest';
import { COMPLAINTS } from '../../snow-on-snow/src/complaints';
import { CREW } from '../../snow-on-snow/src/crew';
import { describe as inWords, matching } from '../../snow-on-snow/src/flake';
import { HELPERS, KNACKS, PERKS } from '../../snow-on-snow/src/helpers';
import { covered, depthOf, LANDMARKS } from '../../snow-on-snow/src/landmarks';
import { count, deep, rate, spell } from '../../snow-on-snow/src/numbers';
import { SIGHTS } from '../../snow-on-snow/src/sights';
import { frame, surface } from '../../snow-on-snow/src/scene';
import { read, write } from '../../snow-on-snow/src/store';
import { affordable, answer, away, blow, costOf, finish, fresh, gain, harvest, hire, learn, lessons, match, pass, perSecond, perTap, plant, spare, startOver, steady, tap, thaw, waiting, type Winter } from '../../snow-on-snow/src/winter';
import { play } from './clerk';

const rich = (more: Partial<Winter> = {}): Winter => ({ ...fresh(), flakes: 1e9, total: 1e9, highest: 12, ...more });

describe('the landmarks', () => {
  it('get higher and take longer', () => {
    LANDMARKS.slice(1).forEach((landmark, i) => {
      expect(landmark.metres).toBeGreaterThan(LANDMARKS[i]!.metres);
      expect(landmark.at).toBeGreaterThan(LANDMARKS[i]!.at);
    });
  });
  it('go under exactly when the snow is that deep', () => {
    LANDMARKS.forEach((landmark, i) => {
      const total = 10 ** landmark.at;
      expect(depthOf(total) / landmark.metres).toBeCloseTo(1, 6);
      expect(covered(total)).toBe(i + 1);
      expect(covered(total * 0.99)).toBe(i);
    });
  });
  it('never get shallower', () => {
    let last = 0;
    for (let power = -1; power < 25; power += 0.05) {
      const depth = depthOf(10 ** power);
      expect(depth).toBeGreaterThanOrEqual(last);
      last = depth;
    }
    expect(depthOf(0)).toBe(0);
  });
  it('all have a picture, apart from the world and the glass', () => {
    expect(LANDMARKS.filter(({ id }) => !SIGHTS[id]).map(({ id }) => id)).toEqual(['earth', 'glass']);
    expect(HELPERS.filter(({ id }) => !CREW[id])).toEqual([]);
  });
  it('send letters that exist', () => {
    const ids = LANDMARKS.map(({ id }) => id);
    expect(COMPLAINTS.filter(({ after }) => !ids.includes(after))).toEqual([]);
    expect(new Set(COMPLAINTS.map(({ id }) => id)).size).toBe(COMPLAINTS.length);
  });
});

describe('hiring', () => {
  it('costs more every time, and a lot at once costs the same as one by one', () => {
    const one = rich();
    const all = rich();
    for (let i = 0; i < 10; i++) expect(hire(one, 0)).toBe(true);
    expect(hire(all, 0, 10)).toBe(true);
    expect(one.owned).toEqual(all.owned);
    expect(Math.abs(one.flakes - all.flakes)).toBeLessThan(12);
  });
  it('never spends what isn’t there', () => {
    for (const flakes of [0, 11, 12, 13, 500, 123_456, 9e14]) {
      const winter = rich({ flakes });
      const many = affordable(winter, 0);
      expect(costOf(winter, 0, many + 1)).toBeGreaterThan(flakes);
      expect(hire(winter, 0, many + 1)).toBe(false);
      if (many) expect(hire(winter, 0, many)).toBe(true);
      expect(winter.flakes).toBeGreaterThanOrEqual(0);
    }
    expect(hire(rich(), 0, 0)).toBe(false);
  });
  it('lets them learn at ten, once, for three times the snow', () => {
    const winter = rich();
    hire(winter, 0, 9);
    expect(lessons(winter).some(({ id }) => id === 'scissors0')).toBe(false);
    hire(winter, 0);
    const before = steady(winter);
    expect(learn(winter, 'scissors0')).toBe(true);
    expect(steady(winter)).toBeCloseTo(before * 3);
    expect(learn(winter, 'scissors0')).toBe(false);
  });
  it('doubles from a hundred', () => {
    const winter = rich();
    winter.owned[0] = 99;
    const each = steady(winter) / 99;
    winter.owned[0] = 100;
    expect(steady(winter) / 100).toBeCloseTo(each * 2);
  });
});

describe('the weather', () => {
  it('makes a gust worth its length however time is cut up', () => {
    const whole = rich({ wind: 1 });
    hire(whole, 0, 10);
    const bits = structuredClone(whole);
    expect(blow(whole)).toBe(true);
    expect(blow(whole)).toBe(false);
    blow(bits);
    pass(whole, 30);
    for (let i = 0; i < 300; i++) pass(bits, 0.1);
    expect(whole.total).toBeCloseTo(bits.total, 3);
    expect(whole.gust).toBe(0);
  });
  it('rewards a matching pair', () => {
    const winter = rich();
    hire(winter, 0, 10);
    const before = perSecond(winter);
    expect(match(winter, 0.1)).toBe('flurry');
    expect(perSecond(winter)).toBeCloseTo(before * 5);
    expect(match(winter, 0.9)).toHaveProperty('flakes');
  });
  it('goes on while you’re away, but not for ever, and not backwards', () => {
    const winter = rich();
    hire(winter, 0, 10);
    const rate = steady(winter);
    expect(away(winter, 100)).toBeCloseTo(rate * 50);
    expect(away(winter, 1e9)).toBeCloseTo(rate * 4 * 3600);
    expect(away(winter, -50)).toBe(0);
  });
});

describe('letters', () => {
  it('come when something goes under, and are answered once', () => {
    const winter = fresh();
    expect(waiting(winter)).toEqual([]);
    winter.highest = 2;
    expect(waiting(winter).map(({ id }) => id)).toEqual(['thanks']);
    const before = perTap(winter);
    expect(answer(winter, 'thanks', 0)).toBe(true);
    expect(perTap(winter)).toBeCloseTo(before * 2);
    expect(answer(winter, 'thanks', 1)).toBe(false);
    expect(answer(winter, 'dot', 1)).toBe(false);
  });
});

describe('a thaw', () => {
  it('leaves carrots only for getting further than before', () => {
    const winter = rich({ tricks: ['mittens', 'scissors0'] });
    const more = harvest(1e9);
    expect(gain(winter)).toBe(more);
    expect(thaw(winter)).toBe(true);
    expect(winter).toMatchObject({ carrots: more, flakes: 0, total: 0, number: 2, tricks: [], highest: 12 });
    expect(thaw(winter)).toBe(false);
    winter.total = 1e9;
    expect(gain(winter)).toBe(0);
  });
  it('spends carrots without losing what they add', () => {
    const winter = rich({ carrots: 10 });
    const before = perTap(winter);
    expect(plant(winter, 'drawer')).toBe(true);
    expect(plant(winter, 'drawer')).toBe(false);
    expect(plant(winter, 'compost')).toBe(false);
    expect(spare(winter)).toBe(7);
    expect(perTap(winter)).toBe(before);
    expect(winter.owned.slice(0, 2)).toEqual([25, 15]);
  });
});

describe('a whole game', () => {
  it('starts quickly and is over in about an hour', () => {
    const winter = fresh();
    const { time, reached, idle } = play(winter, { taps: 3, pairs: true, thaws: true }, 3 * 3600);
    expect(reached[0]).toBeLessThan(25);
    expect(reached[4]).toBeLessThan(5 * 60);
    expect(reached[9]).toBeLessThan(13 * 60);
    expect(time).toBeGreaterThan(35 * 60);
    expect(time).toBeLessThan(75 * 60);
    expect(idle).toBeLessThan(150);
    expect(winter.number).toBeGreaterThan(2);
    finish(winter);
    expect(startOver(winter)).toEqual({ ...fresh(), best: winter.ended!.time });
  }, 60_000);
});

describe('two the same', () => {
  it('are the only two', () => {
    for (let seed = 1; seed < 200; seed++) {
      let luck = seed / 201;
      const { flakes, pair } = matching(5, () => (luck = (luck * 997.13 + 0.1234) % 1));
      expect(flakes).toHaveLength(5);
      expect(flakes[pair[0]]).toBe(flakes[pair[1]]);
      expect(pair[0]).not.toBe(pair[1]);
      expect(new Set(flakes.map(inWords)).size).toBe(4);
    }
  });
});

describe('the view', () => {
  it('keeps the top of the snow on the screen all the way to the glass', () => {
    for (let power = -3; power < 17; power += 0.1) {
      for (const [w, h] of [[850, 760], [390, 374], [278, 320]] as const) {
        const f = frame(w, h, 10 ** power);
        const y = surface(f, 10 ** power, f.mid);
        expect(y).toBeGreaterThan(h * 0.4);
        expect(y).toBeLessThan(h * 0.95);
      }
    }
  });
});

describe('numbers', () => {
  it('are said the way a person would', () => {
    expect([0, 950, 12_300, 1e6, 1.239e6, 45.6e9, 999.9e12, 1e15, 1e40].map(count)).toEqual(['0', '950', '12,300', '1.00 million', '1.23 million', '45.6 billion', '999 trillion', '1.00 quadrillion', '10.0 bazillion']);
    expect([0.2, 3, 12.5, 250].map(rate)).toEqual(['0.2', '3', '12.5', '250']);
    expect([0.02, 1.6, 135, 8849, 3.844e8, 4e16].map(deep)).toEqual(['2.0 cm', '1.6 m', '135 m', '8.8 km', '384,400 km', '4.23 light years']);
    expect([20, 3600, 3725].map(spell)).toEqual(['1 minute', '1 hour', '1 hour and 2 minutes']);
  });
});

describe('what’s saved', () => {
  it('comes back the same', () => {
    const winter = fresh();
    play(winter, { taps: 3, pairs: true, thaws: true }, 1500);
    expect(read(write(winter, 123))).toEqual({ winter, at: 123 });
  });
  it('starts afresh from nonsense', () => {
    for (const text of [null, '', 'null', '7', '[]', '{', '{}', '{"total":"x"}', '{"total":null}']) expect(read(text)).toBeNull();
    const odd = read(JSON.stringify({ total: 50, flakes: 1e9, owned: [-3, 'x', 2.7], tricks: ['mittens', 'mittens', 7, '__proto__'], answers: { thanks: 5, constructor: 1, dot: 1 }, wind: 9, number: -2, perks: 3 }))!.winter;
    expect(odd).toMatchObject({ flakes: 50, tricks: ['mittens'], answers: { dot: 1 }, wind: 1, number: 1, perks: [] });
    expect(odd.owned.slice(0, 3)).toEqual([0, 0, 2]);
  });
  it('knows every trick there is', () => {
    const winter = rich({ total: 1e30, flakes: 1e30, owned: HELPERS.map(() => 60) });
    for (const { id } of lessons(winter)) learn(winter, id);
    expect(winter.tricks).toHaveLength(KNACKS.length + HELPERS.length * 3);
    expect(read(write(winter, 1))!.winter.tricks).toEqual(winter.tricks);
    tap(winter);
    expect(PERKS.reduce((sum, { cost }) => sum + cost, 0)).toBe(87);
  });
});
