import { eveningOf, LAST } from './evenings';
import { SUNDAYS } from './lost';
import { HIDES, PICKLES } from './market';

export const BOOK_AS = 'seen-gerald:book';
export const MUTED_AS = 'seen-gerald:muted';

/** How far one evening has got. */
export interface Night {
  readonly found: readonly string[];
  readonly sightings: number;
  readonly pickles: readonly number[];
}
export interface Book {
  /** The evening that is open. */
  readonly at: number;
  readonly nights: Readonly<Record<number, Night>>;
}
export const NEW_NIGHT: Night = { found: [], sightings: 0, pickles: [] };
const EMPTY: Book = { at: 1, nights: {} };

const whole = (value: unknown, least: number, most: number): value is number => Number.isInteger(value) && (value as number) >= least && (value as number) <= most;

function readNight(number: number, saved: unknown): Night | null {
  if (typeof saved !== 'object' || !saved) return null;
  const { found, sightings, pickles } = saved as Record<string, unknown>;
  if (!Array.isArray(found) || !Array.isArray(pickles)) return null;
  const lost = eveningOf(number).lost.map(({ id }) => id).filter((id) => (found as unknown[]).includes(id));
  return {
    found: lost,
    // Gerald only turns up once everybody else has.
    sightings: lost.length === eveningOf(number).lost.length && whole(sightings, 0, HIDES) ? sightings : 0,
    pickles: [...new Set(pickles as unknown[])].filter((i): i is number => whole(i, 0, PICKLES - 1)),
  };
}

/** What was saved, without whatever is damaged. */
export function readBook(text: string | null): Book {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return EMPTY;
  }
  if (typeof saved !== 'object' || !saved) return EMPTY;
  const { at, nights } = saved as Record<string, unknown>;
  const kept: Record<number, Night> = {};
  if (typeof nights === 'object' && nights) {
    for (const [key, value] of Object.entries(nights)) {
      const number = Number(key);
      const night = whole(number, 1, LAST) ? readNight(number, value) : null;
      if (night) kept[number] = night;
    }
  }
  const book = { at: 1, nights: kept };
  return { at: whole(at, 1, furthest(book)) ? at : furthest(book), nights: kept };
}

export const isDone = (book: Book, number: number): boolean => (book.nights[number]?.sightings ?? 0) >= HIDES;

/** The last evening that can be opened: each one opens the next. */
export function furthest(book: Book): number {
  let number = 1;
  while (number < LAST && isDone(book, number)) number++;
  return number;
}

/** Everybody found so far, Gerald included, however often. */
export const everFound = ({ nights }: Book): number => Object.values(nights).reduce((sum, { found, sightings }) => sum + found.length + (sightings >= HIDES ? 1 : 0), 0);

/** Candles on the wreath, one for each Sunday. */
export const candles = (book: Book): number => SUNDAYS.filter((_, i) => isDone(book, i + 1)).length;
