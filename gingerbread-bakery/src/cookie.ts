import { ALL_ICINGS } from './days';
import { ICING_COLORS, type Icing, type Order, type Topping } from './orders';
import { BOARD, trace, type ShapeName } from './shapes';

type Pen = CanvasRenderingContext2D;

export interface Spot {
  readonly x: number;
  readonly y: number;
}
export interface Sprinkle extends Spot {
  readonly angle: number;
  readonly color: string;
}

/** Something done to a cookie. A cookie is its shape and these, in order, so taking one back is just a shorter list. */
export type Mark =
  | { readonly kind: 'icing'; readonly icing: Icing; readonly points: Spot[] }
  | { readonly kind: 'sprinkles'; readonly drops: Sprinkle[] }
  | { readonly kind: 'topping'; readonly topping: Topping; readonly at: Spot };

export const SPRINKLE_COLORS = ['#ff4d4d', '#ffd23f', '#4fc3f7', '#ffffff', '#7bdc6a'] as const;
/** Width of the icing line, in board units. */
export const TIP = 26;
/** How much sharper than its units the cookie is drawn. */
const SHARP = 2;

const DARK: Record<Icing, string> = { pink: '#d8527f', white: '#d9c3a4', green: '#439a5e', blue: '#3f86cc', red: '#a31f33', purple: '#7546b4' };

function sheet(scale = 1): { canvas: HTMLCanvasElement; pen: Pen } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = BOARD * scale;
  const pen = canvas.getContext('2d', { willReadFrequently: scale === 1 })!;
  pen.scale(scale, scale);
  return { canvas, pen };
}

/** Icing, each colour on a layer of its own, so that its share can be counted. */
export class Icings {
  private readonly layers = new Map(ALL_ICINGS.map((icing) => [icing, { ...sheet(), used: false }]));

  clear(): void {
    for (const layer of this.layers.values()) {
      if (layer.used) layer.pen.clearRect(0, 0, BOARD, BOARD);
      layer.used = false;
    }
  }

  /** Pipe a line from one point to the next. Icing over another colour covers it, so only the top one counts. */
  pipe(icing: Icing, from: Spot, to: Spot, width = TIP): void {
    for (const [name, layer] of this.layers) {
      if (name !== icing && !layer.used) continue;
      const { pen } = layer;
      pen.globalCompositeOperation = name === icing ? 'source-over' : 'destination-out';
      pen.strokeStyle = ICING_COLORS[icing];
      pen.lineWidth = width;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.moveTo(from.x, from.y);
      // A line to where it already is draws nothing without this.
      pen.lineTo(to.x + 0.01, to.y);
      pen.stroke();
      if (name === icing) layer.used = true;
    }
  }

  /** The share of the sample points under any icing, and the colour with the most of them. */
  count(samples: readonly number[]): { icing: Icing | null; coverage: number } {
    let most = 0;
    let top: Icing | null = null;
    let iced = 0;
    for (const [icing, layer] of this.layers) {
      if (!layer.used) continue;
      const pixels = layer.pen.getImageData(0, 0, BOARD, BOARD).data;
      let mine = 0;
      for (const at of samples) if (pixels[at * 4 + 3]! > 127) mine++;
      iced += mine;
      if (mine > most) [most, top] = [mine, icing];
    }
    return { icing: top, coverage: samples.length ? Math.min(1, iced / samples.length) : 0 };
  }

  /** Paint the icing as something you could lick: a dark lower edge, and light along the top. */
  paint(pen: Pen, shape: ShapeName): void {
    const outline = outlineOf(shape);
    pen.save();
    pen.clip(outline);
    for (const [icing, layer] of this.layers) {
      if (!layer.used) continue;
      const wet = sheenOf(layer.canvas, icing);
      pen.globalAlpha = 0.28;
      pen.drawImage(wet.edge, 2, 9);
      pen.globalAlpha = 1;
      pen.drawImage(wet.edge, 0, 4);
      pen.drawImage(layer.canvas, 0, 0);
      pen.globalAlpha = icing === 'white' ? 0.95 : 0.5;
      pen.drawImage(wet.shine, 3, 3);
      pen.globalAlpha = 1;
      // Icing that reaches the side of the cookie rounds off there, too.
      const { pen: round, canvas } = edge!;
      round.globalCompositeOperation = 'source-over';
      round.clearRect(0, 0, BOARD, BOARD);
      round.drawImage(rounded(shape), 0, 0);
      round.globalCompositeOperation = 'destination-in';
      round.drawImage(layer.canvas, 0, 0);
      pen.drawImage(canvas, 0, 0);
    }
    pen.restore();
  }
}

