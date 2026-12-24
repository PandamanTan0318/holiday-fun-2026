import type { Colour, HairColour } from './looks';

export type Pen = CanvasRenderingContext2D;

/** Everything is drawn with one ink and filled in flat, like a picture book. */
export const INK = '#26304d';
export const SNOW = '#f2f6fa';
export const SHADE = '#cddcea';
export const PAINT: Record<Colour, string> = {
  red: '#e2432f', yellow: '#f7bf32', green: '#2f8a5b', blue: '#3a86c8', pink: '#f295ad', orange: '#f08128', purple: '#8250a3', white: '#fbf8ef', black: '#434a63',
};
export const HAIR: Record<HairColour, string> = { brown: '#7a4a2c', black: '#2d2b38', blond: '#edc25e', ginger: '#dd6a24', white: '#f3f1ec' };
export const SKIN = ['#fbd9bd', '#f1bf96', '#d2965f', '#a56a3e', '#714628'] as const;

/** Fill a shape and draw round it. */
export function shape(pen: Pen, path: string | Path2D, fill: string | null, line = 1.5): void {
  const drawn = typeof path === 'string' ? cached(path) : path;
  if (fill) {
    pen.fillStyle = fill;
    pen.fill(drawn);
  }
  if (line) {
    pen.strokeStyle = INK;
    pen.lineWidth = line;
    pen.stroke(drawn);
  }
}
const paths = new Map<string, Path2D>();
function cached(path: string): Path2D {
  let drawn = paths.get(path);
  if (!drawn) {
    // Whatever moves makes new paths all the time.
    if (paths.size > 5000) paths.clear();
    paths.set(path, (drawn = new Path2D(path)));
  }
  return drawn;
}

export function round(pen: Pen, x: number, y: number, rx: number, ry: number, fill: string | null, line = 1.5): void {
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) {
    pen.fillStyle = fill;
    pen.fill();
  }
  if (line) {
    pen.strokeStyle = INK;
    pen.lineWidth = line;
    pen.stroke();
  }
}
export function box(pen: Pen, x: number, y: number, wide: number, high: number, fill: string | null, line = 1.5): void {
  if (fill) {
    pen.fillStyle = fill;
    pen.fillRect(x, y, wide, high);
  }
  if (line) {
    pen.strokeStyle = INK;
    pen.lineWidth = line;
    pen.strokeRect(x, y, wide, high);
  }
}
export function stroke(pen: Pen, path: string, colour: string, line: number): void {
  pen.strokeStyle = colour;
  pen.lineWidth = line;
  pen.stroke(cached(path));
}
/** A line of colour with ink on both sides. */
export function rod(pen: Pen, path: string, colour: string, line: number): void {
  stroke(pen, path, INK, line + 2.4);
  stroke(pen, path, colour, line);
}
export function begin(pen: Pen): void {
  pen.lineJoin = pen.lineCap = 'round';
}
