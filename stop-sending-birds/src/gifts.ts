/** The twelve gifts, in the order that the song sends them. */
export const GIFTS = [
  { id: 'partridge', one: 'a partridge in a pear tree', many: 'partridges in pear trees' },
  { id: 'dove', one: 'a turtle dove', many: 'turtle doves' },
  { id: 'hen', one: 'a French hen', many: 'French hens' },
  { id: 'caller', one: 'a calling bird', many: 'calling birds' },
  { id: 'ring', one: 'a gold ring', many: 'gold rings' },
  { id: 'goose', one: 'a goose a-laying', many: 'geese a-laying' },
  { id: 'swan', one: 'a swan a-swimming', many: 'swans a-swimming' },
  { id: 'maid', one: 'a maid a-milking', many: 'maids a-milking' },
  { id: 'lady', one: 'a lady dancing', many: 'ladies dancing' },
  { id: 'lord', one: 'a lord a-leaping', many: 'lords a-leaping' },
  { id: 'piper', one: 'a piper piping', many: 'pipers piping' },
  { id: 'drummer', one: 'a drummer drumming', many: 'drummers drumming' },
] as const;

export type Gift = (typeof GIFTS)[number]['id'];

export const DAYS = GIFTS.length;
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'] as const;
export const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'] as const;

/** How many of the gift with this index have come by the end of `day`. It comes again every day after its first. */
export const countOf = (index: number, day: number): number => (index + 1) * Math.max(0, day - index);

export const totalBy = (day: number): number => GIFTS.reduce((sum, _, i) => sum + countOf(i, day), 0);

/** Nobody orders these. One comes with each maid. */
export const cowsBy = (day: number): number => countOf(7, day);

/** What came on one day, the way the song tells it. */
export function delivery(day: number): string {
  const parts = GIFTS.slice(0, day).map((gift, i) => (i === 0 ? gift.one : `${NUMBERS[i + 1]} ${gift.many}`)).reverse();
  const last = parts.pop()!;
  const text = parts.length ? `${parts.join(', ')} and ${last}` : last;
  return text[0]!.toUpperCase() + text.slice(1);
}
