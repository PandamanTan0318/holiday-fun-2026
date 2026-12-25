import { describe, expect, it } from 'vitest';
import { coveredBy, dealOut, isClear, isFree, isStuck, isUp, movesIn, play, solve, start, turn, type Deal, type State } from '../../we-three-kings/src/game';
import { NIGHTS, TALL, WIDE } from '../../we-three-kings/src/nights';
import { fullPack, goesOn, LOST, nameOf, same, standIn, THINGS, type Card } from '../../we-three-kings/src/pack';
import { seededRandom } from '../helpers/random';

const card = (rank: number, suit: Card['suit'] = 'spades'): Card => ({ rank, suit, kind: 'card' });
const DOG: Card = { rank: -1, suit: 'hearts', kind: 'dog' };
const CRACKER: Card = { rank: -1, suit: 'hearts', kind: 'cracker' };
/** The second lies on top of the first, and the third’s on its own. */
const small = (cards: readonly Card[], jam: readonly number[] = []): Deal => ({ cards, under: [[1], [], []], jam, hand: [card(8), card(0)], first: card(4) });

describe('the pack', () => {
  it('has fifty-two in, and something different missing each time', () => {
    const pack = fullPack();
    expect(new Set(pack.map(nameOf)).size).toBe(52);
    expect(new Set(THINGS.map((thing) => `${LOST[thing].rank} ${LOST[thing].suit}`)).size).toBe(THINGS.length);
    expect(pack.filter((one) => standIn(one, THINGS))).toHaveLength(THINGS.length);
    expect(standIn(card(12, 'hearts'), ['beermat'])).toBe('beermat');
    expect(standIn(card(12, 'hearts'), ['ticket'])).toBeNull();
    expect(standIn(DOG, THINGS)).toBeNull();
  });
  it('goes one up, one down and round the corner', () => {
    expect([goesOn(card(3), card(4)), goesOn(card(5), card(4)), goesOn(card(12), card(0)), goesOn(card(0), card(12))]).toEqual([true, true, true, true]);
    expect([goesOn(card(4, 'hearts'), card(4)), goesOn(card(2), card(4)), goesOn(card(11), card(0))]).toEqual([false, false, false]);
    expect([goesOn(DOG, card(4)), goesOn(card(9), CRACKER)]).toEqual([true, true]);
  });
});

describe('the table', () => {
  it('only gives up what’s on top, and pays more the longer the run', () => {
    const deal = small([card(5), card(3), card(4)]);
    let state: State | null = start(deal);
    expect([0, 1, 2].map((i) => isFree(deal, state!, i))).toEqual([false, true, true]);
    expect(play(deal, state, 0)).toBeNull();
    expect(play(deal, state, 2)).toBeNull();
    state = play(deal, state, 1)!;
    expect(isUp(deal, state, 0)).toBe(true);
    state = play(deal, state, 2)!;
    state = play(deal, state, 0)!;
    expect(isClear(state)).toBe(true);
    expect([state.run, state.matches]).toEqual([3, 6]);
  });
  it('starts the run again after turning one over, and gets stuck when they’re gone', () => {
    const deal = small([card(5), card(3), card(5)]);
    let state = turn(deal, play(deal, start(deal), 1)!)!;
    expect([state.run, state.matches, state.top.rank]).toEqual([0, 1, 8]);
    expect(isStuck(deal, state)).toBe(false);
    state = turn(deal, state)!;
    expect(turn(deal, state)).toBeNull();
    expect(isStuck(deal, state)).toBe(true);
  });
  it('takes two goes to get a jammy one off', () => {
    const deal = small([card(5), card(3), card(6)], [1]);
    const once = play(deal, start(deal), 1)!;
    expect([once.gone[1], once.jam, once.top.rank, once.run]).toEqual([false, [], 4, 1]);
    expect(play(deal, once, 1)!.gone[1]).toBe(true);
  });
  it('is all face up after a cracker', () => {
    const deal = small([card(9), card(2), CRACKER]);
    const state = play(deal, start(deal), 2)!;
    expect(isUp(deal, state, 0)).toBe(true);
    expect(isFree(deal, state, 0)).toBe(false);
    expect(movesIn(deal, state)).toEqual([1]);
  });
});

describe('each night', () => {
  it.each(NIGHTS.map((night, i) => [night.id, night, i] as const))('%s can be done', (_, night, i) => {
    for (const { x, y } of night.places) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(WIDE - 1);
      expect(y).toBeLessThanOrEqual(TALL - 1);
    }
    expect(new Set(night.places.map(({ x, y }) => `${x} ${y}`)).size).toBe(night.places.length);
    expect(coveredBy(night).some((over) => !over.length)).toBe(true);
    const last = night.id === 'jan-5';
    for (let n = 0; n < 6; n++) {
      const deal = dealOut(night, seededRandom(n * 31 + i), !last);
      const all = [...deal.cards.filter(({ kind }) => kind === 'card'), ...deal.hand, deal.first];
      expect(deal.cards).toHaveLength(night.places.length);
      expect(deal.hand).toHaveLength(night.hand);
      expect(deal.jam).toHaveLength(night.jam ?? 0);
      expect(new Set(all.map(nameOf)).size).toBe(all.length);
      // The latest to go missing turns up.
      expect(deal.cards.some((one) => standIn(one, [night.things.at(-1)!]))).toBe(true);
      let state = start(deal);
      for (const move of solve(deal, state)!) state = move === 'turn' ? turn(deal, state)! : play(deal, state, move)!;
      expect(isClear(state)).toBe(true);
    }
  });
  it('comes out however many times it’s dealt', () => {
    const night = NIGHTS.find(({ id }) => id === 'jan-1')!;
    for (let n = 0; n < 150; n++) {
      const deal = dealOut(night, seededRandom(n * 101 + 3));
      expect(solve(deal, start(deal)), `deal ${n}`).not.toBeNull();
    }
  }, 60000);
  it('hasn’t got a king of hearts on Twelfth Night, until he’s found', () => {
    const night = NIGHTS.at(-1)!;
    const king = card(12, 'hearts');
    const has = (found: boolean) => Array.from({ length: 12 }, (_, n) => dealOut(night, seededRandom(n), found)).some((deal) => [...deal.cards, ...deal.hand, deal.first].some((one) => same(one, king)));
    expect([has(false), has(true)]).toEqual([false, true]);
  });
  it('only ever loses more, until the beermat goes', () => {
    NIGHTS.slice(1, -1).forEach((night, i) => expect(night.things.slice(0, NIGHTS[i]!.things.length)).toEqual(NIGHTS[i]!.things));
    expect(NIGHTS.at(-1)!.things).not.toContain('beermat');
  });
});
