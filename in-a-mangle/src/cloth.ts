import { after, type Crease, type Facet, type Lift, type Matrix } from './fold';
import { height, printed, width, type Print } from './goals';
import type { Dye } from './jobs';
import { stamp, type Pen } from './motifs';

export interface Cloth {
  readonly wide: number;
  readonly tall: number;
  readonly dye: Dye;
  readonly front: HTMLCanvasElement;
  readonly back: HTMLCanvasElement;
}

/** Whether something printed on a colour ought to be pale. */
const isDeep = (colour: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) as [number, number, number];
  return r * 0.3 + g * 0.59 + b * 0.11 < 150;
};

/** Prints both sides, at `px` to a square. */
export function weave(print: Print, dye: Dye, px: number): Cloth {
  const wide = width(print);
  const tall = height(print);
  const side = (front: boolean): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(wide * px);
    canvas.height = Math.round(tall * px);
    const pen = canvas.getContext('2d')!;
    pen.scale(px, px);
    const base = front ? dye.front : dye.back;
    pen.fillStyle = base;
    pen.fillRect(0, 0, wide, tall);
    ground(pen, wide, tall, dye, front);
    threads(pen, wide, tall, px, isDeep(base));
    for (let square = 0; square < wide * tall; square += 1) {
      const what = printed(print, square, front);
      if (what === '.') continue;
      // The back’s painted as it looks from behind, so left and right have changed places.
      const x = front ? square % wide : wide - 1 - (square % wide);
      pen.save();
      pen.translate(x + 0.5, Math.floor(square / wide) + 0.5);
      pen.scale(0.0088, 0.0088);
      if (/[A-Z]/.test(what)) {
        pen.font = "104px 'Chicle', 'Arial Black', sans-serif";
        pen.textAlign = 'center';
        pen.textBaseline = 'alphabetic';
        pen.fillStyle = isDeep(base) ? 'rgb(0 0 0 / 0.28)' : dye.trim;
        pen.fillText(what, 4, 41);
        pen.fillStyle = isDeep(base) ? '#fffaf0' : '#26345a';
        pen.fillText(what, 0, 37);
      } else stamp(pen, what);
      pen.restore();
    }
    return canvas;
  };
  return { wide, tall, dye, front: side(true), back: side(false) };
}
function ground(pen: Pen, wide: number, tall: number, dye: Dye, front: boolean): void {
  pen.save();
  if (front) {
    pen.fillStyle = pen.strokeStyle = dye.trim;
    if (dye.ground === 'gingham') {
      pen.globalAlpha = 0.2;
      for (let x = 0; x < wide; x += 0.5) pen.fillRect(x + 0.125, 0, 0.25, tall);
      for (let y = 0; y < tall; y += 0.5) pen.fillRect(0, y + 0.125, wide, 0.25);
    } else if (dye.ground === 'stripes') {
      pen.globalAlpha = 0.17;
      for (let x = 0; x < wide; x += 1) for (const [at, thick] of [[0.02, 0.05], [0.11, 0.02], [0.93, 0.05], [0.87, 0.02]] as const) pen.fillRect(x + at, 0, thick, tall);
    } else if (dye.ground === 'dots') {
      pen.globalAlpha = 0.3;
      for (let y = 0; y <= tall; y += 0.5) for (let x = 0; x <= wide; x += 0.5) {
        pen.beginPath();
        pen.arc(x, y, 0.045, 0, Math.PI * 2);
        pen.fill();
      }
    }
    // The hem.
    pen.globalAlpha = 0.9;
    pen.lineWidth = 0.05;
    pen.strokeRect(0.065, 0.065, wide - 0.13, tall - 0.13);
  } else {
    // The back’s a plain colour with a faint diamond weave, so you always know which side you’re looking at.
    pen.strokeStyle = isDeep(dye.back) ? '#fffaf0' : dye.trim;
    pen.globalAlpha = 0.2;
    pen.lineWidth = 0.025;
    pen.beginPath();
    for (let at = -tall; at <= wide; at += 0.25) {
      pen.moveTo(at, 0);
      pen.lineTo(at + tall, tall);
      pen.moveTo(at + tall, 0);
      pen.lineTo(at, tall);
    }
    pen.stroke();
  }
  pen.restore();
}
function threads(pen: Pen, wide: number, tall: number, px: number, pale: boolean): void {
  const gap = 3 / px;
  pen.fillStyle = pale ? 'rgb(255 255 255 / 0.055)' : 'rgb(80 50 20 / 0.05)';
  for (let x = 0; x < wide; x += gap) pen.fillRect(x, 0, gap / 2, tall);
  for (let y = 0; y < tall; y += gap) pen.fillRect(0, y, wide, gap / 2);
}

