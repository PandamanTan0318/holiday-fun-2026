/** Everything's made of plasticine. Somebody's had their thumbs in it. */
import { DEEP, FOODS, RIM, SHAPE } from './bowl';
import type { Look } from './singers';

export type Pen = CanvasRenderingContext2D;
const hash = (a: number, b = 0): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const TAU = Math.PI * 2;

/** A lump that's nearly round. `seed` is what makes it not quite. */
export function blob(x: number, y: number, wide: number, high: number, seed: number, rough = 0.025): Path2D {
  const path = new Path2D();
  const spots = Array.from({ length: 14 }, (_, i) => {
    const turn = (i / 14) * TAU;
    const out = 1 + (hash(i, seed) - 0.5) * rough * 2;
    return [x + Math.cos(turn) * wide * out, y + Math.sin(turn) * high * out] as const;
  });
  smooth(path, spots);
  return path;
}
/** A closed shape through the middle of each side. */
function smooth(path: Path2D, spots: readonly (readonly [number, number])[]): void {
  const middle = (i: number) => {
    const [a, b] = [spots[i % spots.length]!, spots[(i + 1) % spots.length]!];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
  };
  path.moveTo(...middle(0));
  for (let i = 1; i <= spots.length; i++) path.quadraticCurveTo(...spots[i % spots.length]!, ...middle(i));
  path.closePath();
}
export function slab(spots: readonly (readonly [number, number])[], seed: number, rough = 0.02, size = 1): Path2D {
  const path = new Path2D();
  // Corners are rounded off by going round them in three goes.
  const round = spots.flatMap(([x, y], i) => {
    const [before, after] = [spots[(i + spots.length - 1) % spots.length]!, spots[(i + 1) % spots.length]!];
    const near = ([ox, oy]: readonly [number, number]) => {
      const much = Math.min(0.5, (0.16 * size) / Math.max(0.01, Math.hypot(ox - x, oy - y)));
      return [x + (ox - x) * much, y + (oy - y) * much] as const;
    };
    return [near(before), [x, y] as const, near(after)];
  });
  smooth(path, round.map(([x, y], i) => [x + (hash(i, seed) - 0.5) * rough * size, y + (hash(i, seed + 9) - 0.5) * rough * size] as const));
  return path;
}
/** Fills it in: light from the top left, thumbprints, and a soft shine. `x`, `y` and `size` are roughly where it is. */
export function clay(pen: Pen, path: Path2D, colour: string, x: number, y: number, size: number, seed = 1, prints = 2): void {
  pen.save();
  pen.fillStyle = colour;
  pen.fill(path);
  const shade = pen.createRadialGradient(x - size * 0.4, y - size * 0.5, size * 0.1, x, y, size * 1.25);
  shade.addColorStop(0, 'rgba(255,255,255,.38)');
  shade.addColorStop(0.35, 'rgba(255,255,255,.06)');
  shade.addColorStop(0.7, 'rgba(40,10,40,.06)');
  shade.addColorStop(1, 'rgba(40,8,40,.42)');
  pen.fillStyle = shade;
  pen.fill(path);
  if (prints) pen.clip(path);
  pen.lineCap = 'round';
  for (let i = 0; i < prints; i++) {
    const [px, py] = [x + (hash(seed, i) - 0.5) * size * 1.3, y + (hash(seed, i + 5) - 0.5) * size * 1.3];
    const turn = hash(seed, i + 11) * TAU;
    const wide = size * (0.2 + hash(seed, i + 3) * 0.12);
    pen.lineWidth = wide * 0.09;
    for (let ring = 1; ring < 6; ring++) {
      for (const [colour2, off] of [['rgba(30,0,30,.11)', 0], ['rgba(255,255,255,.12)', wide * 0.09]] as const) {
        pen.strokeStyle = colour2;
        pen.beginPath();
        pen.ellipse(px + off, py + off, (wide * ring) / 5, (wide * 1.35 * ring) / 5, turn, 0.5, 5);
        pen.stroke();
      }
    }
  }
  pen.restore();
}
const dot = (pen: Pen, x: number, y: number, size: number, colour: string, seed = 1): void => clay(pen, blob(x, y, size, size, seed, 0.05), colour, x, y, size, seed, 0);
/** A sausage, rolled out between two places. */
function roll(pen: Pen, spots: readonly (readonly [number, number])[], thick: number, colour: string): void {
  pen.lineCap = pen.lineJoin = 'round';
  for (const [wide, tint, off] of [[thick, colour, 0], [thick * 0.55, 'rgba(255,255,255,.16)', -thick * 0.14]] as const) {
    pen.beginPath();
    for (const [x, y] of spots) pen.lineTo(x + off, y + off);
    pen.lineWidth = wide;
    pen.strokeStyle = tint;
    pen.stroke();
  }
}

