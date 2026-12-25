import { FISH, RELICS } from './fish';

export const CHOIR_AS = 'fishful:choir';
export const SOUND_AS = 'fishful:sound';
export interface Book {
  readonly choir: readonly string[];
  /** Whose call's been heard, found or not. */
  readonly heard: readonly string[];
  /** Who's said how they like it. */
  readonly fussed: readonly string[];
  readonly relics: readonly string[];
  /** The whole choir's sung. */
  readonly sung: boolean;
}
export const EMPTY: Book = { choir: [], heard: [], fussed: [], relics: [], sung: false };
const known = (saved: unknown, all: readonly { readonly id: string }[]): string[] => {
  const list: readonly unknown[] = Array.isArray(saved) ? saved : [];
  return [...new Set(list.filter((id): id is string => all.some((each) => each.id === id)))];
};
export function readBook(text: string | null): Book {
  try {
    const saved: unknown = JSON.parse(text ?? 'null');
    if (typeof saved !== 'object' || saved === null) return EMPTY;
    const { choir, heard, fussed, relics, sung } = saved as Record<string, unknown>;
    const all = known(choir, FISH);
    return { choir: all, heard: known(heard, FISH), fussed: known(fussed, FISH), relics: known(relics, RELICS), sung: sung === true && all.length === FISH.length };
  } catch {
    return EMPTY;
  }
}
export const withOne = (list: readonly string[], id: string): readonly string[] => (list.includes(id) ? list : [...list, id]);

/** For the home page. */
export function choirNote(text: string | null): string | null {
  const { choir, sung } = readBook(text);
  if (sung) return 'All sixteen sang it, at the bottom of the lake';
  if (choir.length === FISH.length) return 'The choir’s all here. It’s nearly midnight';
  return choir.length ? `${choir.length} of ${FISH.length} in the choir` : null;
}
