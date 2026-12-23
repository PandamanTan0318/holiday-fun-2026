/** Small drawing helpers shared by everything on the street. */
export type Pen = CanvasRenderingContext2D;
export type Point = readonly [number, number];

export const TAU = Math.PI * 2;

export function ellipse(pen: Pen, x: number, y: number, rx: number, ry = rx, turn = 0): void {
  pen.beginPath();
  pen.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
  pen.fill();
}

export function trace(pen: Pen, points: readonly Point[], close = false): void {
  pen.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
  if (close) pen.closePath();
}

export function shape(pen: Pen, colour: string, points: readonly Point[]): void {
  pen.fillStyle = colour;
  trace(pen, points, true);
  pen.fill();
}

/** A steady number from 0 to 1 for a place, so that details never flicker. */
export function speck(a: number, b = 0, c = 0): number {
  let h = Math.imul(a + 101, 374761393) ^ Math.imul(b + 53, 668265263) ^ Math.imul(c + 17, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
