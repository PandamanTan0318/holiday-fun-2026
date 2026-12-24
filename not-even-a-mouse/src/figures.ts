import { type BufferGeometry, Group, PlaneGeometry } from 'three';
import { ball, box, cone, Parts, ring, rod } from './parts';

/** Everybody who moves. They all look towards z. */

const FUR = '#a08f9e';
const PINK = '#f3a5b0';
const RED = '#d23a4c';
const WHITE = '#fffaf2';
const INK = '#2b2038';
const GOLD = '#eab64a';
const SKIN = '#e9b18f';

/** A thing with parts that move on their own. */
export interface Figure {
  readonly group: Group;
  readonly body: Group;
  readonly head: Group;
  readonly tail: Group;
}

function figure(body: Parts, head: Parts, neck: readonly [number, number, number], tail = new Parts(), rump: readonly [number, number, number] = [0, 0, 0]): Figure {
  const made = { group: new Group(), body: body.build(), head: head.build(), tail: tail.build() };
  made.head.position.set(...neck);
  made.tail.position.set(...rump);
  made.body.add(made.head, made.tail);
  made.group.add(made.body);
  return made;
}

function hat(parts: Parts, y: number, size: number): Parts {
  return parts
    .add(rod(size, size * 1.05, size * 0.4), WHITE, { at: [0, y, 0] })
    .add(cone(size * 0.92, size * 1.5), RED, { at: [size * 0.12, y + size * 0.8, 0], turn: [0, 0, -0.22] })
    .add(ball(size * 0.3), WHITE, { at: [size * 0.36, y + size * 1.5, 0] });
}

export function mouse(): Figure {
  const body = new Parts()
    .add(ball(0.2), FUR, { at: [0, 0.2, 0], scale: [0.95, 1, 1.1] })
    .add(ball(0.13), '#e6d8df', { at: [0, 0.18, 0.12] })
    .pair(() => ball(0.055), PINK, { at: [0.09, 0.04, 0.12], scale: [0.9, 0.6, 1.4] })
    .pair(() => ball(0.04), PINK, { at: [0.13, 0.24, 0.17] })
    // The presents, on its back.
    .add(ball(0.15), GOLD, { at: [0, 0.3, -0.2], scale: [1, 1.1, 0.9] })
    .add(ring(0.055, 0.018), RED, { at: [0, 0.45, -0.2], turn: [Math.PI / 2, 0, 0] })
    .add(cone(0.08, 0.1), GOLD, { at: [0, 0.49, -0.2], turn: [Math.PI, 0, 0] });
  const head = new Parts()
    .add(ball(0.19), FUR, { at: [0, 0.1, 0.03], scale: [1, 0.92, 1.05] })
    .add(cone(0.1, 0.18), FUR, { at: [0, 0.07, 0.23], turn: [Math.PI / 2, 0, 0] })
    .add(ball(0.035), PINK, { at: [0, 0.08, 0.325] })
    .pair(() => ball(0.03), INK, { at: [0.085, 0.13, 0.185] })
    .pair(() => ball(0.01, 6), WHITE, { at: [0.09, 0.143, 0.212] })
    .pair(() => rod(0.15, 0.15, 0.035, 20), FUR, { at: [0.19, 0.22, -0.02], turn: [Math.PI / 2, 0, -0.15] })
    .pair(() => rod(0.105, 0.105, 0.03, 20), PINK, { at: [0.192, 0.22, -0.002], turn: [Math.PI / 2, 0, -0.15] });
  hat(head, 0.25, 0.115);
  const tail = new Parts().add(ring(0.16, 0.016, 2.4), PINK, { at: [0, 0.02, -0.14], turn: [0, Math.PI / 2, 0.3] });
  return figure(body, head, [0, 0.33, 0.03], tail, [0, 0.06, -0.1]);
}

const COATS = [['#e58a3c', '#b95f22', '#fff1dc'], ['#4a4560', '#2f2b42', '#fff1dc']] as const;

