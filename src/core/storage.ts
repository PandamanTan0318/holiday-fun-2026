import { knownGoals } from './goals';
import type { GameState } from './types';

/** The part of the browser's `Storage` that the game uses. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Small persistent settings. Never throws: values last for the visit at least. */
export interface Store {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

const PREFIX = 'snowball-panda:';
const BEST_KEY = 'best';
const DISTANCE_KEY = 'best-distance';
const GOALS_KEY = 'goals';

/**
 * Wrap browser storage. `open` is a function because even reading
 * `window.localStorage` throws when the browser blocks storage. Without `open`,
 * or when it fails, values are kept in memory.
 */
export function createStore(open?: () => StorageLike): Store {
  const memory = new Map<string, string>();
  let storage: StorageLike | undefined;
  try {
    storage = open?.();
  } catch {
    storage = undefined;
  }

  return {
    get(key) {
      const remembered = memory.get(key);
      if (remembered !== undefined) return remembered;
      try {
        return storage?.getItem(PREFIX + key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      memory.set(key, value);
      try {
        storage?.setItem(PREFIX + key, value);
      } catch {
        // Blocked or full. The value in memory still serves this visit.
      }
    },
  };
}

/** What the game remembers between visits. */
export type Records = Pick<GameState, 'best' | 'bestDistance' | 'goalsDone'>;

export function loadRecords(store: Store): Records {
  return {
    best: loadCount(store, BEST_KEY),
    bestDistance: loadCount(store, DISTANCE_KEY),
    goalsDone: knownGoals((store.get(GOALS_KEY) ?? '').split(',')),
  };
}

export function saveRecords(store: Store, { best, bestDistance, goalsDone }: Records): void {
  store.set(BEST_KEY, String(best));
  store.set(DISTANCE_KEY, String(Math.floor(bestDistance)));
  store.set(GOALS_KEY, goalsDone.join(','));
}

/** A saved whole number, or 0 if it is missing or damaged. */
function loadCount(store: Store, key: string): number {
  const count = Number(store.get(key));
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}
