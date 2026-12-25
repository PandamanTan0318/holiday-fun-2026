import { CRAYONS, RUBBER, SHEET, WIDTHS, type Drawing } from './strokes';

/** The sheet, looked at from across the room: this many squares each way. */
export const SQUARES = 100;
const EMPTY = -1;

/** Which crayon is on top in every square, or −1. */
export function squint(drawing: Drawing): Int8Array {
  const grid = new Int8Array(SQUARES * SQUARES).fill(EMPTY);
  const cell = SHEET / SQUARES;
  for (const { colour, width, points } of drawing) {
    const reach = Math.max(0.6, WIDTHS[width]! / 2 / cell);
    const ink = colour === RUBBER ? EMPTY : colour;
    const dab = (x: number, y: number): void => {
      for (let row = Math.max(0, Math.ceil(y - reach - 0.5)); row <= Math.min(SQUARES - 1, y + reach - 0.5); row++) {
        for (let column = Math.max(0, Math.ceil(x - reach - 0.5)); column <= Math.min(SQUARES - 1, x + reach - 0.5); column++) {
          if ((column + 0.5 - x) ** 2 + (row + 0.5 - y) ** 2 <= reach * reach) grid[row * SQUARES + column] = ink;
        }
      }
    };
    let [x, y] = [points[0]! / cell, points[1]! / cell];
    dab(x, y);
    for (let i = 2; i < points.length; i += 2) {
      const [nx, ny] = [points[i]! / cell, points[i + 1]! / cell];
      const steps = Math.ceil(Math.hypot(nx - x, ny - y) / 0.5);
      for (let step = 1; step <= steps; step++) dab(x + ((nx - x) * step) / steps, y + ((ny - y) * step) / steps);
      [x, y] = [nx, ny];
    }
  }
  return grid;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** What anybody would notice about a drawing. */
export interface Look {
  /** Around everything on the sheet, in sheet units. */
  readonly box: Box;
  /** How much of the sheet has crayon on, 0 to 1. */
  readonly ink: number;
  /** The crayon there’s most of, not counting black or white unless there’s nothing else. */
  readonly main: number;
  /** How much of the coloured part is that one. */
  readonly share: number;
  /** Crayons that can be seen, the most used first. */
  readonly colours: readonly number[];
  /** Separate bits, not counting specks. */
  readonly bits: number;
  readonly strokes: number;
}

/** Null if there’s nothing there to look at. */
export function look(drawing: Drawing): Look | null {
  const grid = squint(drawing);
  const tally: number[] = CRAYONS.map(() => 0);
  let [left, top, right, bottom, ink] = [SQUARES, SQUARES, -1, -1, 0];
  grid.forEach((colour, i) => {
    if (colour === EMPTY) return;
    ink++;
    tally[colour]!++;
    const [x, y] = [i % SQUARES, Math.floor(i / SQUARES)];
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  });
  if (!ink) return null;
  const colours = tally.map((many, colour) => ({ many, colour })).filter(({ many }) => many > Math.max(2, ink * 0.01)).sort((a, b) => b.many - a.many).map(({ colour }) => colour);
  const bright = colours.filter((colour) => colour !== 0 && colour !== 9);
  const main = bright[0] ?? colours[0] ?? 0;
  const over = bright.length ? bright : colours;
  const cell = SHEET / SQUARES;
  return {
    box: { x: left * cell, y: top * cell, w: (right - left + 1) * cell, h: (bottom - top + 1) * cell },
    ink: ink / grid.length,
    main,
    share: tally[main]! / Math.max(1, over.reduce((sum, colour) => sum + tally[colour]!, 0)),
    colours,
    bits: bits(grid),
    strokes: drawing.filter(({ colour }) => colour !== RUBBER).length,
  };
}

function bits(grid: Int8Array): number {
  const seen = new Uint8Array(grid.length);
  let many = 0;
  for (let start = 0; start < grid.length; start++) {
    if (seen[start] || grid[start] === EMPTY) continue;
    let size = 0;
    const next = [start];
    seen[start] = 1;
    while (next.length) {
      const i = next.pop()!;
      size++;
      const x = i % SQUARES;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const to = i + dy * SQUARES + dx;
          if (x + dx < 0 || x + dx >= SQUARES || to < 0 || to >= grid.length || seen[to] || grid[to] === EMPTY) continue;
          seen[to] = 1;
          next.push(to);
        }
      }
    }
    if (size > 4) many++;
  }
  return many;
}

/** Every square within `reach` of one that’s set. */
function spread(from: Uint8Array, reach: number): Uint8Array {
  const to = new Uint8Array(from.length);
  from.forEach((set, i) => {
    if (!set) return;
    const [x, y] = [i % SQUARES, Math.floor(i / SQUARES)];
    for (let row = Math.max(0, y - reach); row <= Math.min(SQUARES - 1, y + reach); row++) {
      for (let column = Math.max(0, x - reach); column <= Math.min(SQUARES - 1, x + reach); column++) {
        if ((column - x) ** 2 + (row - y) ** 2 <= reach * reach + 0.5) to[row * SQUARES + column] = 1;
      }
    }
  });
  return to;
}

/** Squares that are paper once it’s cut out: everything drawn on, and everything closed in by it. */
export function cutout(drawing: Drawing): Uint8Array {
  // Lines that nearly meet count as meeting. Hardly anybody closes a circle.
  const wall = spread(Uint8Array.from(squint(drawing), (colour) => (colour === EMPTY ? 0 : 1)), 3);
  const outside = new Uint8Array(wall.length);
  const next: number[] = [];
  const reach = (i: number): void => {
    if (wall[i] || outside[i]) return;
    outside[i] = 1;
    next.push(i);
  };
  for (let i = 0; i < SQUARES; i++) for (const edge of [i, (SQUARES - 1) * SQUARES + i, i * SQUARES, i * SQUARES + SQUARES - 1]) reach(edge);
  while (next.length) {
    const i = next.pop()!;
    const x = i % SQUARES;
    if (x > 0) reach(i - 1);
    if (x < SQUARES - 1) reach(i + 1);
    if (i >= SQUARES) reach(i - SQUARES);
    if (i < wall.length - SQUARES) reach(i + SQUARES);
  }
  return spread(outside, 2).map((out) => (out ? 0 : 1));
}
