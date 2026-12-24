import { describe, expect, it } from 'vitest';
import { date, daysOf, isLeap, nextYear, starts, written } from '../../grow-up-so-fast/src/calendar';
import { endingOf, ENDINGS } from '../../grow-up-so-fast/src/endings';
import { Pans, Rates, Skip } from '../../grow-up-so-fast/src/games';
import { HEADLINES } from '../../grow-up-so-fast/src/headlines';
import { born, choose, dose, feed, highlights, type Life, lights, month, needs, played, refuses, step, sweep, talk, verdict } from '../../grow-up-so-fast/src/life';
import { MOMENTS } from '../../grow-up-so-fast/src/moments';
import { kinds, readLife, readShelf } from '../../grow-up-so-fast/src/store';
import { raise } from './nanny';

const SEEDS = [1, 2, 3, 4, 5];
const all = (nanny: Parameters<typeof raise>[1]): Life[] => SEEDS.map((seed) => raise(born(2026 + seed, seed * 99), nanny));

describe('the calendar', () => {
  it('knows its months', () => {
    expect(written(0, false)).toBe('1 January');
    expect(written(59, false)).toBe('1 March');
    expect(written(59, true)).toBe('29 February');
    expect(written(364, false)).toBe('31 December');
    expect(written(365, true)).toBe('31 December');
    expect(starts(11, false)).toBe(334);
    for (let day = 0; day < daysOf(true); day++) expect(date(day, true).day).toBeGreaterThan(0);
  });
  it('knows a leap year, and which one’s next', () => {
    expect([2027, 2028, 2100, 2000].map(isLeap)).toEqual([false, true, false, true]);
    expect(nextYear(new Date(2026, 11, 31))).toBe(2027);
    expect(nextYear(new Date(2027, 0, 1))).toBe(2027);
  });
});

describe('bringing up a year', () => {
  it('gets the year you’d expect', () => {
    for (const likes of ['merry', 'wise', 'wild', 'kind', 'proper'] as const) {
      const good = all({ slow: 1, likes }).map(verdict);
      expect(good.filter((id) => id === `${likes}-good`).length, good.join()).toBeGreaterThanOrEqual(4);
      const poor = all({ slow: 5.5, likes }).map(verdict);
      expect(poor.filter((id) => id.endsWith('-poor')).length, poor.join()).toBeGreaterThanOrEqual(3);
      // Nobody can be firm and late.
      if (likes !== 'proper') expect(poor).toContain(`${likes}-poor`);
    }
  });
  it('can turn out in the unusual ways too', () => {
    expect(all({ slow: 0.5, likes: 'kind', keen: true }).map(verdict)).toEqual(SEEDS.map(() => 'vintage'));
    expect(all({ slow: 16, likes: 'merry' }).map(verdict)).toEqual(SEEDS.map(() => 'flew'));
    expect(all({ slow: 1, likes: 'merry', sweeps: false }).map(verdict)).toEqual(SEEDS.map(() => 'mondays'));
    expect(all({ slow: 1, likes: 'merry', leaps: true }).map(verdict)).toEqual(SEEDS.map(() => 'leap'));
  });
  it('always gets to December and asks the last question', () => {
    for (const slow of [0.3, 3, 9, 40])
      for (const life of all({ slow, likes: 'all' })) {
        expect(life.over).toBe(true);
        expect(life.next).toBe(12);
        expect(endingOf(verdict(life))).toBeDefined();
        const days = life.news.map((item) => item.day);
        expect(days).toEqual([...days].sort((a, b) => a - b));
      }
  });
  it('never prints the same headline twice in a year', () => {
    for (const life of all({ slow: 2, likes: 'all' })) expect(new Set(life.news.map((item) => item.text)).size).toBe(life.news.length);
  });
  it('flies if you don’t look at it, and slows down if you do', () => {
    const life = born(2027, 5);
    let flew = 0;
    for (let i = 0; i < 1500 && !flew; i++) {
      if (life.asking) choose(life, 0);
      if (step(life, 0.1).includes('flew')) flew = i;
    }
    expect(flew).toBeGreaterThan(300);
    expect(Math.min(life.tum, life.pep, life.fun)).toBeGreaterThanOrEqual(45);
    expect(life.news.some((item) => (HEADLINES.flew as readonly string[]).includes(item.text))).toBe(true);
  });
  it('waits while it’s asking something', () => {
    const life = born(2027, 5);
    while (!life.asking) step(life, 0.1);
    const { day } = life;
    step(life, 5);
    expect(life.day).toBe(day);
    choose(life, 1);
    step(life, 0.1);
    expect(life.day).toBeGreaterThan(day);
  });
  it('finds an extra day in February', () => {
    const life = born(2027, 1);
    life.day = 40;
    played(life, 'skip', 1, 9);
    expect(life.leapt).toBe(false);
    played(life, 'skip', 1, 10);
    expect(life.leapt).toBe(true);
    life.day = 59;
    expect(month(life)).toBe(1);
  });
  it('won’t be fed when it’s asleep, full, poorly or only making a fuss', () => {
    const life = born(2027, 1);
    expect(refuses(life, 'feed')).toBeNull();
    feed(life, 'proper');
    expect(refuses(life, 'feed')).toContain('full');
    life.tum = 20;
    life.naughty = 5;
    expect(refuses(life, 'feed')).toContain('trying it on');
    talk(life, 'told');
    expect(life.traits.proper).toBeGreaterThan(2);
    life.pep = 30;
    lights(life);
    expect(refuses(life, 'feed')).toContain('asleep');
    lights(life);
    life.ill = 1;
    expect(needs(life)[0]).toBe('ill');
    expect(refuses(life, 'play')).toContain('poorly');
    dose(life);
    expect(refuses(life, 'dose')).not.toBeNull();
  });
  it('gets sick of good news', () => {
    const life = born(2027, 1);
    for (let i = 0; i < 4; i++) feed(life, 'good');
    expect(life.ill).toBeGreaterThan(0);
  });
  it('sweeps up every Monday', () => {
    const life = born(2027, 1);
    life.mondays = 4;
    sweep(life);
    expect([life.mondays, life.swept]).toEqual([0, 4]);
  });
  it('picks a few headlines for the front page, in order', () => {
    const [life] = all({ slow: 1, likes: 'all' });
    const best = highlights(life!);
    expect(best).toHaveLength(5);
    expect(new Set(best).size).toBe(5);
  });
});

