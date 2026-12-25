import { act, creases, fold, key, lay, look, middle, turnOver, wholes, type Move, type Pile } from './fold';
import { met, printed, type Goal, type Print } from './goals';
import type { Dye, Ground, Job } from './jobs';

/** The same numbers for the same seed, every time. */
export function dice(seed: number): () => number {
  let state = (seed * 2654435761 + 1013904223) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const PRINTS = 'rshptwlxnjcd';
const DYES: readonly Dye[] = [
  { front: '#f6efdf', back: '#d43d2a', trim: '#d43d2a', ground: 'plain' }, { front: '#a9d3d6', back: '#f6efdf', trim: '#26345a', ground: 'plain' },
  { front: '#f2a3ad', back: '#1f7f86', trim: '#1f7f86', ground: 'plain' }, { front: '#eda81f', back: '#26345a', trim: '#d43d2a', ground: 'plain' }, { front: '#f6efdf', back: '#8a9430', trim: '#1f7f86', ground: 'plain' },
];
const GROUNDS: readonly Ground[] = ['plain', 'dots', 'gingham', 'stripes'];
const WHOSE = ['a bus', 'the skating rink', 'a cinema seat', 'the back of a sledge', 'the vestry', 'a tuba', 'under the mistletoe', 'the number nine tram', 'a snowman', 'the choir stalls', 'a hedge', 'the pantomime'];

/** Something nobody’s come back for, folded the way it was found. Always possible, because it’s been done. */
export function lost(number: number): Job & { readonly like: Pile } {
  const roll = dice(number + 1);
  const pick = <T>(from: ArrayLike<T>): T => from[Math.floor(roll() * from.length)]!;
  const count = number < 2 ? 1 : number < 6 ? 2 : 3;
  for (;;) {
    const kinds = [pick(PRINTS), pick(PRINTS), pick(PRINTS)];
    const [wide, tall] = pick([[3, 3], [4, 3], [3, 4]] as const);
    const print: Print = { front: Array.from({ length: tall }, () => Array.from({ length: wide }, () => (roll() < 0.62 ? pick(kinds) : '.')).join('')) };
    let pile = lay(wide, tall);
    const start = key(pile);
    const way: Move[] = [];
    for (let i = 0; i < count; i += 1) {
      const crease = pick(creases(pile));
      // Half the time, only a flap: whichever one’s under some quarter of the cloth.
      const { x, y } = pick([...look(pile).quarters.keys()].map((name) => {
        const [left, top, side] = name.split(',').map(Number) as [number, number, number];
        const inside = middle(side, 1);
        return { x: left + inside.x, y: top + inside.y };
      }));
      const flap = roll() < 0.5 ? fold(pile, crease, { x, y }) : null;
      pile = flap ?? fold(pile, crease)!;
      way.push({ kind: 'fold', crease, ...(flap && { by: { x, y } }) });
    }
    const goal: Goal = { like: pile, says: 'Just like the photograph' };
    const pictures = wholes(look(pile)).whole.filter(({ square, front }) => printed(print, square, front) !== '.');
    if (key(pile) === start || pictures.length < 3 || met(goal, lay(wide, tall), print)) continue;
    // Not one that a single fold would do, from either side.
    if (count > 1 && [lay(wide, tall), turnOver(lay(wide, tall))].some((flat) => creases(flat).some((crease) => {
      const once = fold(flat, crease)!;
      return met(goal, once, print) || met(goal, turnOver(once), print);
    }))) continue;
    return {
      id: `lost-${number}`, who: 'Lost property', what: `One cloth, found in ${pick(WHOSE)}`,
      asks: 'Nobody’s come back for this. We took a photograph of how it was folded when it was found. Could you fold it the same, in case they do?',
      goals: [goal], print, dye: { ...pick(DYES), ground: pick(GROUNDS) }, best: count, way, like: pile,
      thanks: pick(['Back on the shelf it goes.', 'You’d think it had never been unfolded.', 'Somebody’s going to be very pleased. Or puzzled.', 'Neater than it was found, if anything.']),
    };
  }
}
/** Plays moves from flat. */
export const play = (print: Print, moves: readonly Move[]): Pile | null =>
  moves.reduce<Pile | null>((pile, move) => pile && act(pile, move), lay(print.front[0]!.length, print.front.length));
