import { COURSES, type Course } from './dishes';
import { LORDS } from './house';

export const SAVED_AS = 'lords-a-leaping:minutes';
export const SOUND_AS = 'lords-a-leaping:sound';
const EVERYBODY = (1 << LORDS) - 1;

export interface Entry {
  /** Which lords have reached a conclusion here, a bit for each. */
  readonly in: number;
  /** The most who’ve got in at one sitting. */
  readonly best: number;
  /** The fewest honours given for all ten, or 0 if that hasn’t happened. */
  readonly fewest: number;
}
export interface Minutes {
  readonly dishes: Readonly<Record<string, Entry>>;
  /** Whether the letter’s been opened. */
  readonly letter: boolean;
  /** Paper hats all round. */
  readonly hats: boolean;
}
export const BLANK: Minutes = { dishes: {}, letter: false, hats: false };
const NOTHING: Entry = { in: 0, best: 0, fewest: 0 };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null;
const whole = (thing: unknown, most: number): number => (Number.isInteger(thing) && (thing as number) >= 0 ? Math.min(thing as number, most) : 0);

export function readMinutes(text: string | null): Minutes {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const dishes: Record<string, Entry> = {};
  for (const { id } of COURSES) {
    const entry = object(saved.dishes) ? saved.dishes[id] : null;
    if (object(entry)) dishes[id] = { in: whole(entry.in, EVERYBODY), best: whole(entry.best, LORDS), fewest: whole(entry.fewest, 99) };
  }
  return { dishes, letter: saved.letter === true, hats: saved.hats === true };
}
/** Two windows open at once, and nothing lost from either. The hats are whatever was chosen last. */
export function merge(old: Minutes, now: Minutes): Minutes {
  const dishes: Record<string, Entry> = {};
  for (const { id } of COURSES) {
    const [a, b] = [old.dishes[id], now.dishes[id]];
    if (a || b) dishes[id] = both(a ?? NOTHING, b ?? NOTHING);
  }
  return { dishes, letter: old.letter || now.letter, hats: now.hats };
}
const both = (a: Entry, b: Entry): Entry => ({ in: a.in | b.in, best: Math.max(a.best, b.best), fewest: a.fewest && b.fewest ? Math.min(a.fewest, b.fewest) : a.fewest || b.fewest });

export const entry = (minutes: Minutes, course: Course): Entry => minutes.dishes[course.id] ?? NOTHING;
export const cleared = (minutes: Minutes, course: Course): boolean => entry(minutes, course).best >= course.quorum;
export const open = (minutes: Minutes, at: number): boolean => at === 0 || cleared(minutes, COURSES[at]!) || cleared(minutes, COURSES[at - 1]!);
/** The next dish that hasn’t been cleared, or the first if they all have. */
export const nextUp = (minutes: Minutes): number => Math.max(0, COURSES.findIndex((course) => !cleared(minutes, course)));
export const washedUp = (minutes: Minutes): number => COURSES.filter((course) => cleared(minutes, course)).length;
export const bits = (number: number): number => number.toString(2).replaceAll('0', '').length;
export const reached = (minutes: Minutes): number => COURSES.reduce((sum, course) => sum + bits(entry(minutes, course).in), 0);

export function record(minutes: Minutes, course: Course, lords: readonly number[], given: number): Minutes {
  const now = lords.reduce((sum, id) => sum | (1 << id), 0);
  const result: Entry = { in: now, best: lords.length, fewest: lords.length === LORDS ? given : 0 };
  return { ...minutes, dishes: { ...minutes.dishes, [course.id]: both(entry(minutes, course), result) } };
}
