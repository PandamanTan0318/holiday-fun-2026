import { describe, expect, it } from 'vitest';
import { coverMatch, judge, makeOrder, sprinklesMatch, type Order, type Piece } from '../../gingerbread-bakery/src/orders';

const order: Order = { customer: 'Mr Holly', shape: 'star', icing: 'pink', cover: 'frosted', sprinkles: 'loads' };
const piece = (over: Partial<Piece> = {}): Piece => ({ shape: 'star', icing: 'pink', coverage: 0.9, sprinkles: 20, ...over });

describe('judging a served cookie', () => {
  it('pays full marks, with the speed bonus, for a perfect cookie', () => {
    expect(judge(order, piece(), 1)).toEqual({ icing: true, cover: true, sprinkles: true, coins: 8 });
  });

  it('pays nothing at all for the wrong shape, however well it is iced', () => {
    expect(judge(order, piece({ shape: 'tree' }), 1).coins).toBe(0);
  });

  it('counts each part on its own', () => {
    const verdict = judge(order, piece({ icing: 'blue', sprinkles: 0 }), 0);
    expect(verdict).toEqual({ icing: false, cover: true, sprinkles: false, coins: 2 });
  });

  it('gives no speed bonus when the customer has gone, or nothing matched', () => {
    expect(judge(order, piece({ icing: 'blue', coverage: 0, sprinkles: 0 }), 1).coins).toBe(0);
    expect(judge(order, piece(), 0).coins).toBe(6);
  });

  it('clamps patience to the range from 0 to 1', () => {
    expect(judge(order, piece(), 5).coins).toBe(8);
    expect(judge(order, piece(), -3).coins).toBe(6);
  });

  it('calls a cookie with no icing on it no match for any colour', () => {
    expect(judge(order, piece({ icing: null, coverage: 0 }), 1).icing).toBe(false);
  });
});

describe('the bands for cover and sprinkles', () => {
  it('reads dabs as a light coat, and frosted as nearly all over', () => {
    expect(coverMatch('dabs', 0.05)).toBe(false);
    expect(coverMatch('dabs', 0.06)).toBe(true);
    expect(coverMatch('dabs', 0.39)).toBe(true);
    expect(coverMatch('dabs', 0.4)).toBe(false);
    expect(coverMatch('frosted', 0.69)).toBe(false);
    expect(coverMatch('frosted', 0.7)).toBe(true);
  });

  it('reads none, a few and loads of sprinkles', () => {
    expect(sprinklesMatch('none', 0)).toBe(true);
    expect(sprinklesMatch('none', 1)).toBe(false);
    expect(sprinklesMatch('few', 0)).toBe(false);
    expect(sprinklesMatch('few', 8)).toBe(true);
    expect(sprinklesMatch('few', 9)).toBe(false);
    expect(sprinklesMatch('loads', 15)).toBe(false);
    expect(sprinklesMatch('loads', 16)).toBe(true);
  });
});

describe('making orders', () => {
  it('draws each part from its list, and names the customer in turn', () => {
    const low = makeOrder(() => 0, 0);
    expect(low).toEqual({ customer: 'Mrs Pebble', shape: 'star', icing: 'pink', cover: 'dabs', sprinkles: 'none' });
    const high = makeOrder(() => 0.9999, 7);
    expect(high.shape).toBe('man');
    expect(high.icing).toBe('blue');
    expect(high.customer).toBe('Captain Frost');
  });
});
