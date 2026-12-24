import { ICINGS, LATER_ICINGS, makeOrder, type Icing, type Order, type Topping } from './orders';
import { LATER_SHAPES, SHAPES, type ShapeName } from './shapes';

/** Customers in a shift. */
export const SHIFT = 6;
/** The advent the shop is open for. After it come as many days as anybody likes. */
export const DAYS = 12;

/** What the shop has on one day. */
export interface Day {
  readonly number: number;
  /** What is chalked up for the day. */
  readonly news: string;
  /** Seconds a customer will wait. */
  readonly wait: number;
  readonly shapes: readonly ShapeName[];
  readonly icings: readonly Icing[];
  readonly toppings: readonly Topping[];
}

/** What turns up on a day, and stays. */
const DELIVERIES: Readonly<Record<number, { news: string; shape?: ShapeName; icing?: Icing; topping?: Topping; wait?: number }>> = {
  1: { news: 'Open for Christmas. Nobody’s in a hurry yet.' },
  2: { news: 'A new cutter has come: the heart.', shape: 'heart' },
  3: { news: 'Red icing is in.', icing: 'red' },
  4: { news: 'Chocolate buttons are in. Count them out.', topping: 'button' },
  5: { news: 'A new cutter has come: the bell.', shape: 'bell' },
  6: { news: 'Silver balls are in. Count those, too.', topping: 'ball' },
  7: { news: 'A new cutter has come: the mitten.', shape: 'mitten' },
  8: { news: 'The choir’s bus is waiting outside. Be quick.', wait: 45 },
  9: { news: 'Purple icing is in.', icing: 'purple' },
  10: { news: 'A new cutter has come: the house.', shape: 'house' },
  11: { news: 'Last posting day. Everybody’s in a rush.', wait: 42 },
  12: { news: 'Christmas Eve. Somebody important may drop in.' },
};

export function dayOf(number: number): Day {
  const shapes: ShapeName[] = [...SHAPES];
  const icings: Icing[] = [...ICINGS];
  const toppings: Topping[] = [];
  for (let n = 1; n <= Math.min(number, DAYS); n++) {
    const { shape, icing, topping } = DELIVERIES[n]!;
    if (shape) shapes.push(shape);
    if (icing) icings.push(icing);
    if (topping) toppings.push(topping);
  }
  const today = DELIVERIES[number];
  return {
    number,
    news: today?.news ?? 'Christmas is over. They still want gingerbread.',
    // From a gentle start down to 50 seconds, which is about twice what a cookie takes.
    wait: today?.wait ?? Math.max(50, 84 - number * 4),
    shapes,
    icings,
    toppings,
  };
}

/** Everything the shop ever has, for making room on the tray. */
export const ALL_SHAPES: readonly ShapeName[] = [...SHAPES, ...LATER_SHAPES];
export const ALL_ICINGS: readonly Icing[] = [...ICINGS, ...LATER_ICINGS];

/** The queue for a day. Whatever has just come in is always asked for. */
export function queueFor(day: Day, random: () => number): Order[] {
  const fresh = DELIVERIES[day.number];
  const orders = Array.from({ length: SHIFT }, (_, n) => {
    const plain = makeOrder(random, n + day.number - 1, day);
    if (day.toppings.length === 0 || (random() < 0.45 && !(fresh?.topping && n % 3 === 1))) return plain;
    const kind = fresh?.topping ?? day.toppings[Math.floor(random() * day.toppings.length)]!;
    return { ...plain, topping: { kind, count: 1 + Math.floor(random() * 4) } };
  });
  const change = (n: number, over: Partial<Order>) => (orders[n] = { ...orders[n]!, ...over });
  if (fresh?.shape) [1, 4].forEach((n) => change(n, { shape: fresh.shape! }));
  if (fresh?.icing) [1, 4].forEach((n) => change(n, { icing: fresh.icing! }));
  if (day.number >= 4) change((day.number * 5) % SHIFT, { customer: 'The panda' });
  if (day.number === DAYS) change(SHIFT - 1, { customer: 'A man in red', shape: 'man', icing: 'red', cover: 'frosted', topping: { kind: 'button', count: 3 } });
  return orders;
}

/** The most coins a queue can bring in. */
export const mostCoins = (orders: readonly Order[]): number => orders.reduce((sum, { topping }) => sum + (topping ? 10 : 8), 0);

/** Three stars take a shift with hardly a slip. One is enough to open again tomorrow. */
export function starsFor(coins: number, most: number): number {
  const share = coins / most;
  return share >= 0.85 ? 3 : share >= 0.62 ? 2 : share >= 0.35 ? 1 : 0;
}

/** The best stars of each day so far, the first day first. */
export type Stars = readonly number[];

export function readStars(text: string | null): Stars {
  try {
    const value: unknown = JSON.parse(text ?? '');
    if (!Array.isArray(value)) return [];
    const stars: number[] = [];
    for (const one of value as unknown[]) {
      // A day without a star is not finished, so nothing after it counts.
      if (one !== 1 && one !== 2 && one !== 3) break;
      stars.push(one);
    }
    return stars;
  } catch {
    return [];
  }
}

/** The furthest day that can be opened. */
export const latest = (stars: Stars): number => stars.length + 1;

export function withStars(stars: Stars, day: number, earned: number): Stars {
  if (earned < 1 || day > latest(stars)) return stars;
  const next = [...stars];
  next[day - 1] = Math.max(next[day - 1] ?? 0, earned);
  return next;
}

