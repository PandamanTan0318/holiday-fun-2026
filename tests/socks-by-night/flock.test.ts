import { describe, expect, it } from 'vitest';
import { roman, yan } from '../../socks-by-night/src/count';
import { dice, dist, Flock, foldWalls, HIGH, slotIn, WIDE, type Kind, type News } from '../../socks-by-night/src/flock';
import { blank, PAGES, type Page } from '../../socks-by-night/src/pages';
import { folded, NEW, next, pegged, readBook, socks, wrote } from '../../socks-by-night/src/store';
import { semitones, TUNE } from '../../socks-by-night/src/tune';
import { Collie, work } from './collie';

const page = (more: Partial<Page>): Page => ({
  title: '', tip: '', dog: { x: 100, y: 400 }, flock: [], folds: [{ x: 900, y: 250, w: 300, h: 300, gate: 'left', wide: 150 }], warm: 60, before: [], after: [], ...more,
});
const one = (kind: Kind, x: number, y: number, more: Partial<Page> = {}): Flock => new Flock(page({ flock: [{ x, y, kind }, { x: 60, y: 60, asleep: true }], ...more }));
const run = (flock: Flock, seconds: number, to: { x: number; y: number } | null): News[] => {
  const news: News[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    flock.step(to && { to });
    news.push(...flock.heard());
  }
  return news;
};
const heard = (news: readonly News[]): string[] => news.map(({ what }) => what);

describe('every page', () => {
  it.each(PAGES.map((p, i) => [i + 1, p] as const))('%i can be done, and in time', (_, p) => {
    const careful = [1, 2, 3].map((seed) => work(new Flock(p, seed), dice(seed)));
    expect(Math.min(...careful)).toBeLessThan(p.warm);
    const clumsy = [4, 5, 6].map((seed) => work(new Flock(p, seed), dice(seed), true));
    expect(Math.min(...clumsy)).toBeLessThan(p.warm);
  });

  it('starts nobody inside anything, and leaves everybody a way home', () => {
    const pages = [...PAGES, ...Array.from({ length: 400 }, (_, i) => blank(i + 1, dice(i + 1)))];
    pages.forEach((p, i) => {
      const flock = new Flock(p);
      (p.hurdles ?? []).forEach((_, hurdle) => flock.broken.add(hurdle));
      for (const sheep of flock.sheep) {
        expect(flock.blocked(sheep, sheep.mark), `page ${i + 1}, ${sheep.kind} at ${sheep.x}, ${sheep.y}`).toBe(false);
        expect(p.folds.some(({ x, y, w, h }) => sheep.x > x && sheep.x < x + w && sheep.y > y && sheep.y < y + h)).toBe(false);
      }
      if (i > 60) return;
      const collie = new Collie(flock);
      // The map is made of squares, so it is asked about the ones round about.
      for (const { x, y, mark } of flock.sheep) {
        const near = [-20, 0, 20].flatMap((dx) => [-20, 0, 20].map((dy) => Math.min(...p.folds.map((fold, k) => (!fold.mark || fold.mark === mark ? collie.reach({ x: x + dx, y: y + dy }, k) : Infinity)))));
        expect(Math.min(...near), `page ${i + 1} from ${x}, ${y}`).toBeLessThan(2500);
      }
    });
  });

  it('has a sock that can be got to, and room for the whole flock', () => {
    for (const p of PAGES) {
      expect(p.sock).toBeDefined();
      expect(p.sock!.x).toBeGreaterThan(20);
      expect(p.sock!.x).toBeLessThan(WIDE - 20);
      expect(p.sock!.y).toBeLessThan(HIGH - 20);
      for (const fold of p.folds) {
        const places = Array.from({ length: new Flock(p).wanted }, (_, i) => slotIn(fold, i));
        expect(new Set(places.map(({ x, y }) => `${x} ${y}`)).size).toBe(places.length);
        for (const { x, y } of places) expect(x > fold.x && x < fold.x + fold.w && y > fold.y && y < fold.y + fold.h).toBe(true);
      }
    }
  });

  it('blank ones can be done too', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const p = blank(seed, dice(seed));
      const done = [0, 1, 2, 3, 4, 5].some((again) => work(new Flock(p, seed + again), dice(seed + again * 50), again % 2 === 1, 200) < Infinity);
      expect(done, `blank page ${seed}`).toBe(true);
      expect(blank(seed, dice(seed))).toEqual(p);
    }
  });
});

