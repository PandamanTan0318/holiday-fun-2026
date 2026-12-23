import { BufferAttribute, type BufferGeometry, ExtrudeGeometry, PlaneGeometry, Shape, ShapeGeometry, TorusGeometry } from 'three';
import { opposite, SIDES, type Side } from './layout';
import { ball, box, cone, mould, Parts, rod, type Mould } from './parts';
import type { Toy } from './train';

/** Every toy in the set. A square of the mat is 1 by 1, and the front of a toy is towards z. */

const SNOW = '#fbfdff';
const BRASS = '#e8b040';
const INK = '#2a2230';
const LAMPLIGHT = '#ffd873';
const SLEEPER = '#b8783f';
const RAIL = '#4c5a68';
const RAIL_OFF = '#c3b8a8';
const RED = '#d8342f';
const HALF = Math.PI / 2;

const GAUGE = 0.15;

/** The way that a side lies from the middle, as a turn about y from the south. */
export const FACING: Record<Side, number> = { 2: 0, 1: HALF, 0: Math.PI, 3: -HALF };

function straightRails(parts: Parts, side: 0 | 1, from: number, to: number, colour: string): void {
  const long = to - from;
  const middle = (from + to) / 2;
  for (const off of [-GAUGE, GAUGE]) {
    parts.add(box(side ? long : 0.035, 0.045, side ? 0.035 : long), colour, { at: side ? [middle, 0.062, off] : [off, 0.062, middle] });
  }
}
function straightSleepers(parts: Parts, side: 0 | 1, from: number, to: number): void {
  for (let i = -0.4; i < 0.45; i += 0.2) {
    if (i < from || i > to) continue;
    parts.add(box(side ? 0.085 : 0.44, 0.04, side ? 0.44 : 0.085), SLEEPER, { at: side ? [i, 0.02, 0] : [0, 0.02, i] });
  }
}
/** Round the corner between a side and the next one clockwise from it. */
function bend(parts: Parts, first: Side, colour: string, sleepers: boolean): void {
  // Corners, by the first of their two sides: north-east, south-east, south-west, north-west.
  const [cx, cz] = ([[0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]] as const)[first];
  const turn = [HALF, Math.PI, -HALF, 0][first]!;
  for (const r of [0.5 - GAUGE, 0.5 + GAUGE]) {
    const rail = new TorusGeometry(r, 0.0225, 4, 14, HALF);
    rail.rotateX(HALF);
    rail.rotateY(-turn);
    parts.add(rail, colour, { at: [cx, 0.062, cz] });
  }
  if (!sleepers) return;
  for (let i = 0; i < 4; i++) {
    const angle = turn + (i + 0.5) * (HALF / 4);
    parts.add(box(0.44, 0.04, 0.085), SLEEPER, { at: [cx + Math.cos(angle) * 0.5, 0.02, cz + Math.sin(angle) * 0.5], turn: [0, -angle, 0] });
  }
}

export function track(sides: readonly Side[], thrown: boolean): Mould {
  return mould(`track ${sides.join('')} ${thrown}`, () => {
    const parts = new Parts();
    const has = (side: Side): boolean => sides.includes(side);
    if (sides.length === 1) {
      const side = sides[0]!;
      const along = side % 2 === 1 ? 1 : 0;
      const out = side === 1 || side === 2 ? 1 : -1;
      const [from, to] = out > 0 ? [-0.06, 0.5] : [-0.5, 0.06];
      straightSleepers(parts, along, from, to);
      straightRails(parts, along, from, to, RAIL);
      const at = -out * 0.06;
      for (const off of [-GAUGE, GAUGE]) parts.add(box(0.06, 0.2, 0.06), INK, { at: along ? [at, 0.1, off] : [off, 0.1, at] });
      parts.add(box(along ? 0.05 : 0.46, 0.09, along ? 0.46 : 0.05), RED, { at: along ? [at + out * 0.03, 0.2, 0] : [0, 0.2, at + out * 0.03] });
      return parts;
    }
    if (sides.length === 2 && sides[0] !== opposite(sides[1]!)) {
      bend(parts, SIDES.find((side) => has(side) && has(((side + 1) % 4) as Side))!, RAIL, true);
      return parts;
    }
    if (sides.length === 3) {
      const branch = sides.find((side) => !has(opposite(side)))!;
      const along = branch % 2 === 1 ? 0 : 1;
      straightSleepers(parts, along, -0.5, 0.5);
      // The way that is not set is drawn first and lower, so that the other lies over it.
      straightRails(parts, along, -0.5, 0.5, thrown ? RAIL_OFF : RAIL);
      const curves = thrown ? RAIL : RAIL_OFF;
      bend(parts, branch, curves, true);
      bend(parts, ((branch + 3) % 4) as Side, curves, true);
      return parts;
    }
    for (const along of [0, 1] as const) {
      if (!has(along)) continue;
      straightSleepers(parts, along, -0.5, 0.5);
      straightRails(parts, along, -0.5, 0.5, RAIL);
    }
    return parts;
  });
}

