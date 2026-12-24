import { rate, type Rating } from './judge';
import { PROGRAMME, type Id } from './programme';

export const SAVED_AS = 'herald-angels-swing:book';
export const SOUND_AS = 'herald-angels-swing:sound';

export interface Book {
  /** The best there has been at each number. */
  readonly best: Readonly<Partial<Record<Id, { readonly points: number; readonly halo: boolean }>>>;
  /** The most beats kept after hours. */
  readonly late: number;
  /** Milliseconds after the beat that presses turn up at, for whatever reason. */
  readonly nudge: number;
  /** Shows what's coming along the bottom. */
  readonly strip: boolean;
}
export const NEW: Book = { best: {}, late: 0, nudge: 0, strip: false };
export const FURTHEST = 300;

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null;
const whole = (thing: unknown, low: number, high: number): number | null => (Number.isInteger(thing) && (thing as number) >= low && (thing as number) <= high ? (thing as number) : null);

export function readBook(text: string | null): Book {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return NEW;
  }
  if (!object(saved)) return NEW;
  const best: Partial<Record<Id, { points: number; halo: boolean }>> = {};
  for (const id of PROGRAMME) {
    const one = object(saved.best) ? saved.best[id] : null;
    const points = object(one) ? whole(one.points, 0, 100) : null;
    if (object(one) && points !== null) best[id] = { points, halo: one.halo === true };
  }
  return { best, late: whole(saved.late, 0, 1e5) ?? 0, nudge: whole(saved.nudge, -FURTHEST, FURTHEST) ?? 0, strip: saved.strip === true };
}

export function played(book: Book, id: Id, points: number, halo: boolean): Book {
  const before = book.best[id];
  return { ...book, best: { ...book.best, [id]: { points: Math.max(points, before?.points ?? 0), halo: halo || !!before?.halo } } };
}
export const rating = (book: Book, id: Id): Rating | null => {
  const one = book.best[id];
  return one ? rate(one.points, one.halo) : null;
};
/** How many are swinging, or better. */
export const swinging = (book: Book): number => PROGRAMME.filter((id) => ['swinging', 'halo'].includes(rating(book, id) ?? '')).length;
export const haloes = (book: Book): number => PROGRAMME.filter((id) => rating(book, id) === 'halo').length;
/** What to play next: the first that hasn't been. */
export const next = (book: Book): Id | null => PROGRAMME.find((id) => !book.best[id]) ?? null;
