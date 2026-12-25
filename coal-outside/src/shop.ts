import { dice, type Kit } from './pit';
import { COALS, STRATA } from './strata';

export const TOOLS = ['drill', 'flask', 'sack', 'lamp'] as const;
export type Tool = (typeof TOOLS)[number];
export type Levels = Readonly<Record<Tool, number>>;
export const NEW: Levels = { drill: 0, flask: 0, sack: 0, lamp: 0 };

interface Grade {
  readonly name: string;
  readonly does: number;
  readonly costs: number;
}
export const GRADES: Readonly<Record<Tool, readonly Grade[]>> = {
  drill: [
    { name: 'A teaspoon', does: 1, costs: 0 },
    { name: 'A pick', does: 1.6, costs: 60 },
    { name: 'A better pick', does: 2.5, costs: 260 },
    { name: 'A clockwork drill', does: 3.6, costs: 950 },
    { name: 'A steam drill', does: 5, costs: 2900 },
    { name: 'Something off the sleigh', does: 7, costs: 6500 },
  ],
  flask: [
    { name: 'A cup of tea', does: 56, costs: 0 },
    { name: 'A mug', does: 76, costs: 50 },
    { name: 'A flask', does: 102, costs: 260 },
    { name: 'A big flask', does: 136, costs: 900 },
    { name: 'A teapot in a cosy', does: 180, costs: 2300 },
    { name: 'The urn', does: 240, costs: 5200 },
  ],
  sack: [
    { name: 'Her pockets', does: 12, costs: 0 },
    { name: 'A stocking', does: 18, costs: 45 },
    { name: 'Two stockings', does: 26, costs: 230 },
    { name: 'A pillowcase', does: 36, costs: 800 },
    { name: 'A sack', does: 50, costs: 2000 },
    { name: 'His sack', does: 72, costs: 4600 },
  ],
  lamp: [
    { name: 'A birthday candle', does: 2.3, costs: 0 },
    { name: 'A proper candle', does: 3.1, costs: 70 },
    { name: 'A lamp', does: 4, costs: 480 },
    { name: 'A very bright nose', does: 5.2, costs: 2200 },
  ],
};
export const kitFrom = (levels: Levels): Kit => ({ drill: GRADES.drill[levels.drill]!.does, flask: GRADES.flask[levels.flask]!.does, sack: GRADES.sack[levels.sack]!.does, lamp: GRADES.lamp[levels.lamp]!.does });
export const crackerCosts = (deepest: number): number => [10, 14, 20, 30, 45, 60, 80, 110, 140, 180][deepest]!;
export const MOST_CRACKERS = 5;
export const mapCosts = (stratum: number): number => Math.round(12 * STRATA[stratum]!.hard ** 1.9);

/** What people did, and who they’ll never guess found out. */
export const NAUGHTY: readonly (readonly [string, string])[] = [
  ['Derek', 'puts the empty tub back in the cupboard'],
  ['Aunt Maureen', 'opened everybody’s cards “by mistake”'],
  ['Colin', 'said he’d done the potatoes. Hadn’t done the potatoes'],
  ['The Wests at 14', 'put their tree up in September'],
  ['Little Tim', 'fed the sprouts to the dog, and then blamed the dog'],
  ['The dog', 'knew exactly what it was doing'],
  ['Mrs Pargeter', 'gives people the thing they gave her'],
  ['Uncle Roy', 'explains the rules for forty minutes, then cheats'],
  ['Baby Alice', 'too small to know better, but we’re making a point'],
  ['A Mr Scrooge', 'he’s changed, but it’s still on file'],
  ['Pat', 'ate only the green triangles. All of them'],
  ['The choir', 'missed a verse, and thought nobody would notice'],
  ['Nigel', 'reads the ending out of other people’s books'],
  ['Gran', 'moved the peg on the crib board. Twice'],
  ['Cousin Fran', 'peeled back a corner, looked, and stuck it down again'],
  ['The Hendersons', 'sent a four-page newsletter about how well it’s all going'],
  ['Malcolm', 'licked a mince pie to reserve it'],
  ['Both twins', 'neither would say which'],
  ['The vicar', 'did the donkey’s voice during the serious part'],
  ['Sandra', 'told a six-year-old. She knows what she told them'],
  ['Next door', 'the inflatable. The noise it makes'],
  ['Mr Lathom', 'returned a gift to the person who gave it, for cash'],
  ['An owl', 'it’s in the wrong pantomime, and won’t leave'],
  ['Geoff', 'turned it over just before the end'],
  ['Philippa', 'wrote “no presents this year”, then gave everybody one'],
  ['The cat', 'the tree. And the other tree'],
  ['Whoever it was', 'took the batteries out of the smoke alarm for the robot'],
  ['Ted, aged 9', 'asked for a drum kit on his sister’s behalf'],
  ['Mum', 'she bought those chocolates for herself, and we’ve got the receipt'],
  ['Everybody on Elm Row', 'they know, and we know, and that’s enough'],
];

export interface Order {
  readonly who: number;
  readonly kind: number;
  readonly wants: number;
  readonly got: number;
}
export const OPEN_ORDERS = 3;
/** What an order pays on top of the coal’s own price, once it’s all there. */
export const pays = ({ kind, wants }: Pick<Order, 'kind' | 'wants'>): number => Math.round(wants * COALS[kind]!.worth * 1.1);
/** Whether this drill’s going to struggle there. */
export const hardGoing = (levels: Levels, stratum: number): boolean => STRATA[stratum]!.hard > kitFrom(levels).drill * 1.7;

/** The next name on the list. */
export function nextOrder(seed: number, count: number, deepest: number, about: readonly Order[]): Order {
  const roll = dice(seed + count * 7919);
  roll();
  const newest = STRATA[deepest]!.coal;
  const kind = Math.max(0, newest - (roll() < 0.4 ? 1 : 0));
  let who = Math.floor(dice(seed)() * NAUGHTY.length + count * 7) % NAUGHTY.length;
  while (about.some((order) => order.who === who)) who = (who + 1) % NAUGHTY.length;
  return { who, kind, wants: 3 + Math.floor(roll() * 4) + Math.min(6, deepest), got: 0 };
}

export interface Weighed {
  readonly orders: readonly Order[];
  readonly done: readonly Order[];
  /** Money for every lump, and the extra for orders finished. */
  readonly sold: number;
  readonly paid: number;
}
/** Every lump’s paid for. The list has first pick. */
export function weigh(sack: readonly number[], orders: readonly Order[]): Weighed {
  const left = [...sack];
  const after = orders.map((order) => {
    const lumps = Math.min(left[order.kind]!, order.wants - order.got);
    left[order.kind]! -= lumps;
    return { ...order, got: order.got + lumps };
  });
  const done = after.filter(({ got, wants }) => got >= wants);
  return {
    orders: after.filter(({ got, wants }) => got < wants),
    done,
    sold: sack.reduce((sum, lumps, kind) => sum + lumps * COALS[kind]!.worth, 0),
    paid: done.reduce((sum, order) => sum + pays(order), 0),
  };
}