function gable(wide: number, tall: number, deep: number): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(-wide / 2, 0);
  shape.lineTo(wide / 2, 0);
  shape.lineTo(0, tall);
  const solid = new ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false });
  solid.translate(0, 0, -deep / 2);
  return solid;
}

/** Two thick slopes of snow over a gable that runs along z. */
function snowyRoof(parts: Parts, wide: number, tall: number, deep: number, y: number, z: number, colour: string): void {
  const slope = Math.atan2(tall, wide / 2);
  const long = Math.hypot(tall, wide / 2);
  parts.pair('x', () => box(long + 0.1, 0.05, deep + 0.1), colour, { at: [wide / 4 + 0.01, y + tall / 2, z], turn: [0, 0, -slope] });
  parts.pair('x', () => box(long * 0.84, 0.05, deep + 0.13), SNOW, { at: [wide / 4 - 0.02, y + tall / 2 + 0.06, z], turn: [0, 0, -slope] });
}

const HOUSES = [
  { wall: '#f0a23c', roof: '#a8412f' },
  { wall: '#4f9fb5', roof: '#7a3550' },
  { wall: '#e9736a', roof: '#3f5f7d' },
  { wall: '#f3e3c2', roof: '#2f7d62' },
] as const;

export function cottage(kind: number): Mould {
  const { wall, roof } = HOUSES[kind % HOUSES.length]!;
  return mould(`cottage ${kind % HOUSES.length}`, () => {
    const parts = new Parts()
      .add(box(0.6, 0.42, 0.56), wall, { at: [0, 0.21, 0] })
      .add(gable(0.6, 0.34, 0.56), wall, { at: [0, 0.42, 0] })
      .add(box(0.12, 0.3, 0.12), '#8d4a3c', { at: [0.17, 0.76, -0.12] })
      .add(box(0.15, 0.05, 0.15), SNOW, { at: [0.17, 0.92, -0.12] })
      .add(box(0.15, 0.25, 0.03), roof, { at: [0, 0.125, 0.285] })
      .add(ball(0.012, 6), BRASS, { at: [0.045, 0.13, 0.305] })
      .add(new TorusGeometry(0.045, 0.017, 6, 12), '#2f7a4d', { at: [0, 0.2, 0.31] })
      .add(rod(0.075, 0.075, 0.03), SNOW, { at: [0, 0.5, 0.275], turn: [HALF, 0, 0] })
      .add(rod(0.055, 0.055, 0.03), LAMPLIGHT, { at: [0, 0.5, 0.285], turn: [HALF, 0, 0], glow: true })
      .add(rod(0.42, 0.46, 0.03, 18), SNOW, { at: [0, 0.01, 0] });
    parts.pair('x', () => box(0.15, 0.16, 0.02), SNOW, { at: [0.19, 0.24, 0.28] });
    parts.pair('x', () => box(0.11, 0.12, 0.02), LAMPLIGHT, { at: [0.19, 0.24, 0.288], glow: true });
    for (const z of [-0.13, 0.13]) {
      parts.pair('x', () => box(0.02, 0.17, 0.15), SNOW, { at: [0.3, 0.24, z] });
      parts.pair('x', () => box(0.02, 0.13, 0.11), LAMPLIGHT, { at: [0.308, 0.24, z], glow: true });
    }
    snowyRoof(parts, 0.72, 0.4, 0.6, 0.38, 0, roof);
    return parts;
  });
}

