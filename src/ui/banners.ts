/** Shows one banner at a time, so that two at once do not hide each other. */
export interface BannerQueue {
  push(text: string): void;
  /** The banner to start showing now, or null. `now` is in milliseconds. */
  next(now: number): string | null;
  clear(): void;
}

/** Banners that wait longer than a few others are stale, so few may wait. */
const MAX_WAITING = 3;

export function createBannerQueue(showFor: number): BannerQueue {
  const waiting: string[] = [];
  let busyUntil = -Infinity;

  return {
    push(text) {
      if (!waiting.includes(text) && waiting.length < MAX_WAITING) waiting.push(text);
    },
    next(now) {
      if (now < busyUntil) return null;
      const text = waiting.shift();
      if (text === undefined) return null;
      busyUntil = now + showFor;
      return text;
    },
    clear() {
      waiting.length = 0;
      busyUntil = -Infinity;
    },
  };
}
