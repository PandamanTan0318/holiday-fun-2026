import { arc, blob, box, chance, cut, GOLD, GREEN, INK, line, PALE, PINK, RED, type Pen } from './ink';
import { SIGHTS } from './sights';

/** How long it takes to come out of the glass, and then for the snow to settle. In seconds. */
export const OUT = 6;
export const SETTLED = 15;

const ease = (from: number, to: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** The view from outside. */
export function drawEnding(pen: Pen, w: number, h: number, time: number): void {
  const r = Math.min(w * 0.4, h * 0.33);
  const x = w / 2;
  const y = h * 0.42;
  const out = ease(0.3, OUT, time);
  // Starts with nothing but white, at the top of the glass.
  const zoom = 24 ** (1 - out);
  pen.save();
  pen.translate(x, y + (1 - out) * r * 0.9 * zoom);
  pen.scale(zoom, zoom);
  pen.translate(-x, -y);
  room(pen, w, h, x, y, r, time);
  globe(pen, x, y, r, time);
  pen.restore();
}

function room(pen: Pen, w: number, h: number, x: number, y: number, r: number, time: number): void {
  box(pen, '#6f1a30', 0, -h, w, h * 3);
  for (let i = 0; i < 14; i++) box(pen, '#651529', (i / 14) * w, -h, w / 34, h * 3);
  const shelf = y + r * 1.42;
  // The rest of the lights that the star was one of.
  const wire: number[] = [];
  for (let i = 0; i <= 60; i++) wire.push((i / 60) * w, y - r * 1.32 + Math.sin((i / 60) * Math.PI * 4) * r * 0.1);
  line(pen, GREEN, r * 0.018, ...wire);
  for (let i = 1; i < 12; i++) {
    const at = i / 12;
    const on = 0.55 + 0.45 * Math.sin(time * 1.6 + i * 2.2);
    const by = y - r * 1.27 + Math.sin(at * Math.PI * 4) * r * 0.1;
    pen.globalAlpha = 0.25 * on;
    blob(pen, GOLD, at * w, by, r * 0.13);
    pen.globalAlpha = 1;
    blob(pen, [GOLD, RED, PINK, '#8fe0b5'][i % 4]!, at * w, by, r * 0.036, r * 0.052);
  }
  box(pen, '#4a2115', 0, shelf, w, h * 2);
  box(pen, '#7a4530', 0, shelf, w, r * 0.09);
  // Neighbours.
  for (const side of [-1, 1]) {
    const nx = x + side * r * 2.35;
    const small = r * 0.72;
    blob(pen, side < 0 ? '#29486e' : '#23594a', nx, shelf - small * 1.35, small);
    pen.save();
    pen.beginPath();
    pen.arc(nx, shelf - small * 1.35, small, 0, Math.PI * 2);
    pen.clip();
    blob(pen, PALE, nx, shelf - small * 0.3, small * 1.3, small * 0.7);
    pen.translate(nx, shelf - small * 0.95);
    pen.scale(small * 0.9, small * 0.9);
    SIGHTS[side < 0 ? 'snowman' : 'postbox']!.draw(pen, 0);
    pen.restore();
    cut(pen, '#4a2115', nx - small * 0.62, shelf - small * 0.58, nx + small * 0.62, shelf - small * 0.58, nx + small * 0.8, shelf, nx - small * 0.8, shelf);
  }
}

function globe(pen: Pen, x: number, y: number, r: number, time: number): void {
  const shelf = y + r * 1.42;
  pen.save();
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.clip();
  ['#2f5f8a', '#4a80a8', '#74a6c2', '#a9cbd6'].forEach((band, i) => box(pen, band, x - r, y - r + i * r * 0.4, r * 2, r * 2));
  // Little Shivering, as it was.
  const floor = y + r * 0.52;
  const put = (id: string, at: number, size: number) => {
    pen.save();
    pen.translate(x + at * r, floor);
    pen.scale(size * r, size * r);
    SIGHTS[id]!.draw(pen, 0);
    SIGHTS[id]!.lit?.(pen, 0);
    pen.restore();
  };
  put('nevis', 0.35, 0.55);
  put('church', -0.32, 0.86);
  put('oak', 0.62, 0.62);
  put('cottage', 0.2, 0.4);
  put('bus', -0.55, 0.17);
  put('postbox', -0.14, 0.17);
  put('bench', 0.56, 0.1);
  put('snowman', -0.02, 0.2);
  // It all comes down again, as light as when it began.
  const settle = ease(OUT - 1.5, SETTLED, time);
  const top = y - r * 1.05 + (floor + r * 0.01 - (y - r * 1.05)) * settle;
  pen.fillStyle = PALE;
  pen.beginPath();
  pen.moveTo(x - r, y + r);
  for (let i = 0; i <= 30; i++) pen.lineTo(x - r + (i / 15) * r, top + Math.sin(i * 0.7) * r * 0.012);
  pen.lineTo(x + r, y + r);
  pen.fill();
  if (settle > 0.02) {
    for (let i = 0; i < 110; i++) {
      const fall = (chance(i) + time * (0.05 + chance(i + 90) * 0.05)) % 1;
      if (chance(i + 300) < ease(SETTLED - 2, SETTLED + 6, time) * 0.75) continue;
      const fy = y - r + fall * (top - y + r);
      blob(pen, '#fff', x + (chance(i + 50) * 2 - 1) * r + Math.sin(time + i) * r * 0.04, fy, r * (0.008 + chance(i + 7) * 0.012));
    }
  }
  // And a robin on the ground, where it started.
  const rx = x + r * 0.4;
  const ry = top + r * 0.012;
  const u = r * 0.0013;
  line(pen, INK, 5 * u, rx - 6 * u, ry, rx - 6 * u, ry - 18 * u);
  line(pen, INK, 5 * u, rx + 8 * u, ry, rx + 8 * u, ry - 18 * u);
  blob(pen, '#7c6350', rx, ry - 42 * u, 32 * u, 28 * u);
  blob(pen, '#7c6350', rx - 10 * u, ry - 66 * u, 23 * u);
  blob(pen, RED, rx - 17 * u, ry - 50 * u, 19 * u);
  blob(pen, INK, rx - 18 * u, ry - 71 * u, 5 * u);
  pen.restore();
  arc(pen, '#ffffff66', r * 0.025, x, y, r * 0.985);
  arc(pen, '#ffffffb0', r * 0.05, x, y, r * 0.84, 0.56, 0.66);
  arc(pen, '#ffffffb0', r * 0.05, x, y, r * 0.84, 0.69, 0.705);
  // The stand.
  cut(pen, '#5d2a1a', x - r * 0.74, y + r * 0.74, x + r * 0.74, y + r * 0.74, x + r * 0.9, shelf, x - r * 0.9, shelf);
  cut(pen, '#7a4530', x - r * 0.78, y + r * 0.72, x + r * 0.78, y + r * 0.72, x + r * 0.75, y + r * 0.84, x - r * 0.75, y + r * 0.84);
  box(pen, GOLD, x - r * 0.52, y + r * 0.95, r * 1.04, r * 0.26);
  pen.fillStyle = INK;
  pen.font = `${r * 0.125}px Rowdies, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('Little Shivering', x, y + r * 1.085);
  pen.textBaseline = 'alphabetic';
}
