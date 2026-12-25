/** A drawing is a list of crayon strokes on a sheet this many units square. */
export const SHEET = 1000;
/** Past this a drawing won’t take any more. It’s a lot. */
export const MOST_POINTS = 4000;
/** A stroke that’s got this long is put away, and the next begins where it stopped. */
export const LONGEST = 450;

export const CRAYONS = [
  { name: 'Black', hex: '#2b2624' },
  { name: 'Red', hex: '#d9352b' },
  { name: 'Orange', hex: '#f0862a' },
  { name: 'Yellow', hex: '#f8c928' },
  { name: 'Green', hex: '#3b9a50' },
  { name: 'Blue', hex: '#2f72c8' },
  { name: 'Purple', hex: '#7d4bab' },
  { name: 'Brown', hex: '#86532c' },
  { name: 'Pink', hex: '#f29ba4' },
  { name: 'White', hex: '#fffdf6' },
] as const;
export const RUBBER = -1;

/** The point of the crayon, the blunt end, and the whole side of it. */
export const WIDTHS = [14, 34, 96] as const;
export const WIDTH_NAMES = ['Fine', 'Blunt', 'Side of the crayon'] as const;

export interface Stroke {
  /** Which of `CRAYONS`, or `RUBBER`. */
  readonly colour: number;
  /** Which of `WIDTHS`. */
  readonly width: number;
  /** x, y, x, y, in whole units. */
  readonly points: readonly number[];
}
export type Drawing = readonly Stroke[];

export const pointsIn = (drawing: Drawing): number => drawing.reduce((sum, { points }) => sum + points.length / 2, 0);

/** The same line with fewer points in it, none more than `slack` units out. */
export function simplify(points: readonly number[], slack = 2): number[] {
  const many = points.length / 2;
  if (many < 3) return [...points];
  const keep = new Uint8Array(many);
  keep[0] = keep[many - 1] = 1;
  const spans: [number, number][] = [[0, many - 1]];
  while (spans.length) {
    const [from, to] = spans.pop()!;
    const [ax, ay] = [points[from * 2]!, points[from * 2 + 1]!];
    const [dx, dy] = [points[to * 2]! - ax, points[to * 2 + 1]! - ay];
    const long = dx * dx + dy * dy;
    let [worst, at] = [slack * slack, -1];
    for (let i = from + 1; i < to; i++) {
      const [px, py] = [points[i * 2]! - ax, points[i * 2 + 1]! - ay];
      const along = long ? Math.max(0, Math.min(1, (px * dx + py * dy) / long)) : 0;
      const off = (px - along * dx) ** 2 + (py - along * dy) ** 2;
      if (off > worst) [worst, at] = [off, i];
    }
    if (at < 0) continue;
    keep[at] = 1;
    spans.push([from, at], [at, to]);
  }
  return points.filter((_, i) => keep[i >> 1]);
}

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const clamp = (value: number): number => Math.max(0, Math.min(SHEET, Math.round(value)));

/** Two letters for a number, so a drawing takes up very little room. */
export function encode(drawing: Drawing): string {
  return drawing
    .map(({ colour, width, points }) => `${colour === RUBBER ? 'x' : colour}${width}${points.map((value) => DIGITS[clamp(value) >> 6]! + DIGITS[clamp(value) & 63]!).join('')}`)
    .join('.');
}
/** Whatever can’t be read is left out. */
export function decode(text: unknown): Drawing {
  if (typeof text !== 'string' || !text) return [];
  const strokes: Stroke[] = [];
  // The last stroke can go over.
  let room = (MOST_POINTS + LONGEST * 2) * 2;
  for (const part of text.split('.')) {
    if (!/^[x0-9][0-2]([\w-]{4})+$/.test(part)) continue;
    const points: number[] = [];
    for (let i = 2; i < part.length; i += 2) points.push(clamp(DIGITS.indexOf(part[i]!) * 64 + DIGITS.indexOf(part[i + 1]!)));
    room -= points.length;
    if (room < 0) break;
    strokes.push({ colour: part[0] === 'x' ? RUBBER : Number(part[0]), width: Number(part[1]), points });
  }
  return strokes;
}
