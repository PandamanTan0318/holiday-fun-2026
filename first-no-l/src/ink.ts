/** The inks the book is printed in, and the shapes they are printed with. */
export const K = '#1a1c4b';
export const W = '#fff7ea';
export const R = '#ee5a3a';
export const G = '#f9b934';
export const M = '#8ed1b2';
export const P = '#f8b4bd';
export const B = '#3d57c4';
export const N = '#7b3f2f';
export const D = '#1c6b69';
export const S = '#b7b8e4';
export const SKINS = ['#8a5638', '#f1bd96', '#c78858', '#5f3a2a'] as const;

export const path = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d: string, ink: string, wide = 5, more = ''): string =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const dot = (x: number, y: number, r: number, fill: string, more = ''): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = ''): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
export const box = (x: number, y: number, w: number, h: number, fill: string, r = 0, more = ''): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
export const at = (x: number, y: number, what: string, size: number | string = 1, turn = 0): string =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${what}</g>`;
export const text = (x: number, y: number, what: string, size: number, fill: string, more = ''): string =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" class="type" ${more}>${what}</text>`;
/** The same thing in several places. */
export const each = <T>(all: readonly T[], what: (one: T, i: number) => string): string => all.map(what).join('');

export type Mood = 'plain' | 'happy' | 'glum' | 'cross' | 'shout' | 'smug' | 'asleep';

/** Two eyes and a mouth, about `40 * size` across. */
export function face(x: number, y: number, mood: Mood, size = 1, ink = K): string {
  const eyes = mood === 'asleep' || mood === 'smug'
    ? line('M-15 -3q5 5 10 0M5 -3q5 5 10 0', ink, 3.4)
    : mood === 'happy' ? line('M-15 -2q5 -7 10 0M5 -2q5 -7 10 0', ink, 3.4)
    : dot(-10, -3, 3.4, ink) + dot(10, -3, 3.4, ink);
  const mouth = {
    plain: line('M-6 10h12', ink, 3.2),
    happy: path('M-10 7q10 15 20 0z', ink),
    glum: line('M-8 14q8 -9 16 0', ink, 3.2),
    cross: line('M-8 13q8 -7 16 0', ink, 3.2),
    shout: oval(0, 13, 7, 9, ink),
    smug: line('M-9 8q10 9 18 -2', ink, 3.4),
    asleep: line('M-4 11h8', ink, 3),
  }[mood];
  const brows = mood === 'cross' ? line('M-18 -14l12 5M18 -14l-12 5', ink, 3.8)
    : mood === 'glum' ? line('M-17 -9l9 -5M17 -9l-9 -5', ink, 3)
    : mood === 'smug' ? line('M-17 -11q6 -6 12 -2M5 -14q6 -5 12 1', ink, 3) : '';
  return at(x, y, eyes + mouth + brows, size);
}

export interface Look {
  readonly robe: string;
  readonly cloth?: string;
  readonly skin?: string;
  readonly mood?: Mood;
  readonly tall?: number;
  readonly wide?: number;
  /** Drawn over the robe: arms and what they hold. */
  readonly front?: string;
  readonly hat?: string;
}

/** Somebody in a robe, standing on 0. */
export function person({ robe, cloth, skin = SKINS[1], mood = 'plain', tall = 175, wide = 48, front = '', hat = '' }: Look): string {
  const top = -tall;
  return (
    oval(-14, -2, 14, 6, K) + oval(16, -2, 14, 6, K) +
    path(`M${-wide} -4Q${-wide * 0.72} ${top * 0.6} -20 ${top + 52}H20Q${wide * 0.72} ${top * 0.6} ${wide} -4Q0 6 ${-wide} -4z`, robe) +
    (cloth ? path(`M-31 ${top + 74}Q-40 ${top - 4} 0 ${top - 6}Q40 ${top - 4} 31 ${top + 74}Q0 ${top + 60} -31 ${top + 74}z`, cloth) : '') +
    oval(0, top + 32, 23, 27, skin) +
    face(0, top + 32, mood, 0.95) +
    (cloth ? line(`M-27 ${top + 15}Q0 ${top + 6} 27 ${top + 15}`, K, 5) : '') + hat + front
  );
}

export function sheep(mood: Mood = 'plain', lousy = false): string {
  return (
    line('M-34 -30v28M-14 -30v28M20 -30v28M38 -30v28', K, 8) +
    each([[-44, -60, 24], [-22, -82, 27], [10, -86, 28], [38, -66, 26], [-20, -46, 28], [18, -44, 30], [0, -64, 34]] as const, ([x, y, r]) => dot(x, y, r, W)) +
    path('M-86 -96q-8 34 12 40q24 4 28 -28q-6 -26 -26 -24z', K) +
    line('M-88 -92l-14 8M-46 -92l12 6', K, 9) + dot(-74, -80, 4, W) + dot(-58, -80, 4, W) +
    (mood === 'shout' ? oval(-68, -62, 5, 4, R) : line('M-74 -62q6 4 12 0', W, 2.4)) +
    each([[-66, -106], [-52, -104]] as const, ([x, y]) => dot(x, y, 12, W)) +
    (lousy ? each([[-30, -88], [4, -100], [30, -78], [-6, -60], [20, -54], [44, -62], [-38, -58], [12, -80]] as const,
      ([x, y], i) => `<g class="hop" style="--n:${i}">${oval(x, y, 5, 4, R)}${line(`M${x - 6} ${y + 5}l3 -3M${x + 6} ${y + 5}l-3 -3`, R, 2)}</g>`) : '')
  );
}

export const certain = (mood: Mood = 'plain', front = ''): string =>
  person({ robe: R, cloth: G, skin: SKINS[0], mood, tall: 205, wide: 46, front: line('M58 0V-196q0 -26 -20 -26q-16 0 -16 16', K, 7) + line('M24 -118q22 12 34 -4', R, 15) + dot(58, -122, 9, SKINS[0]) + front });

/** Poor, with a red nose unless it is better. */
export const poor = (mood: Mood = 'glum', nose = true, front = ''): string =>
  person({ robe: M, cloth: B, skin: SKINS[1], mood, tall: 158, wide: 54, front: line('M-26 -84q-6 30 14 38M26 -84q6 30 -14 38', '#63b594', 15) + dot(-6, -46, 9, SKINS[1]) + dot(7, -46, 9, SKINS[1]) + (nose ? dot(0, -124, 6.5, R) : '') + front });

/** Halfway to the ground, both of them. */
export function angel(front = ''): string {
  return (
    path('M-24 -120q-90 -70 -120 -10q10 60 116 56z', W) + path('M24 -120q90 -70 120 -10q-10 60 -116 56z', W) +
    line('M-122 -122q30 26 92 26M-110 -98q30 16 78 14M122 -122q-30 26 -92 26M110 -98q-30 16 -78 14', S, 4) +
    path('M-22 -132Q-50 -60 -66 -8q22 -12 34 0q16 -14 32 0q18 -14 34 0q12 -12 32 0Q50 -60 22 -132z', P) +
    path('M-28 -148q-12 -48 28 -50q40 2 28 50q-10 22 -28 22t-28 -22z', N) +
    oval(0, -156, 21, 25, SKINS[2]) + face(0, -156, 'plain', 0.9) +
    oval(0, -206, 30, 8, 'none', `stroke="${G}" stroke-width="6"`) + front
  );
}
