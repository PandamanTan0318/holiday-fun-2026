import { TOP } from './machine';

/** Paints from the workshop's tins. */
export const PAINT = {
  red: '#c9402e',
  brick: '#96422f',
  rust: '#b8652f',
  mustard: '#e8ac3a',
  cream: '#fbf1dc',
  white: '#fffaf0',
  green: '#3f7d58',
  leaf: '#6f9a4c',
  teal: '#2f8583',
  blue: '#3b78a8',
  navy: '#24405f',
  plum: '#7a3550',
  pink: '#f2a59a',
  skin: '#f3c39c',
  tan: '#c98f62',
  brown: '#7b4b32',
  dark: '#4a2e25',
  soot: '#2a2424',
  grey: '#9aa3a8',
  stone: '#cfc8bb',
} as const;
const C = PAINT;

export interface Place {
  readonly x?: number;
  readonly y?: number;
  /** Degrees, about `px`, `py`. */
  readonly turn?: number;
  readonly wide?: number;
  readonly tall?: number;
  readonly px?: number;
  readonly py?: number;
}

interface Figure {
  /** Drawn standing on 0, 0. Up is negative. */
  readonly art: string;
  /** Where its pieces go when the cam has it `v` of the way up, from 0 to 1. */
  readonly pose: (v: number, put: (piece: string, place: Place) => void) => void;
}

