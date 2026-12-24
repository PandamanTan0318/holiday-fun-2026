import { describe, expect, it } from 'vitest';
import { cousin, GENTS } from '../../itchy-gentlemen/src/gents';
import { agrees, chart, complete, dice, dropped, fair, finished, lines, lookAt, possible, runs, squares, workOut, type Mark, type Run, type Stitch } from '../../itchy-gentlemen/src/knit';
import { blank, read, SIDES, wearer, write, type Draft } from '../../itchy-gentlemen/src/share';
import { dressed, NEW, next, open, pack, readBook, unpack, without } from '../../itchy-gentlemen/src/store';
import { LONG, NOTES, WORDS, wordsAt } from '../../itchy-gentlemen/src/tune';
import { ink, WOOLS } from '../../itchy-gentlemen/src/wools';

/** Every line that fits, tried one at a time. */
function tryAll(says: readonly Run[], known: readonly Mark[]): number[] | null {
  const could = known.map(() => 0);
  let any = false;
  for (let n = 0; n < 3 ** known.length; n++) {
    const line = known.map((_, i) => (Math.floor(n / 3 ** i) % 3) as Stitch);
    if (known.some((mark, i) => mark !== null && mark !== line[i])) continue;
    const has = runs(line);
    if (has.length !== says.length || !has.every((run, i) => run.wool === says[i]!.wool && (says[i]!.long === null || says[i]!.long === run.long))) continue;
    any = true;
    line.forEach((stitch, i) => (could[i]! |= 1 << stitch));
  }
  return any ? could : null;
}

describe('working out a line', () => {
  it('finds just what trying everything finds', () => {
    const roll = dice(12);
    for (let go = 0; go < 400; go++) {
      const line = Array.from({ length: 1 + Math.floor(roll() * 6) }, () => Math.floor(roll() * 3) as Stitch);
      const says = runs(line).map((run) => (roll() < 0.25 ? { ...run, long: null } : run));
      // Now and then something is wrong, and nothing fits.
      const known = line.map((stitch) => (roll() < 0.4 ? (roll() < 0.1 ? (Math.floor(roll() * 3) as Stitch) : stitch) : null));
      expect(possible(says, known), JSON.stringify([says, known])).toEqual(tryAll(says, known));
    }
  });
  it('does not call a line with a hole complete until it has to be', () => {
    const pattern = chart(5, [1, 1, 1, 0, 0], ['r0.0']);
    const row = { way: 'row', at: 0 } as const;
    expect(agrees(pattern, [1, null, null, null, null], row)).toBe(true);
    expect(complete(pattern, [1, null, null, null, null], row)).toBe(false);
    expect(complete(pattern, [1, 1, 1, 0, null], row)).toBe(true);
  });
});

describe('the gentlemen', () => {
  it.each(GENTS)('$name needs no guessing', ({ pattern }) => {
    expect(pattern.stitches).toHaveLength(pattern.wide * pattern.tall);
    expect(workOut(pattern)).toEqual(pattern.stitches);
  });
  it.each(GENTS)('$name can be finished on hints alone', ({ pattern }) => {
    const marks: Mark[] = pattern.stitches.map(() => null);
    for (let go = 0; go < 200 && !finished(pattern, marks); go++) for (const { at, stitch } of lookAt(pattern, marks)!.sure) marks[at] = stitch;
    expect(finished(pattern, marks)).toBe(true);
    expect(dropped(pattern, marks)).toEqual([]);
  });
  it('has holes only in the last four', () => {
    const holes = GENTS.map(({ pattern }) => [...pattern.rows, ...pattern.cols].flat().filter(({ long }) => long === null).length);
    expect(holes.map((many) => many > 0)).toEqual(GENTS.map((_, i) => i >= 8));
    expect(Math.max(...holes)).toBe(holes[11]);
  });
  it('gives every cousin a pattern that works, the same each time', () => {
    for (let i = 1; i <= 150; i++) {
      const one = cousin(i);
      expect(fair(one.pattern), one.name).toBe(true);
      expect(new Set(one.wools).size).toBe(3);
    }
    expect(cousin(9)).toEqual(cousin(9));
  });
  it('reads rows and columns the right way round', () => {
    const size = { wide: 3, tall: 2 };
    expect(lines(size)).toHaveLength(5);
    expect(squares(size, { way: 'row', at: 1 })).toEqual([3, 4, 5]);
    expect(squares(size, { way: 'col', at: 1 })).toEqual([1, 4]);
  });
});