/** Up and about. */
export function cat(which: number): Figure {
  const [fur, stripe, chest] = COATS[which % COATS.length]!;
  const body = new Parts()
    .add(ball(0.27), fur, { at: [0, 0.38, -0.05], scale: [0.85, 0.85, 1.35] })
    .add(ball(0.17), chest, { at: [0, 0.36, 0.2] });
  for (const z of [-0.18, -0.04]) body.add(box(0.36, 0.06, 0.07), stripe, { at: [0, 0.575, z] });
  for (const z of [-0.24, 0.18]) body.pair(() => rod(0.06, 0.055, 0.3), fur, { at: [0.13, 0.15, z] }).pair(() => ball(0.07), chest, { at: [0.13, 0.04, z + 0.03], scale: [1, 0.6, 1.2] });
  const head = catHead(which, true);
  const tail = new Parts().add(ring(0.2, 0.045, 2.2), fur, { at: [0, 0.18, -0.02], turn: [0, Math.PI / 2, -0.6] });
  return figure(body, head, [0, 0.52, 0.26], tail, [0, 0.42, -0.36]);
}

function catHead(which: number, awake: boolean): Parts {
  const [fur, stripe, chest] = COATS[which % COATS.length]!;
  const head = new Parts()
    .add(ball(0.23), fur, { at: [0, 0.12, 0.03], scale: [1.1, 0.95, 0.95] })
    .pair(() => cone(0.1, 0.2, 4), fur, { at: [0.15, 0.36, 0], turn: [0, 0, -0.25] })
    .pair(() => cone(0.055, 0.12, 4), PINK, { at: [0.15, 0.345, 0.04], turn: [0, 0, -0.25] })
    .add(ball(0.1), chest, { at: [0, 0.05, 0.2], scale: [1.3, 0.8, 0.8] })
    .add(ball(0.028), PINK, { at: [0, 0.1, 0.28] })
    .add(box(0.05, 0.03, 0.14), stripe, { at: [0, 0.335, 0.04] })
    .pair(() => rod(0.005, 0.005, 0.24, 4), WHITE, { at: [0.2, 0.06, 0.22], turn: [0, 0.3, Math.PI / 2 - 0.1] });
  if (awake) {
    head.pair(() => ball(0.06), '#c9f56b', { at: [0.1, 0.16, 0.2], scale: [1, 1.1, 0.5], glow: true }).pair(() => ball(0.03), INK, { at: [0.1, 0.16, 0.232], scale: [0.6, 1.4, 0.5], glow: true });
  } else head.pair(() => ring(0.045, 0.01, Math.PI), INK, { at: [0.1, 0.17, 0.235], turn: [-0.2, 0, Math.PI] });
  return head;
}

/** Curled up. */
export function sleepingCat(which: number): Figure {
  const [fur, stripe, chest] = COATS[which % COATS.length]!;
  const body = new Parts()
    .add(ball(0.38), fur, { at: [0, 0.2, -0.03], scale: [1.08, 0.6, 0.98] })
    .add(ring(0.33, 0.07, Math.PI * 1.15), stripe, { at: [0, 0.1, 0.03], turn: [Math.PI / 2, 0, -0.3] })
    .pair(() => ball(0.075), chest, { at: [0.14, 0.05, 0.36], scale: [1, 0.6, 1.2] });
  for (const x of [-0.16, 0, 0.16]) body.add(box(0.06, 0.06, 0.34), stripe, { at: [x, 0.4 - Math.abs(x) * 0.3, -0.1] });
  return figure(body, catHead(which, false), [0.05, 0.13, 0.2]);
}

const NIGHTCLOTHES = [['#8fc7dd', '#5b3230', '#c98a64'], ['#f0b7c4', '#d98a3a', '#f3c9a8'], ['#b9d989', '#2b2038', '#8a5a44']] as const;

