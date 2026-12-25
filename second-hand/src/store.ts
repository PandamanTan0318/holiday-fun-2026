import { PARTIES } from './parties';

export const SAVED_AS = 'second-hand:clock';

export interface Book {
  /** The most done at each party, by its place in the list. */
  readonly best: readonly number[];
  /** The longest anybody has lasted after hours. */
  readonly late: number;
  readonly met: readonly string[];
  readonly slow: boolean;
  /** Whether the big hand has been awake. */
  readonly held: boolean;
}

export const BLANK: Book = { best: PARTIES.map(() => 0), late: 0, met: [], slow: false, held: false };

const count = (value: unknown, most: number): number => (typeof value === 'number' && Number.isInteger(value) && value > 0 ? Math.min(value, most) : 0);

export function readBook(saved: string | null): Book {
  try {
    const book = JSON.parse(saved ?? '') as Partial<Record<keyof Book, unknown>> | null;
    if (!book || typeof book !== 'object') return BLANK;
    const best = Array.isArray(book.best) ? (book.best as unknown[]) : [];
    return {
      best: PARTIES.map((_, i) => count(best[i], 10)),
      late: count(book.late, 1e6),
      met: Array.isArray(book.met) ? (book.met as unknown[]).filter((id): id is string => typeof id === 'string') : [],
      slow: book.slow === true,
      held: book.held === true,
    };
  } catch {
    return BLANK;
  }
}

export const isIn = (book: Book, i: number): boolean => (book.best[i] ?? 0) >= PARTIES[i]!.need;
/** How many new years have been let in. */
export const letIn = (book: Book): number => PARTIES.filter((_, i) => isIn(book, i)).length;
/** The first party always opens, and each opens the next. */
export const isOpen = (book: Book, i: number): boolean => i === 0 || isIn(book, i - 1) || (book.best[i] ?? 0) > 0;
