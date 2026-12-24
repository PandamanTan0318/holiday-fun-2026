export type Pen = CanvasRenderingContext2D;

/** Printed from cut lino: flat inks, a thick black line, and pale nicks where the cutter went. */
export const INK = '#1d161c';
export const PAPER = '#fbf0da';
export const RED = '#d8382a';
export const GREEN = '#1f6f52';
export const GOLD = '#f1b434';
export const BLUE = '#2f6c9c';
export const PINK = '#f3a893';
export const WOOD = '#b06a35';
export const DARK = '#6b3b25';
export const STEEL = '#a9b6bd';
export const STONE = '#d9d2c3';
export const ICE = '#cfe9ef';

/** How thick the black line is. */
const LINE = 5;

const path = (pen: Pen, points: readonly number[]): void => {
  pen.beginPath();
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!);
  pen.closePath();
};
const finish = (pen: Pen, colour: string, line = LINE): void => {
  pen.fillStyle = colour;
  pen.fill();
  if (!line) return;
  pen.strokeStyle = INK;
  pen.lineWidth = line;
  pen.lineJoin = pen.lineCap = 'round';
  pen.stroke();
};
/** A cut shape, given as x, y, x, y. */
export function cut(pen: Pen, colour: string, ...points: number[]): void {
  path(pen, points);
  finish(pen, colour);
}
/** The same, with a finer line, for small leaves. */
export function leaf(pen: Pen, colour: string, ...points: number[]): void {
  path(pen, points);
  finish(pen, colour, 2.5);
}
/** A colour with no line round it. */
export function flat(pen: Pen, colour: string, ...points: number[]): void {
  path(pen, points);
  finish(pen, colour, 0);
}
export function box(pen: Pen, colour: string, x: number, y: number, w: number, h: number, round = 3): void {
  pen.beginPath();
  pen.roundRect(x, y, w, h, round);
  finish(pen, colour);
}
export function disc(pen: Pen, colour: string, x: number, y: number, rx: number, ry = rx, line = LINE): void {
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  finish(pen, colour, line);
}
/** Any other shape, drawn by hand between here and the ink. */
export function shape(pen: Pen, colour: string, draw: (pen: Pen) => void, line = LINE): void {
  pen.beginPath();
  draw(pen);
  finish(pen, colour, line);
}
export function line(pen: Pen, colour: string, wide: number, ...points: number[]): void {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!);
  pen.stroke();
}
export function arc(pen: Pen, colour: string, wide: number, x: number, y: number, r: number, from: number, to: number): void {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.arc(x, y, r, from * Math.PI * 2, to * Math.PI * 2);
  pen.stroke();
}
/** Nicks: short tapering cuts, side by side, that let the paper through. */
export function nicks(pen: Pen, colour: string, x: number, y: number, many: number, dx: number, dy: number, lx: number, ly: number, wide = 4): void {
  pen.fillStyle = colour;
  for (let i = 0; i < many; i++) {
    const long = 0.7 + 0.3 * Math.sin(i * 2.7 + x);
    const px = x + dx * i;
    const py = y + dy * i;
    const size = Math.hypot(lx, ly) || 1;
    const nx = (-ly / size) * wide * 0.5;
    const ny = (lx / size) * wide * 0.5;
    pen.beginPath();
    pen.moveTo(px + nx, py + ny);
    pen.lineTo(px + lx * long, py + ly * long);
    pen.lineTo(px - nx, py - ny);
    pen.fill();
  }
}
/** The same number from 0 to 1 every time for the same seed. */
export function chance(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
