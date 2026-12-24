import { TAU } from './geometry';

export type Pen = CanvasRenderingContext2D;

/** The poster's inks. */
export const INK = {
  navy: '#1d2b4f',
  cream: '#fff4df',
  red: '#e2432f',
  brick: '#a82a2b',
  gold: '#f4b633',
  amber: '#c9801f',
  mint: '#4aa886',
  pine: '#1f5f55',
  teal: '#2b7f86',
  sky: '#8fc7dc',
  pink: '#f39aa5',
  plum: '#7b3f6b',
  bark: '#7a4a32',
  skin: '#f2c19b',
  brown: '#a8693f',
  white: '#ffffff',
  shade: '#c9cfe2',
} as const;

/*
 * Everybody is drawn standing at (0, 0) with their heads up at minus y, in the
 * units of the course, facing right.
 */

function blob(pen: Pen, colour: string, x: number, y: number, rx: number, ry = rx, turn = 0, from = 0, to = TAU): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, turn, from, to);
  pen.fill();
}

function cut(pen: Pen, colour: string, ...points: number[]): void {
  pen.fillStyle = colour;
  pen.beginPath();
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!);
  pen.fill();
}

function shape(pen: Pen, colour: string, path: string): void {
  let made = shapes.get(path);
  if (!made) shapes.set(path, (made = new Path2D(path)));
  pen.fillStyle = colour;
  pen.fill(made);
}
const shapes = new Map<string, Path2D>();

function line(pen: Pen, colour: string, width: number, ...points: number[]): void {
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!);
  pen.stroke();
}

function eye(pen: Pen, x: number, y: number, size = 0.32): void {
  blob(pen, INK.navy, x, y, size);
}

export function pine(pen: Pen, size: number, kind: number): void {
  pen.save();
  pen.scale(size, size);
  cut(pen, INK.bark, -0.8, 0, -0.6, -3, 0.6, -3, 0.8, 0);
  const [light, dark] = kind % 3 === 0 ? ['#3f8f7c', '#226257'] : kind % 3 === 1 ? ['#5aa98c', '#2f7568'] : ['#2f7d86', '#1c5560'];
  for (const [y, wide, tall] of [[-2, 5, 6], [-5.6, 4, 5.4], [-9, 3, 5]] as const) {
    cut(pen, light, -wide, y, 0, y - tall, wide, y, wide * 0.4, y + 0.7, 0, y, -wide * 0.4, y + 0.7);
    cut(pen, dark, 0.4, y - tall + 0.7, wide, y, wide * 0.4, y + 0.7, 0, y);
    cut(pen, INK.white, -wide * 0.55, y - tall * 0.42, 0, y - tall, wide * 0.35, y - tall * 0.62, 0.3, y - tall * 0.5, -0.4, y - tall * 0.34);
  }
  pen.restore();
}

/** One of the gallery. `cheer` is from 0 to 1. */
export function watcher(pen: Pen, kind: number, cheer: number): void {
  const coat = [INK.red, INK.teal, INK.gold, INK.plum, INK.pine, INK.pink][kind % 6]!;
  const hat = [INK.gold, INK.red, INK.navy, INK.mint, INK.cream][kind % 5]!;
  const skin = [INK.skin, '#c98d63', '#8a5a3c'][(kind >> 2) % 3]!;
  if (cheer > 0.05) {
    line(pen, coat, 1, -1.4, -4.2, -2.6, -5 - cheer * 2.6);
    line(pen, coat, 1, 1.4, -4.2, 2.6, -5 - cheer * 2.6);
  }
  shape(pen, coat, 'M-2 0C-2.300 -3-1.900 -5 0 -5S2.300 -3 2 0z');
  blob(pen, skin, 0, -6, 1.45);
  blob(pen, hat, 0, -6.5, 1.55, 1.5, 0, Math.PI, TAU);
  blob(pen, INK.white, 0, -8.2, 0.6);
  line(pen, hat, 0.8, -1.2, -4.6, 1.2, -4.6);
  eye(pen, -0.5, -5.8, 0.2);
  eye(pen, 0.5, -5.8, 0.2);
}

