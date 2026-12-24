import { type BufferGeometry, CanvasTexture, Group, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { chance, coast, ground, mix, RAILS } from './land';
import { Mould } from './mould';
import { ARCH, BARN, BRIDGE, CHURCH, CLOCK, houses, LIGHTHOUSE, MARKET, out, PIER, SCHOOL, spans, STORE, type House } from './places';
import { WHERE } from './sights';
import type { SightId } from './syllabus';

const SNOW = '#f4f2fb';
const WOOD = '#6b4632';
const DARK = '#2c2438';
const RED = '#cf3530';
const GOLD = '#f0b64a';
const PAINTS = ['#b5524a', '#d99a5b', '#5f8a83', '#c9b58f', '#7b6a9c', '#a86b4c'];
const TOWN_PAINTS = ['#8d4a4a', '#b87a55', '#5b6c8f', '#a99478', '#74597c', '#86604f'];

export const coloured = new MeshLambertMaterial({ vertexColors: true });
export const made = (mould: Mould, casts = false): Mesh<BufferGeometry> => {
  const mesh = new Mesh(mould.cast(), coloured);
  mesh.castShadow = casts;
  mesh.receiveShadow = casts;
  return mesh;
};

export interface Panes {
  readonly mould: Mould;
  /** Which corners belong to which house. */
  readonly of: Map<string, readonly [from: number, to: number]>;
}
/** Where fairy lights go, house by house. */
export type Garland = { readonly house: string; readonly x: number; readonly y: number; readonly z: number };

function dwelling(into: Mould, panes: Panes, garlands: Garland[], { id, town, solid, paint, pot }: House, n: number): void {
  const { x, z, turn, w, d, low, high, ridge } = solid;
  const wall = (town === 'town' ? TOWN_PAINTS : PAINTS)[paint]!;
  const floor = low + 3;
  into.from(x, 0, z, turn);
  into.box(0, low, 0, w, high - low, d, wall);
  into.gable(0, high, 0, w, ridge - 0.5, d, wall);
  // Snow, in two slabs that hang over the walls a little.
  const long = Math.hypot(w / 2, ridge) + 1;
  const lean = Math.atan2(ridge, w / 2);
  for (const side of [-1, 1]) into.box(side * (w / 4 + 0.25), high + ridge / 2 - 0.75, 0, long, 0.9, d + 1.8, SNOW, [0, 0, -side * lean]);
  into.from(pot.x, 0, pot.z, turn).box(0, high, 0, 2, pot.y - high - 0.5, 2, '#8a5148').box(0, pot.y - 0.5, 0, 2.5, 0.5, 2.5, SNOW).box(0, pot.y - 0.35, 0, 1.3, 0.4, 1.3, DARK);

  const from = panes.mould.size;
  panes.mould.from(x, 0, z, turn);
  into.from(x, 0, z, turn);
  const storeys = Math.max(1, Math.floor((high - floor) / 3.6));
  const window = (wx: number, wy: number, wz: number, side: boolean): void => {
    const [a, b] = side ? [0.24, 1.7] : [1.7, 0.24];
    into.box(wx, wy - 0.25, wz, side ? 0.16 : 2.2, 2.3, side ? 2.2 : 0.16, SNOW);
    panes.mould.box(wx, wy, wz, a, 1.8, b, '#ffffff');
  };
  for (let s = 0; s < storeys; s++) {
    const y = floor + 1.3 + s * 3.6;
    for (const face of [-1, 1]) {
      const across = Math.max(2, Math.floor(w / 4.4));
      for (let i = 0; i < across; i++) {
        const wx = ((i + 0.5) / across - 0.5) * (w - 1);
        if (s === 0 && face === 1 && i === Math.floor(across / 2)) into.box(wx, floor, d / 2 + 0.05, 1.9, 3, 0.25, ['#31584f', '#8c2f35', '#33456f'][n % 3]!);
        else window(wx, y, face * (d / 2 + 0.03), false);
      }
      const back = Math.max(2, Math.floor(d / 5));
      for (let i = 0; i < back; i++) window(face * (w / 2 + 0.03), y, ((i + 0.5) / back - 0.5) * (d - 1), true);
    }
  }
  panes.of.set(id, [from, panes.mould.size]);
  for (const side of [-1, 1]) {
    const along = Math.floor(d / 2.1);
    for (let i = 0; i <= along; i++) {
      const [gx, gz] = out(turn, side * (w / 2 + 0.75), (i / along - 0.5) * (d + 1.4));
      garlands.push({ house: id, x: x + gx, y: high - 0.55 - (i % 2) * 0.35, z: z + gz });
    }
    for (let i = 1; i < 7; i++) {
      const [gx, gz] = out(turn, side * (w / 2) * (1 - i / 7), d / 2 + 1);
      garlands.push({ house: id, x: x + gx, y: high + (ridge * i) / 7 - 0.5, z: z + gz });
    }
  }
}

/** Everything built that stays where it is. */
export function buildings(): { solid: Mould; panes: Panes; garlands: Garland[]; lamps: [number, number, number][] } {
  const into = new Mould();
  const panes: Panes = { mould: new Mould(), of: new Map() };
  const garlands: Garland[] = [];
  const lamps: [number, number, number][] = [];
  houses.forEach((house, n) => dwelling(into, panes, garlands, house, n));
  const pane = panes.mould;

  // The church, and a tree on the green.
  {
    const { x, z, floor } = CHURCH;
    into.from(x, floor, z).box(0, -2, 0, 12, 11, 24, '#a39aa8').gable(0, 9, 0, 12, 6.5, 24, '#a39aa8');
    for (const side of [-1, 1]) {
      into.box(side * 3.2, 11.7, 0, 9.4, 0.9, 25, SNOW, [0, 0, -side * Math.atan2(7, 6)]);
      for (let i = 0; i < 4; i++) into.box(side * 6.2, -1, -9 + i * 6, 1, 8, 1.2, '#8c8396');
    }
    into.box(0, -2, 16, 8, 22, 8, '#aea5b3').box(0, 20, 16, 9, 0.8, 9, SNOW).cone(0, 20.6, 16, 5, 12, '#5d6a7d', 4, [0, Math.PI / 4, 0]).stick(0, 31, 16, 0, 35, 16, 0.18, GOLD).box(0, 33.4, 16, 1.6, 0.35, 0.35, GOLD).box(0, 0, 20.1, 2.6, 4, 0.3, WOOD);
    pane.from(x, floor, z);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) pane.box(side * 6.05, 2, -6 + i * 6, 0.2, 4.5, 1.6, '#ffb8a0').cone(side * 6.05, 6.5, -6 + i * 6, 0.8, 1.4, '#ffb8a0', 4);
    for (const [dx, dz, w, d] of [[0, 20.05, 1.8, 0.2], [4.05, 16, 0.2, 1.8], [-4.05, 16, 0.2, 1.8]] as const) pane.box(dx, 12, dz, w, 3.6, d, '#ffe6b0');
    const [tx, tz] = [6, 26];
    const y = ground(tx, tz);
    into.from(tx, y, tz).post(0, 0, 0, 0.9, 1.1, 3, WOOD);
    for (let i = 0; i < 5; i++) into.cone(0, 2 + i * 3, 0, 6.4 - i * 1.1, 5, i % 2 ? '#2d6350' : '#27594a', 9, [0, i, 0]);
    pane.from(tx, y, tz).ball(0, 19.4, 0, 1.1, '#ffe07a', 0);
    for (let i = 0; i < 60; i++) {
      const up = i / 60;
      const r = 5.8 * (1 - up) + 0.3;
      pane.ball(Math.cos(i * 2.4) * r, 3 + up * 15.4, Math.sin(i * 2.4) * r, 0.34, ['#ff6b5e', '#ffd257', '#6fd3ff', '#8de08a'][i % 4]!, 0);
    }
    lamps.push([tx, y + 9, tz]);
  }
  // The town clock, with somebody on top of it.
  {
    const { x, z, floor, tall } = CLOCK;
    into.from(x, floor, z).box(0, -2, 0, 11, tall + 2, 11, '#9a5e4c').box(0, tall - 13, 0, 12, 12, 12, '#c4a77d').box(0, tall - 0.6, 0, 13, 0.9, 13, SNOW).box(0, tall, 0, 5, 5, 5, '#c4a77d').cone(0, tall + 5, 0, 4.4, 6, '#4b6b6a', 4, [0, Math.PI / 4, 0]);
    for (const y of [6, 14, 22, 30]) for (const [dx, dz] of [[5.55, 0], [-5.55, 0], [0, 5.55], [0, -5.55]] as const) pane.from(x, floor, z).box(dx, y, dz, dx ? 0.2 : 1.6, 4, dz ? 0.2 : 1.6, '#ffe0a0');
    for (let side = 0; side < 4; side++) {
      const turn = (side * Math.PI) / 2;
      pane.from(x, floor, z, turn).post(0, tall - 7.1, 6.1, 4.6, 4.6, 0.25, '#fff4d0', 18, [Math.PI / 2, 0, 0]);
      into.from(x, floor, z, turn).box(0, tall - 7, 6.35, 0.5, 3.9, 0.2, DARK, [0, 0, 0]).box(-1.2, tall - 7.3, 6.35, 2.8, 0.5, 0.2, DARK);
    }
  }
  // The shop, which has room on its roof.
  {
    const { x, z, floor, tall, w, d } = STORE;
    into.from(x, floor, z).box(0, -2, 0, w, tall + 2, d, '#7d3f46').box(0, tall - 0.5, 0, w - 1.4, 0.55, d - 1.4, '#dcd8ea');
    for (const [dx, dz, bw, bd] of [[0, d / 2, w + 1, 1], [0, -d / 2, w + 1, 1], [w / 2, 0, 1, d + 1], [-w / 2, 0, 1, d + 1]] as const) into.box(dx, tall - 1.6, dz, bw, 1.8, bd, GOLD);
    for (let s = 0; s < 4; s++)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 7; i++) pane.from(x, floor, z).box((i - 3) * 5.2, 2 + s * 5.6, side * (d / 2 + 0.05), 3, 3.6, 0.2, '#ffe2a6');
        for (let i = 0; i < 5; i++) pane.box(side * (w / 2 + 0.05), 2 + s * 5.6, (i - 2) * 5.6, 0.2, 3.6, 3, '#ffe2a6');
      }
    parkingMarks(into, x, floor + tall + 0.12, z);
  }
  {
    const { x, z, floor, gap, tall } = ARCH;
    for (const side of [-1, 1]) into.from(x, floor, z).box(0, -3, side * (gap / 2 + 3), 8, tall + 11, 6, '#b9a58c').box(0, 0, side * (gap / 2 + 3), 8.8, 2, 6.8, '#a08c76');
    into.box(0, tall, 0, 8, 8, gap, '#b9a58c').box(0, tall + 8, 0, 9.2, 1, gap + 13, SNOW).box(-4.2, tall + 2, 0, 0.3, 4, 12, '#f1e3c4').box(4.2, tall + 2, 0, 0.3, 4, 12, '#f1e3c4');
    for (const side of [-1, 1]) for (const face of [-1, 1]) for (let i = 0; i < 8; i++) pane.from(x, floor, z).ball(face * 4.3, 1 + i * 2.1, side * (gap / 2 + 0.1), 0.4, i % 2 ? '#ff6b5e' : '#ffd257', 0);
    lamps.push([x, floor + 14, z]);
  }
  // The harbour.
  {
    const { x, z, floor, tall, w, d } = MARKET;
    into.from(x, floor, z).box(0, -6, 0, w, tall + 6, d, '#4f7f88').box(0, tall - 0.5, 0, w - 1, 0.55, d - 1, '#dcd8ea').box(0, tall - 3.4, d / 2 + 0.2, 26, 2.6, 0.3, '#f3ead2');
    for (let i = 0; i < 7; i++) into.box((i - 3) * 1.9 - 0.2, tall - 2.7, d / 2 + 0.4, 1.1, 1.3, 0.1, '#2e5a6b');
    for (let i = 0; i < 6; i++) pane.from(x, floor, z).box((i - 2.5) * 7, 1, d / 2 + 0.05, 4.6, 3.6, 0.2, '#ffe2a6').box((i - 2.5) * 7, 1, -d / 2 - 0.05, 4.6, 3.6, 0.2, '#ffe2a6');
    parkingMarks(into, x, floor + tall + 0.12, z);
    into.from(PIER.x, 0, 0).box(0, 3.6, (PIER.from + PIER.to) / 2, 8, 0.9, PIER.to - PIER.from, '#8a6a52').box(0, 4.4, (PIER.from + PIER.to) / 2, 6.6, 0.25, PIER.to - PIER.from, SNOW);
    for (let at = PIER.from + 4; at <= PIER.to; at += 12)
      for (const side of [-1, 1]) {
        into.post(side * 3.4, -10, at, 0.5, 0.5, 18, WOOD, 6);
        pane.from(PIER.x, 0, 0).ball(side * 3.4, 8.6, at, 0.6, '#ffd98a', 0);
      }
    for (let i = -6; i < 9; i++) into.from(i * 24, 0, coast(i * 24) + 3).box(0, -5, 0, 24.5, 7.6, 3, '#7c7288').box(0, 2.6, 0, 24.5, 0.4, 3.4, SNOW);
    const { x: lx, z: lz } = LIGHTHOUSE;
    into.from(lx, 0, lz);
    for (let i = 0; i < 9; i++) into.ball(Math.cos(i * 2.1) * 9, -1 + chance(i, 2) * 3, Math.sin(i * 2.1) * 9, 5 + chance(i, 1) * 3, i % 2 ? '#6d6679' : '#7f778c', 0);
    for (let i = 0; i < 5; i++) into.post(0, 3 + i * 6.8, 0, mix(4.8, 3.3, (i + 1) / 5), mix(4.8, 3.3, i / 5), 6.8, i % 2 ? RED : '#f3ede4', 12);
    into.post(0, 37, 0, 4.8, 4.8, 0.8, DARK, 12).post(0, 42.6, 0, 0.4, 3.6, 3, RED, 12);
    pane.from(lx, 0, lz).post(0, 37.8, 0, 2.5, 2.5, 4.8, '#fff0b8', 10);
    lamps.push([lx, 40, lz]);
  }
  // The driving school.
  {
    const { x, z, floor, gap, tall, long } = BARN;
    for (const side of [-1, 1]) into.from(x, floor, z).box(side * (gap / 2 + 0.6), -2, 0, 1.2, tall + 2, long, '#a43a35');
    into.box(0, tall, 0, gap + 3, 0.8, long + 1, WOOD).gable(0, tall + 0.6, 0, gap + 3, 6.4, long, '#a43a35');
    const lean = Math.atan2(7, gap / 2 + 1.5);
    for (const side of [-1, 1]) {
      into.box(side * (gap / 4 + 1), tall + 3.7, 0, Math.hypot(gap / 2 + 1.5, 7) + 1, 0.9, long + 3, SNOW, [0, 0, -side * lean]);
      for (const face of [-1, 1]) into.box(side * (gap / 2 + 0.6), 0, face * (long / 2 + 0.2), 2, tall, 0.5, '#f1ead9').box(side * (gap / 2 + 4.6), 0, face * (long / 2 + 0.6), 7, tall - 1, 0.5, '#8f312e');
    }
    for (const face of [-1, 1]) into.box(0, tall - 0.6, face * (long / 2 + 0.2), gap + 2, 1.2, 0.5, '#f1ead9');
    pane.from(x, floor, z).ball(0, tall - 1.4, 0, 0.6, '#ffd98a', 0);
    parkingMarks(into, SCHOOL.x, SCHOOL.floor + 0.12, SCHOOL.z);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      if (Math.abs(Math.sin(a)) < 0.3) continue;
      const [fx, fz] = [SCHOOL.x + Math.sin(a) * 30, SCHOOL.z + Math.cos(a) * 30];
      into.from(fx, ground(fx, fz), fz, a).box(0, 0, 0, 0.5, 2.2, 0.5, WOOD).box(0, 1.2, 0, 6.6, 0.4, 0.3, WOOD).box(0, 1.6, 0, 6.6, 0.22, 0.4, SNOW);
    }
  }
  // The road bridge.
  {
    const { x, z, long, deck, wide, legs } = BRIDGE;
    into.from(x, 0, z).box(0, deck - 1.6, 0, long, 1.3, wide, '#6e6880').box(0, deck - 0.3, 0, long, 0.35, wide - 1, SNOW);
    for (const side of [-1, 1]) {
      into.box(0, deck, side * (wide / 2 - 0.2), long, 0.9, 0.3, '#54506a');
      for (const leg of [-1, 1]) into.box(leg * legs, -5, side * 4.6, 3, deck + 22, 1.6, '#8d5148');
      for (const leg of [-1, 1]) for (const way of [-1, 1]) for (let i = 1; i < 5; i++) into.stick(leg * legs, deck + 16, side * 4.6, leg * legs + way * i * (way === leg ? 7 : 5.1), deck, side * 4.3, 0.12, '#d8cfe0', 4);
    }
    for (const leg of [-1, 1]) into.box(leg * legs, deck + 14, 0, 2.4, 1.6, 10, '#8d5148').box(leg * legs, deck + 17, 0, 3.4, 0.5, 11.4, SNOW);
    for (const leg of [-1, 1]) for (const side of [-1, 1]) pane.from(x, 0, z).ball(leg * legs, deck + 18.2, side * 4.6, 0.7, '#ff7a66', 0);
  }
  // Viaducts, and the legs that hold them up.
  for (const { x, z, heading, long, leg } of spans) {
    into.from(x, 0, z, -heading).box(0, RAILS - 2.4, 0, 6, 1.7, long, '#9b8f9f');
    for (const side of [-1, 1]) into.box(side * 3, RAILS - 1.6, 0, 0.5, 1.7, long, '#b1a5b3');
    if (leg) {
      const deep = RAILS - 2 - (ground(x, z) - 3);
      into.box(0, RAILS - 2 - deep, 0, 4.8, deep, 2.8, '#8f8393');
      for (const side of [-1, 1]) into.box(0, RAILS - 5.6, side * 2.4, 4.8, 4.6, 1.6, '#9b8f9f', [side * 0.7, 0, 0]);
    }
  }
  // Street lamps.
  const street = (x: number, z: number): void => {
    const y = ground(x, z);
    into.from(x, y, z).post(0, 0, 0, 0.16, 0.24, 4.6, DARK, 5).box(0, 5.5, 0, 1, 0.3, 1, SNOW);
    pane.from(x, y, z).box(0, 4.5, 0, 0.75, 1, 0.75, '#ffdf9c');
    lamps.push([x, y + 4.8, z]);
  };
  for (let i = 0; i < 9; i++) street(Math.sin(i * 0.7) * 34, Math.cos(i * 0.7) * 34);
  for (let i = 0; i < 12; i++) street(Math.sin(i * 0.524 + 0.2) * 78, Math.cos(i * 0.524 + 0.2) * 78);
  for (let i = 0; i < 5; i++) for (const row of [-66, -22, 22, 66]) street(405 + (i - 2) * 45 + 22, -140 + row);
  for (let i = 0; i < 7; i++) street(-24 + i * 24, 384);
  return { solid: into, panes, garlands, lamps };
}
function parkingMarks(into: Mould, x: number, y: number, z: number): void {
  into.from(x, y, z);
  for (const side of [-1, 1]) into.box(side * 7, 0, 0, 0.7, 0.12, 14, RED).box(0, 0, side * 7, 14.7, 0.12, 0.7, RED);
  into.box(-1.6, 0, 0, 1.4, 0.12, 8, RED).box(0.6, 0, 3.3, 4.6, 0.12, 1.4, RED);
}

