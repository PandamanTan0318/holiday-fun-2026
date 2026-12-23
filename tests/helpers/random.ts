/** Seeded random numbers in [0, 1), so that every test run is the same. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Well-spread seeds for slopes. */
export const seeds = (count: number): number[] => Array.from({ length: count }, (_, i) => i * 104729 + 17);
