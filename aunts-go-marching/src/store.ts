import { AUNT_IDS, type AuntId } from './aunts';
import { BABY_REST, FACE, type Lull } from './battle';
import { carpetOf, HOUSES, houseOf, REUNION } from './houses';
import { THINGS, type ThingId } from './things';

export const SAVED_AS = 'aunts-go-marching:plans';
export const LULL_AS = 'aunts-go-marching:lull';
export const SOUND_AS = 'aunts-go-marching:sound';

export interface Plans {
  /** Rosettes for each house that has been held. */
  readonly held: Readonly<Record<string, number>>;
  /** Everybody who has ever come through the door. */
  readonly met: readonly AuntId[];
  /** Waves seen off at the reunion. */
  readonly reunion: number;
}
export const EMPTY: Plans = { held: {}, met: [], reunion: 0 };

const parse = (text: string | null): unknown => {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
};
const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const whole = (n: unknown, from: number, to: number): n is number => Number.isInteger(n) && (n as number) >= from && (n as number) <= to;

/** Whatever is saved, with anything that makes no sense left out. */
export function readPlans(text: string | null): Plans {
  const saved = parse(text);
  if (!object(saved)) return EMPTY;
  const held: Record<string, number> = {};
  if (object(saved.held)) for (const { id } of HOUSES) if (whole(saved.held[id], 1, 3)) held[id] = saved.held[id];
  const met = Array.isArray(saved.met) ? (saved.met as unknown[]) : [];
  return { held, met: AUNT_IDS.filter((id) => met.includes(id)), reunion: whole(saved.reunion, 1, 9999) ? saved.reunion : 0 };
}
/** The best of both, so that two tabs never undo each other. */
export function join(a: Plans, b: Plans): Plans {
  const held: Record<string, number> = {};
  for (const { id } of HOUSES) if (a.held[id] || b.held[id]) held[id] = Math.max(a.held[id] ?? 0, b.held[id] ?? 0);
  return { held, met: AUNT_IDS.filter((id) => a.met.includes(id) || b.met.includes(id)), reunion: Math.max(a.reunion, b.reunion) };
}
export const heldCount = (plans: Plans): number => Object.keys(plans.held).length;

/** Houses open one after another. The reunion waits for all of them. */
export function isOpen(plans: Plans, id: string): boolean {
  if (id === REUNION.id) return heldCount(plans) === HOUSES.length;
  const index = HOUSES.findIndex((house) => house.id === id);
  if (index < 0) return false;
  return index === 0 || !!plans.held[id] || !!plans.held[HOUSES[index - 1]!.id];
}

/** An evening to carry on with, or nothing if it is damaged. */
export function readLull(text: string | null): Lull | null {
  const lull = parse(text);
  if (!object(lull)) return null;
  const house = houseOf(lull.house);
  if (!house || !whole(lull.wave, 1, house === REUNION ? 9999 : house.waves.length - 1) || !whole(lull.purse, 0, 1e7) || !whole(lull.kisses, 0, FACE - 1) || !whole(lull.baby, 0, BABY_REST) || !Array.isArray(lull.things)) return null;
  const taken = new Set([...carpetOf(house), ...house.stuff.map(([, x, y]) => `${x},${y}`)]);
  for (const thing of lull.things as unknown[]) {
    if (!object(thing) || typeof thing.kind !== 'string' || !Object.hasOwn(THINGS, thing.kind) || !house.things.includes(thing.kind as ThingId)) return null;
    if (!whole(thing.x, 0, 13) || !whole(thing.y, 0, 8) || !whole(thing.level, 1, 3) || !whole(thing.branch, 0, 1) || !whole(thing.spent, 0, 1e5) || typeof thing.fresh !== 'boolean') return null;
    const spot = `${thing.x},${thing.y}`;
    if (taken.has(spot)) return null;
    taken.add(spot);
  }
  return lull as unknown as Lull;
}