/** One fir, a pace tall, to be stretched. */
export function fir(): BufferGeometry {
  const tree = new Mould().post(0, 0, 0, 0.03, 0.04, 0.16, WOOD, 5);
  for (const [y, r, h] of [[0.12, 0.27, 0.42], [0.36, 0.21, 0.36], [0.6, 0.145, 0.4]] as const) tree.cone(0, y, 0, r, h, '#2f5e56', 7, [0, y * 9, 0]).cone(0, y + h * 0.36, 0, r * 0.66, h * 0.66, SNOW, 7, [0, y * 9, 0]);
  return tree.cast();
}

/** White, with a red L on it. */
function plate(): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fffdf6';
  pen.fillRect(0, 0, 128, 128);
  pen.fillStyle = '#d3222a';
  pen.fillRect(36, 20, 22, 88);
  pen.fillRect(36, 86, 60, 22);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return new Mesh(new PlaneGeometry(1.25, 1.25), new MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35 }));
}

export interface Deer {
  readonly group: Group;
  readonly legs: readonly Group[];
  readonly head: Group;
  readonly nose: Mesh;
}
function deer(coat: string, belly: string, scarf: string): Deer {
  const group = new Group();
  group.add(made(new Mould().ball(0, 1.75, 0, 0.75, coat, 1, [0.82, 0.86, 1.55]).ball(0, 1.62, -0.2, 0.66, belly, 1, [0.8, 0.8, 1.3]).ball(0, 2.05, 1.18, 0.2, '#f3e8d8', 0).stick(0, 2, -0.8, 0, 2.9, -1.35, 0.3, coat, 6).hoop(0, 2.4, -1.04, 0.36, 0.13, scarf, [0.95, 0, 0])));
  const head = new Group();
  head.position.set(0, 3, -1.4);
  const skull = new Mould().ball(0, 0.05, -0.22, 0.38, coat, 1, [0.85, 0.85, 1.35]).ball(0, -0.08, -0.62, 0.23, belly, 1);
  for (const side of [-1, 1]) {
    skull.cone(side * 0.42, 0.1, 0.05, 0.13, 0.5, coat, 4, [0, 0, -side * 1.1]).ball(side * 0.27, 0.16, -0.42, 0.075, DARK, 0);
    skull.stick(side * 0.14, 0.3, 0, side * 0.55, 1.15, 0.15, 0.07, '#d9b98c').stick(side * 0.33, 0.7, 0.08, side * 0.42, 1.15, -0.35, 0.055, '#d9b98c').stick(side * 0.55, 1.15, 0.15, side * 0.42, 1.6, -0.05, 0.055, '#d9b98c').stick(side * 0.52, 1.1, 0.14, side * 0.95, 1.4, 0.25, 0.05, '#d9b98c');
  }
  head.add(made(skull));
  const nose = new Mesh(new Mould().ball(0, 0, -0.84, 0.15, '#ffffff', 1).cast(), new MeshLambertMaterial({ color: '#3a2430' }));
  head.add(nose);
  group.add(head);
  const legs = [[-0.38, -0.85], [0.38, -0.85], [-0.38, 0.85], [0.38, 0.85]].map(([x, z]) => {
    const leg = new Group();
    leg.position.set(x!, 1.5, z);
    leg.add(made(new Mould().stick(0, 0.1, 0, 0, -0.75, 0.08, 0.15, coat).stick(0, -0.7, 0.08, 0, -1.4, 0, 0.1, belly).box(0, -1.55, 0, 0.24, 0.2, 0.28, DARK)));
    group.add(leg);
    return leg;
  });
  return { group, legs, head, nose };
}