export const station = (): Mould =>
  mould('station', () => {
    const parts = new Parts()
      .add(box(0.98, 0.12, 0.4), '#cdb79c', { at: [0, 0.06, 0.28] })
      .add(box(0.98, 0.012, 0.04), '#f4d24f', { at: [0, 0.122, 0.45] })
      .add(box(0.82, 0.46, 0.34), '#2f7d8a', { at: [0, 0.23, -0.24] })
      .add(gable(0.36, 0.26, 0.86), '#2f7d8a', { at: [0, 0.46, -0.24], turn: [0, HALF, 0] })
      .add(box(0.16, 0.3, 0.02), '#7a2f2b', { at: [0, 0.2, -0.065] })
      .add(box(0.92, 0.035, 0.24), RED, { at: [0, 0.45, 0.01], turn: [0.16, 0, 0] })
      .add(box(0.88, 0.035, 0.2), SNOW, { at: [0, 0.48, 0], turn: [0.16, 0, 0] })
      .add(box(0.22, 0.32, 0.22), '#f5e6c8', { at: [0, 0.78, -0.24] })
      .add(cone(0.22, 0.24, 4), RED, { at: [0, 1.06, -0.24], turn: [0, Math.PI / 4, 0] })
      .add(ball(0.03, 8), BRASS, { at: [0, 1.19, -0.24] })
      .add(rod(0.085, 0.085, 0.02, 20), LAMPLIGHT, { at: [0, 0.82, -0.125], turn: [HALF, 0, 0], glow: true })
      .add(box(0.012, 0.06, 0.01), INK, { at: [0, 0.845, -0.112] })
      .add(box(0.045, 0.012, 0.01), INK, { at: [0.02, 0.82, -0.112] });
    // Slopes along the ridge, which runs across.
    for (const side of [-1, 1]) {
      parts.add(box(0.96, 0.05, 0.36), '#a33027', { at: [0, 0.6, -0.24 + side * 0.1], turn: [side * 0.92, 0, 0] });
      parts.add(box(0.98, 0.05, 0.27), SNOW, { at: [0, 0.655, -0.24 + side * 0.085], turn: [side * 0.92, 0, 0] });
    }
    parts.pair('x', () => box(0.16, 0.18, 0.02), LAMPLIGHT, { at: [0.25, 0.26, -0.065], glow: true });
    parts.pair('x', () => rod(0.014, 0.014, 0.46, 6), SNOW, { at: [0.43, 0.3, 0.1] });
    return parts;
  });

export const fir = (kind: number): Mould =>
  mould(`fir ${kind % 3}`, () => {
    const tall = [1, 1.22, 0.82][kind % 3]!;
    const green = ['#2c7a55', '#22694a', '#3b8a5c'][kind % 3]!;
    const parts = new Parts().add(rod(0.05, 0.06, 0.2, 8), '#7a4a2c', { at: [0, 0.1, 0] });
    for (let i = 0; i < 3; i++) {
      const r = 0.34 - i * 0.075;
      const y = (0.36 + i * 0.25) * tall;
      parts.add(cone(r, 0.42 * tall, 9), green, { at: [0, y, 0], turn: [0, i, 0] });
      parts.add(cone(r * 0.56, 0.24 * tall, 9), SNOW, { at: [0, y + 0.115 * tall, 0], turn: [0, i, 0] });
    }
    if (kind % 3 === 1) parts.add(ball(0.05, 8), LAMPLIGHT, { at: [0, 1.1 * tall, 0], glow: true });
    return parts;
  });

