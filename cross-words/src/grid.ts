/** Laying words across each other, the way they do in newspapers. */
export interface Spot {
  readonly word: string;
  readonly x: number;
  readonly y: number;
  readonly down: boolean;
}
export interface Entry extends Spot {
  /** The little number in the corner. */
  readonly number: number;
  readonly cells: readonly number[];
}
export interface Grid {
  readonly wide: number;
  readonly high: number;
  /** A letter in every white square, and nothing in the black ones. */
  readonly letters: readonly (string | null)[];
  readonly entries: readonly Entry[];
}

export function dice(seed: number): () => number {
  let at = seed >>> 0;
  return () => {
    at = (at + 0x6d2b79f5) >>> 0;
    let t = at;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const key = (x: number, y: number): string => `${x},${y}`;
/** How many letters it’d share, or null if it’d touch something that it shouldn’t. */
function fits(taken: ReadonlyMap<string, string>, { word, x, y, down }: Spot): number | null {
  const [dx, dy] = down ? [0, 1] : [1, 0];
  if (taken.has(key(x - dx, y - dy)) || taken.has(key(x + dx * word.length, y + dy * word.length))) return null;
  let shared = 0;
  let last = -9;
  for (let i = 0; i < word.length; i += 1) {
    const [cx, cy] = [x + dx * i, y + dy * i];
    const there = taken.get(key(cx, cy));
    if (there === word[i]) {
      // Two in a row would be lying along something, and not across it.
      if (i - last === 1) return null;
      last = i;
      shared += 1;
    } else if (there !== undefined) return null;
    else if (taken.has(key(cx + dy, cy + dx)) || taken.has(key(cx - dy, cy - dx))) return null;
  }
  return shared < word.length ? shared : null;
}

/** One go at it. Null if there was a word that wouldn’t go in. */
export function lay(words: readonly string[], most: { readonly wide: number; readonly high: number }, seed: number): Grid | null {
  const roll = dice(seed);
  // Long ones first, more or less. Each has its number before they’re sorted, or browsers wouldn’t agree about the order.
  const left = [...words]
    .sort()
    .map((word) => ({ word, first: word.length + roll() * 4 }))
    .sort((a, b) => b.first - a.first)
    .map(({ word }) => word);
  const spots: Spot[] = [];
  const taken = new Map<string, string>();
  const put = (spot: Spot): void => {
    spots.push(spot);
    [...spot.word].forEach((letter, i) => taken.set(key(spot.x + (spot.down ? 0 : i), spot.y + (spot.down ? i : 0)), letter));
  };
  const first = left.shift();
  if (!first) return null;
  put({ word: first, x: 0, y: 0, down: roll() < 0.5 });
  const edges = (extra?: Spot): readonly [number, number, number, number] => {
    const all = extra ? [...spots, extra] : spots;
    const far = (spot: Spot, along: boolean): number => (along === spot.down ? 1 : spot.word.length);
    return [Math.min(...all.map(({ x }) => x)), Math.min(...all.map(({ y }) => y)), Math.max(...all.map((spot) => spot.x + far(spot, true))), Math.max(...all.map((spot) => spot.y + far(spot, false)))];
  };
  while (left.length) {
    let best: Spot | null = null;
    let score = -Infinity;
    let which = 0;
    left.forEach((word, n) => {
      for (const [at, letter] of taken) {
        const [cx, cy] = at.split(',').map(Number) as [number, number];
        for (let i = 0; i < word.length; i += 1) {
          if (word[i] !== letter) continue;
          for (const down of [true, false]) {
            const spot: Spot = { word, x: cx - (down ? 0 : i), y: cy - (down ? i : 0), down };
            const shared = fits(taken, spot);
            if (!shared) continue;
            const [x0, y0, x1, y1] = edges(spot);
            if (x1 - x0 > most.wide || y1 - y0 > most.high) continue;
            const good = shared * 12 - (x1 - x0) * (y1 - y0) * 0.12 - n * 1.5 + roll() * 5;
            if (good > score) [best, score, which] = [spot, good, n];
          }
        }
      }
    });
    if (!best) return null;
    put(best);
    left.splice(which, 1);
  }
  const [x0, y0, x1, y1] = edges();
  const [wide, high] = [x1 - x0, y1 - y0];
  const letters = Array.from({ length: wide * high }, (_, at) => taken.get(key((at % wide) + x0, Math.floor(at / wide) + y0)) ?? null);
  const start = (spot: Spot): number => (spot.y - y0) * wide + spot.x - x0;
  const starts = [...new Set(spots.map(start))].sort((a, b) => a - b);
  const entries = spots
    .map((spot): Entry => ({ ...spot, x: spot.x - x0, y: spot.y - y0, number: starts.indexOf(start(spot)) + 1, cells: Array.from(spot.word, (_, i) => start(spot) + i * (spot.down ? wide : 1)) }))
    .sort((a, b) => Number(a.down) - Number(b.down) || a.number - b.number);
  return { wide, high, letters, entries };
}

/** Squares that spell something, reading along each row and then down. Spread out, so that it isn’t all in one corner. */
export function rings(grid: Grid, message: string): number[] | null {
  const all: number[] = [];
  let from = 0;
  for (let i = 0; i < message.length; i += 1) {
    // Leave enough for everything that comes after.
    let end = grid.letters.length;
    for (let j = message.length - 1; j > i; j -= 1) end = grid.letters.lastIndexOf(message[j]!, end - 1);
    const could = grid.letters.flatMap((letter, at) => (letter === message[i] && at >= from && at < end ? [at] : []));
    if (!could.length) return null;
    const wish = ((i + 0.5) / message.length) * grid.letters.length;
    const at = could.reduce((a, b) => (Math.abs(b - wish) < Math.abs(a - wish) ? b : a));
    all.push(at);
    from = at + 1;
  }
  return all;
}