export interface Rig {
  /** Facing -z, with the runners on the floor. */
  readonly group: Group;
  readonly team: readonly Deer[];
  readonly you: Group;
  readonly brenda: Group;
}
export function rig(): Rig {
  const group = new Group();
  const body = new Mould()
    .box(0, 0.75, 0.2, 2.5, 0.3, 3.9, RED)
    .box(0, 1, 2, 2.7, 2.1, 0.35, RED, [0.16, 0, 0])
    .box(0, 1, -1.65, 2.5, 1.1, 0.3, RED, [-0.35, 0, 0])
    .box(0, 3.05, 2.2, 2.95, 0.22, 0.5, GOLD, [0.16, 0, 0])
    .box(0, 2.05, -1.9, 2.7, 0.18, 0.45, GOLD)
    .box(0, 1.05, 0.95, 2.2, 0.75, 1, '#7a2430');
  for (const side of [-1, 1]) {
    body.box(side * 1.27, 0.85, 0.2, 0.2, 1.15, 3.9, '#b82c2b').box(side * 1.27, 1.95, 0.35, 0.3, 0.18, 3.8, GOLD);
    body.box(side * 1.05, 0, 0.1, 0.22, 0.18, 5, GOLD).hoop(side * 1.05, 0.72, -2.4, 0.64, 0.1, GOLD, [0, Math.PI / 2, 0], Math.PI * 1.1);
    for (const z of [-1.2, 1.4]) body.stick(side * 1.05, 0.1, z, side * 1.05, 0.85, z, 0.08, GOLD);
    body.stick(side * 0.2, 1.5, -1.9, side * 1.05, 2, -6.2, 0.045, WOOD);
  }
  // The sack, and what is sticking out of it.
  body.ball(0, 2.25, 2.9, 1.05, '#8a6b45', 1, [1.1, 1, 0.8]).box(-0.5, 2.9, 2.7, 0.8, 0.8, 0.8, '#3d8b7d', [0.2, 0.4, 0.3]).box(0.45, 3, 2.8, 0.7, 0.9, 0.7, '#e4a93c', [0, 0.7, -0.2]).box(-0.5, 2.88, 2.7, 0.2, 0.86, 0.86, '#f6ecd8', [0.2, 0.4, 0.3]);
  group.add(made(body));
  const back = plate();
  back.position.set(0, 1.35, 4);
  const front = plate();
  front.position.set(0, 1.55, -1.95);
  front.rotation.set(-0.35, Math.PI, 0);
  front.scale.setScalar(0.7);
  group.add(back, front);

  const you = new Group();
  you.position.set(-0.55, 1.75, 0.55);
  you.add(made(new Mould().post(0, 0, 0, 0.34, 0.5, 1.15, '#2f6f9f', 7).ball(0, 1.5, 0, 0.42, '#c98d68').hoop(0, 1.16, 0, 0.36, 0.14, '#f2c14b', [Math.PI / 2, 0, 0]).post(0, 1.72, 0, 0.3, 0.46, 0.4, RED, 8).ball(0, 2.28, 0, 0.19, SNOW, 0).hoop(0, 1.74, 0, 0.42, 0.1, SNOW, [Math.PI / 2, 0, 0]).stick(-0.4, 0.85, 0, -0.35, 0.6, -0.85, 0.13, '#2f6f9f').stick(0.4, 0.85, 0, 0.3, 0.6, -0.85, 0.13, '#2f6f9f').box(0.3, 1, 0.42, 0.24, 0.9, 0.1, '#f2c14b', [0.5, 0, 0])));
  const brenda = new Group();
  brenda.position.set(0.6, 1.75, 0.6);
  brenda.add(made(new Mould().post(0, 0, 0, 0.36, 0.54, 1.05, '#7a4a7d', 7).ball(0, 1.4, 0, 0.42, '#e8b795').ball(0, 1.5, 0.08, 0.47, '#d8c4e8', 1).cone(0, 1.2, -0.46, 0.06, 0.2, '#e0a080', 4, [-Math.PI / 2, 0, 0]).cone(-0.62, 1.32, 0, 0.12, 0.42, '#e8b795', 4, [0, 0, 1.3]).cone(0.62, 1.32, 0, 0.12, 0.42, '#e8b795', 4, [0, 0, -1.3]).hoop(-0.17, 1.5, -0.4, 0.13, 0.03, DARK).hoop(0.17, 1.5, -0.4, 0.13, 0.03, DARK).stick(0.42, 0.75, 0, 0.2, 0.62, -0.6, 0.12, '#7a4a7d').box(0.05, 0.55, -0.72, 0.6, 0.75, 0.06, '#c79a5e', [-0.5, 0, 0]).box(0.05, 0.6, -0.68, 0.5, 0.6, 0.06, '#fff8ea', [-0.5, 0, 0])));
  group.add(you, brenda);

  const team = [deer('#8f6544', '#c9a27a', '#3d8b7d'), deer('#6f4c3b', '#b08a6c', '#d9713f')];
  team.forEach((one, i) => {
    one.group.position.set(i ? 1.05 : -1.05, -0.05, -5.6);
    group.add(one.group);
  });
  group.traverse((thing) => (thing.castShadow = false));
  return { group, team, you, brenda };
}

