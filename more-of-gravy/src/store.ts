import { CARDS, isCard, type Held, type Spirit } from './cards';
import { isKeepsake } from './keepsakes';
import { isMiser, MISER_IDS, MISERS, type MiserId } from './misers';
import { CALLS, COLDEST, type Night } from './night';
import { isStranger } from './strangers';
import { HAUNTINGS } from './words';

export const NIGHT_AS = 'more-of-gravy:night';
export const BOOK_AS = 'more-of-gravy:book';
export const MUTED_AS = 'more-of-gravy:muted';

export const SPIRITS: readonly Spirit[] = ['past', 'present', 'yet'];

/** What is kept from one night to the next. */
export interface Book {
  /** Everybody who has ever thawed. */
  readonly thawed: readonly MiserId[];
  /** Mornings reached with each spirit. */
  readonly mornings: Readonly<Record<Spirit, number>>;
  /** The coldest night that can be picked. */
  readonly cold: number;
}
export const EMPTY: Book = { thawed: [], mornings: { past: 0, present: 0, yet: 0 }, cold: 0 };

const parse = (text: string | null): unknown => {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
};
const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const count = (n: unknown, most = 1e6): number => (typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? Math.min(n, most) : 0);

export function readBook(text: string | null): Book {
  const book = parse(text);
  if (!object(book)) return EMPTY;
  const mornings = object(book.mornings) ? book.mornings : {};
  const thawed = Array.isArray(book.thawed) ? (book.thawed as unknown[]) : [];
  return {
    thawed: MISER_IDS.filter((id) => thawed.includes(id)),
    mornings: { past: count(mornings.past), present: count(mornings.present), yet: count(mornings.yet) },
    cold: count(book.cold, COLDEST),
  };
}

/** Two books as one, so another tab's visits are not lost. */
export function join(a: Book, b: Book): Book {
  const most = (spirit: Spirit): number => Math.max(a.mornings[spirit], b.mornings[spirit]);
  return {
    thawed: MISER_IDS.filter((id) => a.thawed.includes(id) || b.thawed.includes(id)),
    mornings: { past: most('past'), present: most('present'), yet: most('yet') },
    cold: Math.max(a.cold, b.cold),
  };
}

export const mornings = ({ mornings: { past, present, yet } }: Book): number => past + present + yet;

/** Write down who has thawed, and a morning if it has come. */
export function record(book: Book, night: Night): Book {
  const thawed = MISER_IDS.filter((id) => book.thawed.includes(id) || night.thawed.includes(id));
  if (night.stage.at !== 'morning') return { ...book, thawed };
  return {
    thawed,
    mornings: { ...book.mornings, [night.spirit]: book.mornings[night.spirit] + 1 },
    cold: Math.max(book.cold, Math.min(COLDEST, night.cold + 1)),
  };
}

const numbers = (thing: Record<string, unknown>, ...names: string[]): boolean => names.every((name) => Number.isSafeInteger(thing[name]) && (thing[name] as number) >= 0);
const cards = (thing: unknown): thing is Held[] =>
  Array.isArray(thing) && thing.length < 400 && thing.every((card) => object(card) && Number.isSafeInteger(card.key) && isCard(card.id) && typeof card.better === 'boolean');
const list = <T>(thing: unknown, is: (item: unknown) => item is T): thing is T[] => Array.isArray(thing) && thing.every(is);

/** Two from each street, one street after the other. */
const inOrder = (thawed: readonly MiserId[]): boolean => thawed.length < CALLS && new Set(thawed).size === thawed.length && thawed.every((id, i) => MISERS[id].tier === 1 + Math.floor(i / 2));

function goodStage(stage: unknown): boolean {
  if (!object(stage)) return false;
  switch (stage.at) {
    case 'doors':
      return list(stage.doors, isMiser) && stage.doors.length > 0;
    case 'thanks':
      return isMiser(stage.who) && Array.isArray(stage.cards) && stage.cards.every((card) => object(card) && isCard(card.id) && CARDS[card.id].rare > 0);
    case 'road':
      return Array.isArray(stage.stops) && stage.stops.length > 0 && stage.stops.every((stop) => ['lamp', 'tinker', 'barrow', 'shop', 'stranger'].includes(stop as string));
    case 'shop':
      return list(stage.toys, isKeepsake);
    case 'stranger':
      return isStranger(stage.id);
    case 'told':
      return isStranger(stage.id) && (stage.choice === 0 || stage.choice === 1) && Array.isArray(stage.got) && stage.got.every((line) => typeof line === 'string' && (!line.startsWith('keepsake:') || isKeepsake(line.slice(9))));
    default:
      return ['visit', 'tinker', 'barrow'].includes(stage.at as string);
  }
}

function goodVisit(visit: unknown): boolean {
  return (
    object(visit) &&
    isMiser(visit.who) &&
    numbers(visit, 'frostMax', 'frost', 'nerve', 'fright', 'doubt', 'cross', 'homesick', 'drowsy', 'move', 'turn', 'wisps', 'shelter', 'played', 'chains', 'nextKey') &&
    [visit.pile, visit.hand, visit.discard].every(cards) &&
    object(visit.hauntings) &&
    Object.keys(visit.hauntings).every((key) => Object.hasOwn(HAUNTINGS, key)) &&
    numbers(visit.hauntings, ...Object.keys(visit.hauntings)) &&
    object(visit.next) &&
    numbers(visit.next, 'wisps') &&
    Number.isSafeInteger(visit.next.draw) &&
    [null, 'thawed', 'out'].includes(visit.over as null)
  );
}

/** Which night is put away, if any. */
export function nightId(text: string | null): unknown {
  const night = parse(text);
  return object(night) ? night.id : undefined;
}

/** A night to carry on with, or nothing if it is over or damaged. */
export function readNight(text: string | null): Night | null {
  const night = parse(text);
  if (
    !object(night) ||
    !Number.isSafeInteger(night.dice) ||
    !numbers(night, 'id', 'candle', 'candleMax', 'cold') ||
    (night.candle as number) > (night.candleMax as number) ||
    !SPIRITS.includes(night.spirit as Spirit) ||
    (night.cold as number) > COLDEST ||
    !cards(night.deck) ||
    !night.deck.length ||
    !list(night.keepsakes, isKeepsake) ||
    !list(night.thawed, isMiser) ||
    !list(night.met, isStranger) ||
    !inOrder(night.thawed) ||
    !goodStage(night.stage)
  )
    return null;
  const good = night as unknown as Night;
  if (good.stage.at === 'visit' && !goodVisit(night.visit)) return null;
  if (good.candle === 0 && !(good.stage.at === 'visit' && good.visit?.over)) return null;
  return good;
}
