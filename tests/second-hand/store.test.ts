import { describe, expect, it } from 'vitest';
import { PARTIES } from '../../second-hand/src/parties';
import { BLANK, isIn, isOpen, letIn, readBook } from '../../second-hand/src/store';

describe('the clock’s memory', () => {
  it.each([null, '', 'null', '7', '[]', '{"best":"x","late":-1,"met":[1]}'])('starts afresh from %j', (saved) => {
    expect(readBook(saved)).toEqual(BLANK);
  });

  it('keeps what it’s given', () => {
    const book = { best: [7, 10, 0, 0, 0, 0], late: 31, met: ['cork'], slow: true, held: true };
    expect(readBook(JSON.stringify(book))).toEqual(book);
  });

  it('opens each party with the one before', () => {
    const book = { ...BLANK, best: [PARTIES[0]!.need, PARTIES[1]!.need - 1, 0, 0, 0, 0] };
    expect(PARTIES.map((_, i) => isOpen(book, i))).toEqual([true, true, false, false, false, false]);
    expect([isIn(book, 0), isIn(book, 1), letIn(book)]).toEqual([true, false, 1]);
  });
});
