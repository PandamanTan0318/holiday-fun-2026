import { GENTS } from './gents';
import type { Mark } from './knit';

export const SAVED_AS = 'itchy-gentlemen:book';
export const SOUND_AS = 'itchy-gentlemen:sound';
export const DRAFT_AS = 'itchy-gentlemen:draft';

export interface Book {
  /** Who has a jumper, and how many times Nan helped with it. */
  readonly done: Readonly<Record<string, number>>;
  /** Knitting that was put down half way: a character a square, and the help so far. */
  readonly going: Readonly<Record<string, { readonly marks: string; readonly help: number }>>;
  readonly cousins: number;
}
export const NEW: Book = { done: {}, going: {}, cousins: 0 };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null;
const count = (thing: unknown): number | null => (Number.isInteger(thing) && (thing as number) >= 0 && (thing as number) < 1e6 ? (thing as number) : null);

export function readBook(text: string | null): Book {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return NEW;
  }
  if (!object(saved)) return NEW;
  const done: Record<string, number> = {};
  const going: Record<string, { marks: string; help: number }> = {};
  for (const { id } of GENTS) {
    const help = object(saved.done) ? count(saved.done[id]) : null;
    if (help !== null) done[id] = help;
  }
  if (object(saved.going))
    for (const [id, one] of Object.entries(saved.going))
      if (/^[a-z]+(-\d+)?$/.test(id) && object(one) && typeof one.marks === 'string' && /^[012_]{1,400}$/.test(one.marks)) going[id] = { marks: one.marks, help: count(one.help) ?? 0 };
  return { done, going, cousins: count(saved.cousins) ?? 0 };
}

export const dressed = ({ done }: Book): number => GENTS.filter(({ id }) => id in done).length;
/** The moth only owns up once everybody else has one. */
export const open = (book: Book, id: string): boolean => id !== 'moth' || GENTS.every((one) => one.id === 'moth' || one.id in book.done);
export const next = (book: Book): string | null => GENTS.find(({ id }) => !(id in book.done))?.id ?? null;

export const pack = (marks: readonly Mark[]): string => marks.map((mark) => mark ?? '_').join('');
export function unpack(text: string | undefined, long: number): Mark[] | null {
  return text?.length === long ? [...text].map((one) => (one === '_' ? null : (Number(one) as Mark))) : null;
}
/** What is on the needles, without one of them. */
export const without = ({ going }: Book, id: string): Book['going'] => Object.fromEntries(Object.entries(going).filter(([one]) => one !== id));