/** One of the things to eat, round 0, 0 and 1 in size. */
export function drawFood(pen: Pen, kind: number, seed = 0): void {
  const s = seed * 7 + kind;
  const base = (colour: string, prints = 2) => clay(pen, blob(0, 0, 0.99, 0.99, s, 0.022), colour, 0, 0, 1, s, prints);
  switch (FOODS[kind]!.id) {
    case 'currant':
      base('#4b2e5c', 1);
      roll(pen, [[-0.45, -0.3], [-0.1, 0.05], [0.4, -0.05]], 0.13, '#33203f');
      roll(pen, [[-0.2, 0.55], [0.1, 0.3], [0.5, 0.4]], 0.12, '#33203f');
      break;
    case 'cherry':
      base('#d3273f', 1);
      clay(pen, blob(0.02, -0.66, 0.3, 0.12, s), '#93142d', 0, -0.66, 0.3, s, 0);
      roll(pen, [[0.02, -0.66], [0.16, -0.95]], 0.12, '#5c8c3a');
      break;
    case 'walnut':
      base('#c08a52', 1);
      roll(pen, [[0, -0.92], [0.05, -0.4], [-0.04, 0.2], [0.02, 0.92]], 0.1, '#8b5c30');
      for (const side of [-1, 1]) for (const [a, b, c] of [[-0.5, -0.35, -0.55], [0, 0.12, -0.12], [0.5, 0.35, 0.52]] as const) roll(pen, [[side * 0.2, a], [side * 0.45, b], [side * 0.72, c]], 0.09, '#9a693a');
      break;
    case 'clementine':
      base('#f58a1f');
      pen.fillStyle = 'rgba(150,60,0,.3)';
      for (let i = 0; i < 26; i++) {
        const [turn, out] = [hash(i, 3) * TAU, Math.sqrt(hash(i, 4)) * 0.88];
        pen.beginPath();
        pen.arc(Math.cos(turn) * out, Math.sin(turn) * out, 0.025, 0, TAU);
        pen.fill();
      }
      clay(pen, slab([[0, -0.75], [0.32, -0.98], [0.62, -0.78], [0.3, -0.6]], s), '#4f9a47', 0.3, -0.8, 0.3, s, 0);
      dot(pen, 0, -0.72, 0.09, '#6b4a2a');
      break;
    case 'pie':
      base('#d99a4e', 1);
      for (let i = 0; i < 18; i++) dot(pen, Math.cos((i / 18) * TAU) * 0.86, Math.sin((i / 18) * TAU) * 0.86, 0.15, i % 2 ? '#e3aa60' : '#d3924a', i);
      clay(pen, blob(0, 0, 0.72, 0.72, s), '#ecbd78', 0, 0, 0.72, s, 1);
      star(pen, 0, 0, 0.46, '#5b2a22');
      pen.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 14; i++) {
        const [turn, out] = [hash(i, 8) * TAU, 0.5 + hash(i, 9) * 0.35];
        pen.beginPath();
        pen.arc(Math.cos(turn) * out, Math.sin(turn) * out, 0.025, 0, TAU);
        pen.fill();
      }
      break;
    case 'bun': {
      base('#c9803f', 1);
      const curl = Array.from({ length: 46 }, (_, i) => [Math.cos(i * 0.36) * (0.06 + i * 0.0175), Math.sin(i * 0.36) * (0.06 + i * 0.0175)] as const);
      roll(pen, curl, 0.2, '#e8b06a');
      roll(pen, curl, 0.055, '#7a3f1e');
      for (const [a, b] of [[-0.5, -0.3], [0, 0.2], [0.45, -0.1]] as const) roll(pen, [[a - 0.25, b - 0.35], [a, b - 0.05], [a - 0.08, b + 0.35]], 0.11, '#fff4e2');
      break;
    }
    case 'cake':
      base('#7b3f2a', 1);
      clay(pen, blob(0, 0, 0.86, 0.86, s + 1, 0.05), '#fdf6ea', 0, 0, 0.86, s, 2);
      for (let i = 0; i < 12; i++) dot(pen, Math.cos((i / 12) * TAU) * 0.72, Math.sin((i / 12) * TAU) * 0.72, 0.085, i % 2 ? '#d3273f' : '#f4c542', i);
      for (const side of [-1, 1]) clay(pen, slab([[0, 0.1], [side * 0.18, -0.16], [side * 0.5, -0.24], [side * 0.42, 0.04], [side * 0.16, 0.16]], s, 0.05), '#3f8f4c', side * 0.25, 0, 0.3, s, 0);
      for (const [x, y] of [[-0.09, 0.17], [0.1, 0.18], [0, 0.02]] as const) dot(pen, x, y, 0.1, '#d3273f');
      break;
    case 'cheese':
      base('#c92f35', 1);
      clay(pen, slab([[0, 0], [0.98, -0.62], [1.1, 0], [0.98, 0.62]], s, 0.02), '#ffd45c', 0.6, 0, 0.7, s, 1);
      for (const [x, y, size] of [[0.52, -0.08, 0.08], [0.72, 0.2, 0.11], [0.76, -0.22, 0.07]] as const) clay(pen, blob(x, y, size, size * 0.9, s), '#e0a92e', x, y, size, 1, 0);
      clay(pen, blob(-0.42, 0, 0.36, 0.36, s, 0.05), '#fff1cf', -0.42, 0, 0.36, s, 0);
      face(pen, -0.42, 0, 0.3, '#5c2026');
      break;
    default:
      base('#5a3022', 3);
      for (let i = 0; i < 14; i++) dot(pen, (i % 2 ? 1 : -1) * (0.5 + hash(i, 21) * 0.34), 0.02 + hash(i, 22) * 0.5, 0.05 + hash(i, 23) * 0.035, i % 3 ? '#341a18' : '#a23a35', i);
      clay(pen, slab([[-0.86, -0.44], [-0.5, -0.88], [0, -1], [0.5, -0.88], [0.86, -0.44], [0.62, -0.18], [0.42, -0.36], [0.2, 0.06], [0, -0.24], [-0.24, 0.12], [-0.44, -0.3], [-0.68, -0.1]], s, 0.03, 0.8), '#fff3da', 0, -0.55, 0.85, s, 1);
      for (const side of [-1, 1]) clay(pen, slab([[0, -0.72], [side * 0.14, -0.94], [side * 0.46, -1], [side * 0.38, -0.76], [side * 0.14, -0.64]], s, 0.04), '#3f8f4c', side * 0.25, -0.82, 0.3, s, 0);
      for (const x of [-0.1, 0.1]) dot(pen, x, -0.68, 0.11, '#d3273f');
      face(pen, 0, 0.42, 0.52, '#1f0f10', '#fff3da');
  }
}
/** Only for things that have got a bit above themselves. */
function face(pen: Pen, x: number, y: number, size: number, colour: string, eyes = colour): void {
  for (const side of [-1, 1]) dot(pen, x + side * size * 0.4, y - size * 0.18, size * 0.13, eyes);
  roll(pen, [[x - size * 0.3, y + size * 0.2], [x, y + size * 0.36], [x + size * 0.3, y + size * 0.2]], size * 0.13, eyes === colour ? colour : eyes);
}
export function star(pen: Pen, x: number, y: number, size: number, colour: string): void {
  clay(pen, slab(Array.from({ length: 10 }, (_, i) => [x + Math.sin((i / 10) * TAU) * size * (i % 2 ? 0.5 : 1), y - Math.cos((i / 10) * TAU) * size * (i % 2 ? 0.5 : 1)] as const), 3, 0.02, size), colour, x, y, size, 4, 0);
}