export const snowman = (): Mould =>
  mould('snowman', () =>
    new Parts()
      .add(ball(0.24), SNOW, { at: [0, 0.2, 0], scale: [1, 0.9, 1] })
      .add(ball(0.17), SNOW, { at: [0, 0.48, 0] })
      .add(ball(0.13), SNOW, { at: [0, 0.71, 0] })
      .add(cone(0.028, 0.15, 8), '#f07f2a', { at: [0, 0.71, 0.18], turn: [HALF, 0, 0] })
      .add(ball(0.018, 6), INK, { at: [0.045, 0.75, 0.115] })
      .add(ball(0.018, 6), INK, { at: [-0.045, 0.75, 0.115] })
      .add(ball(0.02, 6), INK, { at: [0, 0.52, 0.165] })
      .add(ball(0.02, 6), INK, { at: [0, 0.44, 0.165] })
      .add(new TorusGeometry(0.11, 0.035, 8, 16), RED, { at: [0, 0.6, 0], turn: [HALF, 0, 0] })
      .add(box(0.06, 0.17, 0.03), RED, { at: [0.07, 0.52, 0.14], turn: [0, 0.3, 0.15] })
      .add(rod(0.15, 0.15, 0.02), INK, { at: [0, 0.81, 0] })
      .add(rod(0.1, 0.09, 0.16), INK, { at: [0, 0.89, 0] })
      .add(rod(0.097, 0.095, 0.035), '#38a08c', { at: [0, 0.84, 0] })
      .pair('x', () => rod(0.012, 0.012, 0.28, 5), '#6b4128', { at: [0.25, 0.54, 0], turn: [0, 0, -1] }),
  );

export const lamp = (): Mould =>
  mould('lamp', () =>
    new Parts()
      .add(rod(0.07, 0.1, 0.08, 8), '#23454a', { at: [0, 0.04, 0] })
      .add(rod(0.022, 0.03, 0.85, 8), '#23454a', { at: [0, 0.45, 0] })
      .add(rod(0.1, 0.06, 0.18, 6), LAMPLIGHT, { at: [0, 0.96, 0], glow: true })
      .add(cone(0.14, 0.1, 6), '#23454a', { at: [0, 1.1, 0] })
      .add(cone(0.1, 0.07, 6), SNOW, { at: [0, 1.14, 0] })
      .add(new TorusGeometry(0.09, 0.03, 6, 14), '#2f7a4d', { at: [0, 0.68, 0.035] })
      .add(ball(0.035, 8), RED, { at: [0, 0.6, 0.06] }),
  );

/** Two candy canes that meet over the track, which runs along z. */
export const arch = (): Mould =>
  mould('arch', () => {
    const parts = new Parts();
    for (let i = 0; i < 7; i++) parts.pair('x', () => rod(0.05, 0.05, 0.075, 10), i % 2 ? RED : SNOW, { at: [0.39, 0.0375 + i * 0.075, 0] });
    for (let i = 0; i < 15; i++) {
      const piece = new TorusGeometry(0.39, 0.05, 8, 3, Math.PI / 15);
      piece.rotateZ((i * Math.PI) / 15);
      parts.add(piece, i % 2 ? SNOW : RED, { at: [0, 0.525, 0] });
    }
    parts.pair('x', () => ball(0.09, 10), '#2f7a4d', { at: [0.06, 0.95, 0.02], scale: [1.1, 0.7, 0.6] });
    return parts.add(ball(0.055, 8), BRASS, { at: [0, 0.94, 0.07] });
  });

const TALL = 0.98;

