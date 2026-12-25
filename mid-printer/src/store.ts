import { JOBS } from './words';

export const KEPT_AS = 'mid-printer:kept';
export const SOUND_AS = 'mid-printer:sound';
export interface Kept {
  /** Which job’s next, and as many as there are once they’re all done. */
  readonly job: number;
  readonly letter: string;
  /** Got to the end of Christmas Eve at least once. */
  readonly done: boolean;
  /** Other people’s printers. */
  readonly fixed: number;
  /** Seconds, for the quickest of them. */
  readonly quick: number | null;
}
export const NEW: Kept = { job: 0, letter: '', done: false, fixed: 0, quick: null };
export const LONGEST = 800;

export function readKept(text: string | null): Kept {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return NEW;
  }
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return NEW;
  const { job, letter, done, fixed, quick } = saved as Record<string, unknown>;
  const whole = (thing: unknown, most: number): number => (Number.isInteger(thing) ? Math.max(0, Math.min(most, thing as number)) : 0);
  return { job: whole(job, JOBS.length), letter: typeof letter === 'string' ? letter.slice(0, LONGEST) : '', done: done === true, fixed: whole(fixed, 99999), quick: whole(quick, 99999) || null };
}
