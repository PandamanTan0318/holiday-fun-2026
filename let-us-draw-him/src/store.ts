import { KINDS, STATEMENTS, type Kind } from './statements';
import { decode, encode, type Drawing } from './strokes';

export const SAVED_AS = 'let-us-draw-him:files';
/** Closed cases that are kept. Every page on this site shares the same few megabytes. */
export const MOST_CASES = 6;
const MOST_LETTERS = 420_000;

export type Drawings = Readonly<Partial<Record<Kind, Drawing>>>;
export interface Case {
  /** Counts up from 1. */
  readonly number: number;
  /** Which of three ways each witness tells it. */
  readonly telling: number;
  readonly drawings: Drawings;
  /** He’s been picked out, asked, and let go. There’s only the last page left. */
  readonly free: boolean;
  /** Whatever’s on the desk, not handed in yet. */
  readonly draft?: Drawing | undefined;
}
export interface Files {
  /** The one you’re on, if there is one. */
  readonly open: Case | null;
  /** The newest last. */
  readonly closed: readonly Case[];
}
export const NOTHING: Files = { open: null, closed: [] };
export const TELLINGS = STATEMENTS[0]!.tellings.length;

const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

function readCase(from: unknown): Case | null {
  if (!from || typeof from !== 'object') return null;
  const { number, telling, drawings, free, draft } = from as { draft?: unknown; number?: unknown; telling?: unknown; free?: unknown; drawings?: Record<string, unknown> | null };
  if (!whole(number) || number < 1 || !whole(telling) || telling >= TELLINGS || !drawings || typeof drawings !== 'object') return null;
  const read: Partial<Record<Kind, Drawing>> = {};
  for (const kind of KINDS) {
    const drawing = decode(drawings[kind]);
    // They come one after another, so nothing counts after a gap.
    if (!drawing.length) break;
    read[kind] = drawing;
  }
  const desk = decode(draft);
  return { number, telling, drawings: read, free: free === true, ...(desk.length ? { draft: desk } : {}) };
}

export function readFiles(saved: string | null): Files {
  try {
    const files = JSON.parse(saved ?? '') as { open?: unknown; closed?: unknown } | null;
    if (!files || typeof files !== 'object') return NOTHING;
    const closed = (Array.isArray(files.closed) ? files.closed : []).map(readCase).filter((each): each is Case => !!each && next(each) === null);
    return { open: readCase(files.open), closed: closed.slice(-MOST_CASES) };
  } catch {
    return NOTHING;
  }
}
export function writeFiles({ open, closed }: Files): string {
  const pack = (each: Case): object => ({ ...each, draft: each.draft?.length ? encode(each.draft) : undefined, drawings: Object.fromEntries(Object.entries(each.drawings).map(([kind, drawing]) => [kind, encode(drawing)])) });
  let kept = closed.slice(-MOST_CASES);
  for (;;) {
    const text = JSON.stringify({ open: open && pack(open), closed: kept.map(pack) });
    // The oldest go first, and never the newest.
    if (text.length <= MOST_LETTERS || kept.length < 2) return text;
    kept = kept.slice(1);
  }
}

/** What’s still to be drawn, or null when that’s everything. */
export const next = ({ drawings }: Case): Kind | null => KINDS.find((kind) => !drawings[kind]) ?? null;
export const drawn = ({ drawings }: Case): number => KINDS.filter((kind) => drawings[kind]).length;

export const casesSoFar = ({ open, closed }: Files): number => Math.max(0, ...closed.map(({ number }) => number), open ? open.number - 1 : 0);
export function newCase(files: Files): Case {
  const number = casesSoFar(files) + 1;
  return { number, telling: (number - 1) % TELLINGS, drawings: {}, free: false };
}
const same = (one: Case, two: Case): boolean => KINDS.every((kind) => encode(one.drawings[kind] ?? []) === encode(two.drawings[kind] ?? []));
/** The files with one more case closed. If another tab’s used its number for something else, it gets the next. */
export function close(files: Files, from: Case): readonly [Files, Case] {
  const open: Case = { number: from.number, telling: from.telling, drawings: from.drawings, free: from.free };
  const twin = files.closed.find(({ number }) => number === open.number);
  const closed = twin && !same(twin, open) ? { ...open, number: casesSoFar(files) + 1 } : open;
  const others = files.closed.filter(({ number }) => number !== closed.number);
  return [{ open: files.open?.number === open.number ? null : files.open, closed: [...others, closed].slice(-MOST_CASES) }, closed];
}
