/** Everything here is cut out of coloured paper. These are the scissors. */
export const INK = '#17140f';
export const WHITE = '#fffaf0';
export const SHADE = '#cfe3ee';
export const RED = '#e23a2e';
export const PINK = '#e0317e';
export const ORANGE = '#f58a1f';
export const YELLOW = '#f9c22b';
export const GREEN = '#178a4c';
export const LEAF = '#86bd2b';
export const BLUE = '#1f56c4';
export const SKY = '#6cbbe8';
export const PLUM = '#5c2a83';
export const BROWN = '#7a3e1d';
export const TAN = '#c98a45';
export const GREY = '#8d8a94';

export interface Cut {
  readonly fill: string;
  readonly d: string;
}
export interface Group {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** Across only, so -1 faces the other way. */
  readonly way: 1 | -1;
  readonly turn: number;
  readonly name?: string;
  readonly art: readonly Art[];
}
export type Art = Cut | Group;

export const cut = (fill: string, ...d: string[]): Cut => ({ fill, d: d.join('') });
export const put = (art: readonly Art[], x: number, y: number, { size = 1, way = 1, turn = 0, name }: { size?: number; way?: 1 | -1; turn?: number; name?: string } = {}): Group => ({ art, x, y, size, way, turn, name });

const n = (number: number): string => String(Math.round(number * 10) / 10);
export const round = (x: number, y: number, r: number, tall = r): string => `M${n(x - r)} ${n(y)}a${n(r)} ${n(tall)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(tall)} 0 1 0 ${n(-r * 2)} 0z`;
export const box = (x: number, y: number, w: number, h: number): string => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
/** A leaf from one point to another, `fat` across the middle. */
export function leaf(x1: number, y1: number, x2: number, y2: number, fat: number): string {
  const long = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [mx, my, px, py] = [(x1 + x2) / 2, (y1 + y2) / 2, (-(y2 - y1) / long) * fat, ((x2 - x1) / long) * fat];
  return `M${n(x1)} ${n(y1)}Q${n(mx + px)} ${n(my + py)} ${n(x2)} ${n(y2)}Q${n(mx - px)} ${n(my - py)} ${n(x1)} ${n(y1)}z`;
}
/** A strip with a scalloped edge along the bottom, or the top when it’s negative. */
export function scallops(x: number, y: number, w: number, many: number, deep: number, band = 3): string {
  const each = w / many;
  let d = `M${n(x)} ${n(y - Math.sign(deep) * band)}H${n(x + w)}V${n(y)}`;
  for (let i = many; i > 0; i--) d += `Q${n(x + (i - 0.5) * each)} ${n(y + deep * 2)} ${n(x + (i - 1) * each)} ${n(y)}`;
  return `${d}z`;
}
/** A strip with teeth, for grass and fur and roofs. */
export function teeth(x: number, y: number, w: number, many: number, deep: number, band = 3): string {
  const each = w / many;
  let d = `M${n(x)} ${n(y - Math.sign(deep) * band)}H${n(x + w)}V${n(y)}`;
  for (let i = many; i > 0; i--) d += `L${n(x + (i - 0.5) * each)} ${n(y + deep)}L${n(x + (i - 1) * each)} ${n(y)}`;
  return `${d}z`;
}
export function flower(x: number, y: number, r: number, petals: string, middle: string, many = 6): Cut[] {
  let d = '';
  for (let i = 0; i < many; i++) {
    const turn = (i / many) * Math.PI * 2 - Math.PI / 2;
    d += leaf(x, y, x + Math.cos(turn) * r, y + Math.sin(turn) * r, r * 0.55);
  }
  return [cut(petals, d), cut(middle, round(x, y, r * 0.28))];
}

const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
export function svg(art: readonly Art[]): string {
  return art
    .map((bit) => {
      if ('d' in bit) return `<path fill="${bit.fill}" d="${bit.d}"/>`;
      const { x, y, size, way, turn, name } = bit;
      return `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${size !== 1 || way < 0 ? ` scale(${size * way} ${size})` : ''}">${name ? `<g class="${escape(name)}">${svg(bit.art)}</g>` : svg(bit.art)}</g>`;
    })
    .join('');
}
const kept = new Map<string, Path2D>();
/** The same art on a canvas, for the globe on the home page. */
export function paint(pen: CanvasRenderingContext2D, art: readonly Art[]): void {
  for (const bit of art) {
    if ('d' in bit) {
      let path = kept.get(bit.d);
      if (!path) kept.set(bit.d, (path = new Path2D(bit.d)));
      pen.fillStyle = bit.fill;
      pen.fill(path);
      continue;
    }
    pen.save();
    pen.translate(bit.x, bit.y);
    pen.rotate((bit.turn * Math.PI) / 180);
    pen.scale(bit.size * bit.way, bit.size);
    paint(pen, bit.art);
    pen.restore();
  }
}
