import { BY_ID, POINTS, ROOMS, START, score, type Ending, type Flag, type RoomId, type State } from './world';

export const SAVED_AS = 'yonder-peasant:tape';
export const SOUND_AS = 'yonder-peasant:sound';

/** What the page remembers: the game that is going, and the best there has been. */
export interface Tape {
  readonly state: State | null;
  readonly best: number;
  readonly ends: readonly Ending[];
}
export const BLANK: Tape = { state: null, best: 0, ends: [] };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const strings = (thing: unknown, fits: (one: string) => boolean): string[] | null => (Array.isArray(thing) && thing.every((one) => typeof one === 'string' && fits(one)) ? [...new Set(thing as string[])] : null);
const count = (thing: unknown): number | null => (Number.isInteger(thing) && (thing as number) >= 0 && (thing as number) < 1e6 ? (thing as number) : null);
const isRoom = (thing: unknown): thing is RoomId => typeof thing === 'string' && Object.hasOwn(ROOMS, thing);
const isEnd = (thing: unknown): thing is Ending => thing === 'dine' || thing === 'bed';

export function readState(saved: unknown): State | null {
  if (!object(saved) || !isRoom(saved.at)) return null;
  const held = strings(saved.held, (id) => BY_ID.has(id));
  const gone = strings(saved.gone, (id) => BY_ID.has(id));
  const flags = strings(saved.flags, (id) => /^[a-zA-Z]{1,12}$/.test(id));
  const points = strings(saved.points, (id) => POINTS.some((one) => one.id === id));
  const seen = strings(saved.seen, isRoom);
  if (!held || !gone || !flags || !points || !seen) return null;
  return { ...START, at: saved.at, held, gone, flags: flags as Flag[], points, seen: seen as RoomId[], turns: count(saved.turns) ?? 0, cold: Math.min(count(saved.cold) ?? 0, 4), end: isEnd(saved.end) ? saved.end : null };
}

export function readTape(text: string | null): Tape {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const best = count(saved.best) ?? 0;
  const ends = Array.isArray(saved.ends) ? [...new Set(saved.ends.filter(isEnd))] : [];
  return { state: readState(saved.state), best: Math.min(best, score({ points: POINTS.map(({ id }) => id) })), ends };
}
