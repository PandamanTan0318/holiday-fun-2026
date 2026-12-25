import { HOUSES } from './houses';

export const WALKED_AS = 'best-foot-forward:walked';
export const SOUND_AS = 'best-foot-forward:sound';

/** What can be got at each door. */
export const MARKS = ['Nothing dropped', 'Before the bells stopped', 'Light on your feet'] as const;
export interface Walked {
  /** One for each house: a bit for each mark, or null for a door that hasn't been answered. */
  readonly doors: readonly (number | null)[];
  /** Doors that have been let past, answered or not. */
  readonly open: number;
  /** In metres. */
  readonly far: number;
}
export const FRESH: Walked = { doors: HOUSES.map(() => null), open: 1, far: 0 };

export function readWalked(text: string | null): Walked {
  try {
    const saved: unknown = JSON.parse(text ?? 'null');
    if (typeof saved !== 'object' || saved === null) return FRESH;
    const { doors, open, far } = saved as Record<string, unknown>;
    const list: readonly unknown[] = Array.isArray(doors) ? doors : [];
    const marks = HOUSES.map((_, i) => {
      const each = list[i];
      return Number.isInteger(each) && (each as number) >= 0 && (each as number) < 8 ? (each as number) : null;
    });
    const answered = marks.reduce<number>((most, each, i) => (each === null ? most : i + 2), 1);
    return {
      doors: marks,
      open: Math.min(HOUSES.length, Math.max(answered, Number.isInteger(open) ? (open as number) : 1)),
      far: typeof far === 'number' && far > 0 && far < 1e5 ? Math.floor(far) : 0,
    };
  } catch {
    return FRESH;
  }
}
export const count = (marks: number): number => (marks & 1) + ((marks >> 1) & 1) + ((marks >> 2) & 1);
/** Another go only ever adds to what was got before. */
export function answered(walked: Walked, house: number, marks: number): Walked {
  return { ...walked, doors: walked.doors.map((old, i) => (i === house ? (old ?? 0) | marks : old)), open: Math.min(HOUSES.length, Math.max(walked.open, house + 2)) };
}

/** For the home page. */
export function doorsNote(text: string | null): string | null {
  const { doors, far } = readWalked(text);
  const done = doors.filter((each) => each !== null).length;
  if (done === HOUSES.length) return far ? `Every door on the Brae, and ${far} metres of the long way home` : 'First over every doorstep on the Brae';
  if (done) return `First over ${done} doorstep${done === 1 ? '' : 's'} of ${HOUSES.length}`;
  return far ? `${far} metres of the long way home` : null;
}
