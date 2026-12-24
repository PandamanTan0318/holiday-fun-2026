import type { Flavour } from './aunts';

/** How a distraction works, at one level. */
export interface Stats {
  /** In tiles, from the middle of its own. */
  readonly range: number;
  /** Seconds between goes. */
  readonly every: number;
  /** Fuss made of an aunt each go. A chair does it twice a second for as long as she sits. */
  readonly fuss: number;
  /** Everybody within this many tiles gets the same. */
  readonly splash?: number;
  /** Part of her speed that is lost. */
  readonly slow?: number;
  /** Seconds she stays slow after a hit. */
  readonly slowFor?: number;
  /** Seconds she is stopped. */
  readonly hold?: number;
  /** Aunts at once. */
  readonly seats?: number;
  /** Part by which the distractions in range work faster. */
  readonly hurry?: number;
  /** Seconds that everybody in range dances backwards. */
  readonly waltz?: number;
}
export interface Better {
  readonly name: string;
  readonly what: string;
  readonly stats: Stats;
}
export interface Thing {
  readonly name: string;
  readonly flavour: Flavour | null;
  readonly cost: number;
  readonly what: string;
  /** How it picks who it is for. */
  readonly way: 'throw' | 'around' | 'seat' | 'help';
  /** Takes the one who wants the most fuss, and not the one in front. */
  readonly biggest?: boolean;
  readonly stats: Stats;
  readonly second: Better;
  /** One or the other. */
  readonly third: readonly [Better, Better];
}
export type ThingId = 'pies' | 'uncle' | 'trifle' | 'chair' | 'album' | 'cat' | 'gramophone';

