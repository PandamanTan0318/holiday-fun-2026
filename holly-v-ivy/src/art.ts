import { count, holder, inSun, singing, type Leaf, type Match, type Side } from './rules';
import type { Pane, Wall } from './wall';

export type Pen = CanvasRenderingContext2D;
export const INK = '#1d2433';
const STONE = ['#d9c8a2', '#d3c098', '#ddceab', '#cfbc94', '#d6c49f'] as const;
const IVY = { leaf: '#7f9f3f', light: '#a9c063', vein: '#e9edc0', stem: '#7a5a32', edge: '#2f4420' } as const;
const HOLLY = { leaf: '#1f5a49', light: '#3a7d66', vein: '#8fbfa4', stem: '#4b3527', edge: '#0f2c26', berry: '#c3342b' } as const;
const GLASS: Readonly<Record<Side | 'none', readonly string[]>> = {
  none: ['#5b6b80', '#66778c', '#536278', '#708196'],
  ivy: ['#cfd65a', '#8fbf4d', '#f3e08a', '#5fa05a'],
  holly: ['#d9483b', '#f0a53a', '#b32a44', '#f7d27a'],
};
/** The same muddle every time, from 0 to 1. */
export const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Where things are, for a wall drawn with stones this big. */
export interface Lay {
  readonly size: number;
  readonly left: number;
  readonly top: number;
}
const ROOT3 = Math.sqrt(3);
export const spot = (wall: Wall, at: number, lay: Lay): readonly [number, number] => {
  const x = at % wall.wide;
  const y = Math.floor(at / wall.wide);
  return [lay.left + (x + 0.5 + (y % 2) / 2) * ROOT3 * lay.size, lay.top + (y * 1.5 + 1) * lay.size];
};
/** How many stones’ worth across and down it all comes to, with room for snow on top and ground underneath. */
export const span = (wall: Wall): readonly [number, number] => [(wall.wide + 0.5) * ROOT3, wall.high * 1.5 + 0.5];

export function hex(path: Path2D, x: number, y: number, size: number): void {
  for (let i = 0; i < 6; i += 1) {
    const turn = (Math.PI / 3) * i - Math.PI / 2;
    path[i ? 'lineTo' : 'moveTo'](x + Math.cos(turn) * size, y + Math.sin(turn) * size);
  }
  path.closePath();
}

/** An ivy leaf, a unit long, growing up from its stalk. */
const IVY_LEAF = new Path2D('M0 0C-.1 -.06 -.26 -.02 -.4 .06C-.42 -.08 -.52 -.2 -.62 -.28C-.48 -.32 -.38 -.38 -.32 -.48C-.36 -.6 -.4 -.66 -.44 -.76C-.28 -.74 -.2 -.76 -.14 -.82C-.1 -.94 -.06 -1.04 0 -1.14C.06 -1.04 .1 -.94 .14 -.82C.2 -.76 .28 -.74 .44 -.76C.4 -.66 .36 -.6 .32 -.48C.38 -.38 .48 -.32 .62 -.28C.52 -.2 .42 -.08 .4 .06C.26 -.02 .1 -.06 0 0z');
const IVY_VEINS = new Path2D('M0 0V-.94M0 -.12L-.46 -.24M0 -.12L.46 -.24M0 -.34L-.32 -.64M0 -.34L.32 -.64');
const HOLLY_LEAF = new Path2D('M0 .04C-.06 -.04 -.16 -.04 -.32 .02C-.26 -.14 -.24 -.22 -.26 -.3C-.34 -.3 -.38 -.3 -.48 -.26C-.38 -.42 -.34 -.5 -.32 -.58C-.36 -.6 -.42 -.6 -.5 -.58C-.36 -.74 -.28 -.82 -.22 -.9C-.12 -1 -.06 -1.1 0 -1.26C.06 -1.1 .12 -1 .22 -.9C.28 -.82 .36 -.74 .5 -.58C.42 -.6 .36 -.6 .32 -.58C.34 -.5 .38 -.42 .48 -.26C.38 -.3 .34 -.3 .26 -.3C.24 -.22 .26 -.14 .32 .02C.16 -.04 .06 -.04 0 .04z');
const HOLLY_VEINS = new Path2D('M0 0V-1.1M0 -.2L-.2 -.3M0 -.2L.2 -.3M0 -.46L-.24 -.58M0 -.46L.24 -.58M0 -.72L-.16 -.84M0 -.72L.16 -.84');