/** Out of bed, with a torch. */
export function child(which: number): Figure {
  const [cloth, hair, skin] = NIGHTCLOTHES[which % NIGHTCLOTHES.length]!;
  const body = new Parts()
    .add(rod(0.13, 0.24, 0.5), cloth, { at: [0, 0.33, 0] })
    .add(rod(0.245, 0.25, 0.05), WHITE, { at: [0, 0.09, 0] })
    .pair(() => ball(0.075), skin, { at: [0.09, 0.04, 0.06], scale: [1, 0.6, 1.4] })
    .add(rod(0.05, 0.06, 0.26), cloth, { at: [0.17, 0.47, 0.12], turn: [Math.PI / 2 - 0.3, 0, 0] })
    .add(rod(0.05, 0.06, 0.26), cloth, { at: [-0.17, 0.4, 0.03], turn: [0.1, 0, -0.35] })
    // A bear goes everywhere.
    .add(ball(0.09), '#b57a45', { at: [-0.25, 0.22, 0.05], scale: [1, 1.2, 0.9] })
    .add(ball(0.075), '#b57a45', { at: [-0.25, 0.36, 0.06] })
    .add(rod(0.045, 0.04, 0.2), RED, { at: [0.17, 0.45, 0.3], turn: [Math.PI / 2, 0, 0] })
    .add(rod(0.075, 0.045, 0.07), INK, { at: [0.17, 0.45, 0.42], turn: [Math.PI / 2, 0, 0] })
    .add(rod(0.06, 0.06, 0.012), '#fff3b8', { at: [0.17, 0.45, 0.458], turn: [Math.PI / 2, 0, 0], glow: true });
  const head = new Parts()
    .add(ball(0.22), skin, { at: [0, 0.16, 0] })
    .add(ball(0.235), hair, { at: [0, 0.2, -0.035], scale: [1, 0.95, 0.95] })
    .pair(() => ball(0.028), INK, { at: [0.08, 0.16, 0.2] })
    .pair(() => ball(0.035), '#ee8f86', { at: [0.13, 0.1, 0.17], scale: [1, 0.7, 0.4] })
    .add(ball(0.03), skin, { at: [0, 0.12, 0.22] })
    .add(rod(0.025, 0.025, 0.02), '#7a2f35', { at: [0, 0.055, 0.2], turn: [Math.PI / 2, 0, 0] });
  if (which % 3 === 1) head.pair(() => ball(0.1), hair, { at: [0.25, 0.22, -0.04] });
  if (which % 3 === 0) head.add(cone(0.2, 0.36), cloth, { at: [0.04, 0.5, -0.05], turn: [-0.2, 0, -0.3] }).add(ball(0.05), WHITE, { at: [0.12, 0.68, -0.08] });
  return figure(body, head, [0, 0.55, 0]);
}

/** The robot hoover. Somebody has given him eyes. */
export function sweeper(which: number): Figure {
  const body = new Parts()
    .add(rod(0.36, 0.38, 0.14, 30), which % 2 ? '#dfe6f2' : '#3a3550', { at: [0, 0.12, 0] })
    .add(rod(0.3, 0.32, 0.03, 30), which % 2 ? '#fff' : '#544d73', { at: [0, 0.2, 0] })
    .add(box(0.5, 0.05, 0.1), RED, { at: [0, 0.1, 0.32] })
    .add(rod(0.05, 0.05, 0.02), '#7dffb0', { at: [0, 0.22, -0.16], glow: true })
    .pair(() => ball(0.09), WHITE, { at: [0.12, 0.27, 0.16] })
    .add(ball(0.042), INK, { at: [0.13, 0.29, 0.235] })
    .add(ball(0.042), INK, { at: [-0.105, 0.26, 0.24] });
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    body.add(ball(0.05, 6), i % 2 ? GOLD : RED, { at: [Math.cos(angle) * 0.36, 0.2, Math.sin(angle) * 0.36] });
  }
  return figure(body, new Parts(), [0, 0, 0]);
}

export function fatherChristmas(): Figure {
  const body = new Parts()
    .pair(() => box(0.17, 0.2, 0.28, 0.06), INK, { at: [0.13, 0.1, 0.04] })
    .add(ball(0.36), RED, { at: [0, 0.5, 0], scale: [1, 1.05, 0.95] })
    .add(rod(0.35, 0.36, 0.08, 24), WHITE, { at: [0, 0.24, 0] })
    .add(rod(0.362, 0.362, 0.09, 24), INK, { at: [0, 0.47, 0] })
    .add(box(0.14, 0.12, 0.04), GOLD, { at: [0, 0.47, 0.355] })
    .add(box(0.08, 0.6, 0.05), WHITE, { at: [0, 0.6, 0.335], turn: [-0.15, 0, 0] })
    .pair(() => rod(0.08, 0.1, 0.36), RED, { at: [0.36, 0.6, 0.05], turn: [0.35, 0, 0.45] })
    .pair(() => ball(0.08), INK, { at: [0.43, 0.43, 0.12] })
    .add(ball(0.32), '#9c6a3f', { at: [-0.12, 0.72, -0.36], scale: [1, 1.15, 0.85] });
  const head = new Parts()
    .add(ball(0.2), SKIN, { at: [0, 0.14, 0.02] })
    .add(ball(0.21), WHITE, { at: [0, 0.03, 0.09], scale: [1, 1, 0.8] })
    .add(cone(0.16, 0.26), WHITE, { at: [0, -0.12, 0.17], turn: [Math.PI - 0.2, 0, 0] })
    .pair(() => ball(0.07), WHITE, { at: [0.07, 0.1, 0.21], scale: [1.4, 0.7, 0.8], turn: [0, 0, -0.3] })
    .add(ball(0.045), '#ee8f86', { at: [0, 0.15, 0.235] })
    .pair(() => ball(0.024), INK, { at: [0.08, 0.2, 0.19] });
  hat(head, 0.29, 0.2);
  return figure(body, head, [0, 0.86, 0.02]);
}

