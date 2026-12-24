import { describe, expect, it } from 'vitest';
import { CAST } from '../../some-assembly-required/src/figures';
import { blankOwn, build, finished, read, readOwn, write, writeOwn, type Own } from '../../some-assembly-required/src/store';

describe('what is saved', () => {
  it('comes back as it was', () => {
    const saved = { pudding: { cams: [[4, 2, 0, 0, 0, 2, 4, 2, 0, 0, 0, 2]], done: true } };
    expect(read(write(saved))).toEqual(saved);
    expect(finished(read(write(saved)))).toBe(1);
  });

  it.each([null, '', 'nonsense', '[]', '3', '{"pudding":3}', '{"pudding":{"cams":["42"],"done":true}}', '{"pudding":{"cams":["420002420009"],"done":true}}', '{"pudding":{"cams":[],"done":true}}', '{"moon":{"cams":["420002420002"],"done":true}}'])('throws away %j', (text) => {
    expect(read(text)).toEqual({});
  });
});

describe('a toy of your own', () => {
  it('fits in a link', () => {
    const own: Own = { tune: 3, quarters: blankOwn().quarters.map((quarter, i) => ({ ...quarter, who: i ? CAST.length - i : 0, fast: i % 2 === 1, flip: i > 1 })) };
    expect(readOwn(writeOwn(own))).toEqual(own);
    expect(writeOwn(own)).toMatch(/^[0-9a-z]{57}$/);
  });

  it.each([null, '', '0', '9'.repeat(57), `z${writeOwn(blankOwn()).slice(1)}`, `0z${writeOwn(blankOwn()).slice(2)}`, `04${writeOwn(blankOwn()).slice(2)}!`])('is not made from %j', (text) => {
    expect(readOwn(text)).toBeNull();
  });

  it('leaves room for nobody', () => {
    const own = blankOwn();
    const toy = build({ ...own, quarters: own.quarters.map((quarter, i) => (i === 1 ? { ...quarter, who: 0 } : quarter)) });
    expect(toy.wheels).toHaveLength(4);
    expect(toy.parts.map(({ cam }) => cam)).toEqual([0, 2, 3]);
  });
});
