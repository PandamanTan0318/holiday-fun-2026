import { lay, type Field } from './field';
import { LAST, SIZES, STOPS, type Free } from './words';

export const KEPT_AS = 'mince-field:kept';
export const SOUND_AS = 'mince-field:sound';
/** Which field it is, and what’s been done to it. */
export interface Here {
  readonly size: Free | null;
  readonly seed: number;
  readonly open: readonly number[];
  readonly holly: readonly number[];
  readonly bangs: readonly number[];
}
export interface Kept {
  /** Which stop’s next, and one past the end once Mrs Pargeter’s been seen. */
  readonly stop: number;
  readonly here: Here | null;
  /** Somebody else’s field that’s half crossed. It doesn’t get in the way of the other. */
  readonly out: Here | null;
  /** Been all the way at least once. */
  readonly done: boolean;
  /** Pies that have gone off on the way up. */
  readonly bangs: number;
  /** Other fields crossed, and how many of those without a bang. */
  readonly crossed: number;
  readonly clean: number;
}
export const NEW: Kept = { stop: 0, here: null, out: null, done: false, bangs: 0, crossed: 0, clean: 0 };
export const fieldOf = ({ stop, here }: Pick<Kept, 'stop' | 'here'>): Field => {
  const size = here?.size && SIZES.find(({ id }) => id === here.size);
  if (size) return lay(size.spec, here.seed);
  const { spec, seed } = STOPS[Math.min(stop, LAST)]!;
  return lay(spec, seed);
};
export const finished = (field: Field, open: readonly number[]): boolean => open.length === field.pies.filter((pie) => !pie).length;

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const whole = (thing: unknown, most: number): number => (Number.isInteger(thing) ? Math.max(0, Math.min(most, thing as number)) : 0);
function readHere(thing: unknown, stop: number, free: boolean): Here | null {
  if (!object(thing)) return null;
  const size = SIZES.find(({ id }) => id === thing.size)?.id ?? null;
  if (!size === free || (!free && stop > LAST)) return null;
  const seed = whole(thing.seed, 0xffffffff);
  const field = fieldOf({ stop, here: { size, seed, open: [], holly: [], bangs: [] } });
  const only = (list: unknown, right: (at: number) => boolean): number[] => (Array.isArray(list) ? [...new Set(list as unknown[])].filter((at): at is number => Number.isInteger(at) && (at as number) >= 0 && (at as number) < field.pies.length && right(at as number)) : []);
  const open = only(thing.open, (at) => !field.pies[at]);
  const bangs = only(thing.bangs, (at) => field.pies[at]!);
  return { size, seed, open, holly: only(thing.holly, (at) => !open.includes(at) && !bangs.includes(at)), bangs };
}
export function readKept(text: string | null): Kept {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return NEW;
  }
  if (!object(saved)) return NEW;
  const stop = whole(saved.stop, STOPS.length);
  const crossed = whole(saved.crossed, 99999);
  return { stop, here: readHere(saved.here, stop, false), out: readHere(saved.out, stop, true), done: saved.done === true, bangs: whole(saved.bangs, 9999), crossed, clean: Math.min(crossed, whole(saved.clean, 99999)) };
}
