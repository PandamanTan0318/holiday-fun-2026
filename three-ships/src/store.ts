import { WATCHES } from './watches';

export const SAVED_AS = 'three-ships:log';

export interface Entry {
  /** Got through with no bumps. */
  readonly clean: boolean;
  /** The most near misses in one go. */
  readonly nears: number;
}
export interface Log {
  /** By watch, once everybody’s in. */
  readonly done: Readonly<Record<string, Entry>>;
  /** The most brought in on one of the mornings after. */
  readonly best: number;
}
export const EMPTY: Log = { done: {}, best: 0 };

const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

export function readLog(saved: string | null): Log {
  try {
    const log = JSON.parse(saved ?? '') as { done?: Record<string, Partial<Entry> | null>; best?: unknown } | null;
    if (!log || typeof log !== 'object') return EMPTY;
    const done: Record<string, Entry> = {};
    for (const { id } of WATCHES) {
      const entry = log.done?.[id];
      // They come one after another, so nothing counts after a gap.
      if (!entry || typeof entry !== 'object') break;
      done[id] = { clean: entry.clean === true, nears: count(entry.nears) };
    }
    return { done, best: count(log.best) };
  } catch {
    return EMPTY;
  }
}

/** Both of them, and the best of each. */
export function merge(one: Log, two: Log): Log {
  const done: Record<string, Entry> = { ...one.done };
  for (const [id, entry] of Object.entries(two.done)) {
    const had = done[id];
    done[id] = had ? { clean: had.clean || entry.clean, nears: Math.max(had.nears, entry.nears) } : entry;
  }
  return { done, best: Math.max(one.best, two.best) };
}
export const doneSoFar = ({ done }: Log): number => WATCHES.filter(({ id }) => done[id]).length;
export const cleanSoFar = ({ done }: Log): number => WATCHES.filter(({ id }) => done[id]?.clean).length;