export function wreath(): BufferGeometry {
  const into = new Mould();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    into.ball(Math.cos(a) * 7.4, Math.sin(a) * 7.4, (i % 2) * 0.5 - 0.25, 1.15, i % 3 ? '#2f7a55' : '#3f9166', 0);
    if (i % 3 === 0) into.ball(Math.cos(a) * 6.9, Math.sin(a) * 6.9, 0.9, 0.42, RED, 0).ball(Math.cos(a) * 6.9, Math.sin(a) * 6.9, -0.9, 0.42, RED, 0);
  }
  for (const side of [-1, 1]) into.gable(side * 1.5, -8.6, 0, 2.2, 2.6, 0.9, RED, [0, 0, side * 1.57]).box(side * 0.8, -10.6, 0, 0.9, 3, 0.5, RED, [0, 0, side * 0.3]);
  return into.ball(0, -7.4, 0, 0.8, '#e2473f', 0).cast();
}

export function parcel(n: number): Mesh {
  const [paper, ribbon] = [[RED, '#fff3d6'], ['#3d8b7d', GOLD], ['#e4a93c', RED], ['#6b5aa8', '#ffd9e0']][n % 4]!;
  return made(new Mould().box(0, -0.8, 0, 1.6, 1.6, 1.6, paper!).box(0, -0.83, 0, 0.36, 1.68, 1.66, ribbon!).box(0, -0.83, 0, 1.66, 1.68, 0.36, ribbon!).hoop(-0.35, 1.05, 0, 0.3, 0.1, ribbon!).hoop(0.35, 1.05, 0, 0.3, 0.1, ribbon!));
}

