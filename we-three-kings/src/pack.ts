export type Suit = 'hearts' | 'spades' | 'diamonds' | 'clubs';
export const SUITS: readonly Suit[] = ['hearts', 'spades', 'diamonds', 'clubs'];
export const RANKS = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king'] as const;

/** Things that aren’t cards, and which ones they are. */
export type Thing = 'beermat' | 'ticket' | 'jean' | 'halves' | 'voucher' | 'domino' | 'biscuit' | 'button';
export interface Card {
  /** 0 is an ace and 12 is a king. The dog and the cracker are -1, and go with anything. */
  readonly rank: number;
  readonly suit: Suit;
  readonly kind: 'card' | 'dog' | 'cracker';
}
export const same = (one: Card, two: Card): boolean => one.rank === two.rank && one.suit === two.suit && one.kind === two.kind;

export const LOST: Readonly<Record<Thing, { readonly rank: number; readonly suit: Suit; readonly name: string; readonly why: string }>> = {
  beermat: { rank: 12, suit: 'hearts', name: 'The beermat', why: 'It’s been the king of hearts since before you were born.' },
  ticket: { rank: 3, suit: 'clubs', name: 'The raffle ticket', why: 'Four of clubs. It says 404 on it, so you’ll remember.' },
  jean: { rank: 11, suit: 'spades', name: 'Auntie Jean', why: 'Queen of spades. She knows, and she’s not speaking to me.' },
  voucher: { rank: 9, suit: 'diamonds', name: 'The voucher', why: 'Ten of diamonds. Ten per cent off carpets.' },
  halves: { rank: 1, suit: 'hearts', name: 'The torn one', why: 'It’s in two bits, so it’s the two of hearts.' },
  domino: { rank: 6, suit: 'spades', name: 'The domino', why: 'Three and a four. Seven of spades.' },
  biscuit: { rank: 7, suit: 'diamonds', name: 'The biscuit', why: 'Eight of diamonds. It was the nine, but somebody had a bit.' },
  button: { rank: 4, suit: 'clubs', name: 'The button', why: 'Five of clubs. It’s got five holes. I don’t know what it was off.' },
};
export const THINGS = Object.keys(LOST) as Thing[];

/** What a card looks like, once this many have gone missing. */
export const standIn = ({ rank, suit, kind }: Card, things: readonly Thing[]): Thing | null => (kind === 'card' ? (things.find((thing) => LOST[thing].rank === rank && LOST[thing].suit === suit) ?? null) : null);

export const nameOf = ({ rank, suit, kind }: Card): string => (kind === 'dog' ? 'the dog' : kind === 'cracker' ? 'the cracker' : `the ${RANKS[rank]!} of ${suit}`);

/** One up, one down, or round the corner from king to ace. The odd ones go with anything. */
export const goesOn = (card: Card, top: Card): boolean => card.rank < 0 || top.rank < 0 || [1, 12].includes(Math.abs(card.rank - top.rank));

export function shuffled<T>(all: readonly T[], random: () => number): T[] {
  const out = [...all];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
export const fullPack = (): Card[] => SUITS.flatMap((suit) => RANKS.map((_, rank) => ({ rank, suit, kind: 'card' as const })));
