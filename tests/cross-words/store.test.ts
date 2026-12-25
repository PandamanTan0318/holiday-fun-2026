import { describe, expect, it } from 'vitest';
import { full, NEW, readKept, solved, tidy } from '../../cross-words/src/store';
import { another, PUZZLES, story } from '../../cross-words/src/words';

const answers = (sheet: ReturnType<typeof story>): string => sheet.grid.letters.map((letter) => letter ?? '.').join('');
describe('what’s kept', () => {
  it('starts again from anything it can’t read', () => {
    for (const text of [null, '', 'loo', 'null', '[]', '7']) expect(readKept(text)).toEqual(NEW);
    expect(readKept('{"stop":-1,"letters":44,"asked":"x","extra":[],"more":0.5}')).toEqual(NEW);
  });
  it('comes back as it was', () => {
    const letters = answers(story(2)).replace(/T/g, '.');
    const kept = { stop: 2, letters, done: true, asked: 3, extra: { seed: 9, letters: answers(another(9)) }, more: 6 };
    expect(readKept(JSON.stringify(kept))).toEqual(kept);
  });
  it('only keeps letters, in squares that take them', () => {
    const sheet = story(0);
    expect(tidy(sheet, 'A'.repeat(sheet.grid.letters.length))).toBe(sheet.grid.letters.map((letter) => (letter ? 'A' : '.')).join(''));
    expect(tidy(sheet, 'ABC')).toMatch(/^\.+$/);
    expect(tidy(sheet, 'é'.repeat(sheet.grid.letters.length))).toMatch(/^\.+$/);
    expect(readKept(JSON.stringify({ stop: PUZZLES.length, letters: 'ABC' })).letters).toBe('');
  });
  it('knows full from right', () => {
    const sheet = story(1);
    const right = answers(sheet);
    const wrong = right.replace('T', 'Q');
    expect([full(sheet, right), solved(sheet, right)]).toEqual([true, true]);
    expect([full(sheet, wrong), solved(sheet, wrong)]).toEqual([true, false]);
    expect(full(sheet, right.replace('T', '.'))).toBe(false);
  });
});
