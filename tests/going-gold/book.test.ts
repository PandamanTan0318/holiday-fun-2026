import { describe, expect, it } from 'vitest';
import { ITEMS, PEOPLE, SALES, type RivalId } from '../../going-gold/src/lots';
import { doneSoFar, EMPTY, merge, readBook } from '../../going-gold/src/store';
import { reckoned, shekels, told } from '../../going-gold/src/words';
import type { News } from '../../going-gold/src/room';

describe('the book', () => {
  const book = { sales: { camel: 12, star: 0 }, notes: ['colonel' as const], best: 9 };
  it('comes back as it was left, up to the first sale missing', () => {
    expect(readBook(JSON.stringify(book))).toEqual(book);
    expect(doneSoFar(book)).toBe(2);
    expect(readBook('{"sales":{"star":4},"notes":["nobody","pym"],"best":-3}')).toEqual({ sales: {}, notes: ['pym'], best: 0 });
  });
  it.each([null, '', 'null', '7', '[]', '{"sales":7}', '{"sales":{"camel":"x"},"notes":"pym"}'])('is empty for %j', (saved) => expect(readBook(saved)).toEqual(EMPTY));
  it('keeps the best of both', () => expect(merge(book, { sales: { camel: 3, star: 8 }, notes: ['ormerod'], best: 20 })).toEqual({ sales: { camel: 12, star: 8 }, notes: ['ormerod', 'colonel'], best: 20 }));
});

describe('what gets said', () => {
  const lot = { ...ITEMS[0]!, worth: 20 };
  it('has somebody in it', () => {
    const { goal } = SALES[0]!;
    for (const who of Object.keys(PEOPLE) as RivalId[]) for (let n = 0; n < 3; n++) {
      const all: News[] = [{ kind: 'lot', lot }, { kind: 'lot', lot: null }, { kind: 'bid', who, price: 4 }, { kind: 'bid', who: 'you', price: 4 }, { kind: 'tell', who }, { kind: 'out', who }, { kind: 'fidget', who }, { kind: 'away', who }, { kind: 'call', times: 2 }, { kind: 'sold', who, price: 4, lot }, { kind: 'sold', who: null, price: 0, lot }];
      for (const news of all) expect(told(news, n, goal)).not.toMatch(/undefined|null/);
    }
  });
  it('adds up', () => {
    expect(reckoned('you', 14, lot)).toContain('6 up');
    expect(reckoned('you', 23, lot)).toContain('3 down');
    expect(reckoned('you', 20, lot)).toContain('for nothing');
    expect(reckoned('pym', 9, lot)).toContain('very pleased');
    expect(reckoned(null, 0, lot)).toContain('20');
    expect([shekels(1), shekels(3)]).toEqual(['1 shekel', '3 shekels']);
  });
});