function leaf(pen: Pen, side: Side, x: number, y: number, long: number, turn: number, wide = 1): void {
  const look = side === 'ivy' ? IVY : HOLLY;
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.scale(long * wide, long);
  const shape = side === 'ivy' ? IVY_LEAF : HOLLY_LEAF;
  pen.lineJoin = 'round';
  pen.strokeStyle = look.edge;
  pen.lineWidth = 0.13;
  pen.stroke(shape);
  pen.fillStyle = look.leaf;
  pen.fill(shape);
  // The light comes from the left, as it does in wallpaper.
  pen.save();
  pen.clip(shape);
  pen.fillStyle = look.light;
  pen.fillRect(-1, -1.4, 1, 1.6);
  pen.restore();
  pen.strokeStyle = look.vein;
  pen.lineWidth = 0.055;
  pen.lineCap = 'round';
  pen.stroke(side === 'ivy' ? IVY_VEINS : HOLLY_VEINS);
  pen.restore();
}
function berry(pen: Pen, x: number, y: number, size: number, fill: string = HOLLY.berry): void {
  pen.beginPath();
  pen.arc(x, y, size, 0, 7);
  pen.fillStyle = fill;
  pen.strokeStyle = INK;
  pen.lineWidth = size * 0.35;
  pen.stroke();
  pen.fill();
  pen.beginPath();
  pen.arc(x - size * 0.3, y - size * 0.35, size * 0.28, 0, 7);
  pen.fillStyle = '#fff8';
  pen.fill();
}
/** One place’s worth of a plant. */
export function sprig(pen: Pen, kind: Exclude<Leaf, null>, x: number, y: number, size: number, seed: number, grown = 1, flip = 1): void {
  if (grown <= 0) return;
  pen.save();
  pen.translate(x, y);
  pen.scale(grown * flip, grown);
  const lean = (hash(seed) - 0.5) * 1.1;
  if (kind === 'ivy') {
    leaf(pen, 'ivy', size * 0.3, size * 0.34, size * 0.62, lean + 2.1);
    leaf(pen, 'ivy', -size * 0.36, size * 0.26, size * 0.58, lean - 1.9);
    leaf(pen, 'ivy', 0, size * 0.18, size * 0.88, lean);
  } else if (kind === 'holly') {
    leaf(pen, 'holly', 0, size * 0.08, size * 0.66, lean + 2.25);
    leaf(pen, 'holly', 0, size * 0.08, size * 0.66, lean - 2.25);
    leaf(pen, 'holly', 0, size * 0.08, size * 0.72, lean);
    for (const [dx, dy] of [[-0.13, 0.02], [0.13, 0.04], [0, 0.22]] as const) berry(pen, dx * size, dy * size, size * 0.12);
  } else {
    for (const way of [-1, 1]) {
      pen.save();
      pen.rotate(way * 0.95 + lean * 0.4);
      pen.beginPath();
      pen.ellipse(0, -size * 0.42, size * 0.17, size * 0.44, 0, 0, 7);
      pen.fillStyle = '#b9c79a';
      pen.strokeStyle = '#52613b';
      pen.lineWidth = size * 0.07;
      pen.stroke();
      pen.fill();
      pen.restore();
    }
    for (const [dx, dy] of [[-0.14, 0.12], [0.14, 0.12], [0, 0.3]] as const) berry(pen, dx * size, dy * size, size * 0.14, '#f6f3e6');
  }
  pen.restore();
}