/** The commentator. `look` is which way, from -1 to 1, and `flap` from 0 to 1. */
export function partridge(pen: Pen, look: number, flap: number, talk = 0): void {
  pen.save();
  if (look < 0) pen.scale(-1, 1);
  cut(pen, INK.brick, -2.6, -2.4, -5, -1.5, -2, -0.8);
  line(pen, INK.red, 0.4, -0.3, -0.4, -0.3, 0.5);
  line(pen, INK.red, 0.4, 0.7, -0.4, 0.7, 0.5);
  blob(pen, INK.brown, 0, -2.4, 3, 2.5);
  blob(pen, '#d9b48a', 0.9, -2, 2.1, 1.9);
  for (const x of [-0.4, 0.8, 2]) line(pen, INK.brick, 0.45, x, -2.6 + Math.abs(x - 0.8) * 0.2, x + 0.3, -1.3);
  pen.save();
  pen.translate(-0.7, -3.2);
  pen.rotate(flap * 1.9);
  blob(pen, INK.bark, -0.9, 0.7, 1.9, 1.1, 0.35);
  pen.restore();
  blob(pen, '#b9774a', 1.7, -5, 1.6);
  blob(pen, INK.cream, 2, -4.7, 1.1);
  cut(pen, INK.red, 3, -5.2 - talk * 0.3, 4.4, -4.7 - talk * 0.5, 3, -4.6);
  cut(pen, INK.brick, 3, -4.7, 4, -4.4 + talk * 0.5, 2.9, -4.2);
  eye(pen, 2.2, -5.2, 0.34);
  // A commentator's headset.
  pen.strokeStyle = INK.navy;
  pen.lineWidth = 0.4;
  pen.beginPath();
  pen.arc(1.6, -5.1, 1.75, Math.PI * 1.05, Math.PI * 1.85);
  pen.stroke();
  blob(pen, INK.navy, 0.8, -4.9, 0.6, 0.75);
  line(pen, INK.navy, 0.28, 0.9, -4.4, 2.2, -3.5, 3.1, -3.7);
  pen.restore();
}

export function pearTree(pen: Pen, sway: number, pears: number): void {
  cut(pen, INK.bark, -1.7, 0, -1, -9, 1, -9, 1.7, 0);
  cut(pen, '#5b3424', 0.2, -9, 1, -9, 1.7, 0, 0.6, 0);
  pen.save();
  pen.translate(0, -8);
  pen.rotate(sway * 0.12);
  for (const [x, y, size] of [[-5, -3, 4.4], [5, -3, 4.4], [0, -4, 5.4], [-3, -8, 4.4], [3.4, -8, 4.2], [0, -11, 4]] as const) blob(pen, '#24695c', x + 0.6, y + 0.8, size);
  for (const [x, y, size] of [[-5, -3.6, 3.8], [4.4, -3.6, 3.8], [-0.4, -4.8, 4.8], [-3.2, -8.6, 3.8], [2.8, -8.6, 3.6], [-0.4, -11.6, 3.4]] as const) blob(pen, '#3f9a78', x, y, size);
  for (const [x, y] of [[-6, -5.4], [-4.2, -10.6], [-1.6, -13.6], [2, -10.4]] as const) blob(pen, INK.white, x, y, 1.9, 0.8, -0.4);
  ([[-5.4, -1.6], [4.6, -1.4], [-0.6, -3], [-3, -6.4], [3.4, -6.8]] as const).slice(0, pears).forEach(([x, y]) => {
    pen.save();
    pen.translate(x, y);
    pen.rotate(sway * 0.3);
    pear(pen);
    pen.restore();
  });
  pen.restore();
}

export function pear(pen: Pen): void {
  shape(pen, INK.gold, 'M0 -1.500C.7 -1.500 .6 -.5 1.100 .1C1.900 1.300 1 2.100 0 2.100S-1.900 1.300 -1.100 .1C-.6 -.5 -.7 -1.500 0 -1.500z');
  shape(pen, INK.amber, 'M.5 -1.200C.8 -.5 .8 -.2 1.100 .1C1.900 1.300 1 2.100 0 2.100C1.400 1.400 .6 0 .5 -1.200z');
  line(pen, INK.bark, 0.35, 0, -1.4, 0.3, -2.2);
}