/** A hill of papier-mâché. `open` are the sides with track, and `joined` those with more hill behind them. */
export function hill(open: readonly Side[], joined: readonly Side[]): Mould {
  return mould(`hill ${open.join('')} ${joined.join('')}`, () => {
    const parts = new Parts();
    for (const side of SIDES) {
      if (joined.includes(side)) continue;
      const wall = new Shape();
      wall.moveTo(-0.5, 0);
      if (open.includes(side)) {
        wall.lineTo(-0.3, 0);
        wall.lineTo(-0.3, 0.5);
        wall.absarc(0, 0.5, 0.3, Math.PI, 0, true);
        wall.lineTo(0.3, 0);
      }
      wall.lineTo(0.5, 0);
      wall.lineTo(0.5, TALL);
      wall.lineTo(-0.5, TALL);
      const turn = FACING[side];
      const out = [Math.sin(turn) * 0.49, 0, Math.cos(turn) * 0.49] as const;
      parts.add(new ShapeGeometry(wall, 10), '#8f7f98', { at: out, turn: [0, turn, 0] });
      // The same again facing in, for riders.
      parts.add(new ShapeGeometry(wall, 10), '#3d3348', { at: [out[0] * 0.86, 0, out[2] * 0.86], turn: [0, turn + Math.PI, 0] });
      if (!open.includes(side)) {
        for (const [x, y, r] of [[-0.25, 0.22, 0.15], [0.2, 0.42, 0.19], [-0.12, 0.62, 0.14], [0.28, 0.1, 0.13]] as const) {
          const stone = ball(r, 7);
          stone.scale(1.2, 0.8, 0.3);
          stone.translate(x, y, 0);
          parts.add(stone, y > 0.4 ? '#a293ab' : '#7f6f89', { at: out, turn: [0, turn, 0] });
        }
        continue;
      }
      const blocks = 9;
      for (let i = 0; i < blocks; i++) {
        const angle = (i / (blocks - 1)) * Math.PI;
        const block = box(0.1, 0.105, 0.1);
        block.rotateZ(angle);
        block.translate(Math.cos(angle) * 0.35, 0.5 + Math.sin(angle) * 0.35, 0.02);
        parts.add(block, i % 2 ? '#d9b98b' : '#c9a476', { at: out, turn: [0, turn, 0] });
      }
      for (const x of [-0.35, 0.35]) {
        for (let i = 0; i < 4; i++) {
          const block = box(0.1, 0.115, 0.1);
          block.translate(x, 0.06 + i * 0.12, 0.02);
          parts.add(block, i % 2 ? '#c9a476' : '#d9b98b', { at: out, turn: [0, turn, 0] });
        }
      }
    }
    const roof = new PlaneGeometry(1, 1);
    roof.rotateX(HALF);
    return parts.add(roof, '#3d3348', { at: [0, TALL - 0.02, 0] }).add(snowCap(joined), SNOW);
  });
}

/** Deep snow, with a skirt over the walls. Joined hills meet at the same height. */
function snowCap(joined: readonly Side[]): BufferGeometry {
  const cells = 12;
  const cap = new PlaneGeometry(1.1, 1.1, cells, cells);
  cap.rotateX(-HALF);
  const spots = cap.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < spots.count; i++) {
    let x = spots.getX(i);
    let z = spots.getZ(i);
    let rise = 1;
    for (const side of SIDES) {
      const far = side === 1 ? x : side === 3 ? -x : side === 2 ? z : -z;
      if (joined.includes(side)) {
        if (far > 0.5) {
          if (side % 2) x = Math.sign(x) * 0.5;
          else z = Math.sign(z) * 0.5;
        }
      } else rise = Math.min(rise, Math.max(0, 1 - Math.max(0, far + 0.05) / 0.6) ** 0.6);
    }
    const lumps = Math.sin(x * 9 + 1) * Math.cos(z * 8) * 0.05 * rise * (joined.length > 0 ? 0 : 1);
    const edge = rise < 0.01 ? -0.1 - Math.abs(Math.sin((x + z) * 11)) * 0.07 : 0;
    spots.setXYZ(i, x, TALL + rise * 0.48 + lumps + edge, z);
  }
  cap.computeVertexNormals();
  return cap;
}

/** For lifting things off the mat. */
export const rubber = (): Mould =>
  mould('rubber', () =>
    new Parts()
      .add(box(0.36, 0.26, 0.42), '#f08a9b', { at: [0.28, 0.2, 0], turn: [0, 0, 0.25] })
      .add(box(0.52, 0.27, 0.43), '#3a7f9c', { at: [-0.14, 0.09 + 0.0, 0], turn: [0, 0, 0.25] })
      .add(box(0.07, 0.275, 0.435), SNOW, { at: [0.08, 0.148, 0], turn: [0, 0, 0.25] }),
  );

// The train. It faces x.

export const AXLES = [-0.26, 0, 0.26] as const;
export const WAGON_AXLES = [-0.19, 0.19] as const;

