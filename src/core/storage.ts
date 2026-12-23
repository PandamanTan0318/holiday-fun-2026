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

export function loadBest(store: Store): number {
  const best = Number(store.get(BEST_KEY));
  return Number.isSafeInteger(best) && best > 0 ? best : 0;
}

export function saveBest(store: Store, best: number): void {
  store.set(BEST_KEY, String(best));
}
