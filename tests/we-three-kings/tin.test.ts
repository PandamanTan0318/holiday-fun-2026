import { describe, expect, it } from 'vitest';
import { LOST, THINGS, type Card } from '../../we-three-kings/src/pack';
import { doneSoFar, matchesIn, merge, readTin } from '../../we-three-kings/src/store';
import { hint, matchesWon, running, seen, tookBack, wontGo } from '../../we-three-kings/src/words';

describe('the tin', () => {
  const two = { 'dec-25': { matches: 30, fair: true }, 'dec-26': { matches: 12, fair: false } };
  it('comes back as it was left, up to the first night missing', () => {
    expect(readTin(JSON.stringify(two))).toEqual(two);
    expect([doneSoFar(two), matchesIn(two)]).toEqual([2, 42]);
    expect(readTin(JSON.stringify({ 'dec-26': two['dec-26'] }))).toEqual({});
    expect(readTin('{"dec-25":{"matches":-4,"fair":"yes"}}')).toEqual({ 'dec-25': { matches: 0, fair: false } });
  });
  it.each([null, '', 'null', '7', '[]', '{"dec-25":null}'])('is empty for %j', (saved) => expect(readTin(saved)).toEqual({}));
  it('keeps the best of both', () => expect(merge(two, { 'dec-25': { matches: 41, fair: false } })).toEqual({ ...two, 'dec-25': { matches: 41, fair: true } }));
});

describe('Gran', () => {
  const card = (rank: number, suit: Card['suit']): Card => ({ rank, suit, kind: 'card' });
  it('says what a thing’s for only once you’ve got it wrong', () => {
    for (const thing of THINGS) {
      const lost = card(LOST[thing].rank, LOST[thing].suit);
      expect(seen(lost, THINGS)).not.toContain(' of ');
      expect(wontGo(lost, card(8, 'clubs'), THINGS)).toContain(LOST[thing].why);
      expect(wontGo(card(8, 'clubs'), lost, THINGS)).toContain(LOST[thing].why);
    }
    expect(seen(card(12, 'hearts'), [])).toBe('The king of hearts');
    expect(wontGo(card(8, 'clubs'), card(0, 'hearts'), [])).toBe('The nine of clubs won’t go on the ace of hearts. One up or one down.');
    expect(seen({ rank: -1, suit: 'hearts', kind: 'dog' }, [])).toBe('The dog');
  });
  it('always has something to say', () => {
    for (let n = 0; n < 9; n++) for (const line of [hint(false, true, n), hint(true, false, n), hint(true, true, n), tookBack(n), running(4, n), running(13, n)]) expect(line).toMatch(/\w/);
    expect(running(5, 0)).toBeNull();
    expect([matchesWon(1), matchesWon(4)]).toEqual(['1 match', '4 matches']);
  });
});
