import { INKS, type Find } from './finds';
import { dice } from './pit';
import { COAL, COINS, CRACKER, EARTH, FIND, GAS, ICE, LIGHTS, PUDDING, STONE, STRATA, WASSAIL, type Pattern, type Piece } from './strata';

export type Pen = CanvasRenderingContext2D;
export const INK = INKS.i;
export const PAPER = INKS.p;
/** Everything’s drawn in a square this many across, and printed whatever size it’s wanted. */
export const BLOCK = 48;

export function mix(one: string, other: string, much: number): string {
  const part = (colour: string, i: number): number => parseInt(colour.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(part(one, i) + (part(other, i) - part(one, i)) * much).toString(16).padStart(2, '0')).join('')}`;
}

/** One push of the gouge: pointed at both ends, and bowed if you like. */
export function gouge(pen: Pen, x1: number, y1: number, x2: number, y2: number, wide: number, bow = 0): void {
  const long = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [nx, ny] = [-(y2 - y1) / long, (x2 - x1) / long];
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
  pen.beginPath();
  pen.moveTo(x1, y1);
  pen.quadraticCurveTo(mx + nx * (bow * 2 + wide), my + ny * (bow * 2 + wide), x2, y2);
  pen.quadraticCurveTo(mx + nx * (bow * 2 - wide), my + ny * (bow * 2 - wide), x1, y1);
  pen.fill();
}
export function blob(pen: Pen, x: number, y: number, r: number, ry = r): void {
  pen.beginPath();
  pen.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  pen.fill();
}
export function shape(pen: Pen, points: readonly number[]): void {
  pen.beginPath();
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!);
  pen.closePath();
  pen.fill();
}
function ring(pen: Pen, x: number, y: number, r: number, wide: number, from = 0, to = Math.PI * 2): void {
  pen.lineWidth = wide;
  pen.beginPath();
  pen.arc(x, y, r, from, to);
  pen.stroke();
}

/** Every Christmas had its own wallpaper. */
const PATTERNS: Readonly<Record<Pattern, (pen: Pen, roll: () => number) => void>> = {
  waves(pen, roll) {
    for (const y of [6, 18, 30, 42]) {
      const x = roll() * 10 - 6;
      if (roll() < 0.85) gouge(pen, x, y, x + 24, y, 1.7, 3);
      if (roll() < 0.85) gouge(pen, x + 25, y, x + 49, y, 1.7, -3);
    }
  },
  zigzags(pen, roll) {
    const kind = Math.floor(roll() * 3);
    pen.lineWidth = 3;
    pen.lineJoin = 'miter';
    pen.beginPath();
    if (kind === 0) for (let i = 0; i < 6; i += 1) pen.lineTo(6 + i * 7, i % 2 ? 13 : 22);
    if (kind === 1) pen.arc(16, 15, 7, 0.4, 5);
    if (kind === 2) for (const [x, y] of [[8, 24], [18, 7], [28, 24], [8, 24], [18, 7]] as const) pen.lineTo(x, y);
    pen.stroke();
    for (const [x, y] of [[38, 34], [12, 38], [28, 40]] as const) if (roll() < 0.8) gouge(pen, x - 5, y + 4, x + 5, y - 4, 1.8);
  },
  circles(pen) {
    ring(pen, 24, 24, 17, 4);
    ring(pen, 24, 24, 9, 3);
    blob(pen, 24, 24, 3.5);
    for (const [x, y] of [[0, 0], [48, 0], [0, 48], [48, 48]] as const) blob(pen, x, y, 6);
  },
  crosses(pen, roll) {
    for (const x of [12, 36]) {
      for (const y of [12, 36]) {
        if (roll() < 0.12) continue;
        gouge(pen, x - 7, y - 7, x + 7, y + 7, 1.8);
        gouge(pen, x + 7, y - 7, x - 7, y + 7, 1.8);
      }
    }
    for (const at of [0, 24, 48]) gouge(pen, at, 20, at, 28, 1.2);
  },
  leaves(pen, roll) {
    const lean = roll() < 0.5 ? -1 : 1;
    gouge(pen, 24 - 4 * lean, 48, 24 + 4 * lean, 0, 1.2, 3 * lean);
    for (const y of [8, 22, 36]) {
      gouge(pen, 25, y + 6, 42, y - 3, 3.4, 2);
      gouge(pen, 23, y + 8, 6, y - 1, 3.4, -2);
    }
  },
  lines(pen) {
    for (const y of [8, 24, 40]) gouge(pen, 0, y, 48, y, 0.9);
  },
  diamonds(pen, roll) {
    pen.lineWidth = 2.4;
    pen.beginPath();
    for (const [x, y] of [[24, 0], [48, 24], [24, 48], [0, 24]] as const) pen.lineTo(x, y);
    pen.closePath();
    pen.stroke();
    if (roll() < 0.5) {
      gouge(pen, 24, 11, 24, 37, 3.4);
      gouge(pen, 13, 24, 35, 24, 3.4);
    } else blob(pen, 24, 24, 5);
  },
  tiles(pen, roll) {
    for (let x = 0; x < 4; x += 1) for (let y = 0; y < 4; y += 1) if (roll() < 0.72) pen.fillRect(x * 12 + 2, y * 12 + 2, 7 + roll() * 2, 7 + roll() * 2);
  },
  shards(pen, roll) {
    for (let i = 0; i < 5; i += 1) {
      const x = i * 11 - 6 + roll() * 5;
      const y = roll() * 16;
      gouge(pen, x, y + 26, x + 13, y, 2.2);
    }
  },
  ferns(pen, roll) {
    const way = roll() < 0.5 ? -1 : 1;
    const from = 24 - 14 * way;
    gouge(pen, from, 47, 24 + 13 * way, 3, 1.2, -4 * way);
    for (let i = 0; i < 6; i += 1) {
      const [x, y, long] = [from + i * 4.6 * way - (i < 3 ? way : 0), 41 - i * 6.6, 14 - i * 1.7];
      gouge(pen, x, y, x - long, y - 5, 1.9, 1);
      gouge(pen, x, y, x + long, y - 5, 1.9, -1);
    }
  },
};

function lump(pen: Pen, x: number, y: number, r: number, turn: number, glint: string): void {
  const at = (angle: number, far: number): [number, number] => [x + Math.cos(turn + angle) * r * far, y + Math.sin(turn + angle) * r * far];
  const outline = [0, 0.9, 1.9, 2.8, 3.9, 5.1].map((angle, i) => at(angle, i % 2 ? 0.88 : 1));
  pen.fillStyle = PAPER;
  shape(pen, outline.flatMap(([px, py]) => [x + (px - x) * 1.22, y + (py - y) * 1.22]));
  pen.fillStyle = INK;
  shape(pen, outline.flat());
  pen.fillStyle = glint;
  const [ax, ay] = at(3.3, 0.72);
  const [bx, by] = at(5, 0.7);
  gouge(pen, ax, ay, bx, by, r * 0.13);
  gouge(pen, bx, by, x + r * 0.1, y + r * 0.15, r * 0.09);
  gouge(pen, ax, ay, x + r * 0.1, y + r * 0.15, r * 0.07);
}
const GLINTS = ['#cdbf9f', '#f3e8cf', '#a9d3e6', '#f2c14e', '#ffffff'] as const;

export function star(pen: Pen, x: number, y: number, r: number, points = 4, thin = 0.3): void {
  shape(pen, Array.from({ length: points * 2 }, (_, i) => {
    const [angle, far] = [(i * Math.PI) / points - Math.PI / 2, i % 2 ? r * thin : r];
    return [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
  }).flat());
}

export function pudding(pen: Pen, x = 24, y = 24, r = 20): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(r / 20, r / 20);
  pen.fillStyle = PAPER;
  blob(pen, 0, 0, 22);
  pen.fillStyle = '#4a2318';
  blob(pen, 0, 0, 20);
  pen.fillStyle = INK;
  for (const [cx, cy] of [[-11, 6], [2, 12], [11, 4], [-3, 3], [7, 14]] as const) blob(pen, cx, cy, 2);
  pen.fillStyle = PAPER;
  pen.beginPath();
  pen.arc(0, 0, 20, Math.PI * 1.06, Math.PI * 1.94);
  pen.quadraticCurveTo(14, 4, 11, -3);
  pen.quadraticCurveTo(6, 6, 1, -3);
  pen.quadraticCurveTo(-5, 7, -9, -2);
  pen.quadraticCurveTo(-15, 3, -19, -4);
  pen.fill();
  pen.fillStyle = INKS.g;
  gouge(pen, 0, -15, -12, -19, 4);
  gouge(pen, 0, -15, 12, -19, 4);
  pen.fillStyle = INKS.r;
  blob(pen, 0, -16, 3.6);
  pen.restore();
}

export function drawFind(pen: Pen, find: Find): void {
  for (const [ink, path] of find.art) {
    pen.fillStyle = INKS[ink];
    pen.fill(new Path2D(path));
  }
}
export const findSvg = (find: Find): string => `<svg viewBox="-2 -2 52 52" aria-hidden="true">${find.art.map(([ink, path]) => `<path d="${path}" fill="${INKS[ink]}"/>`).join('')}</svg>`;

/** Cuts one piece of ground. `which` picks between versions of it, so they don’t all match. */
export function cut(pen: Pen, piece: Piece, stratum: number, which: number): void {
  const { ink, pattern, coal } = STRATA[stratum]!;
  const roll = dice(which * 977 + stratum * 131 + 7);
  pen.fillStyle = ink;
  pen.fillRect(-0.5, -0.5, BLOCK + 1, BLOCK + 1);
  const mark = mix(ink, PAPER, piece === EARTH ? 0.42 : 0.2);
  pen.fillStyle = mark;
  pen.strokeStyle = mark;
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, BLOCK, BLOCK);
  pen.clip();
  if (piece !== STONE && piece !== ICE) PATTERNS[pattern](pen, roll);
  pen.restore();
  if (piece === COAL) {
    const glint = GLINTS[coal]!;
    lump(pen, 16 + roll() * 3, 17 + roll() * 3, 11, roll() * 6, glint);
    lump(pen, 33, 27 + roll() * 4, 10, roll() * 6, glint);
    lump(pen, 16 + roll() * 5, 37, 7.5, roll() * 6, glint);
    if (coal >= 3) {
      pen.fillStyle = PAPER;
      star(pen, 38, 11, coal === 4 ? 8 : 6);
    }
  } else if (piece === STONE) {
    pen.fillStyle = INK;
    shape(pen, [3, 10, 12, 2, 34, 1, 45, 8, 47, 30, 41, 45, 18, 47, 4, 42, 1, 24]);
    pen.fillStyle = mix('#b5ab95', ink, 0.18);
    shape(pen, [6, 12, 13, 5, 33, 4, 42, 10, 44, 29, 39, 42, 19, 44, 7, 39, 4, 24]);
    pen.fillStyle = INK;
    gouge(pen, 12, 14, 26, 20, 1.6, 2);
    gouge(pen, 26, 20, 22, 36, 1.4, -2);
    gouge(pen, 26, 20, 40, 16, 1.3);
    for (let i = 0; i < 5; i += 1) gouge(pen, 28 + i * 3, 40 - i * 1.5, 35 + i * 2, 29 - i * 1.5, 0.9);
  } else if (piece === ICE) {
    pen.fillStyle = '#cfe6ee';
    pen.fillRect(0, 0, BLOCK, BLOCK);
    pen.fillStyle = '#ffffff';
    shape(pen, [0, 30, 28, 0, 40, 0, 0, 43]);
    pen.fillStyle = ink;
    gouge(pen, 6 + roll() * 6, 44, 40, 20 + roll() * 6, 1.5, 3);
    gouge(pen, 30, 28, 42, 42, 1.2);
    gouge(pen, 0, 47.5, 48, 47.5, 1);
    gouge(pen, 47.5, 0, 47.5, 48, 1);
  } else if (piece === PUDDING) pudding(pen);
  else if (piece === GAS) {
    pen.strokeStyle = '#b9d36a';
    for (const [x, y, r] of [[15, 32, 6], [30, 24, 8], [21, 13, 4], [37, 38, 4]] as const) ring(pen, x + roll() * 3, y, r, 2.4);
  } else if (piece === CRACKER) {
    pen.save();
    pen.translate(24, 25);
    pen.rotate(-0.35 + roll() * 0.3);
    cracker(pen);
    pen.restore();
  } else if (piece === LIGHTS) {
    pen.strokeStyle = INK;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(3, 30);
    pen.bezierCurveTo(10, 2, 42, 4, 38, 26);
    pen.bezierCurveTo(34, 48, 6, 42, 14, 22);
    pen.bezierCurveTo(20, 8, 46, 24, 45, 42);
    pen.stroke();
    ([[7, 18, 'r'], [22, 8, 'y'], [38, 16, 'b'], [30, 37, 'r'], [13, 34, 'y'], [45, 38, 'g'], [25, 21, 'p']] as const).forEach(([x, y, colour]) => {
      pen.fillStyle = PAPER;
      blob(pen, x, y, 5.4);
      pen.fillStyle = INKS[colour];
      blob(pen, x, y, 4);
    });
  } else if (piece === WASSAIL) {
    pen.fillStyle = PAPER;
    shape(pen, [6, 21, 42, 21, 38, 40, 31, 46, 17, 46, 10, 40]);
    pen.fillStyle = INKS.r;
    shape(pen, [10, 24, 38, 24, 35, 38, 30, 43, 18, 43, 13, 38]);
    pen.fillStyle = INKS.y;
    blob(pen, 24, 24, 14, 3.5);
    pen.fillStyle = PAPER;
    for (const x of [15, 24, 33]) gouge(pen, x, 18, x + 2, 3, 2, x === 24 ? -3 : 3);
  } else if (piece === COINS) {
    for (const [x, y] of [[17, 31], [31, 33], [24, 18]] as const) {
      pen.fillStyle = INK;
      blob(pen, x, y, 10.5);
      pen.fillStyle = INKS.y;
      blob(pen, x, y, 8.6);
      pen.fillStyle = INK;
      star(pen, x, y, 5, 5, 0.45);
    }
  } else if (piece === FIND) {
    pen.fillStyle = PAPER;
    star(pen, 24, 24, 27, 12, 0.72);
    pen.fillStyle = INK;
    pen.fillRect(9, 15, 30, 25);
    pen.fillStyle = INKS.r;
    pen.fillRect(11.5, 17.5, 25, 20);
    pen.fillStyle = INKS.y;
    pen.fillRect(21, 17.5, 6, 20);
    pen.fillStyle = INK;
    gouge(pen, 24, 16, 11, 9, 4);
    gouge(pen, 24, 16, 37, 9, 4);
  }
}
/** Around its own middle. */
export function cracker(pen: Pen): void {
  pen.fillStyle = PAPER;
  shape(pen, [-23, -10, -12, -4, -11, -9, 11, -9, 12, -4, 23, -10, 20, 0, 23, 10, 12, 4, 11, 9, -11, 9, -12, 4, -23, 10, -20, 0]);
  pen.fillStyle = INKS.r;
  shape(pen, [-20, -7, -12, -2, -10, -7, 10, -7, 12, -2, 20, -7, 17, 0, 20, 7, 12, 2, 10, 7, -10, 7, -12, 2, -20, 7, -17, 0]);
  pen.fillStyle = INKS.y;
  pen.fillRect(-4, -7, 8, 14);
}

/** The air left behind. `walls` has a bit for each side there’s still ground: up, right, down, left. */
export function hollow(pen: Pen, stratum: number, walls: number, which: number): void {
  const { ink } = STRATA[stratum]!;
  const air = mix('#e8dabb', ink, 0.13);
  const roll = dice(which * 61 + walls * 17 + 3);
  pen.fillStyle = air;
  pen.fillRect(-0.5, -0.5, BLOCK + 1, BLOCK + 1);
  pen.fillStyle = mix(air, ink, 0.3);
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = [6 + roll() * 30, 8 + roll() * 32];
    gouge(pen, x, y, x + 7 + roll() * 5, y + 2 - roll() * 4, 0.9);
  }
  for (let side = 0; side < 4; side += 1) {
    if (!(walls & (1 << side))) continue;
    for (const [colour, more] of [[INK, 2.6], [ink, 0]] as const) {
      const rough = dice(which * 13 + side * 5 + 1);
      pen.save();
      pen.translate(24, 24);
      pen.rotate((side * Math.PI) / 2);
      pen.fillStyle = colour;
      const edge: number[] = [-24.5, -24.5];
      for (let i = 0; i <= 6; i += 1) edge.push(-24.5 + i * 8.17, -24 + 2.2 + rough() * 4.2 + more);
      edge.push(24.5, -24.5);
      shape(pen, edge);
      pen.restore();
    }
  }
}

/** What she looks like. Drawn around the middle of the piece she’s in. */
export function gwen(pen: Pen, facing: { x: number; y: number }, swing: number, stride: number, puffed: number, hurt: boolean, bright = true): void {
  pen.save();
  const left = facing.x < 0;
  if (left) pen.scale(-1, 1);
  const step = Math.sin(stride * Math.PI * 2) * 5;
  // Printed on paper first, so she stands out of anything.
  pen.fillStyle = PAPER;
  blob(pen, 0, 2, 17, 22);
  pen.fillStyle = INK;
  gouge(pen, -4, 9, -5 + step, 24, 4.5);
  gouge(pen, 4, 9, 5 - step, 24, 4.5);
  pen.fillRect(-8 + step, 21, 9, 3.5);
  pen.fillRect(2 - step, 21, 9, 3.5);
  shape(pen, [-9, -4, 9, -4, 12, 15, -12, 15]);
  pen.fillStyle = INKS.y;
  pen.fillRect(-11, 8, 22, 3);
  pen.fillStyle = hurt ? '#f0a08f' : '#e9b48c';
  blob(pen, 1, -9, 8.5, 8);
  pen.fillStyle = INK;
  if (hurt) {
    gouge(pen, 1, -11, 5, -8, 0.9);
    gouge(pen, 1, -8, 5, -11, 0.9);
  } else blob(pen, 4.5, -9.5, 1.5);
  gouge(pen, 2, -5.5, 7, -6, 0.9, -1);
  gouge(pen, -7, -13, -8, 1, 3.2, 2);
  pen.fillStyle = INKS.r;
  gouge(pen, -10, -2, 10, -2, 4);
  gouge(pen, -8, -2, -15, 8 + step * 0.4, 2.6, 2);
  // The helmet, and its lamp.
  pen.fillStyle = INKS.r;
  pen.beginPath();
  pen.arc(1, -12, 9.5, Math.PI, 0);
  pen.fill();
  pen.fillRect(-9.5, -13, 23, 3);
  pen.fillStyle = INK;
  pen.fillRect(8, -20, 4, 7);
  pen.fillStyle = bright ? '#fff3b8' : PAPER;
  blob(pen, 13, -16.5, 3.2);
  // Her arm, and the pick in it.
  pen.save();
  pen.translate(4, 2);
  const aim = facing.y > 0 ? 1.25 : facing.y < 0 ? -1.15 : 0.15;
  pen.rotate(aim + Math.sin(swing * Math.PI * 2) * 0.75 - 0.2);
  pen.fillStyle = INK;
  gouge(pen, -1, 0, 13, 0, 4);
  pen.fillStyle = '#7a4a22';
  pen.fillRect(8, -1.5, 15, 3);
  pen.fillStyle = INK;
  gouge(pen, 21, -13, 21, 13, 3.6, -4);
  pen.restore();
  robin(pen, -4, -23, 1 + puffed * 0.55, puffed > 0.5);
  pen.restore();
}
export function robin(pen: Pen, x: number, y: number, size: number, cross: boolean): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  pen.fillStyle = PAPER;
  blob(pen, 0, -1, 6.8, 6.2);
  pen.fillStyle = '#5a3a22';
  blob(pen, 0, -1, 5.6, 5);
  gouge(pen, -4, 0, -11, -3, 2);
  pen.fillStyle = INKS.r;
  blob(pen, 2.4, 0.4, 3.6, 3.6);
  pen.fillStyle = INK;
  blob(pen, 2.4, -3, 0.95);
  shape(pen, [5, -3, 9, cross ? -4 : -2, 5, -1]);
  if (cross) shape(pen, [5, -1.5, 8.5, 1, 4.6, 0]);
  pen.fillRect(-1, 3.6, 1, 3);
  pen.fillRect(1.4, 3.6, 1, 3);
  pen.restore();
}
export function boar(pen: Pen, way: number, mood: string, time: number): void {
  pen.save();
  if (way < 0) pen.scale(-1, 1);
  const run = mood === 'charging' ? Math.sin(time * 40) * 5 : mood === 'pawing' ? Math.sin(time * 30) * 3 : 0;
  pen.fillStyle = PAPER;
  blob(pen, 0, 2, 22, 15);
  pen.fillStyle = '#4a2b1a';
  gouge(pen, -10, 10, -12 + run, 23, 3.6);
  gouge(pen, 7, 10, 9 - run, 23, 3.6);
  blob(pen, -3, 2, 17, 12);
  shape(pen, [6, -8, 15, -6, 24, 5, 23, 10, 10, 13]);
  shape(pen, [8, -7, 10, -16, 15, -6]);
  pen.fillStyle = INK;
  for (let i = 0; i < 6; i += 1) gouge(pen, -16 + i * 4, -6, -20 + i * 4.4, -14, 2);
  pen.fillStyle = mood === 'dozing' ? INK : INKS.r;
  if (mood === 'dozing') gouge(pen, 11, -1, 16, -1, 0.9, -1);
  else blob(pen, 13.5, -1, 2);
  pen.fillStyle = PAPER;
  gouge(pen, 18, 9, 22, -1, 2.2, 2);
  pen.restore();
}
export function warden(pen: Pen, time: number): void {
  pen.fillStyle = PAPER;
  shape(pen, [-14, -30, 14, -30, 18, 24, 11, 18 + Math.sin(time * 5) * 3, 4, 25, -4, 18, -11, 25, -18, 18]);
  pen.fillStyle = INK;
  shape(pen, [-7, -29, 7, -29, 8, -17, 16, -17, 16, -14, -16, -14, -16, -17, -8, -17]);
  shape(pen, [-8, 0, 8, 0, 14, 20, 8, 16, 0, 21, -8, 16, -14, 20]);
  gouge(pen, -7, -11, -2, -8, 1.4);
  gouge(pen, 7, -11, 2, -8, 1.4);
  blob(pen, -3.5, -6.5, 1.3);
  blob(pen, 3.5, -6.5, 1.3);
  gouge(pen, -4, -2, 4, -2, 1, -1.5);
  pen.fillStyle = PAPER;
  shape(pen, [-8, 0, 8, 0, 3, 7, 0, 3, -3, 7]);
  pen.fillStyle = INKS.y;
  pen.fillRect(-3, -19, 6, 3);
}
/** The tree that’s been there all along, around the foot of its trunk. */
export function firstTree(pen: Pen, time: number): void {
  pen.fillStyle = PAPER;
  shape(pen, [-20, 2, -10, -160, 10, -160, 20, 2]);
  pen.fillStyle = '#17332a';
  shape(pen, [-16, 0, -7, -165, 7, -165, 16, 0]);
  pen.fillStyle = mix('#24573d', PAPER, 0.45);
  for (let y = 0; y < 14; y += 1) for (const x of [-1, 0, 1]) if (Math.abs(x) * 5 < 13 - y * 0.5) star(pen, x * 7 + (y % 2 ? 3 : 0), -8 - y * 10, 3.2, 4, 0.55);
  const bulbs: [number, number][] = [];
  for (let layer = 0; layer < 6; layer += 1) {
    const y = -70 - layer * 27;
    const long = 92 - layer * 13;
    for (const way of [-1, 1]) {
      for (const [colour, wide] of [[PAPER, 8], ['#2f7a4d', 6]] as const) {
        pen.fillStyle = colour;
        gouge(pen, 0, y, long * way, y + 34, wide, -9 * way);
        for (let i = 1; i < 8; i += 1) {
          const along = i / 8;
          const [x, dy] = [long * way * along, y + 34 * along * along];
          gouge(pen, x, dy, x + 7 * way, dy + 15, wide * 0.5);
          gouge(pen, x, dy, x + 9 * way, dy - 9, wide * 0.45);
        }
      }
      bulbs.push([long * way, y + 36], [long * 0.55 * way, y + 20]);
    }
  }
  bulbs.forEach(([x, y], i) => {
    const on = Math.sin(time * 1.6 + i * 2.1) > -0.55;
    pen.fillStyle = on ? PAPER : INK;
    blob(pen, x, y, 6);
    pen.fillStyle = on ? [INKS.r, INKS.y, INKS.b][i % 3]! : mix(INK, [INKS.r, INKS.y, INKS.b][i % 3]!, 0.5);
    blob(pen, x, y, 4.4);
  });
  pen.fillStyle = PAPER;
  star(pen, 0, -248, 25, 5, 0.45);
  pen.fillStyle = INKS.y;
  star(pen, 0, -248, 19, 5, 0.45);
}