/** A turtle with a dove on her back. `hide` goes from 0 to 1. */
export function turtle(pen: Pen, way: number, walk: number, hide: number): void {
  pen.save();
  if (way < 0) pen.scale(-1, 1);
  const out = 1 - hide;
  const step = Math.sin(walk) * 0.8 * out;
  for (const [x, swing] of [[-3, step], [2.7, -step]] as const) blob(pen, '#8bbf6a', x * (0.7 + out * 0.3) + swing, -0.6, 1.3, 1);
  if (out > 0.05) {
    pen.save();
    pen.translate(3.2 + out * 1.9, -2.6 - out * 0.7);
    blob(pen, '#8bbf6a', 0, 0, 1.8, 1.5);
    eye(pen, 0.7, -0.4);
    line(pen, INK.navy, 0.25, 0.9, 0.6, 1.5, 0.35);
    pen.restore();
  }
  shape(pen, INK.amber, 'M-4.800 -1C-4.800 -5.800-2.500 -7 0 -7S4.800 -5.800 4.800 -1z');
  shape(pen, INK.gold, 'M-4 -1.500C-4 -5.300-2 -6.300-.3 -6.300S3.200 -5.300 3.200 -1.500z');
  for (const x of [-2.5, 0, 2.4]) blob(pen, INK.amber, x - 0.2, -3.6 + Math.abs(x) * 0.25, 0.9, 0.8);
  shape(pen, '#e8d3a0', 'M-5 -1.300H5V-.4Q0 .5-5 -.4z');
  pen.translate(-0.4, -6.6 - hide * 0.8);
  dove(pen, hide);
  pen.restore();
}

function dove(pen: Pen, flap: number): void {
  cut(pen, INK.shade, -1.6, -1.2, -4.2, -2, -3.6, -0.6, -1, -0.2);
  blob(pen, INK.white, 0, -1.4, 2.2, 1.5, -0.2);
  blob(pen, INK.white, 1.8, -3, 1.1);
  cut(pen, INK.gold, 2.7, -3.3, 3.8, -2.8, 2.7, -2.6);
  eye(pen, 2, -3.2, 0.24);
  pen.save();
  pen.translate(-0.2, -1.8);
  pen.rotate(flap * 1.4);
  blob(pen, INK.shade, -0.7, 0.3, 1.5, 0.8, 0.3);
  pen.restore();
}

/** A hen in a beret. `wind` is how far back she has swung her leg. */
export function hen(pen: Pen, way: number, wind: number, hop: number, time: number): void {
  pen.save();
  if (way < 0) pen.scale(-1, 1);
  const kick = hop > 0 ? 1.1 : -wind * 0.9;
  line(pen, INK.gold, 0.55, -0.6, -2, -0.7, 0, 0.1, 0);
  pen.save();
  pen.translate(0.6, -2);
  pen.rotate(-kick);
  line(pen, INK.gold, 0.55, 0, 0, 0.1, 2, 0.9, 2);
  pen.restore();
  pen.translate(0, -hop * 1.5);
  pen.rotate(-wind * 0.25 + hop * 0.2);
  shape(pen, INK.brick, 'M-2 -5C-4 -8.500-5.500 -7.500-5 -6C-6.500 -6.300-6.300 -4.500-5 -4.200C-5.800 -3.500-4 -2.500-2.500 -3z');
  shape(pen, INK.cream, 'M-4 -5C-3 -1 2.500 -.8 3.200 -4C3.500 -5.500 3.500 -7 3.300 -9C1.500 -9.500 1 -8 .8 -6.500C-.5 -5-2.500 -4.600-4 -5z');
  blob(pen, '#e3cfae', -0.7, -3.7, 1.9, 1.2, 0.2);
  blob(pen, INK.cream, 2.3, -8.7, 1.5);
  const nod = Math.sin(time * 3) > 0.7 ? 0.3 : 0;
  cut(pen, INK.gold, 3.6, -9.2 + nod, 5, -8.4 + nod, 3.6, -8);
  blob(pen, INK.red, 3.5, -7.3 + nod, 0.6, 0.95);
  eye(pen, 2.7, -9);
  // The beret and scarf, so that you know where she is from.
  pen.save();
  pen.translate(1.9, -10);
  pen.rotate(-0.2);
  blob(pen, INK.navy, 0, 0, 2.3, 0.95);
  line(pen, INK.navy, 0.4, 0, -0.7, 0.2, -1.4);
  pen.restore();
  line(pen, INK.red, 0.8, 0.9, -6.7, 3.2, -6.6);
  pen.restore();
}

