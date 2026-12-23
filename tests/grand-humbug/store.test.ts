import { describe, expect, it } from 'vitest';
import { nightAfter, nightsSolved, readBook, writeBook, type Book } from '../../grand-humbug/src/store';

const book = (...nights: number[]): Book => ({ solved: new Map(nights.map((night) => [night, 'solved'])), night: 1, marks: [], clean: true });

describe('the book', () => {
  it('reads back what it wrote', () => {
    const full: Book = { solved: new Map([[1, 'star'], [3, 'solved']]), night: 4, marks: [0, 2, 1], clean: false };
    expect(readBook(writeBook(full))).toEqual(full);
  });

  it('trusts a book from before help was written down', () => {
    expect(readBook('{"solved":[],"night":2,"marks":[1]}').clean).toBe(true);
  });

  it.each([null, '', '{', '7', '[]', '{"solved":[[0,"star"],[1.5,"star"],null],"night":-1,"marks":"x"}'])('starts afresh with %j', (text) => {
    expect(readBook(text)).toEqual({ solved: new Map(), night: 1, marks: [], clean: true });
  });
});

describe('the night after', () => {
  it('is the next that is not solved, going round', () => {
    expect(nightAfter(book(1, 2), 1, 12)).toBe(3);
    expect(nightAfter(book(12, 1), 12, 12)).toBe(2);
  });

  it('is an extra one once all twelve are solved', () => {
    const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    expect(nightAfter(book(...all), 12, 12)).toBe(13);
    expect(nightAfter(book(...all, 13), 13, 12)).toBe(14);
    expect(nightsSolved(book(...all, 13), 12)).toBe(12);
  });
});
