import { SHIFTS } from './people';
import { RULES, type Verdict } from './rules';

export const FILE_AS = 'ministry-of-resolutions:file';
export const SOUND_AS = 'ministry-of-resolutions:sound';

export interface Mine {
  readonly year: number;
  readonly name: string;
  readonly line: string;
  readonly granted: boolean;
  /** Filled in when that year's over. */
  readonly kept: boolean | null;
}
export interface File {
  /** The most anybody's got right on each shift. A shift that's never been finished isn't there. */
  readonly best: Readonly<Record<string, number>>;
  /** What was last stamped on everybody's form, by applicant. */
  readonly stamped: Readonly<Record<string, Verdict>>;
  /** Shifts that were left in the middle: what's been stamped so far. */
  readonly open: Readonly<Record<string, readonly Verdict[]>>;
  readonly mine: Mine | null;
  readonly overtime: number;
}
export const EMPTY: File = { best: {}, stamped: {}, open: {}, mine: null, overtime: 0 };

const object = (thing: unknown): Record<string, unknown> => (typeof thing === 'object' && thing !== null ? (thing as Record<string, unknown>) : {});
const isVerdict = (thing: unknown): thing is Verdict => thing === 'granted' || RULES.some(({ id }) => id === thing);
const count = (thing: unknown, most: number): number | null => (Number.isInteger(thing) && (thing as number) >= 0 && (thing as number) <= most ? (thing as number) : null);

export const LONGEST = { line: 90, name: 30 } as const;

export function readFile(text: string | null): File {
  let saved: Record<string, unknown>;
  try {
    saved = object(JSON.parse(text ?? ''));
  } catch {
    return EMPTY;
  }
  const best: Record<string, number> = {};
  SHIFTS.forEach((queue, shift) => {
    const right = count(object(saved.best)[shift], queue.length);
    if (right !== null) best[shift] = right;
  });
  const stamped: Record<string, Verdict> = {};
  const old = object(saved.stamped);
  for (const { id } of SHIFTS.flat()) {
    const verdict = Object.hasOwn(old, id) ? old[id] : undefined;
    if (isVerdict(verdict)) stamped[id] = verdict;
  }
  const open: Record<string, readonly Verdict[]> = {};
  SHIFTS.forEach((queue, shift) => {
    const verdicts = object(saved.open)[shift];
    if (Array.isArray(verdicts) && verdicts.length > 0 && verdicts.length < queue.length && verdicts.every(isVerdict) && unlocked({ best }, shift)) open[shift] = verdicts;
  });
  const mine = object(saved.mine);
  return {
    best,
    stamped,
    open,
    mine:
      typeof mine.line === 'string' && mine.line.trim() && typeof mine.name === 'string' && Number.isInteger(mine.year)
        ? { year: mine.year as number, name: mine.name.slice(0, LONGEST.name), line: mine.line.slice(0, LONGEST.line), granted: mine.granted === true, kept: typeof mine.kept === 'boolean' ? mine.kept : null }
        : null,
    overtime: count(saved.overtime, 1e6) ?? 0,
  };
}

/** Each shift opens once the one before it is done. */
export const unlocked = ({ best }: Pick<File, 'best'>, shift: number): boolean => shift === 0 || best[shift - 1] !== undefined;
export const finished = (file: File): boolean => file.best[SHIFTS.length - 1] !== undefined;

/** Leaves a shift part of the way through. Nothing stamped means it isn't open any more. */
export function leave(file: File, shift: number, verdicts: readonly Verdict[]): File {
  const all: Record<string, readonly Verdict[]> = { ...file.open, [shift]: verdicts };
  return { ...file, open: Object.fromEntries(Object.entries(all).filter(([, each]) => each.length)) };
}
export function close(file: File, shift: number, right: number): File {
  return { ...leave(file, shift, []), best: { ...file.best, [shift]: Math.max(right, file.best[shift] ?? 0) } };
}

/** For the home page. */
export function deskNote(text: string | null): string | null {
  const file = readFile(text);
  const done = Object.keys(file.best).length;
  if (finished(file)) return file.overtime ? `${file.overtime} stamped right in overtime` : file.mine ? 'Your own resolution’s on file' : 'All five days stamped';
  if (done) return `${done} of ${SHIFTS.length} days stamped`;
  return Object.keys(file.open).length ? 'There’s still a queue at your window' : null;
}

/** Whether a resolution's year has gone far enough to ask how it went. */
export const due = (mine: Mine, now: Date): boolean => mine.kept === null && now.getTime() >= new Date(mine.year, 11, 26).getTime();
