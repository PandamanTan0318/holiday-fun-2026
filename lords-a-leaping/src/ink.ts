export type Pen = CanvasRenderingContext2D;

export const GLAZE = '#f4f7fc';
export const PALE = '#d3dff2';
export const WASH = '#a9c0e6';
export const MID = '#6384c8';
export const COBALT = '#2f51a8';
export const DEEP = '#152664';
export const GOLD = '#d3a03c';
export const RED = '#cc2233';
export const CRUST = '#d9964a';
export const PINK = '#f3bfa4';

/** A number that looks random and is always the same. */
export function chance(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
export function oval(pen: Pen, x: number, y: number, wide: number, high: number, fill: string | null, line: string | null = null, turn = 0): void {
  pen.beginPath();
  pen.ellipse(x, y, Math.max(0, wide), Math.max(0, high), turn, 0, Math.PI * 2);
  ink(pen, fill, line);
}
/** Joins up the dots: x, y, x, y. */
export function flat(pen: Pen, fill: string | null, line: string | null, ...at: number[]): void {
  pen.beginPath();
  for (let i = 0; i < at.length; i += 2) pen.lineTo(at[i]!, at[i + 1]!);
  pen.closePath();
  ink(pen, fill, line);
}
export function trace(pen: Pen, line: string, wide: number, ...at: number[]): void {
  pen.beginPath();
  for (let i = 0; i < at.length; i += 2) pen.lineTo(at[i]!, at[i + 1]!);
  pen.strokeStyle = line;
  pen.lineWidth = wide;
  pen.stroke();
}
/** For anything with curves in it. */
export function path(pen: Pen, d: string, fill: string | null, line: string | null = null): void {
  const shape = new Path2D(d);
  if (fill) {
    pen.fillStyle = fill;
    pen.fill(shape);
  }
  if (line) {
    pen.strokeStyle = line;
    pen.stroke(shape);
  }
}
function ink(pen: Pen, fill: string | null, line: string | null): void {
  if (fill) {
    pen.fillStyle = fill;
    pen.fill();
  }
  if (line) {
    pen.strokeStyle = line;
    pen.stroke();
  }
}
/** Draws something moved, scaled and turned, and puts the pen back. */
export function at(pen: Pen, x: number, y: number, scale: number, turn: number, draw: () => void, flip = false): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.scale(flip ? -scale : scale, scale);
  draw();
  pen.restore();
}