/** A calling bird, on the telephone. */
export function caller(pen: Pen, way: number, call: number, colour: number): void {
  const body = [INK.navy, INK.teal, INK.plum, INK.brick][colour % 4]!;
  cut(pen, INK.bark, -0.6, 1, -0.45, -11, 0.45, -11, 0.6, 1);
  line(pen, INK.bark, 0.7, -2.6, -10.8, 2.6, -10.8);
  pen.save();
  pen.translate(0, -11);
  if (way < 0) pen.scale(-1, 1);
  pen.scale(1 + call * 0.12, 1 + call * 0.12);
  cut(pen, body, -1.5, -1.8, -4.6, -0.4, -4.2, 0.6, -1, -0.4);
  blob(pen, body, 0, -2, 2.4, 2, -0.3);
  blob(pen, INK.gold, 0.9, -1.6, 1.4, 1.3);
  blob(pen, body, 1.4, -4.4, 1.6);
  cut(pen, INK.gold, 2.7, -5 - call * 0.5, 4.5, -4.7 - call * 1.1, 2.8, -4.2);
  cut(pen, INK.amber, 2.7, -4.3, 4.2, -4 + call * 0.9, 2.5, -3.6);
  blob(pen, INK.white, 1.9, -4.9, 0.55);
  eye(pen, 2, -4.9, 0.28);
  // The receiver.
  line(pen, INK.red, 0.8, -0.3, -5.6, 0, -3.6, 1.2, -2.6);
  blob(pen, INK.red, -0.1, -5.7, 0.8);
  blob(pen, INK.red, 1.5, -2.5, 0.8);
  pen.restore();
}

export function goose(pen: Pen, way: number, lay: number): void {
  shape(pen, INK.amber, 'M-5 -2.400Q0 -1.200 5 -2.400Q4.600 .6 0 .8T-5 -2.400z');
  for (let i = -4; i <= 4; i += 1.6) line(pen, INK.gold, 0.4, i - 0.8, -1.6, i + 0.9, 0);
  pen.save();
  if (way < 0) pen.scale(-1, 1);
  pen.translate(0, -lay * 1.2);
  shape(pen, INK.white, 'M-5.500 -5C-4 -1.500 3.500 -1 4 -4.500C4.300 -7 3 -8 3.200 -11C3.300 -13 1 -13.500 .8 -11C.6 -8.500 1.500 -7.500 0 -6.800C-2 -6-4 -7-5.500 -5z');
  blob(pen, INK.shade, -0.9, -4.1, 2.8, 1.5, 0.15);
  blob(pen, INK.white, 2.2, -12, 1.5);
  cut(pen, INK.gold, 3.3, -12.7 - lay * 0.4, 5.7, -11.8 - lay * 0.7, 3.4, -11.2);
  if (lay > 0.2) cut(pen, INK.amber, 3.3, -11.5, 5, -10.8 + lay * 0.5, 3, -10.8);
  eye(pen, 2.6, -12.4);
  line(pen, INK.red, 0.8, 1.1, -9.4, 3.2, -9.2);
  pen.restore();
}

