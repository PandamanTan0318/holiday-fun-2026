import { describe, expect, it } from 'vitest';
import { PICTURES, svg } from '../../new-years-resolution/src/pictures';
import { Blur, called, DEEPEST, parent, SIDE, Squares } from '../../new-years-resolution/src/quad';
import { BLANK, known, readDiary } from '../../new-years-resolution/src/store';
import { WHOLE_ART } from '../../new-years-resolution/src/wholes';
import { VERDICTS, WHOLES } from '../../new-years-resolution/src/words';
import { choices, LATER, MONTHS, plan, rung, size, SIZES, SOON, trouble, worth, written } from '../../new-years-resolution/src/year';

/** Red on the left, blue on the right. */
const halves = Array.from({ length: SIDE * SIDE }, (_, i) => (i % SIDE < SIDE / 2 ? [200, 0, 0, 255] : [0, 0, 200, 255])).flat();

describe('a picture in squares', () => {
  it('is the average of whatever’s in each one', () => {
    const blur = new Blur(halves);
    expect(blur.at({ depth: 1, x: 0, y: 0 })).toEqual([200, 0, 0]);
    expect(blur.at({ depth: DEEPEST, x: SIDE - 1, y: 3 })).toEqual([0, 0, 200]);
    const [red, green, blue] = blur.at({ depth: 0, x: 0, y: 0 });
    expect(red).toBeCloseTo(blue);
    expect(green).toBe(0);
  });
  it('starts as four, and each goes into four more', () => {
    const squares = new Squares();
    expect(squares.list).toHaveLength(4);
    const four = squares.split({ depth: 1, x: 1, y: 0 });
    expect(four).toHaveLength(4);
    for (const each of four) expect(parent(each)).toEqual({ depth: 1, x: 1, y: 0 });
    expect(squares.list).toHaveLength(7);
    expect(squares.split({ depth: 1, x: 1, y: 0 })).toEqual([]);
    expect(squares.at(0.6, 0.1)).toEqual({ depth: 2, x: 2, y: 0 });
    expect(squares.at(1, 1)).toEqual({ depth: 1, x: 1, y: 1 });
  });
  it('covers the whole picture, however it’s split, and stops at the smallest', () => {
    const squares = new Squares();
    for (let i = 0; i < 300; i++) squares.split(squares.at((i * 0.37) % 1, (i * 0.61) % 1));
    expect(squares.list.reduce((sum, { depth }) => sum + 1 / 4 ** depth, 0)).toBeCloseTo(1);
    while (squares.split(squares.at(0.01, 0.01)).length);
    expect(squares.at(0.01, 0.01).depth).toBe(DEEPEST);
  });
  it('can be walked all over with the arrow keys', () => {
    const squares = new Squares();
    for (let i = 0; i < 30; i++) squares.split(squares.at((i * 0.37) % 1, (i * 0.61) % 1));
    const seen = new Set<string>();
    const wait = [squares.at(0, 0)];
    while (wait.length) {
      const at = wait.pop()!;
      const name = JSON.stringify(at);
      if (seen.has(name)) continue;
      seen.add(name);
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) wait.push(squares.beside(at, x, y));
    }
    expect(seen.size).toBeGreaterThan(squares.list.length * 0.8);
  });
  it('has something to call every colour', () => {
    expect(called([255, 255, 255])).toBe('white');
    expect(called([0, 0, 0])).toBe('black');
    expect(called([220, 30, 30])).toBe('red');
    expect(called([90, 60, 35])).toBe('dark brown');
    expect(called([40, 90, 220])).toBe('blue');
    for (let i = 0; i < 4096; i++) expect(called([(i & 15) * 17, ((i >> 4) & 15) * 17, (i >> 8) * 17])).toMatch(/^[a-z ]+$/);
  });
});

describe('the resolutions', () => {
  it('has thirty-six, all different, and nothing they could be is what another one is', () => {
    expect(PICTURES).toHaveLength(36);
    expect(new Set(PICTURES.map(({ id }) => id)).size).toBe(36);
    expect(new Set(PICTURES.map(({ title }) => title)).size).toBe(36);
    expect(new Set(PICTURES.map(({ art }) => art)).size).toBe(36);
  });
  it('draws all of them without a mistake', () => {
    for (const art of [...PICTURES.map((each) => each.art), ...WHOLES.map(({ id }) => WHOLE_ART[id]!)]) {
      expect(svg(art)).not.toMatch(/undefined|NaN/);
      expect(art.match(/<(circle|rect|path|ellipse)/g)!.length).toBeGreaterThan(5);
    }
  });
});

