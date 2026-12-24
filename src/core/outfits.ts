import { RANKS } from './goals';
import type { Store } from './storage';

export type OutfitId = 'red-scarf' | 'bobble-hat' | 'goggles' | 'lamp-helmet' | 'bamboo-hat' | 'earmuffs' | 'santa-hat' | 'crown';

export interface Outfit {
  readonly id: OutfitId;
  readonly name: string;
  /** The rank that brings it. */
  readonly rank: string;
  /** Goals needed for that rank. */
  readonly goals: number;
}

const NAMES: readonly (readonly [OutfitId, string])[] = [
  ['red-scarf', 'Red scarf'],
  ['bobble-hat', 'Bobble hat'],
  ['goggles', 'Ski goggles'],
  ['lamp-helmet', 'Lamp helmet'],
  ['bamboo-hat', 'Bamboo hat'],
  ['earmuffs', 'Earmuffs'],
  ['santa-hat', 'Santa hat'],
  ['crown', 'Gold crown'],
];

/** One outfit for each rank, in order. They change how the panda looks and nothing else. */
export const OUTFITS: readonly Outfit[] = RANKS.map(([rank, goals], i) => {
  const [id, name] = NAMES[i]!;
  return { id, name, rank, goals };
});

const OUTFIT_KEY = 'outfit';

/** What the panda has on: the saved choice, if it is known and earned. */
export function outfitWorn(store: Store, goalsDone: number): OutfitId {
  const saved = store.get(OUTFIT_KEY);
  return OUTFITS.find(({ id, goals }) => id === saved && goals <= goalsDone)?.id ?? 'red-scarf';
}

export function chooseOutfit(store: Store, id: OutfitId): void {
  store.set(OUTFIT_KEY, id);
}