describe('patterns in links', () => {
  const some = (side: number, name: string): Draft => ({ ...blank(side, name), stitches: Array.from({ length: side * side }, (_, i) => (i % 3) as Stitch) });
  it('come back as they went', () => {
    for (const side of SIDES) for (const name of ['', 'Nan', 'Zoë O’Dowd', 'J. R. 100% / "x"', '🧶🧶']) expect(read(write(some(side, name)))).toEqual(some(side, name));
  });
  it('never end in a full stop', () => {
    for (const name of ['', 'Jr.', '...']) expect(write(some(8, name))).not.toMatch(/\.$/);
  });
  it.each(['', '1', '1.9.012.aaaa', '1.8.012.abc', `1.8.011.${'a'.repeat(32)}`, `1.8.01z.${'a'.repeat(32)}`, `1.8.012.${'a'.repeat(32)}.%E0%A4%A`])('turns away %j', (text) => {
    expect(read(text)).toBeNull();
  });
  it('knits a picture in one wool with one wool', () => {
    const one = wearer({ ...blank(8), wools: [3, 4, 5], stitches: Array.from({ length: 64 }, (_, i) => (i < 8 ? 2 : 0)) });
    expect(one.wools).toEqual([3, 5, 5]);
    expect(one.pattern.stitches[0]).toBe(1);
  });
});

describe('the book', () => {
  it.each([null, '', 'x', 'null', '[]', '{"done":3,"going":{"albert":{"marks":"zz"}},"cousins":-2}'])('starts afresh from %j', (text) => expect(readBook(text)).toEqual(NEW));
  it('comes back as it went', () => {
    const book = { done: { albert: 2 }, going: { percy: { marks: '01_', help: 1 }, 'cousin-3': { marks: '___', help: 0 } }, cousins: 2 };
    expect(readBook(JSON.stringify(book))).toEqual(book);
    expect(Object.keys(without(book, 'percy'))).toEqual(['cousin-3']);
    expect([dressed(book), next(book)]).toEqual([1, 'percy']);
  });
  it('keeps marks', () => {
    const marks: Mark[] = [null, 0, 1, 2];
    expect(unpack(pack(marks), 4)).toEqual(marks);
    expect(unpack(pack(marks), 5)).toBeNull();
  });
  it('lets the last gentleman in last', () => {
    expect(open(NEW, 'moth')).toBe(false);
    expect(open({ ...NEW, done: Object.fromEntries(GENTS.slice(0, 11).map(({ id }) => [id, 0])) }, 'moth')).toBe(true);
  });
});

describe('the carol', () => {
  it('adds up to whole bars, with every part below the one above', () => {
    expect(LONG).toBe(2 + 19 * 8);
    for (const { parts: [tune, bass, tenor, alto] } of NOTES) {
      expect(tune).toBeGreaterThan(alto);
      expect(alto).toBeGreaterThan(tenor);
      expect(tenor).toBeGreaterThanOrEqual(bass);
      expect(bass).toBeGreaterThanOrEqual(40);
    }
  });
  it('starts each line of words on a note', () => {
    for (const [at, words] of WORDS) {
      expect(NOTES.some((note) => note.at === at), words).toBe(true);
      expect(wordsAt(at)).toBe(words);
    }
  });
});

it('writes on every wool in something that shows', () => {
  const light = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, much, i) => sum + much * (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2, 0);
  for (const { hex, name } of WOOLS) {
    const [a, b] = [light(hex), light(ink(hex))].sort((x, y) => y - x) as [number, number];
    expect((a + 0.05) / (b + 0.05), name).toBeGreaterThan(4.4);
  }
});