/** Somebody from the waist up, on the step. Their feet are at 0, 0, they're about 3 high, and `sing` is how open their mouth is. */
export function drawSinger(pen: Pen, look: Look, sing: number, seed: number, happy = false): void {
  const { coat, skin, hair, hat, hatted, tall, wide, has } = look;
  const high = 1.75 * tall;
  const head = -high - 0.42;
  const w = 0.62 * wide;
  clay(pen, slab([[-w * 1.25, 0.3], [-w * 1.05, -high * 0.6], [-w * 0.55, -high], [w * 0.55, -high], [w * 1.05, -high * 0.6], [w * 1.25, 0.3]], seed, 0.06, 2), coat, 0, -high * 0.5, high * 0.85, seed, 3);
  if (has !== 'collar') for (let i = 0; i < 3; i++) dot(pen, 0, -high * 0.62 + i * 0.36, 0.075, '#fff1cf', i);
  // Scarf.
  if (has !== 'collar') clay(pen, slab([[-w * 0.66, -high - 0.05], [w * 0.66, -high - 0.05], [w * 0.72, -high + 0.2], [-w * 0.72, -high + 0.2]], seed, 0.05), hatted === coat ? '#fff1cf' : hatted, 0, -high, 0.5, seed, 1);
  else clay(pen, slab([[-w * 0.4, -high], [w * 0.4, -high], [w * 0.4, -high + 0.18], [-w * 0.4, -high + 0.18]], seed), '#ffffff', 0, -high, 0.4, seed, 0);
  if (has === 'dog') {
    clay(pen, blob(w * 0.75, -high * 0.45, 0.42, 0.36, seed), '#c98f52', w * 0.75, -high * 0.45, 0.4, seed, 1);
    clay(pen, blob(w * 0.78, -high * 0.45 - 0.42, 0.29, 0.27, seed), '#d9a266', w * 0.78, -high * 0.45 - 0.42, 0.3, seed, 1);
    for (const side of [-1, 1]) clay(pen, blob(w * 0.78 + side * 0.28, -high * 0.45 - 0.4, 0.09, 0.22, seed), '#8a5a30', w * 0.78 + side * 0.28, -high * 0.45 - 0.4, 0.2, seed, 0);
    dot(pen, w * 0.78, -high * 0.45 - 0.36, 0.07, '#2a1a18');
    for (const side of [-1, 1]) dot(pen, w * 0.78 + side * 0.11, -high * 0.45 - 0.5, 0.04, '#2a1a18');
    if (sing > 0.1) clay(pen, blob(w * 0.78, -high * 0.45 - 0.22, 0.08, 0.1 * sing, seed), '#7a1f2b', w * 0.78, -high * 0.45 - 0.22, 0.1, seed, 0);
  }
  const hood = hat === 'hood';
  if (hood) clay(pen, blob(0, head - 0.03, 0.6, 0.62, seed), hatted, 0, head, 0.6, seed, 1);
  else if (hat === 'none' || hat === 'crown' || hat === 'top' || hat === 'bowler' || hat === 'flat') clay(pen, blob(0, head - 0.08, 0.5, 0.5, seed, 0.06), hair, 0, head - 0.08, 0.5, seed, 1);
  if (has === 'bun') clay(pen, blob(0, head - 0.62, 0.24, 0.22, seed, 0.06), hair, 0, head - 0.62, 0.24, seed, 1);
  clay(pen, blob(0, head + 0.03, 0.44, 0.46, seed), skin, 0, head, 0.5, seed, 1);
  for (const side of [-1, 1]) dot(pen, side * 0.43, head + 0.06, 0.09, skin);
  if (hat === 'none' && !has?.includes('bun')) clay(pen, slab([[-0.45, head - 0.06], [-0.42, head - 0.42], [0, head - 0.58], [0.42, head - 0.42], [0.45, head - 0.06], [0.2, head - 0.26], [-0.12, head - 0.24]], seed, 0.03), hair, 0, head - 0.4, 0.45, seed, 1);
  if (has === 'bun') clay(pen, slab([[-0.45, head - 0.02], [-0.42, head - 0.4], [0, head - 0.55], [0.42, head - 0.4], [0.45, head - 0.02], [0, head - 0.3]], seed, 0.03), hair, 0, head - 0.4, 0.45, seed, 1);
  // Shut on the long notes, if they mean it.
  for (const side of [-1, 1]) {
    if (happy || sing > 0.85) roll(pen, [[side * 0.17 - 0.07, head + 0.01], [side * 0.17, head - 0.05], [side * 0.17 + 0.07, head + 0.01]], 0.045, '#2a1a22');
    else {
      dot(pen, side * 0.17, head - 0.01, 0.095, '#ffffff');
      dot(pen, side * 0.17, head, 0.05, '#2a1a22');
    }
  }
  if (has === 'beard') clay(pen, slab([[-0.45, head + 0.04], [-0.16, head + 0.12], [0.16, head + 0.12], [0.45, head + 0.04], [0.34, head + 0.5], [0, head + 0.68], [-0.34, head + 0.5]], seed, 0.05), hair, 0, head + 0.35, 0.45, seed, 1);
  const mouth = head + 0.25;
  if (sing > 0.05) {
    clay(pen, blob(0, mouth, 0.09 + sing * 0.05, 0.04 + sing * 0.13, seed), '#6b1a28', 0, mouth, 0.16, seed, 0);
    if (sing > 0.5) clay(pen, blob(0, mouth + 0.07 * sing, 0.07, 0.04, seed), '#e8788a', 0, mouth, 0.1, seed, 0);
  } else roll(pen, happy ? [[-0.15, mouth - 0.05], [0, mouth + 0.05], [0.15, mouth - 0.05]] : [[-0.1, mouth], [0.1, mouth]], 0.055, '#8a3038');
  clay(pen, blob(0, head + 0.1, 0.09, 0.085, seed), skin, 0, head + 0.1, 0.08, seed, 0);
  for (const side of [-1, 1]) {
    pen.fillStyle = 'rgba(226,70,70,.28)';
    pen.beginPath();
    pen.arc(side * 0.29, head + 0.15, 0.09, 0, TAU);
    pen.fill();
  }
  if (has === 'moustache') for (const side of [-1, 1]) clay(pen, blob(side * 0.13, head + 0.18, 0.15, 0.06, seed), hair, side * 0.13, head + 0.18, 0.14, seed, 0);
  if (has === 'glasses') {
    pen.strokeStyle = '#2f2a33';
    pen.lineWidth = 0.035;
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.arc(side * 0.18, head, 0.14, 0, TAU);
      pen.stroke();
    }
  }
  const brim = (y: number, long: number, thick: number) => clay(pen, blob(0, y, long, thick, seed), hatted, 0, y, long * 0.7, seed, 0);
  switch (hat) {
    case 'bobble':
      clay(pen, slab([[-0.47, head - 0.14], [-0.38, head - 0.55], [0, head - 0.74], [0.38, head - 0.55], [0.47, head - 0.14]], seed, 0.03, 1.4), hatted, 0, head - 0.4, 0.5, seed, 1);
      clay(pen, slab([[-0.5, head - 0.28], [0.5, head - 0.28], [0.5, head - 0.08], [-0.5, head - 0.08]], seed, 0.03), '#fff1cf', 0, head - 0.18, 0.5, seed, 1);
      dot(pen, 0, head - 0.76, 0.17, '#fff1cf', seed);
      break;
    case 'top':
      clay(pen, slab([[-0.34, head - 0.3], [-0.38, head - 1], [0.38, head - 1], [0.34, head - 0.3]], seed, 0.03), hatted, 0, head - 0.7, 0.5, seed, 1);
      clay(pen, slab([[-0.36, head - 0.5], [0.36, head - 0.5], [0.35, head - 0.34], [-0.35, head - 0.34]], seed, 0.02), '#c92f35', 0, head - 0.42, 0.4, seed, 0);
      brim(head - 0.29, 0.6, 0.08);
      break;
    case 'bowler':
      clay(pen, slab([[-0.4, head - 0.26], [-0.36, head - 0.62], [0, head - 0.76], [0.36, head - 0.62], [0.4, head - 0.26]], seed, 0.03, 1.4), hatted, 0, head - 0.5, 0.45, seed, 1);
      brim(head - 0.27, 0.58, 0.08);
      break;
    case 'flat':
      clay(pen, slab([[-0.5, head - 0.2], [-0.42, head - 0.5], [0.1, head - 0.58], [0.5, head - 0.36], [0.6, head - 0.18]], seed, 0.03, 1.2), hatted, 0, head - 0.35, 0.5, seed, 1);
      break;
    case 'crown':
      clay(pen, slab([[-0.4, head - 0.2], [-0.46, head - 0.68], [-0.2, head - 0.44], [0, head - 0.76], [0.2, head - 0.44], [0.46, head - 0.68], [0.4, head - 0.2]], seed, 0.02, 0.4), hatted, 0, head - 0.4, 0.45, seed, 1);
      break;
    case 'hood':
    case 'scarf':
    case 'none':
  }
  const hand = (x: number, y: number) => dot(pen, x, y, 0.13, skin);
  switch (has) {
    case 'trombone':
      roll(pen, [[0.02, mouth + 0.02], [1 + sing * 0.25, mouth + 0.34]], 0.08, '#e8b23a');
      roll(pen, [[0.3, mouth + 0.26], [1 + sing * 0.25, mouth + 0.46], [1 + sing * 0.25, mouth + 0.34]], 0.08, '#e8b23a');
      clay(pen, slab([[-0.2, mouth + 0.12], [-0.62, mouth - 0.12], [-0.66, mouth + 0.36], [-0.22, mouth + 0.26]], seed), '#f4c542', -0.5, mouth + 0.1, 0.35, seed, 0);
      hand(0.62 + sing * 0.2, mouth + 0.36);
      break;
    case 'drum':
      clay(pen, slab([[-0.6, -high * 0.62], [0.6, -high * 0.62], [0.55, -high * 0.12], [-0.55, -high * 0.12]], seed, 0.03), '#f4c542', 0, -high * 0.4, 0.6, seed, 1);
      clay(pen, blob(0, -high * 0.62, 0.6, 0.15, seed), '#fff6e4', 0, -high * 0.62, 0.6, seed, 0);
      for (const side of [-1, 1]) {
        const up = side > 0 ? sing : 1 - sing;
        roll(pen, [[side * 0.75, -high * 0.72 - up * 0.2], [side * 0.18, -high * 0.68 - up * 0.42]], 0.07, '#8b5c30');
        hand(side * 0.77, -high * 0.72 - up * 0.2);
      }
      break;
    case 'triangle':
      roll(pen, [[0.6, -high * 0.95], [0.4, -high * 0.6], [0.82, -high * 0.6], [0.6, -high * 0.95]], 0.06, '#d7dde2');
      hand(0.6, -high);
      break;
    case 'lantern':
      roll(pen, [[0.78, -high * 0.86], [0.78, -high * 0.68]], 0.05, '#2f2a33');
      clay(pen, slab([[0.6, -high * 0.68], [0.96, -high * 0.68], [1, -high * 0.35], [0.56, -high * 0.35]], seed, 0.02), '#ffd45c', 0.78, -high * 0.5, 0.25, seed, 0);
      hand(0.78, -high * 0.88);
      break;
    case 'dog':
      hand(w * 0.2, -high * 0.42);
      break;
    default:
      // A carol sheet.
      if (has !== 'beard') {
        clay(pen, slab([[-0.36, -high * 0.68], [0, -high * 0.62], [0.36, -high * 0.68], [0.36, -high * 0.32], [0, -high * 0.27], [-0.36, -high * 0.32]], seed, 0.02, 0.5), '#fffaf0', 0, -high * 0.5, 0.4, seed, 0);
        for (const side of [-1, 1]) hand(side * 0.38, -high * 0.42);
      }
  }
}