export function egg(pen: Pen, rolled: number, kind: number): void {
  pen.translate(0, -2);
  pen.save();
  pen.rotate(rolled);
  const colour = [INK.pink, INK.sky, INK.gold][kind % 3]!;
  blob(pen, INK.cream, 0, 0, 2.5, 2);
  line(pen, colour, 0.6, -1.9, -0.9, -1.2, 0.2, -0.4, -0.9, 0.5, 0.2, 1.3, -0.9, 2, 0);
  blob(pen, colour, -0.8, 1.1, 0.35);
  blob(pen, colour, 0.9, 1.1, 0.35);
  pen.restore();
  blob(pen, 'rgb(255 255 255 / 80%)', -0.8, -0.9, 0.6, 0.4, -0.5);
}

export function swan(pen: Pen, way: number, time: number, crown: boolean): void {
  pen.save();
  if (way < 0) pen.scale(-1, 1);
  pen.translate(0, Math.sin(time * 2) * 0.25);
  shape(pen, INK.shade, 'M-6.200 -3.600C-5 1 4 1.200 5 -1.800L4 -3z');
  shape(pen, INK.white, 'M-6.800 -5C-5.500 -.5 3.600 .2 4.800 -2.600C5.600 -5 3.200 -6.500 3.900 -9C4.300 -10.300 5.800 -10 6 -9.200C7 -9.600 6.900 -12.600 4.700 -12.300C2 -12 1.600 -9 2.400 -6.400C2.800 -5 1.500 -4-.5 -4.400C-3 -6.600-5.500 -6.300-6.800 -5z');
  shape(pen, INK.shade, 'M-5.600 -4.600C-3 -5.400-1 -4 1.200 -2.600C-1.500 -1.200-4.600 -2-5.600 -4.600z');
  cut(pen, INK.gold, 5.8, -11.2, 8, -9.6, 5.6, -9.6);
  eye(pen, 5.1, -11, 0.3);
  if (crown) cut(pen, INK.gold, 3.4, -12, 3.2, -14, 4.1, -13, 4.8, -14.3, 5.3, -13, 6.2, -13.6, 5.8, -11.9);
  pen.restore();
}

/** A cow who has not been on ice before. */
export function cow(pen: Pen, spin: number, sliding: number, time: number): void {
  pen.save();
  // Seen from the side, turning on the spot makes her narrower and then turns her round.
  const turn = Math.cos(spin);
  pen.scale(Math.sign(turn || 1) * Math.max(0.55, Math.abs(turn)), 1);
  const splay = 0.8 + sliding * 1.6;
  const wobble = Math.sin(time * 14) * sliding * 0.5;
  for (const [x, out] of [[-3.4, -splay], [-2, splay * 0.6], [2, -splay * 0.6], [3.4, splay]] as const) {
    line(pen, '#a5602f', 1.3, x, -4, x + out + wobble, -0.6);
    line(pen, INK.navy, 1.3, x + out * 0.95 + wobble, -0.8, x + out + wobble, -0.4);
  }
  line(pen, '#a5602f', 0.6, -5, -8, -6.4, -7 - sliding * 3, -6.8, -4.6 - sliding * 5);
  blob(pen, INK.navy, -6.8, -4.4 - sliding * 5, 0.8, 1.1);
  shape(pen, '#bf7a45', 'M-5.200 -7C-5.200 -10 -3 -10 0 -9.700S5.200 -10 5.200 -7S4 -3.300 0 -3.300S-5.200 -4 -5.200 -7z');
  shape(pen, INK.cream, 'M-4.700 -8.800C-3 -10-1.500 -9.900-1 -9.200C-.5 -7.500-3.500 -6-4.800 -7.200zM.5 -5.500C2 -7 3.500 -6 3 -4.500C2 -3.400 .4 -3.700 .5 -5.500z');
  blob(pen, INK.pink, -2.4, -3.3, 1.3, 0.9);
  pen.translate(5.4, -10);
  pen.rotate(sliding * -0.25);
  blob(pen, '#8a4a26', -2, -1.2, 1.3, 0.6, 0.5);
  blob(pen, '#8a4a26', 2, -1.2, 1.3, 0.6, -0.5);
  line(pen, INK.amber, 0.6, -0.9, -1.8, -1.3, -2.9);
  line(pen, INK.amber, 0.6, 0.9, -1.8, 1.3, -2.9);
  blob(pen, '#bf7a45', 0, 0, 1.8, 2.2);
  blob(pen, INK.cream, 0.1, -0.3, 0.6, 1.8);
  blob(pen, INK.pink, 0.1, 1.5, 1.8, 1.1);
  eye(pen, -0.7, -0.5, 0.3 + sliding * 0.15);
  eye(pen, 0.8, -0.5, 0.3 + sliding * 0.15);
  eye(pen, -0.4, 1.5, 0.2);
  eye(pen, 0.6, 1.5, 0.2);
  line(pen, INK.red, 0.7, -1.7, 2.7, 0, 3.2, 1.6, 2.6);
  blob(pen, INK.gold, 0, 3.8, 0.8);
  pen.restore();
}

