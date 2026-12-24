import { describe, expect, it } from 'vitest';
import { eveningOf } from '../../seen-gerald/src/evenings';
import { candles, everFound, furthest, readBook } from '../../seen-gerald/src/store';

const everyone = (number: number): string[] => eveningOf(number).lost.map(({ id }) => id);
const done = (number: number) => ({ found: everyone(number), sightings: 3, pickles: [0] });

describe('the book', () => {
  it('counts who has been found, and opens the next evening', () => {
    const book = readBook(JSON.stringify({ at: 2, nights: { 1: done(1), 2: { found: ['anton', 'emil'], sightings: 0, pickles: [] } } }));
    expect(book.at).toBe(2);
    expect(everFound(book)).toBe(11);
    expect(furthest(book)).toBe(2);
    expect(candles(book)).toBe(1);
  });

  it.each([null, '', 'nonsense', '[]', '7', '{"nights":7}', '{"at":4}', '{"at":1,"nights":{"1":null,"x":{},"-3":{"found":[],"pickles":[]}}}'])('starts at the first Sunday for %j', (text) => {
    const book = readBook(text);
    expect(book.at).toBe(1);
    expect(everFound(book)).toBe(0);
  });

  it('leaves out what is damaged', () => {
    const book = readBook(JSON.stringify({ at: 1, nights: { 1: { found: ['klaus', 'klaus', 'nobody', 4], sightings: 3, pickles: [0, 0, 9, 'x', 2] } } }));
    expect(book.nights[1]).toEqual({ found: ['klaus'], sightings: 0, pickles: [0, 2] });
  });
});