/** The bowl: `back` goes behind what's in it, and the rest in front, thin enough to see through. */
export function drawBowl(pen: Pen, back: boolean): void {
  const inside = new Path2D();
  for (const [x, y] of SHAPE) inside.lineTo(x, y);
  if (back) {
    inside.closePath();
    clay(pen, inside, '#f7ead2', 0, DEEP * 0.5, DEEP * 0.8, 5, 4);
    return;
  }
  const outer = 0.62;
  const shell = new Path2D();
  SHAPE.forEach(([x, y]) => shell.lineTo(x, y));
  [...SHAPE].reverse().forEach(([x, y]) => shell.lineTo(x + Math.sign(x) * outer * (y > DEEP - 1 ? 0.45 : 1), y + (y > DEEP - 3.2 ? outer * ((y - DEEP + 3.2) / 3.2) : 0)));
  shell.closePath();
  clay(pen, shell, '#4f8fb8', 0, DEEP * 0.45, DEEP * 0.75, 8, 0);
  for (const side of [-1, 1]) clay(pen, blob(side * (RIM + 0.3), 0, 0.5, 0.3, 4), '#6cabd2', side * (RIM + 0.3), 0, 0.5, 4, 0);
  clay(pen, slab([[-1.9, DEEP + 0.5], [1.9, DEEP + 0.5], [2.2, DEEP + 1.05], [-2.2, DEEP + 1.05]], 6, 0.04), '#4f8fb8', 0, DEEP + 0.7, 2, 6, 1);
}
/** Biscuit's cousin, who lives here. Sits at 0, 0. `eating` is from 0 to 1. */
export function drawDog(pen: Pen, full: number, eating: number, seed: number): void {
  const fat = 0.75 + full * 0.2;
  clay(pen, blob(0, -0.72, fat, 0.8, seed, 0.03), '#b8763d', 0, -0.72, 0.9, seed, 2);
  clay(pen, blob(0, -0.55, fat * 0.6, 0.5, seed, 0.03), '#f0d3a4', 0, -0.55, 0.6, seed, 1);
  for (const side of [-1, 1]) clay(pen, blob(side * 0.42, -0.06, 0.3, 0.16, seed), '#b8763d', side * 0.42, -0.06, 0.3, seed, 0);
  const y = -1.68 + eating * 0.3;
  clay(pen, blob(0, y, 0.58, 0.54, seed), '#c98549', 0, y, 0.6, seed, 1);
  for (const side of [-1, 1]) clay(pen, blob(side * 0.58, y + 0.08, 0.17, 0.42, seed), '#7d4a24', side * 0.58, y, 0.4, seed, 1);
  clay(pen, blob(0, y + 0.22, 0.3, 0.22, seed), '#f0d3a4', 0, y + 0.22, 0.3, seed, 0);
  dot(pen, 0, y + 0.1, 0.11, '#2a1a18');
  for (const side of [-1, 1]) {
    dot(pen, side * 0.22, y - 0.12, 0.11, '#ffffff');
    dot(pen, side * 0.22 + 0.02, y - 0.13 + (eating ? 0.04 : -0.02), 0.06, '#2a1a18');
  }
  if (eating > 0) clay(pen, blob(0, y + 0.36, 0.13, 0.03 + eating * 0.1, seed), '#7a1f2b', 0, y + 0.36, 0.13, seed, 0);
}
/** The oven glove that holds whatever's next. What it's got hold of is at 0, 0. */
export function drawGlove(pen: Pen, size: number, seed: number): void {
  const y = -size - 0.55;
  clay(pen, slab([[-0.62, y - 1.6], [0.62, y - 1.6], [0.72, y + 0.2], [0.4, y + 0.78], [-0.3, y + 0.78], [-0.72, y + 0.2]], seed, 0.04, 2), '#c9434a', 0, y - 0.4, 1, seed, 2);
  clay(pen, slab([[0.5, y - 0.3], [0.98, y - 0.2], [1.02, y + 0.36], [0.62, y + 0.42]], seed, 0.03, 1.4), '#c9434a', 0.78, y, 0.4, seed, 0);
  clay(pen, slab([[-0.7, y - 1.9], [0.7, y - 1.9], [0.7, y - 1.4], [-0.7, y - 1.4]], seed, 0.03, 1), '#fff1cf', 0, y - 1.65, 0.7, seed, 1);
}
/** A plain one, for walls and doors and anything else that's flat. */
export function plank(pen: Pen, x: number, y: number, wide: number, high: number, colour: string, seed: number, size: number): void {
  clay(pen, slab([[x, y], [x + wide, y], [x + wide, y + high], [x, y + high]], seed, 0.05, size), colour, x + wide / 2, y + high / 2, Math.max(wide, high) * 0.62, seed, 0);
}