export function maid(pen: Pen, kind: number, cheer: number): void {
  const dress = [INK.teal, INK.red, INK.plum, INK.pine][kind % 4]!;
  if (cheer > 0.05) {
    line(pen, INK.cream, 1, -1.5, -6, -3.4, -8 - cheer * 2);
    line(pen, INK.cream, 1, 1.5, -6, 3.4, -8 - cheer * 2);
  } else {
    line(pen, INK.cream, 1, -1.6, -6, -2.6, -3.4);
    line(pen, INK.cream, 1, 1.6, -6, 2.6, -3.4);
  }
  shape(pen, dress, 'M-3.300 0Q-2.600 -4-1.500 -7H1.500Q2.600 -4 3.300 0z');
  shape(pen, INK.white, 'M-1.700 -.5Q-1.500 -3.500-1 -5.500H1Q1.500 -3.500 1.700 -.5z');
  blob(pen, [INK.skin, '#8a5a3c', '#c98d63'][kind % 3]!, 0, -8.4, 1.7);
  shape(pen, INK.white, 'M-2.200 -8.300C-3 -11.500 3 -11.500 2.200 -8.300Q0 -10-2.200 -8.300z');
  eye(pen, -0.6, -8.1, 0.24);
  eye(pen, 0.6, -8.1, 0.24);
  pen.save();
  pen.translate(3.9, 0);
  cut(pen, INK.shade, -1.3, -2.6, 1.3, -2.6, 1, 0.2, -1, 0.2);
  blob(pen, INK.white, 0, -2.6, 1.3, 0.5);
  pen.restore();
}

/** `turn` is how far round she has twirled. */
export function lady(pen: Pen, turn: number, kind: number): void {
  const dress = ['#e2432f', '#f4b633', '#7b3f6b', '#2b7f86', '#f39aa5', '#fff4df'][kind % 6]!;
  const trim = ['#ffd7b0', '#fff4df', '#f39aa5', '#bfe6d8', '#fff4df', '#e2432f'][kind % 6]!;
  const sway = Math.sin(turn);
  const face = Math.cos(turn);
  shape(pen, dress, 'M-5.400 -.6C-4 -4-1.600 -5.500-1.300 -8H1.300C1.600 -5.500 4 -4 5.400 -.6Q0 2.200-5.400 -.6z');
  pen.save();
  pen.beginPath();
  pen.ellipse(0, -0.6, 5.3, 1.7, 0, 0, Math.PI);
  pen.strokeStyle = trim;
  pen.lineWidth = 0.8;
  pen.stroke();
  // Pleats that travel round the skirt as she turns.
  for (let i = 0; i < 5; i++) {
    const round = (((turn / TAU + i / 5) % 1) + 1) % 1;
    if (round < 0.5) line(pen, trim, 0.4, Math.cos(round * TAU) * 1, -5.8, Math.cos(round * TAU) * 4.4, -0.6 + Math.sin(round * TAU) * 1.3);
  }
  pen.restore();
  const skin = [INK.skin, '#c98d63', '#8a5a3c'][kind % 3]!;
  line(pen, skin, 0.8, -1.1, -8.4, -3 - sway * 0.4, -10.5 - face * 0.6, -1.4, -13.2);
  line(pen, skin, 0.8, 1.1, -8.4, 3 - sway * 0.4, -10.5 + face * 0.6, 1.4, -13.2);
  shape(pen, dress, 'M-1.400 -6.800L-1.300 -9.200H1.300L1.400 -6.800z');
  blob(pen, skin, 0, -10.8, 1.5);
  const hair = ['#5b3424', '#f4b633', '#1d2b4f', '#a82a2b'][kind % 4]!;
  if (face > 0) {
    blob(pen, hair, 0, -11.3, 1.6, 1.3, 0, Math.PI, TAU);
    eye(pen, -0.5 + sway * 0.7, -10.7, 0.2);
    eye(pen, 0.5 + sway * 0.7, -10.7, 0.2);
  } else {
    blob(pen, hair, 0, -10.9, 1.6);
  }
  blob(pen, hair, -sway * 0.8, -12.8, 0.9);
}

