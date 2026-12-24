import type { Group } from 'three';
import { ball, box, cone, Parts, rod } from './parts';

/** Everything that stands about in the house, each made to fill `w` by `d` squares. */

const WOOD = '#8a4f35';
const DARK = '#5b3230';
const PALE = '#d9a066';
const CREAM = '#f6e7cb';
const RED = '#c8364a';
const TEAL = '#1f8a86';
const GOLD = '#eab64a';
const INK = '#2b2038';
const LAMP = '#ffd27a';
const FLAT = Math.PI / 2;
const SPINES = [RED, TEAL, GOLD, '#e8825a', '#7a5fa8', CREAM, '#4f8f5a', '#d86f94'] as const;
const pick = <T>(all: readonly T[], i: number): T => all[((i % all.length) + all.length) % all.length]!;

type Make = (parts: Parts, w: number, d: number) => void;

const books = (parts: Parts, from: number, to: number, y: number, z: number, start: number): void => {
  let x = from;
  for (let i = start; x < to - 0.06; i++) {
    const thick = 0.055 + ((i * 7) % 4) * 0.014;
    const high = 0.24 + ((i * 5) % 4) * 0.025;
    parts.add(box(thick, high, 0.24, 0.01), pick(SPINES, i * 3 + start), { at: [x + thick / 2, y + high / 2, z] });
    x += thick + 0.008;
  }
};

const legs = (parts: Parts, w: number, d: number, high: number, colour: string): Parts =>
  parts.feet(() => rod(0.045, 0.03, high), colour, w / 2 - 0.16, high / 2, d / 2 - 0.16);

