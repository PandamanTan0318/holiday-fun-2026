import { PEOPLE, SALES, type RivalId } from './lots';

export const SAVED_AS = 'going-gold:book';

export interface Book {
  /** By sale: the most left in the purse on the way home. */
  readonly sales: Readonly<Record<string, number>>;
  /** Whose habits you’ve noticed. */
  readonly notes: readonly RivalId[];
  /** The most ever brought home from one of the sales after that. */
  readonly best: number;
}
export const EMPTY: Book = { sales: {}, notes: [], best: 0 };

const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
export function readBook(saved: string | null): Book {
  try {
    const book = JSON.parse(saved ?? '') as { sales?: Record<string, unknown> | null; notes?: unknown; best?: unknown } | null;
    if (!book || typeof book !== 'object') return EMPTY;
    const sales: Record<string, number> = {};
    for (const { id } of SALES) {
      const left = book.sales?.[id];
      // One sale comes after another, so nothing counts after a gap.
      if (typeof left !== 'number') break;
      sales[id] = count(left);
    }
    const notes = Array.isArray(book.notes) ? (Object.keys(PEOPLE) as RivalId[]).filter((id) => (book.notes as unknown[]).includes(id)) : [];
    return { sales, notes, best: count(book.best) };
  } catch {
    return EMPTY;
  }
}
/** Both of them, and the best of each. */
export function merge(one: Book, two: Book): Book {
  const sales: Record<string, number> = { ...one.sales };
  for (const [id, left] of Object.entries(two.sales)) sales[id] = Math.max(sales[id] ?? 0, left);
  return { sales, notes: (Object.keys(PEOPLE) as RivalId[]).filter((id) => one.notes.includes(id) || two.notes.includes(id)), best: Math.max(one.best, two.best) };
}
export const doneSoFar = ({ sales }: Book): number => SALES.filter(({ id }) => sales[id] !== undefined).length;
