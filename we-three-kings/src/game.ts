import type { Night } from './nights';
import { fullPack, goesOn, shuffled, standIn, type Card } from './pack';

export interface Deal {
  readonly cards: readonly Card[];
  /** What’s under each place, by place: all the places lying on top of it. */
  readonly under: readonly (readonly number[])[];
  /** Which places have jam on. */
  readonly jam: readonly number[];
  readonly hand: readonly Card[];
  readonly first: Card;
}
export interface State {
  /** What’s gone from the table, by place. */
  readonly gone: readonly boolean[];
  /** Where the jam still is. */
  readonly jam: readonly number[];
  /** How many of the hand have been turned over. */
  readonly turned: number;
  readonly top: Card;
  readonly run: number;
  readonly matches: number;
  /** Whether a cracker’s been pulled, so that everything’s face up. */
  readonly bang: boolean;
}

/** Cards are 1 wide and 1 tall in places, and any that overlap are in the way. */
export const coveredBy = ({ places }: Pick<Night, 'places'>): readonly (readonly number[])[] =>
  places.map((one, i) => places.flatMap((two, j) => (j > i && Math.abs(one.x - two.x) < 0.95 && Math.abs(one.y - two.y) < 0.95 ? [j] : [])));

export function start(deal: Deal): State {
  return { gone: deal.cards.map(() => false), jam: deal.jam, turned: 0, top: deal.first, run: 0, matches: 0, bang: false };
}
export const isFree = (deal: Deal, { gone }: Pick<State, 'gone'>, i: number): boolean => !gone[i] && deal.under[i]!.every((over) => gone[over]);
export const isUp = (deal: Deal, state: State, i: number): boolean => state.bang || isFree(deal, state, i);
export const isClear = ({ gone }: State): boolean => gone.every(Boolean);

/** Put a card on the pile. Null if it doesn’t go. */
export function play(deal: Deal, state: State, i: number): State | null {
  const card = deal.cards[i];
  if (!card || !isFree(deal, state, i) || !goesOn(card, state.top)) return null;
  const run = state.run + 1;
  const matches = state.matches + run;
  // With jam on, the first go only gets it unstuck.
  if (state.jam.includes(i)) return { ...state, jam: state.jam.filter((one) => one !== i), run, matches };
  return { ...state, gone: state.gone.map((gone, n) => gone || n === i), top: card, run, matches, bang: state.bang || card.kind === 'cracker' };
}
export function turn(deal: Deal, state: State): State | null {
  const top = deal.hand[state.turned];
  return top ? { ...state, top, turned: state.turned + 1, run: 0 } : null;
}
export const movesIn = (deal: Deal, state: State): readonly number[] => deal.cards.flatMap((card, i) => (isFree(deal, state, i) && goesOn(card, state.top) ? [i] : []));
export const isStuck = (deal: Deal, state: State): boolean => !isClear(state) && state.turned >= deal.hand.length && !movesIn(deal, state).length;

export type Move = number | 'turn';
/** A way to clear the table from here. Null if there isn’t one, or it’s too hard to say. */
export function solve(deal: Deal, from: State, most = 60000): readonly Move[] | null {
  const seen = new Set<string>();
  const path: Move[] = [];
  let looked = 0;
  const step = (state: State): boolean => {
    if (isClear(state)) return true;
    if (looked++ > most) return false;
    let mask = 0;
    state.gone.forEach((gone, i) => {
      if (gone) mask += 2 ** i;
    });
    const key = `${mask},${state.jam.join('.')},${state.turned},${state.top.rank}`;
    if (seen.has(key)) return false;
    seen.add(key);
    // Whatever’s covering the most goes first.
    const moves = [...movesIn(deal, state)].sort((a, b) => weight(deal, state, b) - weight(deal, state, a));
    for (const move of moves) {
      path.push(move);
      if (step(play(deal, state, move)!)) return true;
      path.pop();
    }
    const next = turn(deal, state);
    if (next) {
      path.push('turn');
      if (step(next)) return true;
      path.pop();
    }
    return false;
  };
  return step(from) ? path : null;
}
const weight = (deal: Deal, { gone }: State, i: number): number => (deal.cards[i]!.rank < 0 ? -3 : 0) + deal.under.reduce((sum, over, j) => sum + (!gone[j] && over.includes(i) ? 1 : 0), 0);

/** Shuffle until it can be done, and wipe the jam off if it’s taking all night. */
export function dealOut(night: Night, random: () => number, king = true): Deal {
  const under = coveredBy(night);
  const many = night.places.length;
  let deal: Deal | null = null;
  for (let tries = 0; tries < 400; tries++) {
    // On the last night there isn’t a king of hearts, not even a beermat.
    const pack = shuffled(fullPack().filter(({ rank, suit }) => king || rank !== 12 || suit !== 'hearts'), random);
    const odd = [...Array.from({ length: night.dogs ?? 0 }, () => 'dog' as const), ...Array.from({ length: night.crackers ?? 0 }, () => 'cracker' as const)].map((kind): Card => ({ rank: -1, suit: 'hearts', kind }));
    // The latest to go missing always turns up on the table, or what was the point of it.
    const newest = night.things.at(-1);
    const at = newest ? pack.findIndex((card) => standIn(card, [newest])) : -1;
    if (at > 0) [pack[0], pack[at]] = [pack[at]!, pack[0]!];
    const cards = shuffled([...pack.splice(0, many - odd.length), ...odd], random);
    const hand = pack.splice(0, night.hand);
    const jam = shuffled(cards.flatMap(({ kind }, i) => (kind === 'card' ? [i] : [])), random).slice(0, tries < 60 ? (night.jam ?? 0) : 0).sort((a, b) => a - b);
    deal = { cards, under, jam, hand, first: pack[0]! };
    if (solve(deal, start(deal), 20000)) return deal;
  }
  return deal!;
}
