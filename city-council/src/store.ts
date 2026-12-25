import { begin, can, make, PLANS, type City, type Move } from './plan';
import { ENDINGS } from './words';

export const DRAWER_AS = 'city-council:drawer';
export const SOUND_AS = 'city-council:sound';
export interface Drawer {
  /** Which city this is, and everything that’s been decided in it. */
  readonly seed: number;
  readonly moves: readonly Move[];
  /** The last city that was finished, so that it’s only counted once. */
  readonly last: number | null;
  /** Cities finished, and the most any of them came to. */
  readonly built: number;
  readonly best: number;
  /** Everywhere it’s ended up. */
  readonly ended: readonly string[];
}
/** Everybody’s first city’s the same one. */
export const BLANK: Drawer = { seed: 3, moves: [], last: null, built: 0, best: 0, ended: [] };

/** Goes through everything that was decided, up to anything that couldn’t have been. */
export function replay(seed: number, moves: readonly Move[]): { city: City; moves: Move[] } {
  let city = begin(seed);
  const made: Move[] = [];
  for (const move of moves) {
    if (!can(city, move)) break;
    city = make(city, move, seed);
    made.push(move);
  }
  return { city, moves: made };
}
/** How many moves were made before a plan began. */
export function before(seed: number, moves: readonly Move[], plan: number): number {
  let city = begin(seed);
  let many = 0;
  for (const move of moves) {
    if (city.plan >= plan) break;
    city = make(city, move, seed);
    many += 1;
  }
  return many;
}
const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const whole = (thing: unknown, most: number): number => (Number.isInteger(thing) ? Math.max(0, Math.min(most, thing as number)) : 0);
function readMove(thing: unknown): Move | null {
  if (!object(thing)) return null;
  if (thing.do === 'shed') return { do: 'shed', keep: thing.keep !== false };
  if (!Number.isInteger(thing.card)) return null;
  if (thing.do === 'refuse') return { do: 'refuse', card: thing.card as number };
  return thing.do === 'build' && Number.isInteger(thing.at) ? { do: 'build', card: thing.card as number, at: thing.at as number } : null;
}
export function readDrawer(text: string | null): Drawer {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const { seed, moves, last, built, best, ended } = saved;
  const from = Number.isInteger(seed) ? whole(seed, 0xffffffff) : BLANK.seed;
  const listed: Move[] = [];
  for (const each of Array.isArray(moves) ? (moves as unknown[]).slice(0, 200) : []) {
    const move = readMove(each);
    if (!move) break;
    listed.push(move);
  }
  return {
    seed: from,
    moves: replay(from, listed).moves,
    last: Number.isInteger(last) ? whole(last, 0xffffffff) : null,
    built: whole(built, 9999),
    best: whole(best, 9999),
    ended: Array.isArray(ended) ? ENDINGS.filter((id) => ended.includes(id)) : [],
  };
}
export const done = (city: City): boolean => city.plan >= PLANS;
