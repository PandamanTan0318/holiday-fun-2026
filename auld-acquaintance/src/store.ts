import { EVERYONE, guest, invited, PARTIES } from './guests';

export const BOOK_AS = 'auld-acquaintance:book';
export const SOUND_AS = 'auld-acquaintance:sound';
export interface Book {
  /** How many parties you’ve been to in order. */
  readonly been: number;
  /** How much of each person’s story you’ve heard. */
  readonly heard: Readonly<Record<string, number>>;
  /** Whose name you’ve got right at midnight. */
  readonly known: readonly string[];
  /** The most who’ve sung, by party. */
  readonly sang: Readonly<Record<string, number>>;
  /** Who you are, once somebody’s asked. */
  readonly you: string;
  readonly ended: boolean;
  /** Nobody waits for ever, unless you’d like them to. */
  readonly patient: boolean;
  readonly streak: number;
}
export const BLANK: Book = { been: 0, heard: {}, known: [], sang: {}, you: '', ended: false, patient: false, streak: 0 };

/** What they call you if you’d rather not say. */
export const NAMELESS = 'Six';
const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const whole = (thing: unknown, most: number): number => (Number.isInteger(thing) && (thing as number) > 0 ? Math.min(thing as number, most) : 0);
const IDS = EVERYONE.map((each) => each.id);
export const tidy = (name: unknown): string => (typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 24) : '');

export function readBook(text: string | null): Book {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const { heard, known, sang } = saved;
  return {
    been: whole(saved.been, PARTIES),
    heard: object(heard) ? Object.fromEntries(IDS.filter((id) => whole(heard[id], 9)).map((id) => [id, whole(heard[id], guest(id).story.length)])) : {},
    known: Array.isArray(known) ? IDS.filter((id) => known.includes(id)) : [],
    sang: object(sang) ? Object.fromEntries(Object.keys(sang).filter((key) => /^[0-5]$/.test(key)).map((key) => [key, whole(sang[key], invited(Number(key)).length)])) : {},
    you: tidy(saved.you) || (saved.ended === true ? NAMELESS : ''),
    ended: saved.ended === true,
    patient: saved.patient === true,
    streak: whole(saved.streak, 9999),
  };
}
export const told = (book: Book): number => Object.values(book.heard).reduce((sum, many) => sum + many, 0);
export const TO_TELL = EVERYONE.reduce((sum, each) => sum + each.story.length, 0);