/** The building, which doesn’t change. */
export function building(pen: Pen, wall: Wall, lay: Lay): void {
  const { size } = lay;
  const cells = wall.wallAt.flatMap((is, at) => (is || wall.panes.some((pane) => pane.cells.includes(at)) ? [at] : []));
  const solid = new Set(cells);
  const all = new Path2D();
  for (const at of cells) hex(all, ...spot(wall, at, lay), size);
  pen.lineJoin = 'round';
  // Its shadow on the wallpaper, then a frame of darker stone.
  pen.save();
  pen.translate(size * 0.18, size * 0.22);
  pen.strokeStyle = '#0b1220aa';
  pen.lineWidth = size * 0.75;
  pen.stroke(all);
  pen.restore();
  for (const [colour, wide] of [[INK, 0.78], ['#8f6f4c', 0.62], ['#b08d61', 0.34]] as const) {
    pen.strokeStyle = colour;
    pen.lineWidth = size * wide;
    pen.stroke(all);
  }
  for (const at of cells) {
    const [x, y] = spot(wall, at, lay);
    const stone = new Path2D();
    hex(stone, x, y, size + 0.5);
    pen.fillStyle = STONE[Math.floor(hash(at) * STONE.length)]!;
    pen.fill(stone);
    pen.strokeStyle = '#a58f66';
    pen.lineWidth = Math.max(1, size * 0.045);
    pen.stroke(stone);
    pen.fillStyle = '#a58f6655';
    for (let i = 0; i < 5; i += 1) pen.fillRect(x + (hash(at * 9 + i) - 0.5) * size, y + (hash(at * 7 + i) - 0.5) * size, size * 0.09, size * 0.05);
  }
  // Snow on anything with nothing above it.
  const { wide } = wall;
  const snow = new Path2D();
  for (const at of cells) {
    const inset = Math.floor(at / wide) % 2;
    const [x, y] = spot(wall, at, lay);
    for (const way of [-1, 1] as const) {
      const over = at - wide + (way < 0 ? inset - 1 : inset);
      const off = way < 0 && at % wide === 0 && !inset;
      if (!off && at >= wide && solid.has(over)) continue;
      const [x1, y1] = [x + way * size * 0.94, y - size * 0.46];
      const [x2, y2] = [x, y - size * 1.06];
      snow.moveTo(x1, y1);
      snow.quadraticCurveTo((x1 + x2) / 2 + way * size * 0.05, (y1 + y2) / 2 - size * 0.2, x2, y2);
    }
  }
  pen.lineCap = 'round';
  for (const [colour, thick] of [[INK, 0.54], ['#f4f1e6', 0.38]] as const) {
    pen.strokeStyle = colour;
    pen.lineWidth = size * thick;
    pen.stroke(snow);
  }
}

