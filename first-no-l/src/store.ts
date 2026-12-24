import { PAGES } from './pages';
import { ALL_WORDS } from './rules';

export const SAVED_AS = 'first-no-l:book';

export interface Book {
  /** Every word found, once each. */
  readonly words: readonly string[];
  /** Ids of the pages that are finished. */
  readonly pages: readonly string[];
}

export const EMPTY: Book = { words: [], pages: [] };

const listOf = (from: unknown, known: readonly string[]): string[] => (Array.isArray(from) ? known.filter((one) => from.includes(one)) : []);

/** Whatever is saved, with anything that makes no sense left out. */
export function readBook(text: string | null): Book {
  try {
    const saved = JSON.parse(text ?? '') as Partial<Record<keyof Book, unknown>> | null;
    return { words: listOf(saved?.words, ALL_WORDS), pages: listOf(saved?.pages, PAGES.map((page) => page.id)) };
  } catch {
    return EMPTY;
  }
}

/** Both books in one, so that two tabs never undo each other. */
export function join(one: Book, two: Book): Book {
  return { words: ALL_WORDS.filter((word) => one.words.includes(word) || two.words.includes(word)), pages: PAGES.map((page) => page.id).filter((id) => one.pages.includes(id) || two.pages.includes(id)) };
}

/** The first page still to do, or 0 when they are all done. */
export function nextPage(book: Book): number {
  return Math.max(0, PAGES.findIndex((page) => !book.pages.includes(page.id)));
}

/** Pages open one after another, and stay open. */
export function isOpen(book: Book, index: number): boolean {
  return index === 0 || book.pages.includes(PAGES[index]!.id) || book.pages.includes(PAGES[index - 1]!.id);
}
