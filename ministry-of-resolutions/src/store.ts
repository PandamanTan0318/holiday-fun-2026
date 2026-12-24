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
  /** A shift that was left in the middle: what's been stamped so far. */
  readonly open: { readonly shift: number; readonly verdicts: readonly Verdict[] } | null;
  readonly mine: Mine | null;
  readonly overtime: number;
}
export const EMPTY: File = { best: {}, stamped: {}, open: null, mine: null, overtime: 0 };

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
  const open = object(saved.open);
  const shift = count(open.shift, SHIFTS.length - 1);
  const verdicts = Array.isArray(open.verdicts) ? (open.verdicts as unknown[]) : [];
  const mine = object(saved.mine);
  return {
    best,
    stamped,
    open: shift !== null && unlocked({ best }, shift) && verdicts.length > 0 && verdicts.length < SHIFTS[shift]!.length && verdicts.every(isVerdict) ? { shift, verdicts } : null,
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

export function close(file: File, shift: number, right: number): File {
  return { ...file, open: null, best: { ...file.best, [shift]: Math.max(right, file.best[shift] ?? 0) } };
}

/** For the home page. */
export function deskNote(text: string | null): string | null {
  const file = readFile(text);
  const done = Object.keys(file.best).length;
  if (finished(file)) return file.overtime ? `${file.overtime} stamped right in overtime` : file.mine ? 'Your own resolution’s on file' : 'All five days stamped';
  if (done) return `${done} of ${SHIFTS.length} days stamped`;
  return file.open ? 'There’s still a queue at your window' : null;
}

/** Whether a resolution's year has gone far enough to ask how it went. */
export const due = (mine: Mine, now: Date): boolean => mine.kept === null && now.getTime() >= new Date(mine.year, 11, 26).getTime();
