import { describe, expect, it } from 'vitest';
import { dayOf, DAYS, latest, mostCoins, queueFor, readStars, SHIFT, starsFor, withStars } from '../../gingerbread-bakery/src/days';
import { judge, toppingMatch } from '../../gingerbread-bakery/src/orders';

/** A repeatable source of numbers in [0, 1). */
function dice(seed: number): () => number {
  let a = seed;
  return () => (a = (a * 16807) % 2147483647) / 2147483647;
}

describe('the days', () => {
  it('starts with what the shop always had, and adds to it', () => {
    expect(dayOf(1).shapes).toEqual(['star', 'tree', 'bauble', 'man']);
    expect(dayOf(1).toppings).toEqual([]);
    expect(dayOf(12).shapes).toHaveLength(8);
    expect(dayOf(12).icings).toHaveLength(6);
    expect(dayOf(40).toppings).toEqual(['button', 'ball']);
    for (let n = 2; n <= 20; n++) expect(dayOf(n).shapes.length).toBeGreaterThanOrEqual(dayOf(n - 1).shapes.length);
  });

  it('only sells what it has, and always asks for what just came in', () => {
    for (let n = 1; n <= 16; n++) {
      const day = dayOf(n);
      for (let seed = 1; seed < 40; seed++) {
        const orders = queueFor(day, dice(seed * 7919));
        expect(orders).toHaveLength(SHIFT);
        for (const { shape, icing, topping } of orders) {
          expect(day.shapes).toContain(shape);
          expect(day.icings).toContain(icing);
          if (topping) {
            expect(day.toppings).toContain(topping.kind);
            expect(topping.count).toBeGreaterThanOrEqual(1);
            expect(topping.count).toBeLessThanOrEqual(4);
          }
        }
        const before = n > 1 && n <= DAYS ? dayOf(n - 1) : day;
        const fresh = [...day.shapes.filter((s) => !before.shapes.includes(s)), ...day.icings.filter((s) => !before.icings.includes(s)), ...day.toppings.filter((s) => !before.toppings.includes(s))];
        for (const one of fresh) expect(orders.some(({ shape, icing, topping }) => [shape, icing, topping?.kind].includes(one))).toBe(true);
      }
    }
  });

  it('sends somebody in red on Christmas Eve', () => {
    expect(queueFor(dayOf(12), dice(5)).at(-1)!.customer).toBe('A man in red');
  });
});

describe('stars', () => {
  it('gives three for a shift with every cookie right, however slow', () => {
    for (let n = 1; n <= 14; n++) {
      const orders = queueFor(dayOf(n), dice(n * 31));
      const coins = orders.reduce((sum, order) => {
        const perfect = { shape: order.shape, icing: order.icing, coverage: order.cover === 'dabs' ? 0.2 : 0.9, sprinkles: { none: 0, few: 5, loads: 20 }[order.sprinkles], toppings: { button: 0, ball: 0, ...(order.topping ? { [order.topping.kind]: order.topping.count } : {}) } };
        return sum + judge(order, perfect, 0.5).coins;
      }, 0);
      expect(starsFor(coins, mostCoins(orders))).toBe(3);
    }
    expect(starsFor(0, 48)).toBe(0);
  });

  it('opens the next day with one star, keeps the best, and never skips a day', () => {
    expect(latest([])).toBe(1);
    expect(withStars([], 1, 0)).toEqual([]);
    expect(withStars([], 1, 2)).toEqual([2]);
    expect(withStars([3, 1], 1, 1)).toEqual([3, 1]);
    expect(withStars([3, 1], 2, 3)).toEqual([3, 3]);
    expect(withStars([3], 5, 3)).toEqual([3]);
  });

  it('reads back only what could have been saved', () => {
    expect(readStars('[3,1,2]')).toEqual([3, 1, 2]);
    expect(readStars('[3,0,2]')).toEqual([3]);
    for (const text of [null, '', '{}', '7', '["3"]', 'null']) expect(readStars(text)).toEqual([]);
  });
});

describe('toppings', () => {
  it('have to be counted out, with none of the other kind', () => {
    const three = { kind: 'button', count: 3 } as const;
    expect(toppingMatch(three, { button: 3, ball: 0 })).toBe(true);
    expect(toppingMatch(three, { button: 2, ball: 0 })).toBe(false);
    expect(toppingMatch(three, { button: 3, ball: 1 })).toBe(false);
    expect(toppingMatch(undefined, undefined)).toBe(true);
  });

  it('are worth two coins when ordered', () => {
    const order = { customer: 'Mr Holly', shape: 'star', icing: 'pink', cover: 'dabs', sprinkles: 'none', topping: { kind: 'ball', count: 1 } } as const;
    const piece = { shape: 'star', icing: 'pink', coverage: 0.2, sprinkles: 0 } as const;
    expect(judge(order, { ...piece, toppings: { button: 0, ball: 1 } }, 0).coins).toBe(8);
    expect(judge(order, piece, 0)).toMatchObject({ topping: false, coins: 6 });
  });
});
