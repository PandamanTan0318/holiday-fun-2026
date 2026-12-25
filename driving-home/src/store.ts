import { JOBS } from './street';

export const DONE_AS = 'driving-home:done';
export const SOUND_AS = 'driving-home:sound';
/** What can be said for a job. */
export const HAPPY = 1;
export const ALONE = 2;
export interface Done {
  /** For each door on the close: what can be said for it, or null if they haven't gone yet. */
  readonly jobs: readonly (number | null)[];
  /** The last stranger seen off, by day, and how many there have been. */
  readonly day: number;
  readonly strangers: number;
}
export const FRESH: Done = { jobs: JOBS.map(() => null), day: 0, strangers: 0 };
const whole = (value: unknown, most: number): number | null => (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most ? (value as number) : null);

export function readDone(text: string | null): Done {
  try {
    const saved: unknown = JSON.parse(text ?? 'null');
    if (typeof saved !== 'object' || saved === null) return FRESH;
    const { jobs, day, strangers } = saved as Record<string, unknown>;
    const list: readonly unknown[] = Array.isArray(jobs) ? jobs : [];
    return { jobs: JOBS.map((_, i) => whole(list[i], 3)), day: whole(day, 1e6) ?? 0, strangers: whole(strangers, 1e6) ?? 0 };
  } catch {
    return FRESH;
  }
}
/** Another go only ever adds to what was said before. */
export const seenOff = (done: Done, job: number, marks: number): Done => ({ ...done, jobs: done.jobs.map((old, i) => (i === job ? (old ?? 0) | marks : old)) });
export const strangerOff = (done: Done, day: number): Done => (done.day === day ? done : { ...done, day, strangers: done.strangers + 1 });
/** The first door that's still waiting. Everybody after it waits their turn. */
export const waiting = (done: Done): number => {
  const next = done.jobs.indexOf(null);
  return next < 0 ? JOBS.length : next;
};

/** For the home page. */
export function packingNote(text: string | null): string | null {
  const { jobs, strangers } = readDone(text);
  const gone = jobs.filter((each) => each !== null).length;
  const people = strangers === 1 ? '1 stranger' : `${strangers} strangers`;
  if (gone === JOBS.length) return strangers ? `Everybody on the close seen off, and ${people}` : 'Everybody on the close seen off';
  if (gone) return `${gone} of ${JOBS.length} boots packed`;
  return strangers ? `${people} seen off` : null;
}
