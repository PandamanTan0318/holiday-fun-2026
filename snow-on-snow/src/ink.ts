export type Pen = CanvasRenderingContext2D;

/** The inks this is printed in. */
export const INK = '#16213f';
export const BLUE = '#2c5a86';
export const SKY = '#7fb0c9';
export const PALE = '#eef6f9';
export const RED = '#d5402b';
export const GOLD = '#f0b63a';
export const GREEN = '#2b6a57';
export const PINK = '#f2b8a0';
export const BROWN = '#7a4530';

/** Fills a shape given as x, y, x, y. */
export function cut(pen: Pen, colour: string, ...points: number[]): void {
  pen.fillStyle = colour;
  pen.beginPath();
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!);
  pen.fill();
}
export function box(pen: Pen, colour: string, x: number, y: number, w: number, h: number): void {
  pen.fillStyle = colour;
  pen.fillRect(x, y, w, h);
}
export function blob(pen: Pen, colour: string, x: number, y: number, rx: number, ry = rx, turn = 0): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  pen.fill();
}
export function line(pen: Pen, colour: string, wide: number, ...points: number[]): void {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!);
  pen.stroke();
}
/** Part of a ring. Angles in turns, from three o’clock and going clockwise. */
export function arc(pen: Pen, colour: string, wide: number, x: number, y: number, r: number, from = 0, to = 1): void {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.arc(x, y, r, from * Math.PI * 2, to * Math.PI * 2);
  pen.stroke();
}
/** The same number from 0 to 1 every time for the same seed. */
export function chance(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