const n = (v: number): string => String(Math.round(v * 10) / 10);
const ball = (x: number, y: number, r: number, fill: string): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0): string =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${n(x)} ${n(y)})"` : ''}/>`;
const shape = (d: string, fill: string): string => `<path d="${d}" fill="${fill}"/>`;
const line = (d: string, stroke: string, width: number): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const block = (x: number, y: number, w: number, h: number, fill: string, r = 0): string => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}"/>`;
const piece = (name: string, ...art: string[]): string => `<g data-piece="${name}">${art.join('')}</g>`;
const mirror = (...art: string[]): string => `<g transform="scale(-1 1)">${art.join('')}</g>`;
/** The dowel a figure rides on. */
const dowel = (x: number, from: number): string => block(x - 4, from, 8, 170, '#d9ab6c') + block(x - 4, from, 3, 170, '#ebc78e');
const eyes = (x: number, y: number, gap: number, r = 3): string => ball(x - gap, y, r, C.soot) + ball(x + gap, y, r, C.soot);
const cheeks = (x: number, y: number, gap: number, r = 5): string => ball(x - gap, y, r, '#ee8c7c') + ball(x + gap, y, r, '#ee8c7c');
const shine = (x: number, y: number, rx: number, ry: number, turn = -30): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="0.28" transform="rotate(${turn} ${x} ${y})"/>`;
/** A turned wooden body, like a skittle. */
const peg = (wide: number, tall: number, fill: string): string =>
  shape(`M${-wide} 0Q${-wide * 1.02} ${-tall * 0.62} ${-wide * 0.55} ${-tall}H${wide * 0.55}Q${wide * 1.02} ${-tall * 0.62} ${wide} 0Z`, fill);

const between = (a: number, b: number, v: number): number => a + (b - a) * v;
const rise = (tall: number) => (v: number, put: (piece: string, place: Place) => void) => put('all', { y: (1 - v) * tall });

const catHead = (fur: string, y: number): string =>
  shape(`M-30 ${y + 4}L-28 ${y - 38}L-7 ${y - 22}H7L28 ${y - 38}L30 ${y + 4}Z`, fur) +
  shape(`M-24 ${y - 14}L-23 ${y - 28}L-13 ${y - 21}Z`, C.pink) + shape(`M24 ${y - 14}L23 ${y - 28}L13 ${y - 21}Z`, C.pink) +
  oval(0, y, 31, 26, fur) + shine(-13, y - 13, 9, 4);
const catFace = (y: number): string =>
  oval(-12, y - 3, 6.5, 7.5, '#f4d867') + oval(12, y - 3, 6.5, 7.5, '#f4d867') + oval(-12, y - 3, 2.4, 6, C.soot) + oval(12, y - 3, 2.4, 6, C.soot) +
  shape(`M-4 ${y + 6}H4L0 ${y + 11}Z`, C.pink) + line(`M0 ${y + 11}Q-5 ${y + 17} -10 ${y + 12}M0 ${y + 11}Q5 ${y + 17} 10 ${y + 12}`, C.cream, 2) +
  line(`M-19 ${y + 8}L-37 ${y + 4}M-19 ${y + 12}L-36 ${y + 14}M19 ${y + 8}L37 ${y + 4}M19 ${y + 12}L36 ${y + 14}`, C.cream, 1.6);

const gooseHead = (y: number): string =>
  shape(`M14 ${y - 6}L47 ${y + 3}L14 ${y + 11}Z`, '#e98a2b') + line(`M16 ${y + 3}L38 ${y + 4}`, C.brick, 1.8) + oval(0, y, 20, 17, C.white) +
  ball(6, y - 4, 3.6, C.soot) + line(`M-1 ${y - 13}L13 ${y - 10}`, C.grey, 3) + shine(-6, y - 9, 6, 3);

const singer = (coat: string, hat: string, skin: string, hair: string, tall: number, wide: number): Figure => ({
  art: piece('all', dowel(0, -10),
    peg(wide, tall, coat), oval(0, -tall * 0.3, wide * 0.92, 5, C.cream),
    ball(0, -tall - 18, 24, hair), oval(0, -tall - 15, 20, 21, skin), cheeks(0, -tall - 10, 13, 4.5), eyes(0, -tall - 20, 8, 2.6),
    piece('mouth', oval(0, 0, 6, 8, C.dark), oval(0, 4, 4, 3, C.red)),
    shape(`M-25 ${-tall - 28}Q-22 ${-tall - 52} 0 ${-tall - 52}Q22 ${-tall - 52} 25 ${-tall - 28}Z`, hat), block(-27, -tall - 33, 54, 9, C.cream, 4.5), ball(0, -tall - 55, 7, C.cream),
    shape(`M-19 ${-tall * 0.72}L0 ${-tall * 0.66}L19 ${-tall * 0.72}V${-tall * 0.4}L0 ${-tall * 0.34}L-19 ${-tall * 0.4}Z`, C.mustard), line(`M0 ${-tall * 0.66}V${-tall * 0.34}`, C.brick, 2),
    ball(-19, -tall * 0.52, 6, skin), ball(19, -tall * 0.52, 6, skin)),
  pose: (v, put) => {
    put('all', { y: (1 - v) * 26 - 12 });
    const open = Math.max(0.12, Math.min(1, (v - 0.35) * 2.4));
    put('mouth', { y: -tall - 3, tall: open, wide: 0.6 + open * 0.4 });
  },
});

const reindeer = (coat: string, scarf: string, size: number, nose: string = C.dark): Figure => ({
  art: piece('all', `<g transform="scale(${size})">`, dowel(0, -36),
    line('M-30 -40L-44 -10M-20 -38L-26 -6M26 -40L48 -16M18 -38L30 -8', coat, 9), ball(-45, -8, 5, C.soot), ball(-26, -4, 5, C.soot), ball(49, -14, 5, C.soot), ball(31, -6, 5, C.soot),
    shape('M-40 -58L-54 -68L-44 -48Z', C.cream), oval(-2, -50, 42, 21, coat), oval(-2, -40, 30, 9, C.cream),
    shape('M18 -56L34 -94L56 -84L40 -44Z', coat), shape('M20 -66L30 -86L52 -76L44 -58Z', scarf), shape('M24 -66L10 -46L20 -40L36 -62Z', scarf),
    line('M36 -106Q22 -124 26 -142M30 -118L14 -126M46 -106Q52 -126 48 -142M50 -120L64 -130', C.brown, 5),
    oval(26, -98, 11, 5, coat, 20), oval(48, -96, 22, 15, coat, 18), oval(60, -89, 12, 9, C.cream, 18), ball(70, -89, 5.5, nose), ball(48, -101, 3, C.soot), shine(40, -104, 7, 3), shine(-14, -61, 16, 4, -4), '</g>'),
  pose: (v, put) => put('all', { y: 6 - v * 74, turn: between(5, -13, v), py: -50 }),
});

export const FIGURES = {
  robin: {
    art: piece('all', dowel(0, -8),
      line('M-9 -10V2M9 -10V2', C.dark, 4), shape('M-28 -38L-58 -30L-32 -22Z', C.brown), ball(0, -42, 36, C.brown), shape('M-26 -52Q0 -76 26 -52Q34 -14 0 -8Q-34 -14 -26 -52Z', C.red), oval(0, -13, 16, 8, C.cream),
      shape('M-7 -54H7L0 -42Z', C.mustard), eyes(0, -59, 13, 4), ball(-14, -60.5, 1.3, C.white), ball(12, -60.5, 1.3, C.white), piece('wing', oval(-32, -36, 9, 21, C.dark, 12)), piece('wing2', oval(32, -36, 9, 21, C.dark, -12)), shine(-13, -70, 9, 3.5)),
    pose: (v, put) => {
      put('all', { y: -14 - v * 100 });
      const flap = Math.max(0, v - 0.6) * 100;
      put('wing', { turn: flap, px: -28, py: -52 });
      put('wing2', { turn: -flap, px: 28, py: -52 });
    },
  },
  seesawMouse: {
    art: piece('plank', block(-186, -7, 372, 14, C.mustard, 7), block(-186, -7, 372, 5, '#f6cc6f', 2.5)) +
      piece('all', line('M-18 -10Q-50 -6 -46 -34', C.pink, 5), oval(0, -26, 24, 28, C.grey), oval(3, -20, 14, 19, C.cream), ball(-15, -76, 16, C.grey), ball(-15, -76, 10, C.pink), ball(17, -78, 16, C.grey), ball(17, -78, 10, C.pink), oval(3, -56, 23, 20, C.grey), ball(24, -52, 5, C.dark), ball(6, -60, 3.2, C.soot), ball(17, -60, 3.2, C.soot), block(-18, -40, 38, 10, C.red, 5), shape('M-12 -36L-24 -12L-10 -10L-4 -34Z', C.red), line('M14 -22L26 -10', C.grey, 7)),
    pose: (v, put) => {
      const tilt = between(-15, 15, v);
      put('plank', { x: 150, y: -52, turn: tilt });
      const far = 148 * Math.sin((tilt * Math.PI) / 180);
      put('all', { x: 2, y: -58 - far, turn: tilt * 0.6 });
    },
  },
  seesawGoose: {
    art: piece('all', mirror(shape('M-30 -34L-58 -52L-46 -18Z', C.white), oval(-4, -28, 38, 29, C.white), oval(-12, -30, 22, 15, '#e3ddd0', -8), shape('M14 -36Q8 -76 14 -100L36 -98Q32 -62 34 -28Z', C.white), `<g transform="translate(24 -104)">${gooseHead(0)}</g>`, block(10, -84, 27, 9, C.green, 4), shape('M14 -78L4 -58L16 -56L22 -78Z', C.green)), oval(6, -1, 15, 5, '#e98a2b')),
    pose: (v, put) => {
      const tilt = between(15, -15, v);
      const far = 148 * Math.sin((tilt * Math.PI) / 180);
      put('all', { x: -2, y: -58 + far, turn: tilt * 0.6 });
    },
  },
  father: {
    art: piece('all', dowel(0, -10), peg(46, 92, C.red), block(-47, -12, 94, 13, C.white, 6), block(-41, -46, 82, 11, C.soot, 2), block(-10, -49, 20, 17, C.mustard, 3),
      ball(-50, -66, 13, C.red), ball(50, -66, 13, C.red), ball(-54, -78, 9, C.green), ball(54, -78, 9, C.green),
      ball(0, -112, 29, C.skin), shape('M-31 -112Q-36 -62 0 -58Q36 -62 31 -112Q16 -98 0 -101Q-16 -98 -31 -112Z', C.white), oval(-9, -99, 12, 6, C.white, -14), oval(9, -99, 12, 6, C.white, 14), ball(0, -107, 6, '#e8806c'), cheeks(0, -110, 19, 5.5), eyes(0, -118, 10),
      shape('M-30 -126Q-22 -168 26 -160Q48 -156 46 -136Q34 -148 26 -126Z', C.red), block(-33, -134, 66, 13, C.white, 6.5), ball(45, -134, 9, C.white)),
    pose: rise(150),
  },
  cat: {
    art: piece('all', dowel(0, -8), piece('tail', line('M24 -14Q54 -20 46 -56Q42 -70 52 -78', '#3a3436', 11)), peg(31, 62, '#3a3436'), oval(0, -20, 15, 20, C.cream), catHead('#3a3436', -80), catFace(-80), block(-20, -62, 40, 8, C.red, 4), ball(0, -53, 6, C.mustard)),
    pose: (v, put) => {
      put('all', { y: (1 - v) * 104 });
      put('tail', { turn: v * 16 - 8, px: 24, py: -14 });
    },
  },
  baker: {
    art: dowel(0, -10) + peg(44, 104, C.white) + piece('front', shape('M-24 -96H24L34 -6H-34Z', '#dfe9ec'), block(-26, -60, 52, 7, C.blue, 3), ball(0, -122, 30, C.tan), line('M-18 -110Q-8 -102 0 -109Q8 -102 18 -110', C.dark, 7), ball(0, -117, 6, '#b97a50'), piece('look', eyes(0, -128, 11, 3.6)), line('M-19 -138L-6 -134M19 -138L6 -134', C.dark, 4)) +
      piece('back', line('M-28 -56H28', C.blue, 7), line('M0 -56L-12 -36M0 -56L12 -36', C.blue, 6), ball(0, -122, 30, C.dark), ball(-29, -118, 6, C.tan), ball(29, -118, 6, C.tan)) +
      block(-27, -160, 54, 25, C.white, 5) + ball(-18, -166, 17, C.white) + ball(18, -166, 17, C.white) + ball(0, -174, 20, C.white) + block(-27, -146, 54, 5, C.stone, 2),
    pose: (v, put) => {
      const seen = Math.cos((1 - v) * Math.PI);
      // Never quite edge on, or for a moment there would be nobody under the hat.
      put('front', { wide: seen >= 0 ? Math.max(0.35, seen) : 0 });
      put('back', { wide: seen < 0 ? Math.max(0.35, -seen) : 0 });
      put('look', { x: v * 5 });
    },
  },
  thief: {
    art: piece('all', dowel(0, -8), shape('M-20 0Q-26 -44 -12 -58Q-18 -84 -12 -108H12Q14 -78 14 -58Q26 -44 22 0Z', C.white), `<g transform="translate(0 -116) scale(-1 1)">${gooseHead(0)}</g>`, shape('M-20 -126Q-14 -132 0 -130Q14 -132 20 -126V-116Q0 -122 -20 -116Z', C.soot), ball(-6, -121, 3.4, C.white), ball(-6.6, -121, 1.8, C.soot), oval(-44, -108, 16, 6, C.mustard), shape('M-60 -110Q-44 -124 -28 -110Z', '#d08b3e'), block(-14, -76, 28, 8, C.red, 4)),
    pose: rise(146),
  },
  tenor: singer(C.navy, C.red, C.skin, C.dark, 104, 27),
  alto: singer(C.green, C.mustard, '#8d5a3c', C.soot, 82, 30),
  treble: singer(C.red, C.teal, C.skin, C.rust, 60, 26),
  dog: {
    art: piece('body', dowel(0, -8), piece('tail', line('M28 -14Q48 -20 50 -42', C.rust, 9)), peg(32, 60, C.rust), oval(0, -20, 14, 21, C.cream), ball(-15, -2, 9, C.cream), ball(15, -2, 9, C.cream)) +
      piece('head', oval(0, -78, 26, 24, C.rust), oval(-24, -72, 10, 23, C.brown, 14), oval(24, -72, 10, 23, C.brown, -14), eyes(0, -84, 10, 3.2), piece('jaw', oval(0, 0, 10, 12, C.dark), oval(0, 6, 6, 5, C.pink)), oval(0, -72, 15, 10, C.cream), ball(0, -78, 6, C.soot), block(-20, -58, 40, 8, C.blue, 4), shine(-10, -94, 8, 3)),
    pose: (v, put) => {
      put('body', { y: (1 - v) * 14 });
      put('head', { y: (1 - v) * 18, turn: v * -16, py: -56 });
      put('jaw', { y: -64, tall: Math.max(0.1, Math.min(1, (v - 0.3) * 2)), wide: 0.9 });
      put('tail', { turn: v * 26, px: 28, py: -14 });
    },
  },
  grandad: {
    art: shape('M-66 0V-104Q-66 -150 0 -150Q66 -150 66 -104V0Z', C.plum) + shape('M-52 -8V-102Q-52 -136 0 -136Q52 -136 52 -102V-8Z', '#8f4a66') + ball(-26, -112, 3, C.plum) + ball(26, -112, 3, C.plum) + ball(0, -122, 3, C.plum) +
      peg(40, 74, C.leaf) + shape('M-13 -74L0 -48L13 -74Z', C.white) + shape('M-5 -66H5L0 -40Z', C.mustard) + ball(0, -30, 3.4, C.mustard) + ball(0, -16, 3.4, C.mustard) + block(-74, -56, 28, 57, C.plum, 12) + block(46, -56, 28, 57, C.plum, 12) + ball(-42, -40, 9, C.skin) + ball(42, -40, 9, C.skin) +
      piece('head', ball(0, -94, 26, C.skin), ball(-26, -92, 7, C.skin), ball(26, -92, 7, C.skin), oval(-23, -104, 7, 10, C.white), oval(23, -104, 7, 10, C.white), cheeks(0, -86, 16, 5), piece('awake', ball(-10, -96, 4, C.soot), ball(10, -96, 4, C.soot)), piece('asleep', line('M-15 -95Q-10 -90 -5 -95M5 -95Q10 -90 15 -95', C.soot, 2.6)), ball(-10, -96, 9, '#fff3') , ball(10, -96, 9, '#fff3'), line('M-19 -96A9 9 0 1 1 -1 -96A9 9 0 1 1 -19 -96M1 -96A9 9 0 1 1 19 -96A9 9 0 1 1 1 -96', C.mustard, 2), oval(-8, -81, 11, 5, C.white, -12), oval(8, -81, 11, 5, C.white, 12), ball(0, -87, 5.5, '#e8927a'), shape('M-26 -108L-30 -134L-15 -120L0 -138L15 -120L30 -134L26 -108Z', C.mustard)),
    pose: (v, put) => {
      put('head', { y: (1 - v) * 15, turn: (1 - v) * 27, py: -66 });
      put('awake', { tall: v > 0.5 ? 1 : 0, py: -96 });
      put('asleep', { tall: v > 0.5 ? 0 : 1, py: -96 });
    },
  },
  biscuit: {
    art: piece('all', dowel(0, -8), peg(29, 62, C.tan), oval(0, -22, 13, 18, C.cream), oval(0, -78, 27, 24, C.tan), oval(-25, -74, 9, 22, C.brown, 16), oval(25, -74, 9, 22, C.brown, -16), eyes(0, -86, 10, 3.6), oval(0, -72, 16, 11, C.cream), ball(0, -79, 6, C.soot), line('M-24 -63Q0 -53 24 -63', C.brick, 11), line('M-16 -63Q0 -57 12 -62', '#d98565', 3), ball(-20, -34, 8, C.cream), ball(20, -34, 8, C.cream), shine(-10, -95, 8, 3)),
    pose: rise(116),
  },
  leftPaw: {
    art: piece('arm', line('M0 0L-34 24', C.brown, 19), line('M-34 24L-4 46', '#e9cf9f', 6), ball(-34, 24, 11, C.brown), ball(0, 48, 8, C.cream)),
    pose: (v, put) => put('arm', { x: -32, y: -118, turn: v * 62 }),
  },
  rightPaw: {
    art: piece('arm', line('M0 0L34 24', C.brown, 19), line('M34 24L4 46', '#e9cf9f', 6), ball(34, 24, 11, C.brown), ball(0, 48, 8, C.cream)),
    pose: (v, put) => put('arm', { x: 32, y: -118, turn: v * -62 }),
  },
  cymbals: {
    art: dowel(0, -8) + peg(31, 66, C.teal) + shape('M-14 -66L0 -44L14 -66Z', C.cream) + ball(0, -34, 3.4, C.mustard) + ball(0, -20, 3.4, C.mustard) + catHead('#e08a3c', -88) + catFace(-88) + shape('M-15 -112L0 -146L15 -112Z', C.red) + ball(0, -146, 6, C.mustard) +
      piece('left', line('M0 0L14 -4', C.teal, 13), oval(16, -4, 7, 25, C.mustard), oval(18, -4, 3, 9, C.rust)) + piece('right', line('M0 0L-14 -4', C.teal, 13), oval(-16, -4, 7, 25, C.mustard), oval(-18, -4, 3, 9, C.rust)),
    pose: (v, put) => {
      put('left', { x: between(-22, -52, v), y: between(-46, -62, v), turn: -v * 24 });
      put('right', { x: between(22, 52, v), y: between(-46, -62, v), turn: v * 24 });
    },
  },
  star: {
    art: piece('up', piece('across', line('M0 10V300', '#d9ab6c', 6), shape('M0 -46L10 -14L42 -26L20 0L42 26L10 14L0 46L-10 14L-42 26L-20 0L-42 -26L-10 -14Z', C.mustard), shape('M0 -28L7 -8L26 0L7 8L0 28L-7 8L-26 0L-7 -8Z', C.white))),
    pose: (v, put) => put('up', { y: between(30, -226, v) }),
  },
  /** Moves the star itself, which belongs to the figure above. */
  starAcross: { art: '', pose: (v, put) => put('across', { x: between(-215, 215, v) }) },
  brenda: reindeer(C.brown, C.red, 1),
  keith: reindeer(C.rust, C.teal, 1),
  moss: reindeer('#8f6a4a', C.leaf, 1),
  derek: reindeer(C.tan, C.mustard, 0.74, C.red),
  doors: {
    art: block(-50, -128, 100, 128, C.soot, 4) + shape('M-50 0V-98Q-50 -128 0 -128Q50 -128 50 -98V0Z', '#33231f'),
    pose: () => undefined,
  },
  cuckoo: {
    art: piece('all', line('M0 -8V60', '#d9ab6c', 7), oval(0, -34, 25, 27, C.blue), oval(0, -26, 16, 18, C.cream), ball(0, -66, 19, C.blue), shape('M-8 -65H8L0 -50Z', C.mustard), eyes(0, -71, 8, 3.2), line('M0 -84L-5 -96M0 -84L5 -96', C.red, 4), oval(-25, -34, 7, 17, C.navy, 14), oval(25, -34, 7, 17, C.navy, -14)),
    pose: (v, put) => put('all', { y: between(2, 8, v), wide: between(0.5, 1.12, v), tall: between(0.5, 1.12, v) }),
  },
  hammer: {
    art: peg(36, 74, C.navy) + block(-36, -28, 72, 8, C.mustard, 3) + ball(-20, -116, 10, C.brown) + ball(20, -116, 10, C.brown) + ball(0, -96, 27, C.brown) + oval(0, -87, 13, 10, C.tan) + ball(0, -92, 5, C.soot) + eyes(0, -102, 10, 3) +
      piece('arm', line('M0 0L-30 -6', C.brown, 17), line('M-24 26L-34 -46', '#d9ab6c', 7), block(-54, -62, 38, 22, C.grey, 4), ball(-30, -6, 10, C.brown)),
    pose: (v, put) => put('arm', { x: -20, y: -56, turn: between(-38, 44, v) }),
  },
  mayor: {
    art: dowel(0, -8) + peg(38, 88, C.red) + line('M-20 -84Q0 -36 20 -84', C.mustard, 7) + ball(0, -56, 10, C.mustard) + ball(0, -56, 5, C.cream) + block(-39, -10, 78, 11, C.white, 5) + ball(0, -108, 25, '#8d5a3c') + shape('M-14 -99Q0 -108 14 -99Q8 -92 0 -97Q-8 -92 -14 -99Z', C.white) + ball(0, -105, 5, '#7a4a30') + eyes(0, -113, 9, 3) + oval(-22, -116, 5, 8, C.white) + oval(22, -116, 5, 8, C.white) +
      piece('hat', block(-32, -128, 64, 9, C.soot, 4.5), block(-21, -164, 42, 40, C.soot, 4), block(-21, -138, 42, 8, C.mustard), line('M32 -122L36 -98', C.red, 13), ball(33, -124, 8, '#8d5a3c')),
    pose: (v, put) => put('hat', { y: v * -34, x: v * 10, turn: v * 16, py: -124 }),
  },
  snowman: {
    art: piece('all', dowel(0, -8), ball(0, -30, 32, C.white), ball(0, -78, 24, C.white), ball(0, -38, 3.6, C.soot), ball(0, -24, 3.6, C.soot), line('M-28 -44L-52 -62M28 -44L52 -62', C.brown, 5), eyes(0, -84, 8, 3.2), shape('M-2 -80L-2 -72L24 -74Z', '#e98a2b'), block(-22, -62, 44, 10, C.teal, 5), shape('M8 -58L20 -30L8 -28L0 -56Z', C.teal), block(-27, -102, 54, 7, C.soot, 3), block(-17, -130, 34, 30, C.soot, 3), block(-17, -108, 34, 7, C.red)),
    pose: rise(136),
  },
  penguin: {
    art: piece('all', dowel(0, -8), shape('M-32 0Q-44 -108 0 -112Q44 -108 32 0Z', C.navy), shape('M-22 -2Q-32 -74 0 -78Q32 -74 22 -2Z', C.white), oval(-12, -84, 13, 12, C.white), oval(12, -84, 13, 12, C.white), eyes(0, -86, 9, 3.4), shape('M-8 -78H8L0 -66Z', C.mustard), piece('wing', oval(-38, -46, 8, 27, C.navy, 10)), piece('wing2', oval(38, -46, 8, 27, C.navy, -10)), oval(-13, -1, 12, 5, C.mustard), oval(13, -1, 12, 5, C.mustard), shape('M-24 -100Q-10 -134 22 -128Q12 -118 24 -98Z', C.red), ball(23, -127, 7, C.white), block(-28, -106, 56, 10, C.white, 5)),
    pose: (v, put) => {
      put('all', { y: (1 - v) * 118 });
      put('wing', { turn: v * 40, px: -32, py: -68 });
      put('wing2', { turn: v * -40, px: 32, py: -68 });
    },
  },
  elf: {
    art: piece('all', dowel(0, -8), peg(29, 66, C.leaf), block(-29, -26, 58, 8, C.brown, 2), shape('M-24 -66L-16 -52L-8 -64L0 -50L8 -64L16 -52L24 -66Z', C.red), shape('M-24 -88L-44 -98L-26 -76Z', C.skin), shape('M24 -88L44 -98L26 -76Z', C.skin), ball(0, -88, 25, C.skin), cheeks(0, -80, 15), eyes(0, -91, 9), line('M-8 -78Q0 -70 8 -78', C.brick, 3), shape('M-26 -96Q-14 -130 30 -146Q18 -126 26 -96Z', C.red), ball(30, -145, 6, C.mustard), block(-28, -102, 56, 9, C.leaf, 4.5)),
    pose: rise(152),
  },
  tree: {
    art: piece('all', dowel(0, -8), block(-7, -18, 14, 20, C.brown), shape('M0 -78L46 -14H-46Z', C.green), shape('M0 -112L36 -52H-36Z', '#4f9168'), shape('M0 -136L26 -88H-26Z', C.green), ball(-20, -24, 5, C.red), ball(8, -30, 5, C.mustard), ball(26, -22, 5, C.blue), ball(-12, -62, 5, C.mustard), ball(14, -66, 5, C.red), ball(0, -98, 5, C.blue), shape('M0 -154L5 -142L17 -142L8 -134L11 -122L0 -129L-11 -122L-8 -134L-17 -142L-5 -142Z', C.mustard)),
    pose: (v, put) => put('all', { y: (1 - v) * 158, turn: Math.sin(v * Math.PI * 2) * 5 }),
  },
} as const satisfies Record<string, Figure>;

export type FigureId = keyof typeof FIGURES;
export const poseOf = (id: FigureId): Figure['pose'] => FIGURES[id].pose;

/** Who can be put on a toy of your own. The order is part of the links people share, so add to the end. */
export const CAST = [
  ['', 'Nobody'],
  ['robin', 'A robin'],
  ['snowman', 'A snowman'],
  ['penguin', 'A penguin'],
  ['cat', 'A cat'],
  ['thief', 'A goose with a pie'],
  ['elf', 'An elf'],
  ['father', 'Father Christmas'],
  ['tree', 'A tree'],
  ['biscuit', 'A dog with a sausage'],
  ['dog', 'A dog that howls'],
  ['alto', 'A singer'],
  ['baker', 'A baker'],
  ['derek', 'Little Derek'],
  ['cymbals', 'A cat with cymbals'],
  ['mayor', 'The Mayor'],
] as const satisfies readonly (readonly [FigureId | '', string])[];

const back = (fill: string, d = 'M-300 0V-170Q-300 -308 0 -308Q300 -308 300 -170V0Z'): string => shape(d, fill);
const flakes = (...spots: [number, number][]): string => spots.map(([x, y]) => ball(x, y, 4, C.white)).join('');
const bush = (x: number, r: number): string => ball(x - r * 0.8, 0, r * 0.8, C.green) + ball(x, -r * 0.4, r, C.green) + ball(x + r * 0.9, 0, r * 0.75, C.green) + ball(x - r * 0.3, -r * 0.7, 4, C.red) + ball(x + r * 0.5, -r * 0.4, 4, C.red);
const camel = (x: number, size: number, rug: string): string => `<g transform="translate(${x} 0) scale(${size})">${line('M-22 -30V0M-10 -30V0M14 -30V0M24 -30V0', C.tan, 7)}${shape('M-34 -28Q-34 -52 -14 -50Q-2 -78 12 -50Q34 -52 34 -28Q0 -16 -34 -28Z', C.tan)}${line('M30 -38Q50 -32 50 -70', C.tan, 11)}${oval(57, -73, 14, 8, C.tan, 8)}${shape('M-14 -52Q-2 -78 12 -52L16 -34H-18Z', rug)}${line('M-17 -40H15', C.mustard, 3)}${ball(56, -76, 2.2, C.soot)}</g>`;

/** What stands behind the figures and in front of them, in the middle of the stage. */
export const SCENERY = {
  pudding: {
    back: back('#2f6a5a') + [-200, -100, 100, 200].map((x) => line(`M${x} -240V-20`, '#3a7a68', 8)).join('') + flakes([-150, -250], [150, -250], [-240, -120], [240, -120], [-150, -80], [150, -80]) + oval(0, -104, 84, 20, C.dark) + piece('lid', shape('M-88 0Q-84 -66 0 -68Q84 -66 88 0Q70 22 48 4Q34 30 14 6Q-8 26 -28 5Q-52 28 -88 0Z', C.cream), shape('M-3 -66Q-40 -104 -48 -72Q-30 -58 -3 -66Z', C.green), shape('M3 -66Q40 -104 48 -72Q30 -58 3 -66Z', C.green), ball(0, -72, 8, C.red), ball(-9, -66, 7, C.red), ball(9, -66, 7, C.red)),
    front: shape('M-88 -102Q0 -76 88 -102Q100 -22 34 -14H-34Q-100 -22 -88 -102Z', C.brown) + [[-52, -66], [-22, -46], [16, -62], [50, -50], [-44, -34], [36, -30], [-4, -76]].map(([x, y]) => oval(x!, y!, 6, 4.5, C.dark, 20)).join('') + shine(-60, -72, 6, 18, 10) + oval(0, -12, 118, 13, C.white) + oval(0, -15, 104, 8, '#dce7ea') + line('M-114 -11Q0 8 114 -11', C.blue, 3),
  },
  pond: {
    back: back('#a8cfd0') + ball(180, -236, 30, C.cream) + shape('M-300 -70Q-200 -150 -90 -80Q40 -170 160 -90Q240 -130 300 -80V0H-300Z', '#c3dbe2') + [-236, -196, 240].map((x, i) => shape(`M${x} -${176 + i * 8}L${x + 30} -84H${x - 30}Z`, C.green) + shape(`M${x} -${176 + i * 8}L${x + 13} -138H${x - 13}Z`, C.white)).join('') + oval(0, -12, 250, 22, '#9cc4d2'),
    front: shape('M-34 0L0 -58L34 0Z', C.red) + shape('M-20 0L0 -34L20 0Z', C.brick) + ball(0, -52, 9, C.mustard) + bush(-262, 20) + bush(258, 24),
  },
  roof: {
    back: back('#24405f') + ball(-200, -226, 34, C.cream) + ball(-188, -234, 30, '#24405f') + flakes([-100, -270], [-40, -200], [60, -270], [110, -190], [210, -230], [-250, -140], [250, -150], [20, -240]) + shape('M-300 0V-40L300 -76V0Z', '#1b3049'),
    front: block(-186, -110, 122, 110, C.brick) + [-94, -70, -46, -22].map((y, i) => line(`M-184 ${y}H-66`, '#b9614a', 2) + [0, 1, 2].map((k) => line(`M${-160 + k * 40 + (i % 2) * 18} ${y}V${Math.min(-2, y + 24)}`, '#b9614a', 2)).join('')).join('') + block(-196, -124, 142, 20, '#7a3324', 3) + shape('M-200 -120Q-190 -140 -160 -134Q-126 -146 -96 -134Q-58 -142 -50 -120Q-70 -110 -88 -118Q-110 -106 -130 -117Q-160 -106 -200 -120Z', C.white) +
      block(56, -26, 118, 26, '#4a5d70', 2) + shape('M46 -26Q60 -44 90 -38Q120 -48 146 -38Q180 -42 184 -24Q160 -16 140 -24Q110 -12 90 -23Q66 -14 46 -26Z', C.white),
  },
  bakery: {
    back: back('#f0cf8e') + [-240, -160, -80, 0, 80, 160, 240].map((x) => block(x - 14, -286 + Math.abs(x) * 0.36, 28, 286 - Math.abs(x) * 0.36, '#e9c078')).join('') + block(-86, -214, 172, 10, C.brown, 3) + [-60, -20, 20, 60].map((x, i) => shape(`M${x - 17} -214Q${x} -${240 + (i % 2) * 6} ${x + 17} -214Z`, i % 2 ? C.rust : '#cf8a43')).join('') + block(-46, -300, 92, 34, C.brick, 6) + line('M-30 -283H30', C.cream, 5),
    front: block(24, -44, 236, 44, C.brown, 4) + block(16, -52, 252, 13, '#a0673f', 4) + [44, 178, 222].map((x) => oval(x + 10, -54, 20, 5, C.stone) + shape(`M${x - 8} -56Q${x + 10} -76 ${x + 28} -56Z`, '#d08b3e') + line(`M${x + 6} -66L${x + 14} -62`, C.brown, 2.4)).join('') + block(-270, -30, 70, 30, C.tan, 4) + line('M-262 -20H-208M-262 -10H-208', C.brown, 2),
  },
  church: {
    back: back('#46304c') + shape('M-70 0V-170Q-70 -270 0 -286Q70 -270 70 -170V0Z', C.mustard) + shape('M-60 0V-168Q-60 -258 0 -272Q60 -258 60 -168V0Z', C.blue) + shape('M0 -250L10 -226L36 -226L15 -210L23 -184L0 -200L-23 -184L-15 -210L-36 -226L-10 -226Z', C.cream) + shape('M-60 -120L0 -150L60 -120V-90L0 -120L-60 -90Z', C.red) + line('M0 -272V0M-60 -160H60M-60 -84H60', C.mustard, 5) + [-220, -150, 150, 220].map((x) => shape(`M${x - 22} -40V-150Q${x - 22} -196 ${x} -200Q${x + 22} -196 ${x + 22} -150V-40Z`, '#e39a4a') + line(`M${x} -198V-40M${x - 20} -120H${x + 20}`, '#46304c', 4)).join(''),
    front: [-282, 100].map((x) => block(x - 5, -30, 10, 30, C.cream, 2) + oval(x, -38, 5, 9, C.mustard) + block(x - 13, -4, 26, 6, C.mustard, 2)).join(''),
  },
  parlour: {
    back: back('#c96f57') + Array.from({ length: 9 }, (_, i) => line(`M${-256 + i * 64} ${-(140 + 150 * Math.sqrt(1 - ((i - 4) / 4.4) ** 2))}V0`, '#d6826a', 10)).join('') + block(56, -226, 96, 74, C.mustard, 3) + block(64, -218, 80, 58, '#bcd8da') + shape('M64 -160V-184Q90 -204 112 -180Q130 -194 144 -178V-160Z', C.leaf) + line('M-120 -300V-262', C.dark, 3) + shape('M-150 -240L-138 -262H-102L-90 -240Z', C.cream),
    front: oval(-140, 0, 118, 9, C.teal) + block(46, -36, 200, 8, C.brown, 3) + block(60, -30, 9, 30, C.brown) + block(222, -30, 9, 30, C.brown) + shape('M40 -38H252L242 -14L226 -26L208 -14L190 -26L172 -14L154 -26L136 -14L118 -26L100 -14L82 -26L62 -14Z', C.white) + oval(74, -42, 22, 5, C.blue) + line('M62 -46Q74 -40 88 -47', C.brick, 7) + oval(218, -42, 22, 5, C.blue) + line('M206 -46Q218 -40 232 -47', C.brick, 7),
  },
  bandstand: {
    back: back('#8fb6a9') + shape('M-280 -206Q-140 -304 0 -306Q140 -304 280 -206Z', C.red) + [-187, -93, 0, 93].map((x, i) => (i % 2 ? '' : shape(`M${x} -206L${x * 0.12} -306L${(x + 93) * 0.12} -306L${x + 93} -206Z`, C.cream))).join('') + Array.from({ length: 12 }, (_, i) => ball(-257 + i * 46.7, -206, 23.4, i % 2 ? C.red : C.cream)).join('') + block(-262, -206, 12, 206, C.cream) + block(250, -206, 12, 206, C.cream) +
      `<g transform="translate(-125 0)">${peg(48, 128, C.brown)}${ball(-27, -186, 13, C.brown)}${ball(27, -186, 13, C.brown)}${ball(-27, -186, 7, C.tan)}${ball(27, -186, 7, C.tan)}${ball(0, -158, 36, C.brown)}${oval(0, -146, 17, 13, C.tan)}${ball(0, -153, 6, C.soot)}${eyes(0, -166, 13, 3.6)}${line('M-6 -141Q0 -136 6 -141', C.dark, 2.6)}${block(-34, -127, 68, 11, C.blue, 5)}${block(-18, -212, 36, 22, C.red, 3)}${ball(0, -214, 6, C.mustard)}</g>`,
    front: `<g transform="translate(-125 0)">${block(-50, -58, 100, 58, C.cream, 3)}${shape('M-50 -52L-25 -6L0 -52L25 -6L50 -52V-44L25 0H22L0 -42L-22 0H-25L-50 -44Z', C.mustard)}${block(-52, -62, 104, 11, C.red, 3)}${block(-52, -8, 104, 9, C.red, 3)}${oval(0, -62, 50, 8, C.white)}</g>`,
  },
  desert: {
    back: back('#2c2f5e') + flakes([-230, -170], [-160, -240], [-70, -276], [70, -280], [150, -244], [236, -170], [-110, -190], [100, -200]) + shape('M-300 -60Q-150 -110 0 -70Q150 -120 300 -60V0H-300Z', '#6b4a78'),
    front: shape('M-300 0V-86Q-210 -120 -120 -84Q-40 -58 60 -88Q180 -124 300 -84V0Z', '#d99a4e') + shape('M-300 0V-40Q-160 -74 0 -36Q160 -70 300 -40V0Z', '#e8b467') + `<g transform="translate(0 -40)">${shape('M-46 0V-44H46V0Z', C.brown)}${shape('M-60 -42L0 -78L60 -42Z', C.dark)}${shape('M-20 0V-24Q0 -44 20 -24V0Z', C.mustard)}</g>` + camel(-226, 0.9, C.red) + camel(-120, 0.72, C.teal) + camel(214, 1, C.plum),
  },
  runway: {
    back: back('#7fb0c9') + ball(-196, -226, 28, C.cream) + shape('M-300 -96Q-190 -190 -60 -110Q60 -200 190 -110Q250 -140 300 -100V0H-300Z', '#e6f1f3') + shape('M-300 0V-60Q0 -100 300 -60V0Z', C.white),
    front: Array.from({ length: 10 }, (_, i) => block(-292 + i * 62, -9, 28, 9, i % 2 ? C.white : C.red, 2)).join(''),
  },
  townhall: {
    back: shape('M-300 0V-96H-116V-230L0 -312L116 -230V-96H300V0Z', '#d9b48a') + shape('M-134 -226L0 -322L134 -226Z', C.teal) + shape('M-300 -92V-108H-116V-92ZM116 -92V-108H300V-92Z', C.teal) + ball(-10, -196, 40, C.cream) + line('M-10 -196V-222M-10 -196L8 -188', C.soot, 5) + [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} -10 -196)">${block(-12, -234, 4, 9, C.soot)}</g>`).join('') + ball(-10, -196, 5, C.red) + [-268, 262].map((x) => block(x - 15, -72, 30, 42, '#f1d08a', 3) + line(`M${x} -72V-30M${x - 15} -52H${x + 15}`, C.brown, 3)).join('') + line('M84 -134V-116', C.dark, 5) + shape('M62 -70Q66 -92 70 -104Q84 -124 98 -104Q102 -92 106 -70Z', C.mustard) + ball(84, -66, 6, C.brown),
    front: piece('doorL', block(0, -126, 50, 126, C.green, 3), block(8, -112, 34, 42, '#56967a', 2), block(8, -58, 34, 46, '#56967a', 2), ball(41, -62, 4, C.mustard)) + piece('doorR', block(-50, -126, 50, 126, C.green, 3), block(-42, -112, 34, 42, '#56967a', 2), block(-42, -58, 34, 46, '#56967a', 2), ball(-41, -62, 4, C.mustard)),
  },
  own: {
    back: back('#e8a48f') + shape('M-262 0V-160Q-262 -272 0 -272Q262 -272 262 -160V0Z', '#f3cfae') + Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); return ball(-281 * Math.cos(a), -150 - 140 * Math.sin(a), 6, i % 2 ? C.red : C.mustard); }).join('') + shape('M0 -262L7 -242L28 -242L11 -229L17 -208L0 -221L-17 -208L-11 -229L-28 -242L-7 -242Z', C.mustard),
    front: '',
  },
} as const satisfies Record<string, { back: string; front: string }>;

export type SceneryId = keyof typeof SCENERY;

/** Bits of scenery that a figure moves as well as itself. */
export function poseScenery(scenery: SceneryId, heights: readonly number[], put: (piece: string, place: Place) => void): void {
  if (scenery === 'pudding') {
    const v = heights[0]! / TOP;
    put('lid', { x: v * 46, y: -100 - v * 74, turn: v * 40 });
  } else if (scenery === 'townhall') {
    const wide = Math.max(0.16, 1 - (heights[0]! / TOP) * 0.84);
    put('doorL', { x: -60, wide });
    put('doorR', { x: 40, wide });
  }
}

/** The same thing before it has been painted: bare wood, as light or as dark as the paint. What stands behind is paler. */
export function bare(paint: string, behind = false): string {
  const digits = paint.slice(1);
  if (digits.length !== 6) return paint;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16) / 255) as [number, number, number];
  const dark = Math.sqrt(0.3 * r * r + 0.59 * g * g + 0.11 * b * b);
  const light = behind ? 0.42 + dark * 0.58 : dark;
  const mix = (dark: number, pale: number) => Math.round(between(dark, pale, light));
  return `rgb(${mix(128, 246)} ${mix(84, 220)} ${mix(44, 172)})`;
}