let edge: ReturnType<typeof sheet> | null = null;
let shine: ReturnType<typeof sheet> | null = null;
function sheenOf(layer: HTMLCanvasElement, icing: Icing): { edge: HTMLCanvasElement; shine: HTMLCanvasElement } {
  edge ??= sheet();
  shine ??= sheet();
  for (const [{ pen }, colour] of [[edge, DARK[icing]], [shine, '#ffffff']] as const) {
    pen.globalCompositeOperation = 'source-over';
    pen.clearRect(0, 0, BOARD, BOARD);
    pen.drawImage(layer, 0, 0);
    if (colour === '#ffffff') {
      // Leaves a thin line along the upper left of every blob.
      pen.globalCompositeOperation = 'destination-out';
      pen.drawImage(layer, 2.5, 3.5);
    }
    pen.globalCompositeOperation = 'source-in';
    pen.fillStyle = colour;
    pen.fillRect(0, 0, BOARD, BOARD);
  }
  return { edge: edge.canvas, shine: shine.canvas };
}

export function outlineOf(shape: ShapeName): Path2D {
  const path = new Path2D();
  trace(path, shape);
  return path;
}

const rounds = new Map<ShapeName, HTMLCanvasElement>();
/** The shade just inside the side of a shape, and the light along its top. */
function rounded(shape: ShapeName): HTMLCanvasElement {
  const done = rounds.get(shape);
  if (done) return done;
  const hole = sheet();
  hole.pen.fillRect(0, 0, BOARD, BOARD);
  hole.pen.globalCompositeOperation = 'destination-out';
  hole.pen.fill(outlineOf(shape));
  const { canvas, pen } = sheet();
  for (const [colour, blur, x, y] of [['rgb(90 20 30 / 60%)', 9, -2, -4], ['rgb(255 255 255 / 85%)', 5, 5, 6]] as const) {
    pen.shadowColor = colour;
    pen.shadowBlur = blur;
    pen.shadowOffsetX = x;
    pen.shadowOffsetY = y;
    pen.drawImage(hole.canvas, 0, 0);
  }
  rounds.set(shape, canvas);
  return canvas;
}

const baked = new Map<ShapeName, HTMLCanvasElement>();
/** A plain cookie, out of the oven: darker at the edge, freckled, with a shadow. Baked once for each shape. */
export function bare(shape: ShapeName): HTMLCanvasElement {
  const done = baked.get(shape);
  if (done) return done;
  const outline = outlineOf(shape);
  const dough = (pen: Pen): void => {
    pen.lineWidth = 14;
    pen.lineJoin = 'round';
    pen.fill(outline);
    pen.stroke(outline);
  };
  const hole = sheet(SHARP);
  hole.pen.fillRect(0, 0, BOARD, BOARD);
  hole.pen.globalCompositeOperation = 'destination-out';
  dough(hole.pen);

  const { canvas, pen } = sheet(SHARP);
  pen.fillStyle = pen.strokeStyle = '#cf9150';
  dough(pen);
  pen.globalCompositeOperation = 'source-atop';
  const glow = pen.createRadialGradient(170, 150, 20, 200, 210, 240);
  glow.addColorStop(0, 'rgb(236 184 118 / 75%)');
  glow.addColorStop(1, 'rgb(176 108 52 / 25%)');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, BOARD, BOARD);
  for (let i = 0; i < 240; i++) {
    const [x, y] = [(i * 149.3) % BOARD, (i * 89.7 + ((i * 31) % 17) * 9) % BOARD];
    pen.fillStyle = i % 3 ? 'rgb(120 66 28 / 32%)' : 'rgb(255 222 170 / 45%)';
    pen.beginPath();
    pen.arc(x, y, 1 + (i % 4) * 0.55, 0, Math.PI * 2);
    pen.fill();
  }
  // Shadow falling inwards from everything that is not cookie. Shadows are measured in pixels.
  pen.shadowColor = '#8a4a1c';
  pen.shadowBlur = 22 * SHARP;
  pen.drawImage(hole.canvas, 0, 0, BOARD, BOARD);
  pen.shadowColor = 'rgb(110 54 18 / 90%)';
  pen.shadowBlur = 7 * SHARP;
  pen.drawImage(hole.canvas, 0, 0, BOARD, BOARD);
  baked.set(shape, canvas);
  return canvas;
}

/** Currant eyes and a smile. Only the gingerbread man has them, and they show through any icing. */
function face(pen: Pen): void {
  pen.fillStyle = pen.strokeStyle = '#43200f';
  for (const x of [181, 219]) {
    pen.beginPath();
    pen.ellipse(x, 84, 6, 7.5, 0, 0, Math.PI * 2);
    pen.fill();
  }
  pen.lineWidth = 5;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.arc(200, 94, 21, 0.35, Math.PI - 0.35);
  pen.stroke();
}