export function engine(): Mesh {
  const into = new Mould().box(0, 0.6, 0, 3.4, 1, 10, DARK).post(0, 0.9, -1.4, 1.45, 1.45, 6.6, '#2c6a52', 10, [Math.PI / 2, 0, 0]);
  into.box(0, 1.6, 3.4, 3.6, 4, 3, '#2c6a52').box(0, 5.6, 3.5, 4.2, 0.5, 3.9, SNOW).post(0, 5.4, -3.6, 0.7, 0.45, 1.8, DARK).ball(0, 5.6, -0.8, 0.6, GOLD).box(0, 0.4, -5.2, 3.6, 1.3, 0.5, RED).ball(0, 4.2, -4.8, 0.55, '#fff0b0', 0);
  for (const side of [-1, 1]) for (const z of [-3.4, -0.6, 2.4]) into.post(side * 1.75, 0.2, z, 1, 1, 0.35, RED, 10, [0, 0, Math.PI / 2]);
  return made(into);
}
export function wagon(open: boolean): Mesh {
  const into = new Mould().box(0, 0.6, 0, 3.4, 0.7, 10, DARK);
  if (open) {
    into.box(0, 1.2, 0, 3.4, 0.4, 9.6, WOOD);
    for (const side of [-1, 1]) into.box(side * 1.75, 1.2, 0, 0.3, 2.2, 9.9, '#b8433b').box(0, 1.2, side * 4.8, 3.6, 2.2, 0.3, '#b8433b');
    for (let i = 0; i < 7; i++) into.ball((chance(i, 71) - 0.5) * 2, 1.9, (i - 3) * 1.3, 0.8, i % 2 ? '#e8dcc0' : '#cdbd9c', 0);
  } else into.box(0, 1.3, 0, 3.6, 3, 9.8, '#b8433b').box(0, 4.3, 0, 4, 0.5, 10.2, SNOW).box(1.85, 2, 0, 0.1, 1.2, 5, '#f3ead2').box(-1.85, 2, 0, 0.1, 1.2, 5, '#f3ead2');
  for (const side of [-1, 1]) for (const z of [-3, 3]) into.post(side * 1.7, 0, z, 0.75, 0.75, 0.3, '#55485f', 9, [0, 0, Math.PI / 2]);
  return made(into);
}
export function boat(n: number): Mesh {
  const hull = ['#c4493f', '#3f7f8f', '#d79a3c'][n % 3]!;
  const into = new Mould().box(0, -0.4, 1, 4.6, 2.4, 9, hull).gable(0, 0, -5, 2.4, 3.6, 4.6, hull, [-Math.PI / 2, 0, 0]).box(0, 2, 1, 4.9, 0.35, 9.3, SNOW).box(0, 2.2, 3.2, 3, 2.8, 3, '#f3ead2').box(0, 5, 3.2, 3.6, 0.4, 3.6, hull).stick(0, 2, -1.5, 0, 9.5, -1.5, 0.16, WOOD).box(0, 2.1, -1.4, 3, 0.5, 3, DARK);
  for (let i = 0; i < 7; i++) into.ball(0, 9.4 - i * 1.05, -1.5 + i * 0.7, 0.24, ['#ffd257', '#ff6b5e', '#8de08a'][i % 3]!, 0);
  return made(into);
}