export const wheels = (r: number): Mould =>
  mould(`wheels ${r}`, () => {
    const parts = new Parts().add(rod(0.02, 0.02, 0.34, 6), INK, { turn: [HALF, 0, 0] });
    parts.pair('z', () => rod(r, r, 0.045, 18), RED, { at: [0, 0, 0.165], turn: [HALF, 0, 0] });
    parts.pair('z', () => rod(r * 0.3, r * 0.3, 0.06, 8), BRASS, { at: [0, 0, 0.17], turn: [HALF, 0, 0] });
    for (let i = 0; i < 4; i++) {
      parts.pair('z', () => rod(r * 0.13, r * 0.13, 0.05, 6), SNOW, {
        at: [Math.cos(i * HALF) * r * 0.62, Math.sin(i * HALF) * r * 0.62, 0.17], turn: [HALF, 0, 0],
      });
    }
    return parts;
  });

export const engine = (): Mould =>
  mould('engine', () => {
    const teal = '#157a86';
    const deep = '#0f5560';
    const parts = new Parts()
      .add(box(0.86, 0.07, 0.38), RED, { at: [0, 0.2, 0] })
      .add(rod(0.15, 0.15, 0.46, 20), teal, { at: [0.13, 0.385, 0], turn: [0, 0, HALF] })
      .add(rod(0.158, 0.158, 0.1, 20), INK, { at: [0.36, 0.385, 0], turn: [0, 0, HALF] })
      .add(rod(0.1, 0.1, 0.03, 20), '#3b3442', { at: [0.42, 0.385, 0], turn: [0, 0, HALF] })
      .add(ball(0.03, 8), BRASS, { at: [0.44, 0.385, 0] })
      .add(rod(0.05, 0.045, 0.13), INK, { at: [0.33, 0.58, 0] })
      .add(rod(0.075, 0.05, 0.06), RED, { at: [0.33, 0.66, 0] })
      .add(ball(0.062, 12), BRASS, { at: [0.12, 0.535, 0] })
      .add(rod(0.05, 0.05, 0.06), LAMPLIGHT, { at: [0.43, 0.5, 0], turn: [0, 0, HALF], glow: true })
      .add(rod(0.06, 0.06, 0.05), BRASS, { at: [0.4, 0.5, 0], turn: [0, 0, HALF] })
      .add(box(0.05, 0.08, 0.34), INK, { at: [0.44, 0.17, 0] })
      // An open cab, so that the driver can be seen.
      .add(box(0.05, 0.3, 0.38), deep, { at: [-0.11, 0.37, 0] })
      .add(box(0.05, 0.2, 0.38), deep, { at: [-0.42, 0.32, 0] })
      .add(box(0.36, 0.025, 0.06), BRASS, { at: [-0.265, 0.43, 0.19] })
      .add(box(0.36, 0.025, 0.06), BRASS, { at: [-0.265, 0.43, -0.19] });
    parts.pair('z', () => box(0.34, 0.2, 0.03), teal, { at: [-0.265, 0.32, 0.185] });
    parts.pair('z', () => rod(0.05, 0.05, 0.02, 10), BRASS, { at: [-0.265, 0.32, 0.2], turn: [HALF, 0, 0] });
    parts.pair('z', () => rod(0.035, 0.035, 0.05, 10), BRASS, { at: [0.455, 0.2, 0.12], turn: [0, 0, HALF] });
    for (const x of [0, 0.24]) parts.add(rod(0.154, 0.154, 0.025, 20), BRASS, { at: [x, 0.385, 0], turn: [0, 0, HALF] });
    return parts;
  });

/** The driver. The head is apart, so that it can look about. */
export const pandaBody = (): Mould =>
  mould('panda body', () =>
    new Parts()
      .add(ball(0.12), INK, { at: [0, 0.32, 0], scale: [0.9, 1, 1.1] })
      .add(ball(0.09), SNOW, { at: [0.04, 0.3, 0] })
      .add(new TorusGeometry(0.085, 0.032, 8, 16), RED, { at: [0, 0.425, 0], turn: [HALF, 0, 0] })
      .add(box(0.14, 0.06, 0.03), RED, { at: [-0.12, 0.42, 0.08], turn: [0, -0.4, -0.25] })
      .pair('z', () => ball(0.05, 10), INK, { at: [0.08, 0.36, 0.13], scale: [1.4, 0.9, 0.9] }),
  );