function sprinkle(pen: Pen, { x, y, angle, color }: Sprinkle, lift: number): void {
  const [dx, dy] = [Math.cos(angle) * 6, Math.sin(angle) * 6];
  pen.lineCap = 'round';
  for (const [colour, wide, down] of [['rgb(60 25 10 / 40%)', 7, 3 + lift * 0.3], [color, 7, -lift], ['rgb(255 255 255 / 55%)', 2, -1.6 - lift]] as const) {
    pen.strokeStyle = colour;
    pen.lineWidth = wide;
    pen.beginPath();
    pen.moveTo(x - dx, y - dy + down);
    pen.lineTo(x + dx, y + dy + down);
    pen.stroke();
  }
}

/** A chocolate button or a silver ball. */
export function topping(pen: Pen, kind: Topping, { x, y }: Spot, lift = 0): void {
  const size = kind === 'button' ? 17 : 11;
  pen.fillStyle = 'rgb(60 25 10 / 40%)';
  pen.beginPath();
  pen.arc(x + 1, y + 4 + lift * 0.3, size, 0, Math.PI * 2);
  pen.fill();
  const sheen = pen.createRadialGradient(x - size * 0.4, y - lift - size * 0.45, 1, x, y - lift, size);
  for (const [at, colour] of (kind === 'button' ? [[0, '#a9704a'], [0.45, '#6b3a20'], [1, '#43200f']] : [[0, '#ffffff'], [0.4, '#dfe5ee'], [1, '#8591a5']]) as [number, string][]) sheen.addColorStop(at, colour);
  pen.fillStyle = sheen;
  pen.beginPath();
  pen.arc(x, y - lift, size, 0, Math.PI * 2);
  pen.fill();
  if (kind === 'button') {
    pen.strokeStyle = 'rgb(255 214 170 / 40%)';
    pen.lineWidth = 2;
    pen.beginPath();
    pen.arc(x, y - lift, size * 0.66, 0, Math.PI * 2);
    pen.stroke();
  }
}

export interface Look {
  readonly shape: ShapeName;
  readonly icings: Icings;
  readonly marks: readonly Mark[];
  /** How far up the newest sprinkles or topping still are, in board units. */
  readonly falling?: number;
}

/** A whole cookie, lying on whatever is under it. */
export function paintCookie(pen: Pen, { shape, icings, marks, falling = 0 }: Look): void {
  const plain = bare(shape);
  pen.save();
  pen.shadowColor = 'rgb(70 32 12 / 45%)';
  pen.shadowBlur = 14;
  pen.shadowOffsetY = 9;
  pen.drawImage(plain, 0, 0, BOARD, BOARD);
  pen.restore();
  icings.paint(pen, shape);
  if (shape === 'man') face(pen);
  marks.forEach((mark, i) => {
    const lift = i === marks.length - 1 ? falling : 0;
    if (mark.kind === 'sprinkles') for (const drop of mark.drops) sprinkle(pen, drop, lift);
    else if (mark.kind === 'topping') topping(pen, mark.topping, mark.at, lift);
  });
}

/** Where dabs, sprinkles and toppings go on the picture of an order: round the middle, where every shape has cookie. */
const spread = (i: number, reach: number): Spot => ({ x: 200 + Math.cos(i * 2.4) * reach * Math.sqrt((i + 0.6) / 10), y: 205 + Math.sin(i * 2.4) * reach * Math.sqrt((i + 0.6) / 10) });

let example: { canvas: HTMLCanvasElement; icings: Icings; pen: Pen } | null = null;
/** What the customer has in mind, `size` pixels square. */
export function paintOrder(canvas: HTMLCanvasElement, order: Order): void {
  example ??= { ...sheet(), icings: new Icings() };
  const { icings, pen } = example;
  icings.clear();
  if (order.cover === 'frosted') icings.pipe(order.icing, { x: 0, y: 200 }, { x: 400, y: 200 }, 420);
  else for (let i = 0; i < 4; i++) icings.pipe(order.icing, spread(i * 2 + 1, 80), spread(i * 2 + 1, 80), 40);
  const marks: Mark[] = [];
  const drops = { none: 0, few: 5, loads: 26 }[order.sprinkles];
  if (drops) marks.push({ kind: 'sprinkles', drops: Array.from({ length: drops }, (_, i) => ({ ...spread(i + 0.4, order.sprinkles === 'few' ? 110 : 66), angle: i * 1.9, color: SPRINKLE_COLORS[i % SPRINKLE_COLORS.length]! })) });
  for (let i = 0; i < (order.topping?.count ?? 0); i++) marks.push({ kind: 'topping', topping: order.topping!.kind, at: { x: 200, y: 160 + i * 40 } });
  pen.clearRect(0, 0, BOARD, BOARD);
  paintCookie(pen, { shape: order.shape, icings, marks });
  shrink(canvas, example.canvas);
}

/** Copy a big picture of a cookie into a small canvas, all of it. */
export function shrink(canvas: HTMLCanvasElement, from: HTMLCanvasElement): void {
  const pen = canvas.getContext('2d')!;
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(from, 0, 0, canvas.width, canvas.height);
}