describe('sheep', () => {
  it('run from the dog, and calm down', () => {
    const flock = one('ewe', 400, 400);
    run(flock, 1, { x: 330, y: 400 });
    const [ewe] = flock.sheep;
    expect(ewe!.x).toBeGreaterThan(405);
    expect(ewe!.fear).toBeGreaterThan(0.3);
    run(flock, 8, { x: 60, y: 760 });
    expect(ewe!.fear).toBeLessThan(0.1);
  });

  it('don’t go through walls, water or fences, however hard they’re pushed', () => {
    for (const more of [{ walls: [[600, 0, 600, 800]] as const }, { water: [[{ x: 600, y: -20 }, { x: 600, y: 820 }]] }, { hurdles: [[600, 0, 600, 800]] as const }]) {
      const flock = one('ewe', 450, 400, more);
      const [ewe] = flock.sheep;
      for (let i = 0; i < 1500; i++) {
        flock.step({ to: { x: ewe!.x - 40, y: ewe!.y } });
        if (i % 40 === 0) flock.bark();
        expect(ewe!.x).toBeLessThan(600);
      }
    }
  });

  it('wake up only for a bark from close by', () => {
    const flock = one('ewe', 1000, 700);
    const sleeper = flock.sheep[1]!;
    run(flock, 3, { x: 90, y: 60 });
    expect(sleeper.asleep).toBe(true);
    flock.bark();
    expect(heard(flock.heard())).toContain('woken');
    expect(sleeper.asleep).toBe(false);
  });

  it('come to the dog if they’re black', () => {
    const flock = one('black', 400, 400);
    run(flock, 6, { x: 640, y: 400 });
    expect(dist(flock.sheep[0]!, flock.dog)).toBeLessThan(90);
  });

  it('keep going on ice', () => {
    const far = (ice: Page['ice']): number => {
      const flock = one('ewe', 400, 400, { ice });
      const [ewe] = flock.sheep;
      ewe!.vx = 150;
      run(flock, 2, null);
      return ewe!.x - 400;
    };
    expect(far([{ x: 600, y: 400, rx: 500, ry: 300 }])).toBeGreaterThan(far([]) * 2.5);
  });

  it('are turned away from the wrong fold', () => {
    const flock = new Flock(page({ flock: [{ x: 800, y: 400, mark: 'ring' }], folds: [{ x: 900, y: 250, w: 300, h: 300, gate: 'left', wide: 150, mark: 'cross' }] }));
    run(flock, 6, { x: 780, y: 400 });
    expect(flock.counted).toBe(0);
  });

  it('are counted one by one, even two at a time', () => {
    const flock = new Flock(page({ flock: [{ x: 1000, y: 380 }, { x: 1000, y: 420 }, { x: 200, y: 200 }] }));
    flock.step(null);
    expect(flock.heard().flatMap((news) => (news.what === 'folded' ? [news.count] : []))).toEqual([1, 2]);
  });
});

describe('the ram', () => {
  it('goes through a fence that is behind the dog', () => {
    const flock = one('ram', 480, 400, { walls: [[720, 0, 720, 320], [720, 480, 720, 800]], hurdles: [[720, 320, 720, 480]], dog: { x: 640, y: 430 } });
    const news = heard(run(flock, 2.4, { x: 640, y: 600 }));
    expect(news).toContain('charging');
    // It went for where the dog was, or it would have missed.
    expect(heard([...run(one('ram', 480, 400, { hurdles: [[720, 320, 720, 480]], dog: { x: 640, y: 400 } }), 3, { x: 640, y: 400 })])).toContain('tumble');
  });
  it('breaks it for good', () => {
    const flock = one('ram', 520, 400, { walls: [[720, 0, 720, 320], [720, 480, 720, 800]], hurdles: [[720, 320, 720, 480]], dog: { x: 762, y: 400 } });
    expect(heard(run(flock, 2.5, { x: 762, y: 400 }))).toContain('broken');
    expect(flock.blocked({ x: 720, y: 400 })).toBe(false);
  });
});

