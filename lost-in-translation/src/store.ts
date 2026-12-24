import { DAFTS, type Daft } from './daft';
import { PAGES } from './notes';
import { PLACES, type State } from './places';
import { isWord, WORDS, type Word } from './tongue';

export const SAVED_AS = 'lost-in-translation:notebook';
export const SOUND_AS = 'lost-in-translation:sound';

export interface Notebook {
  /** How every place was left. */
  readonly places: Readonly<Record<string, State>>;
  /** Words you’ve heard, in the order you heard them. */
  readonly heard: readonly Word[];
  /** The word written under each drawing. It’s keyed by the right word, which is only known to the notebook. */
  readonly under: Readonly<Partial<Record<Word, Word>>>;
  readonly daft: readonly Daft[];
  /** Whether dinner’s been had. */
  readonly dined: boolean;
  /** Where you were. */
  readonly at: number;
}
export const BLANK: Notebook = { places: {}, heard: [], under: {}, daft: [], dined: false, at: 0 };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null;
const once = <T>(list: readonly T[]): T[] => [...new Set(list)];

export function readNotebook(text: string | null): Notebook {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const places: Record<string, State> = {};
  for (const { id, start } of PLACES) {
    const state = object(saved.places) ? saved.places[id] : null;
    if (!object(state)) continue;
    places[id] = Object.fromEntries(Object.entries(start).map(([key, value]) => {
      const kept = state[key];
      return [key, typeof kept === 'number' && Number.isInteger(kept) && kept >= 0 && kept <= 3 ? kept : value];
    }));
  }
  const heard = Array.isArray(saved.heard) ? once(saved.heard.filter(isWord)) : [];
  const under: Partial<Record<Word, Word>> = {};
  if (object(saved.under)) {
    for (const word of WORDS) {
      const written = saved.under[word];
      if (isWord(written) && heard.includes(written)) under[word] = written;
    }
  }
  const daft = Array.isArray(saved.daft) ? DAFTS.filter((id) => (saved.daft as unknown[]).includes(id)) : [];
  const book: Notebook = { places, heard, under, daft, dined: saved.dined === true, at: 0 };
  const at = typeof saved.at === 'number' && Number.isInteger(saved.at) && PLACES[saved.at] ? saved.at : 0;
  return { ...book, at: isOpen(book, at) ? at : 0 };
}
export const stateOf = (book: Notebook, at: number): State => book.places[PLACES[at]!.id] ?? PLACES[at]!.start;
export const isDone = (book: Notebook, at: number): boolean => PLACES[at]!.done(stateOf(book, at));
/** You can go anywhere you’ve been, and one further. */
export const isOpen = (book: Notebook, at: number): boolean => at >= 0 && at < PLACES.length && PLACES.slice(0, at).every((_, i) => isDone(book, i));

export const isFull = (book: Notebook, page: number): boolean => PAGES[page]!.every(({ word }) => book.under[word]);
export const rightOn = (book: Notebook, page: number): number => PAGES[page]!.filter(({ word }) => book.under[word] === word).length;
/** A page is inked in when every word on it is right. Until then it’s only pencil. */
export const isInked = (book: Notebook, page: number): boolean => rightOn(book, page) === PAGES[page]!.length;
export const known = (book: Notebook): Word[] => PAGES.flatMap((page, i) => (isInked(book, i) ? page.map(({ word }) => word) : []));
/** The drawing you’ve put a word under, if you have. */
export const guess = (book: Notebook, word: Word): Word | undefined => WORDS.find((drawing) => book.under[drawing] === word);
/** Writes a word under a drawing, and rubs it out from wherever it was. */
export function pencil(book: Notebook, drawing: Word, word: Word | null): Notebook {
  const page = PAGES.findIndex((drawings) => drawings.some((one) => one.word === drawing));
  if (isInked(book, page) || (word && known(book).includes(word))) return book;
  const under = Object.fromEntries(Object.entries(book.under).filter(([at, written]) => written !== word && at !== drawing)) as Partial<Record<Word, Word>>;
  return { ...book, under: word ? { ...under, [drawing]: word } : under };
}
export const hear = (book: Notebook, words: readonly Word[]): Notebook => (words.every((word) => book.heard.includes(word)) ? book : { ...book, heard: once([...book.heard, ...words]) });
export const finished = (book: Notebook): boolean => PLACES.every((_, at) => isDone(book, at));
