/** The lie of the land. Everything here is worked out, so nothing has to be downloaded. */
export const SIZE = 1800;
export const CELL = 6;
export const CELLS = SIZE / CELL;
/** Past here the wind turns you round. */
export const EDGE = 730;
/** The top of the rails. */
export const RAILS = 15;

export type Point = readonly [x: number, z: number];

export const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));
export const smooth = (from: number, to: number, n: number): number => {
  const t = clamp((n - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The same number for the same two whole numbers, from 0 to 1. */
export function chance(a: number, b = 0): number {
  let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function rolling(x: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = smooth(0, 1, x - i);
  const v = smooth(0, 1, z - j);
  return mix(mix(chance(i, j), chance(i + 1, j), u), mix(chance(i, j + 1), chance(i + 1, j + 1), u), v);
}

const RIVER: readonly Point[] = [[-60, -350], [110, -270], [205, -130], [215, 40], [235, 200], [255, 330], [285, 520]];
const TRACK: readonly Point[] = [[0, -165], [120, -155], [255, -25], [400, 10], [520, 60], [530, 220], [400, 325], [240, 335], [60, 310], [-110, 325], [-205, 230], [-195, 60], [-135, -100]];

/** The railway, as points a couple of paces apart that join up in a ring. */
export const LINE: readonly Point[] = TRACK.flatMap((_, i) => {
  const at = (n: number): Point => TRACK[(i + n + TRACK.length) % TRACK.length]!;
  const [a, b, c, d] = [at(-1), at(0), at(1), at(2)];
  const steps = 24;
  return Array.from({ length: steps }, (__, n): Point => {
    const t = n / steps;
    const curve = (k: 0 | 1): number =>
      0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    return [curve(0), curve(1)];
  });
});

/** How far it is to a line, for places within reach of it. Everywhere else is Infinity, and quick to say so. */
function nearness(line: readonly Point[], reach: number, ring: boolean): (x: number, z: number) => number {
  const wide = 40;
  const key = (x: number, z: number): number => Math.floor(x / wide) * 4096 + Math.floor(z / wide);
  const squares = new Map<number, number[]>();
  const bits: (readonly [ax: number, az: number, dx: number, dz: number])[] = [];
  for (let i = ring ? 0 : 1; i < line.length; i++) {
    const [ax, az] = line[(i || line.length) - 1]!;
    const [bx, bz] = line[i]!;
    const n = bits.push([ax, az, bx - ax, bz - az]) - 1;
    for (let u = Math.floor((Math.min(ax, bx) - reach) / wide); u * wide <= Math.max(ax, bx) + reach; u++)
      for (let v = Math.floor((Math.min(az, bz) - reach) / wide); v * wide <= Math.max(az, bz) + reach; v++) {
        const at = u * 4096 + v;
        const there = squares.get(at);
        if (there) there.push(n);
        else squares.set(at, [n]);
      }
  }
  return (x, z) => {
    let best = Infinity;
    for (const n of squares.get(key(x, z)) ?? []) {
      const [ax, az, dx, dz] = bits[n]!;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best > reach ? Infinity : best;
  };
}
export const toRiver = nearness(RIVER, 60, false);
export const toRails = nearness(LINE, 30, true);

/** Ground made flat for building on: middle, level, and where the flat starts and stops. */
const PLOTS = [
  { x: 0, z: 0, level: 11, flat: 118, ends: 190 },
  { x: 405, z: -140, level: 15, flat: 128, ends: 215 },
  { x: 60, z: 390, level: 6, flat: 85, ends: 135 },
  { x: 150, z: 392, level: 6, flat: 40, ends: 75 },
  { x: -60, z: 228, level: 11, flat: 52, ends: 90 },
  { x: -340, z: 170, level: 5, flat: 62, ends: 110 },
] as const;
export const LAKE = PLOTS[5];

const PEAKS = [[-390, -420, 175, 215], [-590, -190, 170, 150], [-110, -580, 165, 165], [250, -560, 170, 120], [620, -430, 190, 170], [-640, 120, 130, 90]] as const;

function shape(x: number, z: number): number {
  let h = 8 + rolling(x / 150 + 40, z / 150 + 7) * 22 + rolling(x / 47, z / 47 + 90) * 5;
  for (const [px, pz, r, high] of PEAKS) {
    const d = Math.hypot(x - px, z - pz) / r;
    if (d < 1.6) h += high * (1 - smooth(0, 1.6, d)) * (0.72 + rolling(x / 38 + 11, z / 38) * 0.56);
  }
  const away = Math.hypot(x, z);
  h += smooth(700, 890, away) * 170 * (0.6 + rolling(x / 90, z / 90) * 0.9) * (1 - smooth(120, 330, z));
  for (const { x: px, z: pz, level, flat, ends } of PLOTS) h = mix(level, h, smooth(flat, ends, Math.hypot(x - px, z - pz)));
  // The sea, and a beach to get to it by.
  h = mix(h, -14, smooth(0, 46, z - coast(x)));
  h = mix(Math.min(h, -3), h, smooth(15, 60, toRiver(x, z)));
  // Cuttings and banks for the railway. Where it is too far down, it gets a viaduct instead.
  const rails = toRails(x, z);
  if (rails < 30) {
    const want = RAILS - 0.7;
    const near = 1 - smooth(8, 30, rails);
    h = mix(h, want, h > want ? near : near * (1 - smooth(4, 7, want - h)));
  }
  return h;
}
export const coast = (x: number): number => 432 + Math.sin(x / 90) * 10 + Math.abs(x - 70) * 0.06;

const across = CELLS + 1;
let grid: Float32Array | undefined;
/** Heights at the corners of every square, a row at a time from the north-west. */
export function heights(): Float32Array {
  if (!grid) {
    grid = new Float32Array(across * across);
    for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) grid[j * across + i] = shape(i * CELL - SIZE / 2, j * CELL - SIZE / 2);
  }
  return grid;
}
/** Just what is drawn: each square is two triangles, split from its south-west corner. */
export function ground(x: number, z: number): number {
  const all = heights();
  const u = clamp((x + SIZE / 2) / CELL, 0, CELLS - 1e-4);
  const v = clamp((z + SIZE / 2) / CELL, 0, CELLS - 1e-4);
  const i = Math.floor(u);
  const j = Math.floor(v);
  const s = u - i;
  const t = v - j;
  const nw = all[j * across + i]!;
  const ne = all[j * across + i + 1]!;
  const sw = all[(j + 1) * across + i]!;
  const se = all[(j + 1) * across + i + 1]!;
  return s + t < 1 ? nw + (ne - nw) * s + (sw - nw) * t : se + (sw - se) * (1 - s) + (ne - se) * (1 - t);
}
/** The ground, or the water lying on it. */
export const surface = (x: number, z: number): number => Math.max(0, ground(x, z));

const lengths: number[] = [0];
LINE.forEach(([x, z], i) => {
  const [nx, nz] = LINE[(i + 1) % LINE.length]!;
  lengths.push(lengths[i]! + Math.hypot(nx - x, nz - z));
});
export const LAP = lengths[LINE.length]!;
/** A place on the railway, so many paces round. Heading 0 is north, and goes clockwise. */
export function along(paces: number): { x: number; z: number; heading: number } {
  const at = ((paces % LAP) + LAP) % LAP;
  let low = 0;
  let high = LINE.length;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (lengths[middle]! <= at) low = middle;
    else high = middle;
  }
  const [ax, az] = LINE[low]!;
  const [bx, bz] = LINE[(low + 1) % LINE.length]!;
  const t = (at - lengths[low]!) / (lengths[low + 1]! - lengths[low]!);
  return { x: mix(ax, bx, t), z: mix(az, bz, t), heading: Math.atan2(bx - ax, az - bz) };
}