describe('the wolf', () => {
  const setup = (): Flock => new Flock(page({ flock: [{ x: 1000, y: 380 }, { x: 1040, y: 420 }, { x: 300, y: 300 }, { x: 960, y: 420, kind: 'wolf' }] }));
  it('lets everybody out, is not counted, and is off', () => {
    const flock = setup();
    expect(flock.wanted).toBe(3);
    const news = run(flock, 5, null);
    expect(heard(news).filter((what) => what === 'spilled')).toHaveLength(1);
    expect(flock.counted).toBe(0);
    expect(heard(news)).toContain('gone');
    expect(flock.sheep.map(({ kind }) => kind)).toEqual(['ewe', 'ewe', 'ewe']);
  });
  it('doesn’t put anybody off for good, the ram included', () => {
    const flock = new Flock(page({ flock: [{ x: 1000, y: 380, kind: 'ram' }, { x: 1040, y: 420 }, { x: 300, y: 300 }, { x: 960, y: 420, kind: 'wolf' }], dog: { x: 100, y: 700 } }));
    run(flock, 6, null);
    expect(flock.counted).toBe(0);
    for (const { kind, ...rest } of flock.sheep) expect([kind, rest.shy]).toEqual([kind, 0]);
    Object.assign(flock.sheep[0]!, { x: 1000, y: 400 });
    flock.step(null);
    expect(flock.counted).toBe(1);
  });
  it('is found out by two barks, and only once', () => {
    const flock = one('wolf', 400, 400, { dog: { x: 330, y: 400 } });
    const news: News[] = [];
    for (let i = 0; i < 6; i++) {
      flock.bark();
      const [wolf] = flock.sheep;
      if (wolf?.kind === 'wolf') Object.assign(flock.dog, { x: wolf.x - 40, y: wolf.y });
      news.push(...run(flock, 0.6, null));
    }
    expect(heard(news).filter((what) => what === 'caught')).toHaveLength(1);
  });
  it('is too late once they’re all in', () => {
    const flock = new Flock(page({ flock: [{ x: 1000, y: 380 }, { x: 860, y: 400, kind: 'wolf' }] }));
    flock.step(null);
    expect(flock.done).toBe(true);
    Object.assign(flock.sheep[1]!, { x: 1000, y: 420 });
    run(flock, 2, null);
    expect(flock.counted).toBe(1);
  });
});

it('finds one more sheep in a cradle than anybody had said', () => {
  const flock = new Flock(PAGES[9]!);
  const before = flock.sheep.length;
  expect(flock.wanted).toBe(before + 1);
  Object.assign(flock.dog, { x: 1040, y: 330 });
  flock.bark();
  expect(flock.heard()).toContainEqual({ what: 'cradle', held: 'sheep' });
  expect(flock.sheep).toHaveLength(before + 1);
});

it('puts a gate in the middle of one side of a fold', () => {
  const { gate, out, walls } = foldWalls({ x: 0, y: 0, w: 200, h: 300, gate: 'right', wide: 100 });
  expect(gate).toEqual([200, 100, 200, 200]);
  expect(out).toEqual({ x: 1, y: 0 });
  expect(walls).toHaveLength(5);
});

describe('counting', () => {
  it('goes yan, tan, tethera, and starts again after jiggit', () => {
    expect([1, 2, 3, 10, 15, 20, 21].map(yan)).toEqual(['Yan', 'Tan', 'Tethera', 'Dik', 'Bumfit', 'Jiggit', 'Yan']);
    expect([1, 4, 9, 12, 14].map(roman)).toEqual(['i', 'iv', 'ix', 'xii', 'xiv']);
  });
  it('has a last page of exactly jiggit', () => expect(new Flock(PAGES[11]!).wanted).toBe(20));
  it('has a note for every syllable of the first verse', () => {
    expect(TUNE).toHaveLength(8 + 6 + 8 + 6);
    expect(TUNE.map(([note]) => semitones(note))).toEqual([0, 4, 4, 2, 0, 5, 5, 4, 2, 4, 7, 7, 6, 7, 4, 9, 7, 5, 4, 2, 0, -1, 4, 2, 0, 0, -1, 0]);
  });
});

describe('the book', () => {
  it('remembers the best time and the sock', () => {
    const book = pegged(wrote(wrote(NEW, 1, 30), 1, 44), 1);
    expect(readBook(JSON.stringify(book))).toEqual(book);
    expect(book.pages[1]).toEqual({ best: 30, sock: true });
    expect([folded(book), socks(book), next(book)]).toEqual([1, 1, 2]);
  });
  it('goes back to what was missed after the last page', () => {
    expect(next(NEW)).toBe(0);
    expect(next(wrote(NEW, 11, 50))).toBe(0);
    expect(next(PAGES.reduce((book, _, i) => wrote(book, i, 50), NEW))).toBe(0);
  });
  it.each(['', 'null', '7', '{"pages":4}', '{"pages":[{"best":"x"}],"blanks":-2}'])('starts afresh from %j', (text) => expect(readBook(text)).toEqual(NEW));
});
