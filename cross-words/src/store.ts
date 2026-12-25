import { another, PUZZLES, story, type Sheet } from './words';

export const KEPT_AS = 'cross-words:kept';
export const SOUND_AS = 'cross-words:sound';
/** What’s been pencilled in, one for each square, with a dot where there’s nothing. */
export interface Extra {
  readonly seed: number;
  readonly letters: string;
}
export interface Kept {
  /** Which puzzle’s next, and one past the end once the door’s open. */
  readonly stop: number;
  readonly letters: string;
  /** Been all the way at least once. */
  readonly done: boolean;
  /** Letters that Josh has looked up on the way. */
  readonly asked: number;
  readonly extra: Extra | null;
  /** Other crosswords finished. */
  readonly more: number;
}
export const NEW: Kept = { stop: 0, letters: '', done: false, asked: 0, extra: null, more: 0 };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const whole = (thing: unknown, most: number): number => (Number.isInteger(thing) ? Math.max(0, Math.min(most, thing as number)) : 0);
/** Only letters, and only in squares that take them. */
export function tidy({ grid }: Sheet, letters: unknown): string {
  const text = typeof letters === 'string' && letters.length === grid.letters.length ? letters : '';
  return grid.letters.map((letter, at) => (letter && /[A-Z]/.test(text[at] ?? '') ? text[at] : '.')).join('');
}
export const solved = ({ grid }: Sheet, letters: string): boolean => grid.letters.every((letter, at) => !letter || letters[at] === letter);
export const full = ({ grid }: Sheet, letters: string): boolean => grid.letters.every((letter, at) => !letter || letters[at] !== '.');

export function readKept(text: string | null): Kept {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return NEW;
  }
  if (!object(saved)) return NEW;
  const stop = whole(saved.stop, PUZZLES.length);
  const extra = object(saved.extra) && Number.isInteger(saved.extra.seed) ? whole(saved.extra.seed, 0xffffffff) : null;
  const letters = stop < PUZZLES.length && saved.letters ? tidy(story(stop), saved.letters) : '';
  return {
    stop,
    letters: /[A-Z]/.test(letters) ? letters : '',
    done: saved.done === true,
    asked: whole(saved.asked, 9999),
    extra: extra === null ? null : { seed: extra, letters: tidy(another(extra), (saved.extra as Record<string, unknown>).letters) },
    more: whole(saved.more, 99999),
  };
}