/** `up` is how high he is, from 0 to 1, and `ready` how low he has crouched. */
export function lord(pen: Pen, up: number, ready: number, kind: number): void {
  const coat = [INK.red, INK.navy, INK.plum, INK.pine, INK.amber][kind % 5]!;
  const split = up * 4.6;
  const crouch = ready * 1.4;
  line(pen, INK.cream, 1.2, -0.7, -4 + crouch, -1.6 - split, -1.2 - up * 1.4);
  line(pen, INK.cream, 1.2, 0.7, -4 + crouch, 1.6 + split, -1.2 - up * 1.4);
  line(pen, INK.navy, 1.3, -1.6 - split, -1 - up * 1.4, -2.6 - split, -0.7 - up * 2);
  line(pen, INK.navy, 1.3, 1.6 + split, -1 - up * 1.4, 2.6 + split, -0.7 - up * 2);
  pen.translate(0, crouch);
  line(pen, coat, 1.3, -1.4, -8, -3.4 - up * 1.6, -6.5 - up * 4);
  line(pen, coat, 1.3, 1.4, -8, 3.4 + up * 1.6, -6.5 - up * 4);
  shape(pen, coat, 'M-2.300 -3C-2.600 -7-2 -9 0 -9S2.600 -7 2.300 -3z');
  line(pen, INK.gold, 0.6, 0, -8.4, 0, -3.8);
  blob(pen, INK.white, 0, -9, 1.7, 0.7);
  blob(pen, [INK.skin, '#8a5a3c', '#c98d63'][kind % 3]!, 0, -10.8, 1.7);
  eye(pen, -0.6, -10.8, 0.24);
  eye(pen, 0.6, -10.8, 0.24);
  line(pen, INK.bark, 0.6, -0.9, -10, 0, -10.2, 0.9, -10);
  pen.translate(0, -up * 0.9);
  cut(pen, INK.navy, -1.5, -11.9, -1.7, -14.6, 1.7, -14.6, 1.5, -11.9);
  line(pen, INK.navy, 0.7, -2.5, -11.9, 2.5, -11.9);
  line(pen, coat, 0.7, -1.4, -12.6, 1.4, -12.6);
}

export function piper(pen: Pen, colour: string, puff: number): void {
  line(pen, INK.cream, 1, -0.9, -2.4, -0.9, -0.2);
  line(pen, INK.cream, 1, 0.9, -2.4, 0.9, -0.2);
  shape(pen, colour, 'M-2.500 -2Q-2 -4-1.500 -5H1.500Q2 -4 2.500 -2z');
  for (const x of [-1.2, 0, 1.2]) line(pen, INK.cream, 0.22, x * 0.8, -4.8, x * 1.3, -2.2);
  shape(pen, INK.navy, 'M-1.800 -4.600V-7.500Q0 -8.700 1.800 -7.500V-4.600z');
  line(pen, INK.bark, 0.4, 1.6, -7.4, 3, -12.6);
  line(pen, INK.bark, 0.4, 2.2, -7.2, 4.4, -11.6);
  blob(pen, colour, 1.9, -6.4, 1.6 + puff * 0.7, 1.3 + puff * 0.5, -0.3);
  blob(pen, INK.skin, 0, -9.2, 1.55 + puff * 0.15);
  blob(pen, INK.pink, -0.9, -8.8, 0.4 + puff * 0.3);
  blob(pen, INK.pink, 0.9, -8.8, 0.4 + puff * 0.3);
  eye(pen, -0.5, -9.4, 0.22);
  eye(pen, 0.5, -9.4, 0.22);
  shape(pen, colour, 'M-1.900 -10Q-1.500 -12 .4 -11.700Q2.200 -11.300 1.800 -10z');
  blob(pen, INK.red, 0.2, -11.9, 0.55);
}