export function present(which: number): Group {
  const paper = ['#1f8a86', '#d23a4c', '#7a5fa8'][which % 3]!;
  const ribbon = which % 2 ? WHITE : GOLD;
  return new Parts()
    .add(box(0.7, 0.55, 0.66), paper, { at: [0, 0.28, 0] })
    .add(box(0.12, 0.565, 0.675), ribbon, { at: [0, 0.28, 0] })
    .add(box(0.715, 0.565, 0.12), ribbon, { at: [0, 0.28, 0] })
    .pair(() => ring(0.1, 0.03), ribbon, { at: [0.1, 0.62, 0], turn: [0.4, 0.5, 0] })
    .add(ball(0.05), ribbon, { at: [0, 0.59, 0] })
    .build();
}

export function bauble(which: number): Group {
  const glass = ['#e0405a', '#37b3ad', '#f0b83c'][which % 3]!;
  return new Parts()
    .add(ball(0.27, 24), glass, { at: [0, 0.27, 0] })
    .add(ring(0.268, 0.02), WHITE, { at: [0, 0.27, 0], turn: [Math.PI / 2, 0, 0] })
    .add(ball(0.06), WHITE, { at: [-0.12, 0.44, 0.13], glow: true, scale: [1, 1, 0.5] })
    .add(rod(0.07, 0.07, 0.07), GOLD, { at: [0.03, 0.56, 0] })
    .add(ring(0.045, 0.012), GOLD, { at: [0.03, 0.62, 0] })
    .build();
}

export function slipper(): Group {
  return new Parts()
    .add(box(0.62, 0.07, 0.86, 0.03), '#6b3a22', { at: [0, 0.04, 0] })
    .add(ball(0.33), '#3f7fb8', { at: [0, 0.1, 0.13], scale: [0.95, 1.15, 0.95] })
    .add(box(0.6, 0.18, 0.3, 0.08), '#3f7fb8', { at: [0, 0.13, -0.27] })
    .add(box(0.42, 0.16, 0.42, 0.07), '#fbe9c8', { at: [0, 0.16, -0.18] })
    .add(rod(0.3, 0.31, 0.06), WHITE, { at: [0, 0.3, -0.03], turn: [-0.95, 0, 0], scale: [1, 1, 0.8] })
    .add(ball(0.09), RED, { at: [0, 0.5, 0.16] })
    .build();
}

export function cheese(): Group {
  return new Parts()
    .add(rod(0.25, 0.25, 0.2, 3), '#ffd05a', { at: [0, 0.12, 0], turn: [0, 0.4, 0] })
    .add(ball(0.05), '#d99a2b', { at: [0.02, 0.21, 0.06], scale: [1, 0.4, 1] })
    .add(ball(0.035), '#d99a2b', { at: [-0.08, 0.215, -0.06], scale: [1, 0.4, 1] })
    .build();
}

/** A mouse hole, with a doormat. It stands against the wall, which is behind it. */
export function hole(home: boolean, lit: boolean): Group {
  const frame = home ? RED : GOLD;
  const parts = new Parts()
    .add(box(0.5, 0.34, 0.03), frame, { at: [0, 0.18, 0.015] })
    .add(rod(0.25, 0.25, 0.03, 28), frame, { at: [0, 0.35, 0.015], turn: [Math.PI / 2, 0, 0] })
    .add(box(0.38, 0.32, 0.035), lit ? '#ffd27a' : '#1c1429', { at: [0, 0.16, 0.02], glow: lit })
    .add(rod(0.19, 0.19, 0.035, 28), lit ? '#ffd27a' : '#1c1429', { at: [0, 0.34, 0.02], turn: [Math.PI / 2, 0, 0], glow: lit });
  if (home) parts.add(ring(0.1, 0.035), '#2f8a5c', { at: [0, 0.72, 0.04] }).add(ball(0.035), RED, { at: [0, 0.62, 0.08] });
  return parts.build();
}

export const doormat = (): BufferGeometry => new PlaneGeometry(0.76, 0.66).rotateX(-Math.PI / 2);
