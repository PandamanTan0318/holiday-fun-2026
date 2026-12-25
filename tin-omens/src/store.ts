import { LAST, MONTHS, OMENS, type LastName, type OmenName } from './omens';

export const SAVED_AS = 'tin-omens:almanac';

export interface Almanac {
  /** What was kept for each month so far. */
  readonly kept: readonly OmenName[];
  /** What Mummo was told was in hers. */
  readonly last: LastName | null;
  /** Everything ever found, this year or any other. */
  readonly found: readonly OmenName[];
  /** How many years have been read to the end. */
  readonly years: number;
}

export const BLANK: Almanac = { kept: [], last: null, found: [], years: 0 };

export function readAlmanac(saved: string | null): Almanac {
  try {
    const book = JSON.parse(saved ?? '') as Partial<Record<keyof Almanac, unknown>> | null;
    if (!book || typeof book !== 'object') return BLANK;
    const kept: OmenName[] = [];
    for (const name of Array.isArray(book.kept) ? (book.kept as unknown[]) : []) {
      const month = MONTHS[kept.length];
      const omen = name === month?.front ? month?.front : name === month?.side ? month?.side : undefined;
      if (!omen) break;
      kept.push(omen);
    }
    const found = Array.isArray(book.found) ? (book.found as unknown[]) : [];
    return {
      kept,
      last: kept.length === MONTHS.length && (book.last === LAST.front || book.last === LAST.side) ? book.last : null,
      found: (Object.keys(OMENS) as OmenName[]).filter((name) => found.includes(name) || kept.includes(name)),
      years: typeof book.years === 'number' && Number.isInteger(book.years) && book.years > 0 ? book.years : 0,
    };
  } catch {
    return BLANK;
  }
}