describe('the games', () => {
  const who = { age: 'child', job: null } as const;
  it('counts skips until the rope catches it', () => {
    const game = new Skip(who);
    while (!game.over) {
      if (game.skips < 10 && game.turn % 1 > 0.86) game.press();
      game.step(1 / 60);
    }
    expect(game.skips).toBe(10);
  });
  it('can be skipped all the way to twenty', () => {
    const game = new Skip(who);
    while (!game.over) {
      if (game.turn % 1 > 0.84) game.press();
      game.step(1 / 60);
    }
    expect(game.skips).toBe(20);
  });
  it('never has the same rate twice running', () => {
    let seed = 1;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) {
      const game = new Rates(who, random);
      while (!game.over) {
        expect(game.next).not.toBe(game.now);
        expect(game.next).toBeGreaterThan(0);
        expect(game.next).toBeLessThan(10);
        game.press(game.next > game.now ? 2 : 0);
        for (let j = 0; j < 14; j++) game.step(0.1);
      }
      expect(game.went).toBe(1);
    }
  });
  it('bangs pans, and hears when you’re wrong', () => {
    const play = (wrongAt: number): number => {
      const game = new Pans(who, Math.random);
      let at = 0;
      let round = 2;
      while (!game.over) {
        game.step(0.05);
        if (!game.yours) continue;
        if (game.order.length !== round) [round, at] = [game.order.length, 0];
        const right = game.order[at++]!;
        game.press(round === wrongAt ? (((right + 1) % 3) as 0 | 1 | 2) : right);
      }
      return game.went;
    };
    expect(play(99)).toBe(1);
    expect(play(2)).toBe(0);
    expect(play(4)).toBe(0.5);
  });
});

describe('what’s kept', () => {
  it('keeps a half-grown year, and nothing that isn’t one', () => {
    const life = born(2027, 3);
    step(life, 5);
    expect(readLife(JSON.stringify(life))).toEqual(life);
    const [done] = all({ slow: 1, likes: 'kind' });
    expect(readLife(JSON.stringify(done))).toEqual(done);
    for (const bad of [null, '', '{}', '[]', '{"year":2027}', JSON.stringify({ ...life, tum: null }), JSON.stringify({ ...life, news: [1] }), JSON.stringify({ ...life, job: 'king' })]) expect(readLife(bad)).toBeNull();
  });
  it('keeps the years gone by', () => {
    expect(readShelf('[{"year":2027,"ending":"leap"},{"year":2028,"ending":"leap"},{"year":1,"ending":"nope"},3]')).toHaveLength(2);
    expect(kinds(readShelf('[{"year":2027,"ending":"leap"},{"year":2028,"ending":"leap"}]'))).toBe(1);
    expect(readShelf('{')).toEqual([]);
  });
});

it('has plenty to say', () => {
  expect(MOMENTS).toHaveLength(11);
  expect(new Set(ENDINGS.map((ending) => ending.id)).size).toBe(16);
  const texts = Object.values(HEADLINES).flat();
  expect(new Set(texts).size).toBe(texts.length);
});