const MAKE = {
  // Tall things, which only stand against the back wall.
  wardrobe(parts, w, d) {
    parts.add(box(w - 0.12, 1.75, d - 0.16), WOOD, { at: [0, 0.93, 0] });
    parts.add(box(w - 0.02, 0.12, d - 0.06), DARK, { at: [0, 1.84, 0] }).add(box(w - 0.06, 0.1, d - 0.1), DARK, { at: [0, 0.05, 0] });
    const doors = Math.max(2, Math.round(w * 2));
    const wide = (w - 0.24) / doors;
    for (let i = 0; i < doors; i++) {
      const x = -((doors - 1) / 2 - i) * wide;
      parts.add(box(wide - 0.05, 1.42, 0.05), '#a8663f', { at: [x, 0.98, d / 2 - 0.08] });
      parts.add(ball(0.03), GOLD, { at: [x + (i % 2 ? -1 : 1) * (wide / 2 - 0.08), 0.95, d / 2 - 0.03] });
    }
  },
  bookcase(parts, w, d) {
    parts.add(box(w - 0.08, 1.9, 0.08), DARK, { at: [0, 0.95, -d / 2 + 0.1] });
    parts.pair(() => box(0.07, 1.9, d - 0.3), WOOD, { at: [w / 2 - 0.07, 0.95, -0.08] });
    for (let i = 0; i < 5; i++) parts.add(box(w - 0.1, 0.06, d - 0.3), WOOD, { at: [0, 0.05 + i * 0.455, -0.08] });
    for (let i = 0; i < 4; i++) books(parts, -w / 2 + 0.12, w / 2 - (i === 2 ? 0.36 : 0.12), 0.08 + i * 0.455, 0, i * 5 + w);
    parts.add(ball(0.09), TEAL, { at: [w / 2 - 0.22, 1.12, 0.02] });
  },
  clock(parts) {
    parts.add(box(0.62, 0.3, 0.5), DARK, { at: [0, 0.15, 0] }).add(box(0.46, 1.1, 0.38), WOOD, { at: [0, 0.8, 0] }).add(box(0.6, 0.6, 0.46), WOOD, { at: [0, 1.6, 0] });
    parts.add(cone(0.42, 0.24, 4), DARK, { at: [0, 2.0, 0], turn: [0, Math.PI / 4, 0] });
    parts.add(rod(0.21, 0.21, 0.04, 24), CREAM, { at: [0, 1.62, 0.24], turn: [FLAT, 0, 0], glow: true });
    parts.add(box(0.025, 0.17, 0.02), INK, { at: [0, 1.69, 0.275] }).add(box(0.025, 0.12, 0.02), INK, { at: [-0.035, 1.66, 0.275], turn: [0, 0, 0.6] });
    parts.add(box(0.26, 0.76, 0.03), INK, { at: [0, 0.84, 0.18] }).add(rod(0.012, 0.012, 0.5), GOLD, { at: [0, 0.94, 0.21] }).add(rod(0.08, 0.08, 0.02, 20), GOLD, { at: [0, 0.68, 0.21], turn: [FLAT, 0, 0] });
  },
  dresser(parts, w, d) {
    parts.add(box(w - 0.1, 0.72, d - 0.16), TEAL, { at: [0, 0.38, 0] }).add(box(w - 0.02, 0.07, d - 0.06), PALE, { at: [0, 0.77, 0] });
    parts.add(box(w - 0.14, 1.05, 0.06), '#176e6d', { at: [0, 1.32, -d / 2 + 0.12] });
    parts.pair(() => box(0.06, 1.05, 0.28), TEAL, { at: [w / 2 - 0.08, 1.32, -d / 2 + 0.2] });
    for (const y of [1.16, 1.5, 1.84]) parts.add(box(w - 0.08, 0.05, 0.3), PALE, { at: [0, y, -d / 2 + 0.21] });
    const plates = Math.max(2, Math.round(w * 3));
    for (let i = 0; i < plates; i++) {
      const x = -((plates - 1) / 2 - i) * ((w - 0.26) / plates);
      parts.add(rod(0.12, 0.12, 0.02, 20), i % 2 ? CREAM : '#8fc7dd', { at: [x, 1.31, -d / 2 + 0.2], turn: [FLAT - 0.2, 0, 0] });
      parts.add(rod(0.055, 0.045, 0.1), pick([RED, GOLD, CREAM], i), { at: [x, 1.58, -d / 2 + 0.24] });
      parts.add(ball(0.025), GOLD, { at: [x, 0.45, d / 2 - 0.06] });
    }
    parts.add(rod(0.13, 0.1, 0.16), CREAM, { at: [w / 2 - 0.3, 0.88, 0.1] }).add(ball(0.12), '#6b3a22', { at: [w / 2 - 0.3, 0.98, 0.1] }).add(ball(0.045), RED, { at: [w / 2 - 0.3, 1.11, 0.1] });
  },
  piano(parts, w, d) {
    parts.add(box(w - 0.08, 1.2, 0.5), INK, { at: [0, 0.6, -d / 2 + 0.32] }).add(box(w - 0.02, 0.07, 0.56), '#40304f', { at: [0, 1.22, -d / 2 + 0.32] });
    parts.add(box(w - 0.08, 0.12, 0.42), INK, { at: [0, 0.62, 0.16] }).add(box(w - 0.24, 0.03, 0.26), CREAM, { at: [0, 0.695, 0.2] });
    const keys = Math.round((w - 0.3) / 0.13);
    for (let i = 0; i < keys; i++) if (i % 7 !== 2 && i % 7 !== 6) parts.add(box(0.05, 0.03, 0.15, 0.005), INK, { at: [-(keys - 1) * 0.065 + i * 0.13, 0.72, 0.14] });
    parts.pair(() => rod(0.05, 0.035, 0.6), INK, { at: [w / 2 - 0.14, 0.3, 0.28] });
    parts.add(box(0.44, 0.3, 0.02), CREAM, { at: [0, 1.0, 0.09], turn: [-0.15, 0, 0] });
    parts.pair(() => rod(0.035, 0.035, 0.16), CREAM, { at: [w / 2 - 0.2, 1.34, -d / 2 + 0.32] }).pair(() => ball(0.035), LAMP, { at: [w / 2 - 0.2, 1.46, -d / 2 + 0.32], scale: [1, 1.6, 1], glow: true });
  },
  fireplace(parts, w, d) {
    parts.add(box(w - 0.04, 0.08, d), '#6d5c70', { at: [0, 0.04, 0] });
    parts.pair(() => box(0.24, 1.15, d - 0.35), CREAM, { at: [w / 2 - 0.16, 0.6, -0.14] });
    parts.add(box(w - 0.08, 0.26, d - 0.35), CREAM, { at: [0, 1.12, -0.14] }).add(box(w + 0.06, 0.09, d - 0.2), '#fff6e3', { at: [0, 1.29, -0.1] });
    parts.add(box(w - 0.3, 1, 0.1), INK, { at: [0, 0.55, -d / 2 + 0.1] });
    parts.add(box(w - 0.6 > 0.2 ? w - 0.6 : 0.3, 0.1, 0.12), WOOD, { at: [0, 0.14, -0.1], turn: [0, 0.2, 0] });
    parts.add(ball(0.13), '#ff7a3c', { at: [0, 0.2, -0.12], scale: [1.2, 0.6, 0.7], glow: true });
    for (const [i, x] of [-0.28, 0, 0.28].entries()) {
      if (Math.abs(x) > w / 2 - 0.2) continue;
      parts.add(box(0.13, 0.26, 0.07, 0.03), pick([RED, TEAL, GOLD], i), { at: [x, 1.1, d / 2 - 0.3] }).add(box(0.2, 0.1, 0.07, 0.03), pick([RED, TEAL, GOLD], i), { at: [x + 0.04, 0.97, d / 2 - 0.29] }).add(box(0.15, 0.07, 0.09), '#fff', { at: [x, 1.23, d / 2 - 0.3] });
    }
    parts.pair(() => rod(0.03, 0.03, 0.16), RED, { at: [w / 2 - 0.12, 1.41, -0.1] }).pair(() => ball(0.03), LAMP, { at: [w / 2 - 0.12, 1.53, -0.1], scale: [1, 1.7, 1], glow: true });
  },
  tree(parts, w, d) {
    const r = Math.min(w, d) / 2 + 0.02;
    parts.add(rod(0.2, 0.15, 0.24), RED, { at: [0, 0.12, 0] }).add(rod(0.07, 0.07, 0.3), DARK, { at: [0, 0.32, 0] });
    for (let i = 0; i < 4; i++) {
      const wide = r * (1 - i * 0.2);
      parts.add(cone(wide, 0.66, 18), i % 2 ? '#2a7d5b' : '#226b52', { at: [0, 0.68 + i * 0.36, 0] });
      const lights = 9 - i * 2;
      for (let j = 0; j < lights; j++) {
        const angle = (j / lights) * Math.PI * 2 + i;
        parts.add(ball(0.035, 8), pick(['#ffd873', '#ff7d6e', '#7fe0f0', '#ff9fd0'], j + i), { at: [Math.cos(angle) * wide * 0.93, 0.42 + i * 0.36, Math.sin(angle) * wide * 0.93], glow: true });
      }
    }
    parts.add(ball(0.09, 6), '#ffe28a', { at: [0, 2.12, 0], glow: true });
  },

  // Low things, which can stand anywhere.
  bed(parts, w, d) {
    const long = d >= w;
    parts.add(box(w - 0.1, 0.24, d - 0.12), WOOD, { at: [0, 0.2, 0] }).add(box(w - 0.16, 0.18, d - 0.2, 0.08), CREAM, { at: [0, 0.38, 0] });
    if (long) {
      parts.add(box(w - 0.06, 0.85, 0.09), WOOD, { at: [0, 0.42, -d / 2 + 0.07] }).add(box(w - 0.06, 0.4, 0.09), WOOD, { at: [0, 0.22, d / 2 - 0.07] });
      parts.add(box(w - 0.1, 0.17, d * 0.62, 0.07), RED, { at: [0, 0.43, d * 0.13] }).add(box(w - 0.09, 0.18, 0.2, 0.06), '#f3a5b0', { at: [0, 0.435, -d * 0.16] });
      const pillows = w >= 2 ? 2 : 1;
      for (let i = 0; i < pillows; i++) parts.add(box(0.62, 0.16, 0.34, 0.08), '#fff', { at: [(i - (pillows - 1) / 2) * 0.8, 0.54, -d / 2 + 0.36], turn: [0.2, 0, 0] });
    } else {
      parts.add(box(0.09, 0.8, d - 0.06), WOOD, { at: [-w / 2 + 0.07, 0.4, 0] }).add(box(0.09, 0.4, d - 0.06), WOOD, { at: [w / 2 - 0.07, 0.22, 0] });
      parts.add(box(w * 0.62, 0.17, d - 0.1, 0.07), TEAL, { at: [w * 0.13, 0.43, 0] }).add(box(0.2, 0.18, d - 0.09, 0.06), '#9fd6cf', { at: [-w * 0.16, 0.435, 0] });
      parts.add(box(0.34, 0.16, Math.min(0.62, d - 0.24), 0.08), '#fff', { at: [-w / 2 + 0.36, 0.54, 0], turn: [0, 0, -0.2] });
    }
  },
  sofa(parts, w, d) {
    parts.add(box(w - 0.1, 0.3, d - 0.12, 0.08), '#7a5fa8', { at: [0, 0.26, 0.02] }).add(box(w - 0.1, 0.62, 0.26, 0.1), '#6a5096', { at: [0, 0.42, -d / 2 + 0.2] });
    parts.pair(() => box(0.2, 0.42, d - 0.14, 0.09), '#6a5096', { at: [w / 2 - 0.14, 0.32, 0.02] });
    const seats = Math.max(1, Math.round(w - 0.3));
    for (let i = 0; i < seats; i++) parts.add(box((w - 0.5) / seats - 0.02, 0.12, d - 0.4, 0.05), '#8d72bd', { at: [(i - (seats - 1) / 2) * ((w - 0.5) / seats), 0.44, 0.12] });
    parts.add(box(0.3, 0.28, 0.12, 0.06), GOLD, { at: [-w / 2 + 0.42, 0.6, 0], turn: [-0.35, 0.3, 0.1] });
  },
  armchair(parts, w, d) {
    parts.add(box(w - 0.14, 0.32, d - 0.16, 0.09), '#d8743f', { at: [0, 0.28, 0.02] }).add(box(w - 0.18, 0.8, 0.26, 0.11), '#c2612f', { at: [0, 0.5, -d / 2 + 0.21] });
    parts.pair(() => box(0.2, 0.42, d - 0.2, 0.09), '#c2612f', { at: [w / 2 - 0.17, 0.36, 0.03] }).add(box(w - 0.5, 0.12, d - 0.44, 0.05), '#ee9560', { at: [0, 0.47, 0.12] });
  },
  table(parts, w, d) {
    legs(parts, w, d, 0.56, DARK).add(box(w - 0.08, 0.08, d - 0.08), WOOD, { at: [0, 0.58, 0] }).add(box(w - 0.2, 0.02, d - 0.14, 0.005), CREAM, { at: [0, 0.63, 0] }).add(box(w * 0.3, 0.025, d - 0.12, 0.005), RED, { at: [0, 0.635, 0] });
    parts.add(rod(0.06, 0.08, 0.04), GOLD, { at: [0, 0.66, 0] }).add(rod(0.035, 0.035, 0.2), CREAM, { at: [0, 0.77, 0] }).add(ball(0.035), LAMP, { at: [0, 0.91, 0], scale: [1, 1.7, 1], glow: true });
    if (w > 1.5) parts.pair(() => rod(0.17, 0.13, 0.03, 20), '#fff', { at: [w / 2 - 0.42, 0.65, 0.02] }).add(ball(0.11), '#6b3a22', { at: [w / 2 - 0.42, 0.72, 0.02] }).add(ball(0.07), '#fff', { at: [w / 2 - 0.42, 0.8, 0.02], scale: [1, 0.6, 1] });
  },
  grand(parts, w, d) {
    legs(parts, w, d, 0.42, INK).add(box(w - 0.1, 0.24, d - 0.12, 0.09), INK, { at: [0, 0.54, 0] }).add(box(w - 0.4, 0.03, d - 0.36, 0.01), GOLD, { at: [0.1, 0.66, -0.04] });
    parts.add(box(w - 0.14, 0.04, d - 0.2, 0.015), '#40304f', { at: [0.02, 0.86, -0.2], turn: [0.55, 0, 0] }).add(box(0.2, 0.05, d - 0.24, 0.01), CREAM, { at: [-w / 2 + 0.16, 0.66, 0] });
    for (let i = 0; i < 5; i++) parts.add(box(0.11, 0.03, 0.04, 0.005), INK, { at: [-w / 2 + 0.19, 0.69, (i - 2) * 0.13] });
  },
  desk(parts, w, d) {
    parts.pair(() => box(0.3, 0.56, d - 0.2), WOOD, { at: [w / 2 - 0.23, 0.29, 0] }).add(box(w - 0.06, 0.08, d - 0.08), DARK, { at: [0, 0.6, 0] }).add(box(w * 0.55, 0.015, d * 0.55, 0.005), TEAL, { at: [0, 0.65, 0.05] });
    parts.add(box(0.26, 0.015, 0.34, 0.005), '#fff', { at: [0.04, 0.665, 0.08], turn: [0, 0.3, 0] }).add(rod(0.05, 0.06, 0.08), INK, { at: [w / 2 - 0.22, 0.68, -0.1] });
    parts.add(rod(0.1, 0.13, 0.03), GOLD, { at: [-w / 2 + 0.24, 0.655, -0.12] }).add(rod(0.02, 0.02, 0.26), GOLD, { at: [-w / 2 + 0.24, 0.78, -0.12] }).add(box(0.32, 0.11, 0.14, 0.05), '#3f9a63', { at: [-w / 2 + 0.24, 0.93, -0.08] });
  },
  trunk(parts, w, d) {
    parts.add(box(w - 0.14, 0.4, d - 0.2), '#a5673d', { at: [0, 0.22, 0] }).add(box(w - 0.1, 0.16, d - 0.16, 0.07), '#8a4f35', { at: [0, 0.48, 0] });
    parts.pair(() => box(0.08, 0.5, d - 0.13), GOLD, { at: [w / 2 - 0.28, 0.32, 0] }).add(box(0.13, 0.14, 0.04), GOLD, { at: [0, 0.4, d / 2 - 0.07] });
    parts.add(box(0.2, 0.15, 0.01, 0.004), '#8fc7dd', { at: [-w / 2 + 0.52 < 0 ? -w / 2 + 0.5 : -0.22, 0.22, d / 2 - 0.095], turn: [0, 0, 0.12] });
  },
  crate(parts, w, d) {
    parts.add(box(w - 0.18, 0.6, d - 0.2, 0.02), PALE, { at: [0, 0.31, 0] });
    for (const y of [0.1, 0.31, 0.52]) parts.add(box(w - 0.12, 0.13, d - 0.14, 0.015), '#c98d55', { at: [0, y, 0] });
    parts.pair(() => box(0.1, 0.6, d - 0.1, 0.015), '#b57a45', { at: [w / 2 - 0.16, 0.31, 0] });
    parts.add(ball(0.13), RED, { at: [-0.12, 0.66, 0.05] }).add(ball(0.11), GOLD, { at: [0.14, 0.65, -0.08] }).add(ball(0.1), TEAL, { at: [0.12, 0.65, 0.16] });
  },
  bath(parts, w, d) {
    parts.add(box(w - 0.12, 0.46, d - 0.14, 0.2), '#fff', { at: [0, 0.36, 0] }).add(box(w - 0.06, 0.07, d - 0.08, 0.03), CREAM, { at: [0, 0.58, 0] }).add(box(w - 0.28, 0.02, d - 0.28, 0.01), '#8fdcea', { at: [0, 0.625, 0] });
    parts.feet(() => ball(0.08), GOLD, w / 2 - 0.24, 0.08, d / 2 - 0.22);
    for (const [x, z, r] of [[-0.2, 0.1, 0.12], [-0.05, -0.08, 0.1], [0.12, 0.12, 0.09], [0.25, -0.06, 0.12]] as const) parts.add(ball(r, 10), '#fff', { at: [x * w, 0.64, z * d], scale: [1, 0.6, 1] });
    parts.add(ball(0.1), GOLD, { at: [w * 0.02, 0.72, 0.02], scale: [1.2, 0.8, 1] }).add(ball(0.065), GOLD, { at: [w * 0.02 + 0.08, 0.83, 0.02] }).add(cone(0.03, 0.07), '#e8622f', { at: [w * 0.02 + 0.16, 0.83, 0.02], turn: [0, 0, -FLAT] });
  },
  basin(parts, w, d) {
    parts.add(rod(0.12, 0.2, 0.5), '#fff', { at: [0, 0.25, 0] }).add(box(w - 0.24, 0.2, d - 0.3, 0.09), '#fff', { at: [0, 0.58, 0] }).add(box(w - 0.42, 0.02, d - 0.5, 0.01), '#8fdcea', { at: [0, 0.685, 0.03] });
    parts.add(rod(0.025, 0.025, 0.16), GOLD, { at: [0, 0.74, -d / 2 + 0.24] }).add(box(0.05, 0.05, 0.16), GOLD, { at: [0, 0.82, -d / 2 + 0.3] }).add(rod(0.05, 0.045, 0.12), RED, { at: [w / 2 - 0.24, 0.74, -0.18] }).add(rod(0.012, 0.012, 0.24), TEAL, { at: [w / 2 - 0.22, 0.86, -0.18], turn: [0, 0, -0.25] });
  },
  toybox(parts, w, d) {
    parts.add(box(w - 0.14, 0.46, d - 0.18), TEAL, { at: [0, 0.25, 0] }).add(box(w - 0.08, 0.08, d - 0.12), GOLD, { at: [0, 0.48, 0] });
    for (let i = 0; i < Math.max(1, Math.round(w)); i++) parts.add(ball(0.07, 5), GOLD, { at: [(i - (Math.round(w) - 1) / 2) * 0.8, 0.25, d / 2 - 0.09], scale: [1, 1, 0.3] });
    parts.add(ball(0.17), RED, { at: [-w * 0.2, 0.6, 0] }).add(box(0.2, 0.2, 0.2), GOLD, { at: [w * 0.14, 0.6, 0.1], turn: [0.3, 0.5, 0.2] }).add(cone(0.12, 0.3), '#d86f94', { at: [w * 0.22, 0.66, -0.15], turn: [0, 0, -0.35] });
  },
  books(parts, w, d) {
    const piles = Math.max(1, Math.round(w)) * Math.max(1, Math.round(d));
    for (let j = 0; j < piles; j++) {
      const x = (j % Math.round(w)) - (Math.round(w) - 1) / 2;
      const z = Math.floor(j / Math.round(w)) - (Math.round(d) - 1) / 2;
      for (let i = 0; i < 6 - (j % 3); i++) {
        const turn = Math.sin(i * 5.3 + j * 2) * 0.3;
        parts.add(box(0.7, 0.1, 0.52, 0.015), pick(SPINES, i * 3 + j), { at: [x, 0.055 + i * 0.108, z], turn: [0, turn, 0] }).add(box(0.67, 0.07, 0.51, 0.005), CREAM, { at: [x + Math.cos(turn) * 0.02, 0.055 + i * 0.108, z + 0.012], turn: [0, turn, 0] });
      }
    }
  },
  stool(parts) {
    parts.feet(() => rod(0.035, 0.05, 0.42), DARK, 0.2, 0.21, 0.2).add(rod(0.36, 0.36, 0.08, 24), WOOD, { at: [0, 0.43, 0] }).add(rod(0.33, 0.34, 0.1, 24), RED, { at: [0, 0.5, 0] });
  },
  plant(parts, w, d) {
    parts.add(rod(0.28, 0.2, 0.36), '#c2612f', { at: [0, 0.18, 0] }).add(rod(0.31, 0.31, 0.07), '#d8743f', { at: [0, 0.36, 0] });
    const r = Math.min(w, d) * 0.3;
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4;
      const out = i < 6 ? r : r * 0.45;
      parts.add(ball(0.17, 8), i % 3 ? '#2f8a5c' : RED, { at: [Math.cos(angle) * out, i < 6 ? 0.52 : 0.66, Math.sin(angle) * out], scale: [1.25, 0.35, 0.8], turn: [0, -angle, 0.35] });
    }
    parts.add(ball(0.05), GOLD, { at: [0, 0.75, 0] });
  },
  drum(parts, w, d) {
    const r = Math.min(w, d) * 0.4;
    parts.add(rod(r, r, 0.42, 26), RED, { at: [0, 0.26, 0] });
    for (const y of [0.07, 0.45]) parts.add(rod(r + 0.03, r + 0.03, 0.08, 26), GOLD, { at: [0, y, 0] });
    parts.add(rod(r - 0.02, r - 0.02, 0.02, 26), CREAM, { at: [0, 0.5, 0] });
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      parts.add(rod(0.012, 0.012, 0.36), CREAM, { at: [Math.cos(angle) * (r + 0.01), 0.26, Math.sin(angle) * (r + 0.01)], turn: [i % 2 ? 0.25 : -0.25, -angle, 0] });
    }
    parts.add(rod(0.018, 0.018, 0.5), PALE, { at: [0, 0.54, 0.05], turn: [FLAT, 0, 0.7] }).add(rod(0.018, 0.018, 0.5), PALE, { at: [0.05, 0.57, 0], turn: [FLAT, 0, -0.6] });
  },
  stove(parts, w, d) {
    parts.add(box(w - 0.12, 0.7, d - 0.16), '#3c4f78', { at: [0, 0.38, 0] }).add(box(w - 0.08, 0.06, d - 0.12), INK, { at: [0, 0.74, 0] });
    parts.add(box(w * 0.55, 0.34, 0.03), INK, { at: [0, 0.32, d / 2 - 0.08] }).add(box(w * 0.42, 0.18, 0.03), '#ff9a4d', { at: [0, 0.33, d / 2 - 0.07], glow: true }).add(rod(0.018, 0.018, w * 0.55), GOLD, { at: [0, 0.55, d / 2 - 0.04], turn: [0, 0, FLAT] });
    parts.add(rod(0.19, 0.17, 0.2, 22), RED, { at: [-w * 0.2, 0.87, 0] }).add(rod(0.2, 0.2, 0.03, 22), CREAM, { at: [-w * 0.2, 0.98, 0] }).add(ball(0.035), INK, { at: [-w * 0.2, 1.01, 0] });
    if (w > 1.4) parts.add(rod(0.15, 0.13, 0.1, 22), GOLD, { at: [w * 0.2, 0.82, 0] });
  },
  horse(parts, w, d) {
    const turned = d > w;
    const horse = (at: readonly [number, number, number]): readonly [number, number, number] => (turned ? [at[2], at[1], at[0]] : at);
    const size = (x: number, y: number, z: number, soft = 0.1): ReturnType<typeof box> => (turned ? box(z, y, x, soft) : box(x, y, z, soft));
    parts.add(size(1.7, 0.07, 0.08, 0.03), RED, { at: horse([0, 0.06, 0.24]) }).add(size(1.7, 0.07, 0.08, 0.03), RED, { at: horse([0, 0.06, -0.24]) });
    for (const x of [-0.42, 0.36]) for (const z of [-0.2, 0.2]) parts.add(size(0.1, 0.4, 0.1, 0.03), CREAM, { at: horse([x, 0.26, z]) });
    parts.add(size(1.05, 0.36, 0.42, 0.16), CREAM, { at: horse([0, 0.56, 0]) }).add(size(0.26, 0.44, 0.26, 0.1), CREAM, { at: horse([0.5, 0.8, 0]) }).add(size(0.44, 0.22, 0.24, 0.1), CREAM, { at: horse([0.64, 0.98, 0]) });
    parts.add(size(0.14, 0.5, 0.1, 0.04), RED, { at: horse([0.36, 0.88, 0]) }).add(size(0.12, 0.42, 0.12, 0.05), RED, { at: horse([-0.58, 0.52, 0]) }).add(size(0.4, 0.08, 0.46, 0.04), TEAL, { at: horse([-0.04, 0.76, 0]) });
    for (const z of [-0.12, 0.12]) parts.add(ball(0.028), INK, { at: horse([0.66, 1.02, z]) });
  },
  blocks(parts, w, d) {
    const wide = Math.round(w);
    const deep = Math.round(d);
    for (let x = 0; x < wide; x++) {
      for (let z = 0; z < deep; z++) {
        const at = [x - (wide - 1) / 2, z - (deep - 1) / 2] as const;
        parts.add(box(0.36, 0.36, 0.36), pick(SPINES, x + z * 2), { at: [at[0] - 0.2, 0.18, at[1] + 0.1], turn: [0, 0.2, 0] }).add(box(0.36, 0.36, 0.36), pick(SPINES, x + z * 2 + 2), { at: [at[0] + 0.2, 0.18, at[1] - 0.05], turn: [0, -0.25, 0] }).add(box(0.36, 0.36, 0.36), pick(SPINES, x + z * 2 + 3), { at: [at[0], 0.54, at[1]], turn: [0, 0.5, 0] });
      }
    }
  },
  basket(parts, w, d) {
    parts.add(box(w - 0.18, 0.4, d - 0.2, 0.1), PALE, { at: [0, 0.22, 0] }).add(box(w - 0.12, 0.08, d - 0.14, 0.04), '#b57a45', { at: [0, 0.42, 0] });
    parts.add(ball(0.22), '#fff', { at: [-w * 0.14, 0.46, 0], scale: [1.2, 0.7, 1] }).add(ball(0.2), '#d86f94', { at: [w * 0.16, 0.47, 0.08], scale: [1.2, 0.7, 1] }).add(ball(0.17), '#8fc7dd', { at: [w * 0.04, 0.5, -0.16], scale: [1.2, 0.7, 1] });
  },
  /** He is only a toy. */
  panda(parts) {
    parts.add(ball(0.34), '#fff', { at: [0, 0.32, 0] }).pair(() => ball(0.14), INK, { at: [0.2, 0.13, 0.26], scale: [1, 1, 1.3] }).pair(() => ball(0.055), '#f3a5b0', { at: [0.2, 0.13, 0.43], scale: [1, 1, 0.3] });
    parts.pair(() => ball(0.12), INK, { at: [0.33, 0.4, 0.08], scale: [0.9, 1.5, 0.9], turn: [0, 0, 0.5] }).add(ball(0.31), '#fff', { at: [0, 0.78, 0.03], scale: [1.1, 0.95, 1] });
    parts.pair(() => ball(0.11), INK, { at: [0.24, 1.03, -0.02] }).pair(() => ball(0.085), INK, { at: [0.13, 0.8, 0.29], scale: [0.9, 1.15, 0.5], turn: [0, 0, 0.4] }).pair(() => ball(0.026), '#fff', { at: [0.125, 0.82, 0.335] }).add(ball(0.04), INK, { at: [0, 0.72, 0.345], scale: [1.3, 0.9, 0.7] });
    parts.add(rod(0.25, 0.29, 0.1, 22), RED, { at: [0, 0.55, 0.02] }).add(box(0.13, 0.26, 0.05), RED, { at: [0.14, 0.42, 0.31], turn: [-0.2, 0, 0.15] });
  },
} satisfies Record<string, Make>;

export type Kind = keyof typeof MAKE;
export const TALL: ReadonlySet<Kind> = new Set<Kind>(['wardrobe', 'bookcase', 'clock', 'dresser', 'piano', 'fireplace', 'tree']);

export function furniture(kind: Kind, wide: number, deep: number): Group {
  const parts = new Parts();
  MAKE[kind](parts, wide, deep);
  return parts.build();
}