describe('a year', () => {
  it('has twelve of them, and gets round everybody in three', () => {
    let best: Record<string, number> = {};
    for (let year = 0; year < 5; year++) {
      const ids = plan(year, best);
      expect(new Set(ids).size).toBe(MONTHS.length);
      best = { ...best, ...Object.fromEntries(ids.map((id, i) => [id, i % 4])) };
      expect(Object.keys(best)).toHaveLength(Math.min(36, (year + 1) * 12));
    }
  });
  it('always has the right answer once, among others that are all different', () => {
    for (let year = 0; year < 6; year++)
      for (let month = 0; month < 12; month++)
        for (const picture of PICTURES) {
          const list = choices(picture, year, month);
          expect(list.filter((title) => title === picture.title)).toHaveLength(1);
          expect(new Set(list).size).toBe(list.length);
          expect(list).toHaveLength(year > 2 ? 8 : 6);
        }
    expect(choices(PICTURES[3]!, 1, 4)).toEqual(choices(PICTURES[3]!, 1, 4));
  });
  it('is worth more the less you’ve seen', () => {
    expect([0, SOON, SOON + 1, LATER, LATER + 1].map((splits) => worth(splits, 0))).toEqual([3, 3, 2, 2, 1]);
    expect(worth(0, 1)).toBe(1);
    expect(worth(0, 2)).toBe(0);
  });
  it('gets clearer, from hardly at all to better than real life', () => {
    expect(size([])).toEqual([16, 9]);
    expect(size(Array.from({ length: 12 }, () => 3))).toEqual([3840, 2160]);
    expect(written(size(Array.from({ length: 12 }, () => 2)))).toBe('480 × 270');
    let before = 0;
    const got: number[] = [];
    for (let i = 0; i < 12; i++) {
      got.push(3);
      expect(rung(got)).toBeGreaterThan(before);
      before = rung(got);
    }
    for (const [wide, high] of SIZES) expect(Math.abs(wide / high - 16 / 9)).toBeLessThan(0.02);
    expect(VERDICTS).toHaveLength(SIZES.length);
  });
  it('goes wrong more often as the years go by', () => {
    const count = (year: number) => MONTHS.filter((_, month) => trouble(year, month)).length;
    expect([count(0), count(1), count(2)]).toEqual([3, 5, 6]);
    expect(trouble(0, 0)).toBeNull();
  });
});

describe('later years', () => {
  it('don’t only bring back the ones you find hardest', () => {
    const best = Object.fromEntries(PICTURES.map(({ id }, i) => [id, i < 12 ? 1 : 2]));
    const seen = new Set([3, 4, 5, 6].flatMap((year) => plan(year, best)));
    expect(seen.size).toBeGreaterThan(20);
  });
});

describe('the diary', () => {
  it('starts again from anything it can’t read', () => {
    for (const text of [null, '', '{', 'null', '[]', '3']) expect(readDiary(text)).toEqual(BLANK);
  });
  it('drops a year that makes no sense, and keeps the rest', () => {
    const ids = plan(0, {});
    expect(readDiary(JSON.stringify({ years: 2, plan: [...ids.slice(1), 'nobody'], got: [1], best: { cat: 3, dog: 9, nobody: 1 }, clearest: 99, wholes: ['you', 'x'] }))).toEqual({ ...BLANK, years: 2, best: { cat: 3 }, wholes: ['you'] });
    expect(readDiary(JSON.stringify({ plan: ids, got: Array(13).fill(1) })).plan).toEqual([]);
  });
  it('comes back as it was', () => {
    const diary = { years: 1, plan: plan(1, {}), got: [3, 0, 2], best: { cat: 0, dog: 2 }, clearest: 20, last: 12, cleared: [[1, 0, 1], [2, 0, 2]], said: ['Dig a well'], wholes: ['you'] };
    expect(readDiary(JSON.stringify(diary))).toEqual(diary);
    expect(known(readDiary(JSON.stringify(diary)))).toBe(1);
  });
});