export const THINGS: Readonly<Record<ThingId, Thing>> = {
  pies: {
    name: 'Mince pies', flavour: 'food', cost: 50, way: 'throw',
    what: 'One each, quickly, to whoever’s in front.',
    stats: { range: 2.3, every: 0.8, fuss: 7 },
    second: { name: 'Warm ones', what: 'Nicer, and you can smell them further off.', stats: { range: 2.6, every: 0.72, fuss: 12 } },
    third: [
      { name: 'Brandy butter', what: 'Much more fuss in every pie.', stats: { range: 2.7, every: 0.72, fuss: 20 } },
      { name: 'The big tin', what: 'Two aunts at a time.', stats: { range: 2.9, every: 0.55, fuss: 9, seats: 2 } },
    ],
  },
  uncle: {
    name: 'Uncle Norman', flavour: 'talk', cost: 70, way: 'around',
    what: 'Tells everybody near him which roads he took. They slow down.',
    stats: { range: 1.8, every: 0.5, fuss: 1.5, slow: 0.4 },
    second: { name: 'The roadworks', what: 'He’s got to the roadworks. Slower still.', stats: { range: 2, every: 0.5, fuss: 3, slow: 0.5 } },
    third: [
      { name: 'His operation', what: 'Nobody can get away. Very slow indeed.', stats: { range: 2.1, every: 0.5, fuss: 5, slow: 0.66 } },
      { name: 'Slides of Wales', what: 'Reaches further, and makes a proper fuss.', stats: { range: 2.8, every: 0.5, fuss: 9, slow: 0.5 } },
    ],
  },
  trifle: {
    name: 'Sherry trifle', flavour: 'food', cost: 110, way: 'throw',
    what: 'Served by catapult. Everybody near where it lands gets some.',
    stats: { range: 2.9, every: 2.1, fuss: 20, splash: 0.95 },
    second: { name: 'More sherry', what: 'There’s hardly any trifle in it.', stats: { range: 3.1, every: 2, fuss: 36, splash: 1.05 } },
    third: [
      { name: 'All the sherry', what: 'They go a bit wobbly, and slow down.', stats: { range: 3.2, every: 1.9, fuss: 52, splash: 1.1, slow: 0.35, slowFor: 2 } },
      { name: 'The punch bowl', what: 'It goes absolutely everywhere.', stats: { range: 3.4, every: 1.9, fuss: 70, splash: 1.5 } },
    ],
  },
  chair: {
    name: 'The good chair', flavour: 'comfy', cost: 90, way: 'seat',
    what: 'Stops one aunt while she has a sit-down. One go each. Dogs aren’t allowed.',
    stats: { range: 1.5, every: 1.4, fuss: 8, hold: 2.6, seats: 1 },
    second: { name: 'With a cushion', what: 'She’ll sit for longer.', stats: { range: 1.6, every: 1.1, fuss: 14, hold: 3.2, seats: 1 } },
    third: [
      { name: 'The settee', what: 'Room for three.', stats: { range: 1.8, every: 0.8, fuss: 15, hold: 3.2, seats: 3 } },
      { name: 'The recliner', what: 'It takes her ages to get out of it.', stats: { range: 1.8, every: 0.9, fuss: 36, hold: 5, seats: 1 } },
    ],
  },
  album: {
    name: 'Photo album', flavour: 'talk', cost: 130, way: 'throw', biggest: true,
    what: 'You in the bath, 2019. Reaches right across the room, to whoever needs it most.',
    stats: { range: 4.6, every: 2.4, fuss: 42 },
    second: { name: 'The holidays', what: 'Three weeks in a caravan. More fuss.', stats: { range: 5, every: 2.3, fuss: 78 } },
    third: [
      { name: 'Baby pictures', what: 'An enormous fuss.', stats: { range: 5.4, every: 2.3, fuss: 170 } },
      { name: 'Wedding video', what: 'Everybody round her watches too.', stats: { range: 5.2, every: 2.1, fuss: 88, splash: 1 } },
    ],
  },
  cat: {
    name: 'The cat', flavour: 'comfy', cost: 150, way: 'throw', biggest: true,
    what: 'Picks a lap. She can’t move for a moment, it would be rude.',
    stats: { range: 2.5, every: 1.7, fuss: 26, hold: 0.5 },
    second: { name: 'Purring', what: 'A longer stop and a better fuss.', stats: { range: 2.7, every: 1.6, fuss: 44, hold: 0.65 } },
    third: [
      { name: 'Kittens', what: 'Three laps at a time.', stats: { range: 2.8, every: 1.5, fuss: 44, hold: 0.6, seats: 3 } },
      { name: 'Fast asleep', what: 'She daren’t breathe.', stats: { range: 2.8, every: 1.7, fuss: 110, hold: 1.1 } },
    ],
  },
  gramophone: {
    name: 'Record player', flavour: null, cost: 140, way: 'help',
    what: 'Everything within reach of it works a quarter faster.',
    stats: { range: 1.9, every: 9, fuss: 0, hurry: 0.25 },
    second: { name: 'Turn it up', what: 'Faster still, and further.', stats: { range: 2.2, every: 9, fuss: 0, hurry: 0.4 } },
    third: [
      { name: 'The Christmas hits', what: 'Nearly twice as fast.', stats: { range: 2.3, every: 9, fuss: 0, hurry: 0.75 } },
      { name: 'A slow waltz', what: 'Every so often, the aunts near it dance backwards. Three dances each.', stats: { range: 2.4, every: 7, fuss: 0, hurry: 0.4, waltz: 1.6 } },
    ],
  },
};
export const THING_IDS = Object.keys(THINGS) as ThingId[];

export type Level = 1 | 2 | 3;
export type Branch = 0 | 1;

export function at(kind: ThingId, level: Level, branch: Branch): Better {
  const thing = THINGS[kind];
  if (level === 1) return thing;
  return level === 2 ? thing.second : thing.third[branch];
}
/** What the next level costs, or nothing if there is none. */
export function costOfNext(kind: ThingId, level: Level): number | null {
  if (level === 3) return null;
  return Math.round((THINGS[kind].cost * (level === 1 ? 0.9 : 1.9)) / 5) * 5;
}