export const pandaHead = (): Mould =>
  mould('panda head', () =>
    new Parts()
      .add(ball(0.155, 20), SNOW, { scale: [0.95, 0.9, 1.05] })
      .pair('z', () => ball(0.055, 10), INK, { at: [-0.02, 0.125, 0.115] })
      .pair('z', () => ball(0.045, 10), INK, { at: [0.125, 0.015, 0.06], scale: [0.45, 1.15, 0.85] })
      .pair('z', () => ball(0.019, 8), SNOW, { at: [0.147, 0.025, 0.055] })
      .pair('z', () => ball(0.028, 8), '#f49aa5', { at: [0.115, -0.045, 0.1], scale: [0.4, 0.7, 1] })
      .add(ball(0.02, 8), INK, { at: [0.15, -0.025, 0], scale: [0.7, 0.8, 1.3] })
      .add(rod(0.115, 0.105, 0.07, 18), '#27506b', { at: [0, 0.15, 0], turn: [0, 0, -0.1] })
      .add(box(0.1, 0.018, 0.17), INK, { at: [0.12, 0.125, 0], turn: [0, 0, -0.2] })
      .add(ball(0.02, 8), BRASS, { at: [0.115, 0.155, 0] }),
  );

const WAGONS = ['#e8a32c', '#c93a4b', '#4a8f4e', '#7a5bb0', '#e2703a'] as const;
export const wagon = (kind: number): Mould =>
  mould(`wagon ${kind}`, () => {
    const colour = WAGONS[kind % WAGONS.length]!;
    const parts = new Parts()
      .add(box(0.62, 0.05, 0.36), INK, { at: [0, 0.18, 0] })
      .add(box(0.58, 0.03, 0.32), '#7a4a2c', { at: [0, 0.21, 0] })
      .add(rod(0.015, 0.015, 0.2, 6), INK, { at: [0.37, 0.17, 0], turn: [0, 0, HALF] });
    parts.pair('z', () => box(0.62, 0.17, 0.03), colour, { at: [0, 0.285, 0.175] });
    parts.pair('x', () => box(0.03, 0.17, 0.36), colour, { at: [0.3, 0.285, 0] });
    parts.pair('z', () => box(0.64, 0.025, 0.045), SNOW, { at: [0, 0.375, 0.175] });
    parts.pair('x', () => box(0.045, 0.025, 0.36), SNOW, { at: [0.3, 0.375, 0] });
    parts.pair('z', () => ball(0.045, 10), SNOW, { at: [0, 0.285, 0.187], scale: [1, 1, 0.3] });
    return parts;
  });

/** The toys who ride. They face z and stand on y = 0. */
export const toy = (kind: Toy): Mould => mould(kind, () => FIGURES[kind](new Parts()));

const eyes = (parts: Parts, y: number, z: number, apart = 0.04): Parts => parts.pair('x', () => ball(0.013, 6), INK, { at: [apart, y, z] });

