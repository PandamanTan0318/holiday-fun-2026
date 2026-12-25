/** The chart is this many units each way. */
export const SIZE = 800;
const STEP = 5;
const ACROSS = SIZE / STEP + 1;

export type Point = readonly [x: number, y: number];

/** Bethlehem’s in the hills, which is most of the trouble. x, y, how high, how wide, how deep. */
const HILLS: readonly (readonly [number, number, number, number, number])[] = [
  [640, 130, 100, 150, 105], // the town
  [500, 70, 40, 90, 70],
  [735, 300, 62, 85, 110],
  [560, 285, 46, 70, 52],
  [330, 215, 66, 75, 52], // the inn
  [225, 150, 40, 60, 44],
  [395, 430, 58, 60, 42], // the post office
  [180, 420, 64, 58, 66], // the shepherds’ fields
  [625, 560, 60, 88, 48],
  [310, 640, 60, 78, 46],
  [505, 700, 40, 62, 40],
  [90, 660, 30, 60, 70],
  [90, 60, 36, 80, 60],
  // And the valley, which stays dry the longest it can.
  [330, 620, 13, 270, 130],
  [140, 230, 12, 130, 160],
];

function rise(x: number, y: number): number {
  let high = 0;
  for (const [hx, hy, top, wide, deep] of HILLS) high += top * Math.exp(-(((x - hx) / wide) ** 2) - ((y - hy) / deep) ** 2);
  return high + Math.sin(x / 19 + Math.sin(y / 31) * 2) * 1.7 + Math.sin(y / 15 + Math.sin(x / 23) * 2) * 1.7 + Math.sin((x + y) / 9) * 0.6;
}
const HEIGHTS = Float32Array.from({ length: ACROSS * ACROSS }, (_, i) => rise((i % ACROSS) * STEP, Math.floor(i / ACROSS) * STEP));

/** How high the ground is, whether or not there’s sea on it. */
export function height(x: number, y: number): number {
  const [fx, fy] = [Math.min(ACROSS - 1.001, Math.max(0, x / STEP)), Math.min(ACROSS - 1.001, Math.max(0, y / STEP))];
  const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
  const [ax, ay] = [fx - ix, fy - iy];
  const at = iy * ACROSS + ix;
  return (HEIGHTS[at]! * (1 - ax) + HEIGHTS[at + 1]! * ax) * (1 - ay) + (HEIGHTS[at + ACROSS]! * (1 - ax) + HEIGHTS[at + ACROSS + 1]! * ax) * ay;
}

/** Room for a ship. Off the edge of the chart counts as sea. */
export function sails(sea: number, x: number, y: number, room = 12): boolean {
  if (height(x, y) > sea) return false;
  for (let i = 0; i < 8; i++) if (height(x + Math.cos((i * Math.PI) / 4) * room, y + Math.sin((i * Math.PI) / 4) * room) > sea) return false;
  return true;
}
export const onChart = (x: number, y: number, margin = 0): boolean => x >= margin && y >= margin && x <= SIZE - margin && y <= SIZE - margin;

/** What’s for landing where. Each has a colour and a shape. */
export type Goods = 'holly' | 'berry' | 'star' | 'frost';

export interface Berth {
  readonly goods: Goods;
  /** Where the jetty leaves the shore, and the end of it, where ships go. */
  readonly foot: Point;
  readonly end: Point;
}

/** A jetty out from a hill, in this direction, from wherever the shore is by now. */
export function jetty(sea: number, goods: Goods, [x, y]: Point, degrees: number): Berth {
  const [dx, dy] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  let out = 0;
  while (height(x + dx * out, y + dy * out) > sea && out < SIZE) out++;
  let end = out + 26;
  while (!sails(sea, x + dx * end, y + dy * end, 16) && end < out + 90) end++;
  return { goods, foot: [x + dx * (out - 6), y + dy * (out - 6)], end: [x + dx * end, y + dy * end] };
}

const CELL = 20;
const CELLS = SIZE / CELL;
/** The shortest way by water, as a line to follow. Null if there isn’t one. */
export function route(sea: number, from: Point, to: Point): readonly Point[] | null {
  const cell = ([x, y]: Point): number => {
    const [cx, cy] = [x, y].map((at) => Math.min(CELLS - 1, Math.max(0, Math.floor(at / CELL)))) as [number, number];
    return cy * CELLS + cx;
  };
  const middle = (at: number): Point => [((at % CELLS) + 0.5) * CELL, (Math.floor(at / CELLS) + 0.5) * CELL];
  const clear = ([ax, ay]: Point, [bx, by]: Point): boolean => {
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 6);
    // Wherever it starts and stops is allowed to be a bit close in.
    for (let i = 1; i < steps; i++) if (!sails(sea, ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps, i < 3 || i > steps - 3 ? 1 : 13)) return false;
    return true;
  };
  const [start, goal] = [cell(from), cell(to)];
  const cost = new Float32Array(CELLS * CELLS).fill(Infinity);
  const before = new Int32Array(CELLS * CELLS).fill(-1);
  const open = new Set([start]);
  cost[start] = 0;
  const [gx, gy] = middle(goal);
  while (open.size) {
    let at = -1;
    let least = Infinity;
    for (const one of open) {
      const [x, y] = middle(one);
      const guess = cost[one]! + Math.hypot(gx - x, gy - y);
      if (guess < least) [at, least] = [one, guess];
    }
    if (at === goal) break;
    open.delete(at);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const [x, y] = [(at % CELLS) + dx, Math.floor(at / CELLS) + dy];
      if ((!dx && !dy) || x < 0 || y < 0 || x >= CELLS || y >= CELLS) continue;
      const next = y * CELLS + x;
      if (next !== goal && !sails(sea, ...middle(next), 13)) continue;
      const far = cost[at]! + Math.hypot(dx, dy) * CELL;
      if (far < cost[next]!) {
        cost[next] = far;
        before[next] = at;
        open.add(next);
      }
    }
  }
  if (goal !== start && before[goal] === -1) return null;
  const cells: Point[] = [to];
  for (let at = before[goal]!; at !== -1 && at !== start; at = before[at]!) cells.unshift(middle(at));
  // Straighten it out.
  const line: Point[] = [];
  let here = from;
  for (let i = 0; i < cells.length; ) {
    let far = i;
    for (let j = cells.length - 1; j > i; j--) if (clear(here, cells[j]!)) {
      far = j;
      break;
    }
    here = cells[far]!;
    line.push(here);
    i = far + 1;
  }
  return line;
}
