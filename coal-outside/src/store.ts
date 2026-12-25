import { findCalled, FINDS, LAST } from './finds';
import { lay, readPieces, WIDE } from './pit';
import { GRADES, MOST_CRACKERS, NAUGHTY, NEW, OPEN_ORDERS, TOOLS, type Levels, type Order, type Tool } from './shop';
import { COALS, DEEP, FIND, STRATA, type Piece } from './strata';

export const SAVED_AS = 'coal-outside:pit';
export const SOUND_AS = 'coal-outside:sound';

/** Everything that’s kept between visits. */
export interface Book {
  readonly seed: number;
  /** The ground as it’s been left, or null for a pit nobody’s dug. */
  readonly pieces: readonly Piece[] | null;
  readonly seen: Uint8Array;
  readonly deepest: number;
  readonly levels: Levels;
  readonly money: number;
  readonly crackers: number;
  readonly orders: readonly Order[];
  /** How many names there have been off the list. */
  readonly named: number;
  readonly done: number;
  /** Trips down this pit. */
  readonly trips: number;
  /** Lumps that have ever come up. */
  readonly heap: number;
  /** What’s in the museum, in the order it was found. */
  readonly found: readonly string[];
  /** Places marked on maps. */
  readonly marks: readonly number[];
  /** Whether the bottom’s been reached in this pit, and the fewest trips it’s ever taken. */
  readonly ended: boolean;
  readonly best: number;
  readonly stop: number;
  /** A trip that never got to finish. */
  readonly sack: readonly number[] | null;
  readonly coins: number;
}
export const fresh = (seed: number): Book => ({
  seed, pieces: null, seen: new Uint8Array(WIDE * DEEP), deepest: 0, levels: NEW, money: 0, crackers: 0, orders: [], named: 0, done: 0, trips: 0, heap: 0, found: [], marks: [], ended: false, best: 0, stop: 0, sack: null, coins: 0,
});

const whole = (thing: unknown, most = Number.MAX_SAFE_INTEGER): number => (typeof thing === 'number' && Number.isSafeInteger(thing) && thing >= 0 ? Math.min(thing, most) : 0);
const list = (thing: unknown): unknown[] => (Array.isArray(thing) ? thing : []);

function readSeen(text: unknown): Uint8Array {
  const seen = new Uint8Array(WIDE * DEEP);
  if (typeof text !== 'string') return seen;
  for (let i = 0; i < seen.length; i += 1) seen[i] = (parseInt(text[i >> 2] ?? '0', 16) >> (i & 3)) & 1;
  return seen;
}
function writeSeen(seen: Uint8Array): string {
  let text = '';
  for (let i = 0; i < seen.length; i += 4) text += (seen[i]! | ((seen[i + 1] ?? 0) << 1) | ((seen[i + 2] ?? 0) << 2) | ((seen[i + 3] ?? 0) << 3)).toString(16);
  return text;
}
const isKind = (kind: unknown): kind is number => typeof kind === 'number' && COALS[kind] !== undefined;

export function readBook(text: string | null): Book | null {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return null;
  }
  if (typeof saved !== 'object' || saved === null) return null;
  const from = saved as Record<string, unknown>;
  if (typeof from.seed !== 'number' || !Number.isSafeInteger(from.seed)) return null;
  const kept = (typeof from.levels === 'object' && from.levels !== null ? from.levels : {}) as Record<string, unknown>;
  const levels = Object.fromEntries(TOOLS.map((tool) => [tool, whole(kept[tool], GRADES[tool].length - 1)])) as Record<Tool, number>;
  const pieces = readPieces(from.pieces);
  const found = [...new Set(list(from.found))].filter((id): id is string => FINDS.some((find) => find.id === id));
  const orders: Order[] = [];
  for (const thing of list(from.orders)) {
    const { who, kind, wants, got } = (thing ?? {}) as Record<string, unknown>;
    if (typeof who === 'number' && NAUGHTY[who] && isKind(kind) && whole(wants, 99) > 0 && orders.length < OPEN_ORDERS) orders.push({ who, kind, wants: whole(wants, 99), got: whole(got, whole(wants, 99) - 1) });
  }
  const deepest = pieces ? whole(from.deepest, STRATA.length - 1) : 0;
  const sack = Array.isArray(from.sack) && from.sack.length === COALS.length ? from.sack.map((lumps) => whole(lumps, 999)) : null;
  return {
    seed: from.seed, pieces, seen: pieces ? readSeen(from.seen) : new Uint8Array(WIDE * DEEP), deepest, levels, money: whole(from.money), crackers: whole(from.crackers, MOST_CRACKERS), orders, named: whole(from.named), done: whole(from.done), trips: whole(from.trips), heap: whole(from.heap), found,
    marks: pieces ? list(from.marks).filter((spot): spot is number => typeof spot === 'number' && pieces[spot] === FIND) : [],
    ended: from.ended === true && found.includes(LAST), best: whole(from.best), stop: whole(from.stop, deepest), sack, coins: whole(from.coins, 1e6),
  };
}
export const writeBook = (book: Book): string => JSON.stringify({ ...book, pieces: book.pieces?.join('') ?? null, seen: writeSeen(book.seen) });

/** Somebody else’s Christmas, once the museum’s already got one: what’s still to be found in this pit. */
export function wanted(book: Pick<Book, 'seed' | 'pieces' | 'found' | 'marks'>, stratum: number): number[] {
  const ground = lay(book.seed);
  return [...ground.finds].filter(([spot, id]) => (book.pieces ?? ground.pieces)[spot] === FIND && findCalled(id).in === stratum && !book.found.includes(id) && !book.marks.includes(spot)).map(([spot]) => spot);
}

/** For the home page. */
export function pitNote(text: string | null): string | null {
  const book = readBook(text);
  if (!book || (book.trips === 0 && book.found.length === 0)) return null;
  if (book.found.length === FINDS.length) return 'Every Christmas in the museum';
  if (book.found.length > 0) return `${book.found.length} of ${FINDS.length} things in the museum`;
  return `${book.heap} ${book.heap === 1 ? 'lump' : 'lumps'} of coal up`;
}