/** A drum on its side of the pinball table, and the drummer behind it. */
export function drum(pen: Pen, hit: number, time: number, kind: number): void {
  const lift = Math.abs(Math.sin(time * 9 + kind)) * 0.4;
  pen.save();
  pen.translate(0, -6.4 - hit * 1.5);
  blob(pen, [INK.skin, '#c98d63', '#8a5a3c'][kind % 3]!, 0, -4, 1.8);
  eye(pen, -0.6, -3.8, 0.24);
  eye(pen, 0.6, -3.8, 0.24);
  cut(pen, INK.navy, -1.8, -4.8, -1.6, -8.6, 1.6, -8.6, 1.8, -4.8);
  line(pen, INK.gold, 0.5, -1.7, -5.2, 1.7, -5.2);
  blob(pen, INK.red, 0, -9, 0.6, 1);
  pen.restore();
  shape(pen, INK.brick, 'M-5.800 -5V-.6C-5.800 3 5.800 3 5.800 -.6V-5z');
  shape(pen, INK.red, 'M-5.800 -5V-.6C-5.800 1.600-2 2.300 1 2.100V-5z');
  line(pen, INK.cream, 0.45, -5.5, -3.6, -3.8, 1, -2, -2.4, 0, 1.9, 2, -2.4, 3.8, 1, 5.5, -3.6);
  blob(pen, INK.gold, 0, -5, 6, 3.4);
  blob(pen, hit > 0.05 ? INK.white : INK.cream, 0, -5.1 + hit * 0.3, 5.2, 2.8);
  if (hit > 0.05) {
    pen.strokeStyle = INK.gold;
    pen.lineWidth = 0.4;
    pen.beginPath();
    pen.ellipse(0, -5, 4.6 * (1 - hit), 2.4 * (1 - hit), 0, 0, TAU);
    pen.stroke();
  }
  const beat = hit > 0.5 ? 1.6 : lift;
  line(pen, INK.bark, 0.55, -4.4, -10.4 + beat, -1.4, -6.4 + beat * 0.6);
  line(pen, INK.bark, 0.55, 4.4, -10.4 + (0.4 - beat), 1.4, -6.4 - beat * 0.6);
}

/** A mug the size of a paddling pool. */
export function mugBack(pen: Pen, size: number): void {
  pen.strokeStyle = INK.red;
  pen.lineWidth = 1.8;
  pen.beginPath();
  pen.ellipse(size + 1, 1.2, 3.6, 2.8, 0, -1.4, 1.6);
  pen.stroke();
  blob(pen, INK.red, 0, 0.6, size + 1.4, size * 0.98 + 1.2);
  blob(pen, INK.cream, 0, 0, size + 0.7, size * 0.98 + 0.5);
  blob(pen, '#6d3b25', 0, 0.3, size, size * 0.92);
  blob(pen, '#8a4f31', -0.8, -0.6, size * 0.78, size * 0.66);
  for (const [x, y, turn] of [[-3.6, 2.6, 0.4], [3.4, -2.8, -0.3], [3.8, 2.4, 0.9]] as const) {
    pen.save();
    pen.translate((x * size) / 7, (y * size) / 7);
    pen.rotate(turn);
    pen.fillStyle = INK.pink;
    pen.fillRect(-1, -0.7, 2.2, 2);
    pen.fillStyle = INK.white;
    pen.fillRect(-1, -1, 2.2, 1.7);
    pen.restore();
  }
}