const FIGURES: Record<Toy, (parts: Parts) => Parts> = {
  bear: (parts) =>
    eyes(parts, 0.27, 0.088)
      .add(ball(0.095), '#a8683a', { at: [0, 0.09, 0] })
      .add(ball(0.06), '#e3b988', { at: [0, 0.09, 0.05] })
      .add(ball(0.095), '#a8683a', { at: [0, 0.25, 0] })
      .add(ball(0.042), '#e3b988', { at: [0, 0.225, 0.075] })
      .add(ball(0.015, 6), INK, { at: [0, 0.235, 0.116] })
      .add(box(0.1, 0.03, 0.03), '#3a8fd0', { at: [0, 0.165, 0.075] })
      .pair('x', () => ball(0.036, 8), '#a8683a', { at: [0.07, 0.325, 0] }),
  penguin: (parts) =>
    eyes(parts, 0.27, 0.075, 0.03)
      .add(ball(0.11), '#26324a', { at: [0, 0.17, 0], scale: [0.95, 1.55, 0.9] })
      .add(ball(0.09), SNOW, { at: [0, 0.14, 0.035], scale: [0.9, 1.4, 0.8] })
      .add(cone(0.025, 0.06, 8), '#f39a2b', { at: [0, 0.245, 0.11], turn: [HALF, 0, 0] })
      .pair('x', () => ball(0.05, 8), '#26324a', { at: [0.105, 0.16, 0], scale: [0.35, 1.3, 0.8] })
      .pair('x', () => ball(0.035, 8), '#f39a2b', { at: [0.045, 0.01, 0.05], scale: [1, 0.4, 1.4] }),
  rabbit: (parts) =>
    eyes(parts, 0.25, 0.08)
      .add(ball(0.09), '#f7efe6', { at: [0, 0.08, 0] })
      .add(ball(0.085), '#f7efe6', { at: [0, 0.235, 0] })
      .add(ball(0.014, 6), '#ef7d92', { at: [0, 0.225, 0.086] })
      .add(new TorusGeometry(0.06, 0.022, 6, 12), '#8d5fb8', { at: [0, 0.16, 0], turn: [HALF, 0, 0] })
      .pair('x', () => ball(0.028, 8), '#f7efe6', { at: [0.035, 0.37, 0], scale: [1, 3, 0.6], turn: [0, 0, -0.15] })
      .pair('x', () => ball(0.015, 8), '#f4a9b5', { at: [0.036, 0.37, 0.013], scale: [1, 3.4, 0.5], turn: [0, 0, -0.15] }),
  robot: (parts) =>
    parts
      .add(box(0.15, 0.15, 0.12), '#8fa3b3', { at: [0, 0.11, 0] })
      .add(box(0.17, 0.12, 0.13), '#b9c8d3', { at: [0, 0.26, 0] })
      .add(rod(0.006, 0.006, 0.08, 5), INK, { at: [0, 0.35, 0] })
      .add(ball(0.022, 8), '#ff5a4d', { at: [0, 0.4, 0], glow: true })
      .pair('x', () => ball(0.024, 8), '#7ff0e0', { at: [0.04, 0.27, 0.062], glow: true })
      .add(box(0.08, 0.05, 0.01), '#f4d24f', { at: [0, 0.12, 0.063] })
      .pair('x', () => box(0.04, 0.04, 0.05), INK, { at: [0.045, 0.02, 0] })
      .pair('x', () => rod(0.018, 0.018, 0.12, 6), '#5f7382', { at: [0.095, 0.12, 0] }),
  gingerbread: (parts) =>
    eyes(parts, 0.28, 0.04, 0.032)
      .add(rod(0.095, 0.095, 0.06, 18), '#b86a2e', { at: [0, 0.26, 0], turn: [HALF, 0, 0] })
      .add(box(0.12, 0.16, 0.06), '#b86a2e', { at: [0, 0.12, 0] })
      .add(box(0.27, 0.055, 0.06), '#b86a2e', { at: [0, 0.155, 0] })
      .pair('x', () => box(0.055, 0.08, 0.06), '#b86a2e', { at: [0.04, 0.03, 0] })
      .add(box(0.06, 0.012, 0.01), SNOW, { at: [0, 0.225, 0.032] })
      .pair('x', () => box(0.014, 0.06, 0.066), SNOW, { at: [0.115, 0.155, 0] })
      .add(ball(0.014, 6), RED, { at: [0, 0.17, 0.034] })
      .add(ball(0.014, 6), '#43a05f', { at: [0, 0.11, 0.034] }),
  duck: (parts) =>
    eyes(parts, 0.25, 0.065, 0.045)
      .add(ball(0.11), '#f7cf3d', { at: [0, 0.09, -0.01], scale: [0.95, 0.85, 1.2] })
      .add(ball(0.08), '#f7cf3d', { at: [0, 0.23, 0.03] })
      .add(ball(0.04, 8), '#f0852d', { at: [0, 0.215, 0.115], scale: [1.1, 0.4, 1] })
      .add(cone(0.05, 0.09, 8), '#f7cf3d', { at: [0, 0.14, -0.14], turn: [-0.9, 0, 0] })
      .add(cone(0.055, 0.12, 10), RED, { at: [0, 0.34, 0.02] })
      .add(ball(0.022, 8), SNOW, { at: [0, 0.4, 0.02] }),
};