/** What there is to come across, each standing at nought and facing -z. */
export const SCENES: Readonly<Record<SightId, () => Group>> = {
  santa: () => {
    const into = new Mould();
    for (const z of [-1.5, 1.5]) into.hoop(0, 1.1, z, 1.1, 0.12, DARK, [0, Math.PI / 2, 0]);
    into.stick(0, 1.1, 1.5, 0, 2.6, 0.7, 0.1, '#3d8b7d').stick(0, 2.6, 0.7, 0, 2.6, -1.1, 0.1, '#3d8b7d').stick(0, 1.1, -1.5, 0, 3.3, -1.1, 0.1, '#3d8b7d').stick(0, 1.1, 1.5, 0, 2.6, -1.1, 0.1, '#3d8b7d').stick(-0.7, 3.3, -1.1, 0.7, 3.3, -1.1, 0.1, DARK);
    into.ball(0, 4.1, 0.5, 1.25, RED).ball(0, 5.9, 0.3, 0.7, '#eab592').ball(0, 5.5, -0.1, 0.72, SNOW, 1, [1, 1.1, 0.7]).cone(0, 6.2, 0.5, 0.7, 1.5, RED, 7, [0.5, 0, 0]).ball(0, 7.3, 1.3, 0.28, SNOW, 0).hoop(0, 6.25, 0.35, 0.62, 0.17, SNOW, [Math.PI / 2, 0, 0]).box(0, 3.3, 0.4, 2.45, 0.35, 2.3, DARK);
    for (const side of [-1, 1]) into.stick(side * 0.9, 4.6, 0.2, side * 0.6, 3.4, -1.1, 0.26, RED).stick(side * 0.5, 3.3, 0.4, side * 0.4, 1.2, -0.1, 0.32, RED);
    return new Group().add(made(into.box(0, 2.6, 2.2, 1.6, 1.2, 1.2, '#c79a5e').box(0, 3.8, 2.2, 0.9, 0.7, 0.7, '#3d8b7d')));
  },
  pupil: () => {
    const into = new Mould().post(0, 0, 0, 1, 1.4, 6, WOOD);
    for (let i = 0; i < 4; i++) into.cone(0, 4 + i * 6, 0, 9 - i * 2, 9, i % 2 ? '#2d6350' : '#27594a', 9, [0, i, 0]).cone(0, 7.4 + i * 6, 0, 5.9 - i * 1.4, 5.8, SNOW, 9, [0, i, 0]);
    const group = new Group().add(made(into));
    const crashed = rig();
    for (const one of crashed.team) one.group.removeFromParent();
    crashed.brenda.removeFromParent();
    crashed.group.rotation.set(2.5, 0.6, 0.4);
    crashed.group.position.set(2, 28, 1);
    crashed.group.scale.setScalar(1.7);
    return group.add(crashed.group);
  },
  yeti: () => {
    const into = new Mould().ball(0, 5, 0, 3.4, '#dfe8f7', 1, [1, 1.25, 0.9]).ball(0, 10.4, -0.6, 2.1, '#dfe8f7').ball(0, 10.1, -1.7, 1.35, '#8fa8cf', 1, [1, 0.9, 0.7]);
    for (const side of [-1, 1]) into.ball(side * 0.55, 10.6, -2.6, 0.22, DARK, 0).stick(side * 1.6, 2.6, 0, side * 1.8, 0, -0.3, 1.1, '#cfdaf0', 6).cone(side * 1.3, 11.8, -0.4, 0.4, 1.7, '#7a6a80', 5, [0, 0, -side * 0.4]);
    into.stick(2.6, 7, 0, 3.6, 7, -4.2, 0.9, '#dfe8f7', 6).stick(-2.6, 7, 0, -4, 3.6, -1.6, 0.9, '#dfe8f7', 6);
    // What it is making.
    return new Group().add(made(into.box(4, 0, -8, 1, 3, 1.2, '#3b4a7c').box(5.2, 0, -8, 1, 3, 1.2, '#3b4a7c').box(4.6, 3, -8, 2.7, 3.4, 1.6, '#e07a4b').ball(4.6, 7.4, -8, 1.1, '#d9a07c').box(4.6, 8, -8, 2.1, 0.7, 2.1, '#5a3a2c').cone(4.6, 7.1, -6.9, 0.25, 0.9, '#d9a07c', 5, [Math.PI / 2, 0, 0]).ball(4.2, 7.6, -7, 0.16, DARK, 0).ball(5, 7.6, -7, 0.16, DARK, 0).stick(3.2, 6, -8, 1.6, 4.4, -7.4, 0.35, '#e07a4b').stick(6, 6, -8, 7.8, 6.8, -8, 0.35, '#e07a4b')));
  },
  whale: () => {
    const into = new Mould().ball(0, 1.6, 0, 9, '#4d6f97', 2, [0.75, 0.62, 1.5]).ball(0, -0.6, -1.4, 8.4, '#c9d6e8', 2, [0.72, 0.55, 1.42]).stick(0, 1, 11, 0, 7, 18, 1.7, '#4d6f97', 7);
    for (const side of [-1, 1]) into.ball(side * 3.6, 7.6, 19, 2.6, '#4d6f97', 1, [1.4, 0.3, 0.8]).ball(side * 5.6, 3.4, -7.4, 0.5, DARK, 1);
    return new Group().add(made(into.post(0, 5.8, -5, 2.6, 4, 2.6, '#e2574c', 10).hoop(0, 6.2, -5, 3.9, 0.9, '#fbeedd', [Math.PI / 2, 0, 0]).ball(0, 9.4, -5, 1.6, '#fbeedd')));
  },
  balloon: () => {
    const into = new Mould();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      into.ball(Math.cos(a) * 3.4, 15, Math.sin(a) * 3.4, 6.2, i % 2 ? '#e2574c' : '#f7e3b5', 1, [1, 1.25, 1]);
    }
    into.post(0, 7, 0, 5.4, 2, 3.4, '#e2574c', 10).box(0, -1, 0, 5, 3.2, 5, '#a9774a').box(0, 2.1, 0, 5.5, 0.5, 5.5, '#c99359');
    for (const x of [-2.3, 2.3]) for (const z of [-2.3, 2.3]) into.stick(x, 2, z, x * 0.8, 8, z * 0.8, 0.09, DARK, 4);
    for (const [x, z] of [[-1.4, -1.4], [1.3, -1.2], [0, 1.4]] as const) into.ball(x, 3, z, 0.95, DARK, 1, [0.85, 1.35, 0.85]).ball(x, 2.9, z - 0.3, 0.75, SNOW, 1, [0.8, 1.2, 0.8]).ball(x, 4.4, z, 0.6, DARK).cone(x, 4.2, z - 0.7, 0.2, 0.6, GOLD, 4, [-Math.PI / 2, 0, 0]);
    return new Group().add(made(into));
  },
  saucer: () => {
    const into = new Mould().ball(0, 0, 0, 8, '#8f8bb0', 2, [1, 0.24, 1]).ball(0, 1.6, 0, 3.6, '#9fe8d8', 2, [1, 0.85, 1]).hoop(0, 0.1, 0, 7.4, 0.5, '#d8d4ee', [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) into.ball(Math.cos(i * 0.698) * 7.4, 0.2, Math.sin(i * 0.698) * 7.4, 0.55, i % 2 ? '#ffd257' : '#ff6b5e', 0);
    into.ball(0, 2.4, 0, 1.2, '#79b85c').cone(0, 3.2, 0, 1.1, 1.9, RED, 7);
    // A fir they have taken a liking to.
    for (let i = 0; i < 3; i++) into.cone(0, -14 + i * 2.4, 0, 3.4 - i * 0.8, 3.8, '#2f6a56', 8);
    return new Group().add(made(into));
  },
  picnic: () => {
    const into = new Mould().post(0, -1.4, 0, 15, 16, 2, SNOW, 9).box(0, 0.6, 0, 8, 0.12, 8, RED, [0, 0.4, 0]).box(0, 0.68, 0, 8, 0.12, 2, '#fbeedd', [0, 0.4, 0]).box(0, 0.7, 0, 2, 0.12, 8, '#fbeedd', [0, 0.4, 0]).box(1.4, 0.8, 1, 2, 1.4, 1.5, '#a9774a').post(-1.4, 0.8, -0.6, 0.3, 0.7, 1.3, '#3d8b7d').box(0, 0.8, -1.8, 1.2, 0.5, 1.2, GOLD);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.4;
      const [x, z] = [Math.sin(a) * 6.8, Math.cos(a) * 6.8];
      into.ball(x, 2.6, z, 2.2, '#f7f0df', 1, [1, 1.15, 1]).ball(x * 0.88, 5.4, z * 0.88, 1.3, '#f7f0df').ball(x * 0.7, 5.1, z * 0.7, 0.62, '#efe2c8').ball(x * 0.62, 5.2, z * 0.62, 0.25, DARK, 0);
      into.cone(x * 0.95, 6.3, z * 0.95, 0.9, 1.7, ['#e2574c', '#6b5aa8', '#3d8b7d'][i]!, 6);
    }
    return new Group().add(made(into));
  },
  skaters: () => {
    const group = new Group();
    for (let i = 0; i < 9; i++) {
      const into = new Mould().post(0, 0.9, 0, 0.45, 0.9, 2.1, ['#c4493f', '#3f7f8f', '#d79a3c', '#7a4a7d'][i % 4]!, 7).ball(0, 3.6, 0, 0.62, '#dba883').post(0, 3.9, 0, 0.35, 0.66, 0.6, ['#f2c14b', '#e2574c', '#3d8b7d'][i % 3]!, 7).stick(-0.4, 2.7, 0, -1.8, 2.3, 0.2, 0.18, DARK).stick(0.4, 2.7, 0, 1.8, 2.5, -0.2, 0.18, DARK).stick(0, 1.4, 0, 0.1, 0.1, 0, 0.22, DARK);
      group.add(made(into));
    }
    return group;
  },
  henge: () => {
    const into = new Mould();
    const { x: cx, y: cy, z: cz } = WHERE.henge(0);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * 17, Math.cos(a) * 17];
      const paper = ['#c4493f', '#3d8b7d', '#d79a3c', '#6b5aa8'][i % 4]!;
      into.from(x, ground(cx + x, cz + z) - cy - 0.5, z, a).box(0, 0, 0, 4.4, 10, 3, paper).box(0, 0, 0, 1, 10.15, 3.15, '#fbeedd').box(0, 4.4, 0, 4.55, 1, 3.15, '#fbeedd');
      if (i % 3 !== 2) into.from(Math.sin(a + 0.35) * 16.6, 10.5, Math.cos(a + 0.35) * 16.6, a + 0.35).box(0, 0, 0, 13, 2.4, 3, ['#6b5aa8', '#c4493f'][i % 2]!).box(0, -0.05, 0, 1.2, 2.55, 3.15, '#fbeedd');
    }
    return new Group().add(made(into.from().box(0, 0, 0, 5, 2.4, 3.4, GOLD).box(0, 2.4, 0, 1, 0.2, 3.5, RED)));
  },
  cat: () => new Group().add(made(new Mould().ball(0, 1.3, 0.3, 1.3, '#e08a3c', 1, [0.8, 1, 1]).ball(0, 3, -0.5, 0.95, '#e08a3c').cone(-0.5, 3.6, -0.5, 0.36, 0.8, '#e08a3c', 4).cone(0.5, 3.6, -0.5, 0.36, 0.8, '#e08a3c', 4).ball(-0.32, 3.1, -1.35, 0.14, '#d8f07a', 0).ball(0.32, 3.1, -1.35, 0.14, '#d8f07a', 0).ball(0, 1.2, -0.6, 0.8, '#fbeedd', 1, [0.7, 1, 0.7]).stick(0, 0.8, 1.4, 1.6, 2.6, 2, 0.24, '#e08a3c').post(0, 3.75, -0.5, 0.45, 0.5, 0.7, DARK, 8).post(0, 3.7, -0.5, 0.8, 0.8, 0.12, DARK, 8)).translateY(0)),
};