/** A window, in whoever’s colours. */
export function glass(pen: Pen, wall: Wall, pane: Pane, lay: Lay, side: Side | null, time: number, singing_: boolean): void {
  const { size } = lay;
  const all = new Path2D();
  for (const at of pane.cells) hex(all, ...spot(wall, at, lay), size * 0.98);
  const [mx, my] = pane.cells.reduce(([a, b], at) => {
    const [x, y] = spot(wall, at, lay);
    return [a + x / pane.cells.length, b + y / pane.cells.length] as const;
  }, [0, 0] as readonly [number, number]);
  pen.save();
  if (side) {
    pen.shadowColor = side === 'ivy' ? '#f4ee9a' : '#ff9a5a';
    pen.shadowBlur = size * (0.7 + (singing_ ? 0.5 * (1 + Math.sin(time * 6)) : 0));
  }
  pen.lineJoin = 'round';
  pen.strokeStyle = INK;
  pen.lineWidth = size * 0.34;
  pen.stroke(all);
  pen.restore();
  pen.strokeStyle = '#efe2bd';
  pen.lineWidth = size * 0.14;
  pen.stroke(all);
  pen.save();
  pen.clip(all);
  const colours = GLASS[side ?? 'none'];
  pen.fillStyle = colours[0]!;
  pen.fill(all);
  const far = size * (1 + pane.cells.length * 0.45);
  const cuts = 6 + Math.min(3, pane.cells.length) * 2;
  pen.strokeStyle = INK;
  pen.lineWidth = Math.max(1, size * 0.07);
  for (let ring = 2; ring >= 0; ring -= 1) {
    const out = far * [0.36, 0.72, 1.3][ring]!;
    for (let i = 0; i < cuts; i += 1) {
      const from = ((i + (ring % 2) / 2) / cuts) * Math.PI * 2;
      pen.beginPath();
      pen.moveTo(mx, my);
      pen.arc(mx, my, out, from, from + (Math.PI * 2) / cuts);
      pen.closePath();
      pen.fillStyle = colours[(i * 3 + ring) % colours.length]!;
      pen.fill();
      pen.stroke();
    }
  }
  pen.fillStyle = '#ffffff22';
  pen.fillRect(mx - far, my - far, far * 0.9, far * 2);
  pen.restore();
  // Who has it, and what it’s worth if that’s more than one.
  const many = pane.worth > 1;
  pen.beginPath();
  pen.arc(mx, my, size * (many && side ? 0.64 : 0.46), 0, 7);
  pen.fillStyle = side ? '#fbf1cf' : '#b9c4cf';
  pen.fill();
  pen.stroke();
  if (side) sprig(pen, side, mx - (many ? size * 0.24 : 0), my, size * (many ? 0.36 : 0.42), 3);
  if (!many) return;
  pen.font = `${size * 0.72}px "Sorts Mill Goudy", serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = INK;
  pen.fillText(String(pane.worth), mx + (side ? size * 0.33 : 0), my + size * 0.03);
}

function stem(pen: Pen, from: readonly [number, number], to: readonly [number, number], size: number, side: Side, bend: number): void {
  pen.beginPath();
  pen.moveTo(...from);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  pen.quadraticCurveTo((from[0] + to[0]) / 2 - dy * bend, (from[1] + to[1]) / 2 + dx * bend, ...to);
  pen.lineCap = 'round';
  pen.strokeStyle = side === 'ivy' ? IVY.edge : HOLLY.edge;
  pen.lineWidth = size * 0.2;
  pen.stroke();
  pen.strokeStyle = side === 'ivy' ? IVY.stem : HOLLY.stem;
  pen.lineWidth = size * 0.11;
  pen.stroke();
}
/** What’s showing at a place, part way through changing. */
export interface Showing {
  readonly kind: Leaf;
  readonly grown: number;
  readonly flip: number;
}
export function plants(pen: Pen, wall: Wall, lay: Lay, showing: (at: number) => Showing, kept: readonly number[]): void {
  const shown = wall.wallAt.map((is, at): Showing => (is ? showing(at) : { kind: null, grown: 0, flip: 1 }));
  const places = shown.map((_, at) => spot(wall, at, lay));
  for (const [at, { kind, grown }] of shown.entries()) {
    if (kind !== 'ivy' && kind !== 'holly') continue;
    const joins = wall.next[at]!.filter((to) => to < at && shown[to]!.kind === kind);
    for (const to of joins.slice(0, 2)) {
      if (grown < 0.6 || shown[to]!.grown < 0.6) continue;
      stem(pen, places[at]!, places[to]!, lay.size, kind, (hash(at * 3 + to) - 0.5) * 0.6);
    }
  }
  for (const [at, { kind, grown, flip }] of shown.entries()) {
    if (!kind) continue;
    const [x, y] = places[at]!;
    sprig(pen, kind, x, y, lay.size, at, grown, flip);
    if (!kept.includes(at)) continue;
    pen.beginPath();
    pen.arc(x, y, lay.size * 0.8, 0, 7);
    pen.strokeStyle = INK;
    pen.lineWidth = lay.size * 0.17;
    pen.stroke();
    pen.strokeStyle = '#e2b13c';
    pen.lineWidth = lay.size * 0.09;
    pen.stroke();
  }
}
/** The strip the sun’s on. */
export function sunshine(pen: Pen, match: Match, lay: Lay): void {
  const path = new Path2D();
  let any = false;
  match.wall.wallAt.forEach((is, at) => {
    if (!is || !inSun(match, at)) return;
    hex(path, ...spot(match.wall, at, lay), lay.size);
    any = true;
  });
  if (!any) return;
  pen.save();
  pen.globalCompositeOperation = 'multiply';
  pen.fillStyle = '#ffe28c';
  pen.fill(path);
  pen.restore();
}
export const holders = (match: Match): (Side | null)[] => match.wall.panes.map((_, i) => holder(match, i));
export const sings = (match: Match, pane: number): boolean => !match.over && singing(match) === pane;
export const lead = (match: Match, pane: Pane): number => count(match, pane.round, 'ivy') - count(match, pane.round, 'holly');

/** A square of wallpaper that joins up with itself. */
export function wallpaper(pen: Pen, side: number): void {
  pen.fillStyle = '#1b2a3d';
  pen.fillRect(0, 0, side, side);
  const u = side / 100;
  const everywhere = (draw: () => void): void => {
    for (const x of [-side, 0, side]) {
      for (const y of [-side, 0, side]) {
        pen.save();
        pen.translate(x, y);
        draw();
        pen.restore();
      }
    }
  };
  const frond = (x: number, y: number, long: number, turn: number, fill: string, light: string): void =>
    everywhere(() => {
      pen.save();
      pen.translate(x * u, y * u);
      pen.rotate(turn);
      pen.scale(long * u, long * u);
      const shape = new Path2D('M0 0C-.34 -.1 -.42 -.5 -.12 -.76C.02 -.88 .06 -.96 .02 -1.08C.3 -.9 .4 -.62 .28 -.36C.22 -.2 .12 -.06 0 0z');
      pen.fillStyle = fill;
      pen.fill(shape);
      pen.strokeStyle = light;
      pen.lineWidth = 0.035;
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.quadraticCurveTo(-0.08, -0.5, 0.06, -0.94);
      for (const [from, dx] of [[-0.25, -0.2], [-0.45, -0.18], [-0.35, 0.22], [-0.58, 0.18]] as const) {
        pen.moveTo(-0.03, from);
        pen.quadraticCurveTo(dx * 0.6, from - 0.04, dx, from - 0.16);
      }
      pen.stroke();
      pen.restore();
    });
  for (let i = 0; i < 26; i += 1) frond(hash(i) * 100, hash(i + 40) * 100, 9 + hash(i + 80) * 6, hash(i + 120) * 6.3, '#24384c', '#2f485c');
  everywhere(() => {
    pen.strokeStyle = '#3c5a5e';
    pen.lineWidth = 1.5 * u;
    pen.beginPath();
    pen.moveTo(25 * u, 0);
    pen.bezierCurveTo(70 * u, 25 * u, -20 * u, 75 * u, 25 * u, 100 * u);
    pen.moveTo(75 * u, -50 * u);
    pen.bezierCurveTo(120 * u, -25 * u, 30 * u, 25 * u, 75 * u, 50 * u);
    pen.bezierCurveTo(120 * u, 75 * u, 30 * u, 125 * u, 75 * u, 150 * u);
    pen.stroke();
  });
  for (const [ox, oy] of [[0, 0], [50, 50]] as const) {
    for (const [x, y, long, turn] of [[34, 6, 26, 2.0], [38, 20, 24, -1.0], [30, 38, 27, 2.5], [16, 52, 26, -2.4], [12, 66, 25, 0.9], [18, 84, 26, -1.5]] as const) frond(ox + x, oy + y, long, turn, '#3f6668', '#6d9490');
    everywhere(() => {
      const [x, y] = [(ox + 25) * u, (oy + 50) * u];
      for (let i = 0; i < 5; i += 1) {
        const turn = (i / 5) * Math.PI * 2 - Math.PI / 2;
        pen.beginPath();
        pen.ellipse(x + Math.cos(turn) * 4.4 * u, y + Math.sin(turn) * 4.4 * u, 4.2 * u, 3 * u, turn, 0, 7);
        pen.fillStyle = '#b9a98a';
        pen.strokeStyle = '#1b2a3d';
        pen.lineWidth = 0.7 * u;
        pen.fill();
        pen.stroke();
      }
      pen.beginPath();
      pen.arc(x, y, 2.3 * u, 0, 7);
      pen.fillStyle = '#a4483a';
      pen.fill();
      for (const [bx, by] of [[44, 30], [47, 34], [42, 35], [4, 76], [1, 72], [7, 71]] as const) {
        pen.beginPath();
        pen.arc((ox + bx) * u, (oy + by) * u, 1.6 * u, 0, 7);
        pen.fill();
      }
    });
  }
}
