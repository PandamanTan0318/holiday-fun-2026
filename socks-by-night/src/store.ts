import { PAGES } from './pages';

export const SAVED_AS = 'socks-by-night:book';
export const SOUND_AS = 'socks-by-night:sound';

/** What has been done on every page, in order. */
export interface Book {
  readonly pages: readonly { readonly best: number | null; readonly sock: boolean }[];
  /** Blank pages that have been filled in. */
  readonly blanks: number;
}
export const NEW: Book = { pages: PAGES.map(() => ({ best: null, sock: false })), blanks: 0 };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null;

export function readBook(text: string | null): Book {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return NEW;
  }
  if (!object(saved)) return NEW;
  const pages = Array.isArray(saved.pages) ? (saved.pages as unknown[]) : [];
  return {
    pages: PAGES.map((_, i) => {
      const page = pages[i];
      const best = object(page) ? page.best : null;
      return { best: typeof best === 'number' && best > 0 && best < 1e6 ? best : null, sock: object(page) && page.sock === true };
    }),
    blanks: Number.isInteger(saved.blanks) && (saved.blanks as number) > 0 && (saved.blanks as number) < 1e6 ? (saved.blanks as number) : 0,
  };
}

export const folded = ({ pages }: Book): number => pages.filter(({ best }) => best !== null).length;
export const socks = ({ pages }: Book): number => pages.filter(({ sock }) => sock).length;
/** The page to open next: the first that hasn't been done, after the last that has if there is one. */
export function next({ pages }: Book): number {
  let last = -1;
  pages.forEach(({ best }, i) => {
    if (best !== null) last = i;
  });
  const after = pages.findIndex(({ best }, i) => i > last && best === null);
  return after >= 0 ? after : Math.max(0, pages.findIndex(({ best }) => best === null));
}

/** Write down that a page was done. */
export function wrote(book: Book, page: number, seconds: number): Book {
  return { ...book, pages: book.pages.map((one, i) => (i === page ? { ...one, best: Math.min(one.best ?? Infinity, Math.round(seconds * 100) / 100) } : one)) };
}
export function pegged(book: Book, page: number): Book {
  return { ...book, pages: book.pages.map((one, i) => (i === page ? { ...one, sock: true } : one)) };
}