const outlines = new WeakMap<readonly number[], Path2D>();
/** Round the outside of some quarters, on the flat cloth. Edges that two of them share cancel out. */
function outline(parts: readonly number[], wide: number): Path2D {
  const known = outlines.get(parts);
  if (known) return known;
  const edges = new Map<string, readonly [number, number, number, number]>();
  for (const part of parts) {
    const square = part >> 2;
    const x = square % wide;
    const y = Math.floor(square / wide);
    const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]] as const;
    const from = corners[part & 3]!;
    const to = corners[(part + 1) & 3]!;
    const mid = [x + 0.5, y + 0.5] as const;
    for (const [a, b] of [[from, to], [to, mid], [mid, from]] as const) {
      if (!edges.delete(`${b.join()}>${a.join()}`)) edges.set(`${a.join()}>${b.join()}`, [...a, ...b]);
    }
  }
  const next = new Map<string, (readonly [number, number, number, number])[]>();
  for (const edge of edges.values()) {
    const at = `${edge[0]},${edge[1]}`;
    next.set(at, [...(next.get(at) ?? []), edge]);
  }
  const path = new Path2D();
  for (const start of edges.values()) {
    const first = `${start[0]},${start[1]}`;
    let edge = next.get(first)?.pop();
    if (!edge) continue;
    path.moveTo(edge[0], edge[1]);
    while (edge) {
      path.lineTo(edge[2], edge[3]);
      edge = next.get(`${edge[2]},${edge[3]}`)?.pop();
    }
    path.closePath();
  }
  outlines.set(parts, path);
  return path;
}

const paint = (pen: Pen, cloth: Cloth, facet: Facet, at: Matrix, depth: number, shade: number): void => {
  const path = outline(facet.parts, cloth.wide);
  const front = at[0] * at[3] - at[1] * at[2] > 0;
  pen.save();
  pen.transform(...at);
  pen.save();
  // Shadows aren’t moved by the pen, so they always fall the same way.
  pen.shadowColor = 'rgb(20 10 5 / 0.45)';
  pen.shadowBlur = 3 + depth * 26;
  pen.shadowOffsetX = 1 + depth * 10;
  pen.shadowOffsetY = 2 + depth * 22;
  pen.fillStyle = front ? cloth.dye.front : cloth.dye.back;
  pen.fill(path);
  pen.restore();
  pen.save();
  pen.clip(path);
  if (front) pen.drawImage(cloth.front, 0, 0, cloth.wide, cloth.tall);
  else {
    pen.translate(cloth.wide, 0);
    pen.scale(-1, 1);
    pen.drawImage(cloth.back, 0, 0, cloth.wide, cloth.tall);
  }
  pen.restore();
  if (shade > 0) {
    pen.fillStyle = `rgb(20 10 5 / ${shade})`;
    pen.fill(path);
  }
  pen.strokeStyle = 'rgb(40 20 10 / 0.28)';
  pen.lineWidth = 0.014;
  pen.stroke(path);
  pen.restore();
};

/** Draws a pile lying flat. The pen’s units are squares. */
export function drawPile(pen: Pen, cloth: Cloth, facets: readonly Facet[]): void {
  for (const facet of facets) paint(pen, cloth, facet, facet.at, 0, 0);
}

/** Squashes everything towards a crease: 1 is flat where it was, 0 is on its edge, and −1 is flat on the other side. */
function squash({ slant, at }: Pick<Crease, 'slant' | 'at'>, by: number): Matrix {
  const [nx, ny, far] = slant === '|' ? [1, 0, at] : slant === '-' ? [0, 1, at] : slant === '/' ? [Math.SQRT1_2, Math.SQRT1_2, at * Math.SQRT1_2] : [Math.SQRT1_2, -Math.SQRT1_2, at * Math.SQRT1_2];
  const k = by - 1;
  return [1 + k * nx * nx, k * nx * ny, k * nx * ny, 1 + k * ny * ny, -k * far * nx, -k * far * ny];
}
/** Draws a fold on its way over. `turned` goes from 0 to 1. */
export function drawFold(pen: Pen, cloth: Cloth, { stay, lift }: Lift, crease: Crease, turned: number): void {
  drawPile(pen, cloth, stay);
  const by = Math.cos(turned * Math.PI);
  // Nothing’s ever quite edge on, or there’d be nothing to draw.
  const flat = Math.abs(by) < 0.02 ? 0.02 * (by < 0 ? -1 : 1) : by;
  const over = squash(crease, flat);
  const height = Math.sin(turned * Math.PI);
  const pieces = flat > 0 ? lift : [...lift].reverse();
  pieces.forEach((facet, i) => paint(pen, cloth, facet, after(over, facet.at), i ? 0 : height, height * 0.22));
}

