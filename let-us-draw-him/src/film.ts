import { random } from './chance';
import { canvas, type Pen } from './crayon';

/** What can be seen, in scene units, round a middle of 0, 0. At least 760 by 600 always can. */
export interface View {
  readonly l: number;
  readonly r: number;
  readonly t: number;
  readonly b: number;
}
export const SAFE = { w: 760, h: 600 } as const;

/** Every black, white and grey there is. */
export const K = { black: '#08080a', night: '#121216', dark: '#1e1e24', deep: '#2f2f37', mid: '#55555f', pale: '#93939c', light: '#cfccc6', white: '#efece4' } as const;

export function glow(pen: Pen, x: number, y: number, far: number, strength: number, colour = '239,236,228'): void {
  const light = pen.createRadialGradient(x, y, 0, x, y, far);
  light.addColorStop(0, `rgba(${colour},${strength})`);
  light.addColorStop(0.35, `rgba(${colour},${strength * 0.42})`);
  light.addColorStop(1, `rgba(${colour},0)`);
  pen.fillStyle = light;
  pen.fillRect(x - far, y - far, far * 2, far * 2);
}
/** Light falling from a lamp at `x`, `y` to a pool `wide` across at `floor`. */
export function cone(pen: Pen, x: number, y: number, floor: number, wide: number, strength = 0.3, lamp = 16): void {
  const light = pen.createLinearGradient(0, y, 0, floor);
  light.addColorStop(0, `rgba(239,236,228,${strength})`);
  light.addColorStop(1, `rgba(239,236,228,${strength * 0.16})`);
  pen.fillStyle = light;
  pen.beginPath();
  pen.moveTo(x - lamp, y);
  pen.lineTo(x + lamp, y);
  pen.lineTo(x + wide / 2, floor);
  pen.ellipse(x, floor, wide / 2, wide * 0.09, 0, 0, Math.PI);
  pen.closePath();
  pen.fill();
}
export function snow(pen: Pen, { l, r, t, b }: View, time: number, many = 110, colour: string = K.white, wind = 26): void {
  const chance = random(8);
  const [wide, high] = [r - l + 80, b - t + 40];
  pen.fillStyle = colour;
  for (let i = 0; i < many; i++) {
    const near = 0.35 + chance() * 0.9;
    const [x0, y0, sway] = [chance() * wide, chance() * high, chance() * 6];
    const x = (((x0 + time * wind * near + Math.sin(time * 0.9 + sway) * 14) % wide) + wide) % wide;
    const y = (y0 + time * 62 * near) % high;
    pen.globalAlpha = 0.25 + near * 0.5;
    pen.beginPath();
    pen.arc(l - 40 + x, t - 20 + y, 1 + near * 2.1, 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
}
export function bricks(pen: Pen, l: number, t: number, r: number, b: number, lit = 0): void {
  pen.fillStyle = K.dark;
  pen.fillRect(l, t, r - l, b - t);
  const chance = random(3);
  for (let row = 0, y = t; y < b; row++, y += 26) {
    for (let x = l - (row % 2) * 34; x < r; x += 68) {
      const shade = 34 + chance() * 16 + lit;
      pen.fillStyle = `rgb(${shade},${shade},${shade + 5})`;
      pen.fillRect(Math.max(l, x + 2), y + 2, Math.min(r, x + 66) - Math.max(l, x + 2), Math.min(b, y + 24) - y - 2);
    }
  }
}
export function moon(pen: Pen, x: number, y: number, size: number): void {
  glow(pen, x, y, size * 2.6, 0.3);
  pen.fillStyle = K.white;
  pen.beginPath();
  pen.arc(x, y, size, 0, 7);
  pen.fill();
  pen.fillStyle = 'rgba(147,147,156,.3)';
  for (const [dx, dy, r] of [[-0.35, -0.2, 0.2], [0.2, 0.3, 0.26], [0.38, -0.3, 0.13], [-0.2, 0.5, 0.12]] as const) {
    pen.beginPath();
    pen.arc(x + dx * size, y + dy * size, r * size, 0, 7);
    pen.fill();
  }
}
export function lamppost(pen: Pen, x: number, foot: number, tall: number): void {
  pen.fillStyle = K.black;
  pen.fillRect(x - 5, foot - tall, 10, tall);
  pen.fillRect(x - 13, foot - 40, 26, 40);
  pen.fillRect(x - 22, foot - tall * 0.8, 44, 5);
  pen.beginPath();
  pen.moveTo(x - 15, foot - tall);
  pen.lineTo(x + 15, foot - tall);
  pen.lineTo(x + 22, foot - tall - 44);
  pen.lineTo(x - 22, foot - tall - 44);
  pen.fill();
  pen.beginPath();
  pen.moveTo(x - 29, foot - tall - 44);
  pen.lineTo(x + 29, foot - tall - 44);
  pen.lineTo(x, foot - tall - 68);
  pen.fill();
  pen.fillStyle = K.white;
  pen.beginPath();
  pen.moveTo(x - 11, foot - tall - 4);
  pen.lineTo(x + 11, foot - tall - 4);
  pen.lineTo(x + 17, foot - tall - 40);
  pen.lineTo(x - 17, foot - tall - 40);
  pen.fill();
}

/** Everything the town’s painted with, so it can be painted twice. */
export interface Paints {
  readonly sky: readonly [string, string];
  readonly far: string;
  readonly walls: readonly string[];
  readonly roofs: readonly string[];
  readonly snow: string;
  readonly shade: string;
  readonly window: string;
  readonly dark: string;
  readonly doors: readonly string[];
  readonly tree: string;
}
export const GREYS: Paints = { sky: ['#0a0a0d', '#34343d'], far: '#22222a', walls: ['#3a3a43', '#2d2d35', '#484852', '#33333c'], roofs: ['#18181d', '#222228'], snow: '#c6c4c0', shade: '#8b8b94', window: '#efece4', dark: '#15151a', doors: ['#0f0f13', '#5b5b66'], tree: '#17171c' };
export const COLOURS: Paints = { sky: ['#1d2f77', '#f08d6c'], far: '#5a4b96', walls: ['#e8694f', '#f3c04c', '#56a7b8', '#ef9db0', '#8dbb63'], roofs: ['#7a3150', '#2f4c8c', '#8a4a2c'], snow: '#ffffff', shade: '#bfd6f2', window: '#ffe98a', dark: '#273a6b', doors: ['#c92f3b', '#1f7a5c', '#f7c12c'], tree: '#24784e' };

/** Little Dithering, along the bottom of the view. The same town in any paints. */
export function town(pen: Pen, { l, r, t, b }: View, paints: Paints, ground = 210): void {
  const sky = pen.createLinearGradient(0, t, 0, ground);
  sky.addColorStop(0, paints.sky[0]);
  sky.addColorStop(1, paints.sky[1]);
  pen.fillStyle = sky;
  pen.fillRect(l, t, r - l, b - t);
  const wide = 1500;
  const chance = random(27);
  pen.fillStyle = paints.far;
  for (let x = -wide; x < wide; x += 52) {
    const h = 60 + chance() * 60;
    pen.beginPath();
    pen.moveTo(x, ground);
    pen.lineTo(x, ground - h);
    pen.lineTo(x + 26, ground - h - 26);
    pen.lineTo(x + 53, ground - h);
    pen.lineTo(x + 53, ground);
    pen.fill();
  }
  // The church, in the middle of everything.
  pen.fillRect(-250, ground - 210, 46, 210);
  pen.beginPath();
  pen.moveTo(-256, ground - 208);
  pen.lineTo(-227, ground - 300);
  pen.lineTo(-198, ground - 208);
  pen.fill();
  for (let x = -wide, i = 0; x < wide; i++) {
    const [w, h, roof] = [74 + chance() * 46, 66 + chance() * 60, 34 + chance() * 26];
    const top = ground + 30 - h;
    pen.fillStyle = paints.walls[Math.floor(chance() * 97) % paints.walls.length]!;
    pen.fillRect(x, top, w, h);
    pen.fillStyle = paints.roofs[i % paints.roofs.length]!;
    pen.fillRect(x + w * 0.68, top - roof - 8, 13, roof);
    pen.beginPath();
    pen.moveTo(x - 7, top + 3);
    pen.lineTo(x + w / 2, top - roof);
    pen.lineTo(x + w + 7, top + 3);
    pen.fill();
    pen.strokeStyle = paints.snow;
    pen.lineWidth = 9;
    pen.lineCap = pen.lineJoin = 'round';
    pen.beginPath();
    pen.moveTo(x - 6, top);
    pen.lineTo(x + w / 2, top - roof);
    pen.lineTo(x + w + 6, top);
    pen.stroke();
    for (const [column, across] of [0.2, 0.62].entries()) {
      for (let y = top + 14; y < ground - 22; y += 38) {
        pen.fillStyle = chance() < 0.55 ? paints.window : paints.dark;
        pen.fillRect(x + w * across, y, 15, 20);
      }
      if (column) continue;
      pen.fillStyle = paints.doors[i % paints.doors.length]!;
      pen.fillRect(x + w * 0.42, ground + 2, 16, 28);
    }
    x += w + (chance() < 0.25 ? 26 : 3);
  }
  const lie = pen.createLinearGradient(0, ground + 20, 0, ground + 220);
  lie.addColorStop(0, paints.snow);
  lie.addColorStop(1, paints.shade);
  pen.fillStyle = lie;
  pen.beginPath();
  pen.moveTo(l, b);
  for (let x = l; x <= r + 20; x += 20) pen.lineTo(x, ground + 32 + Math.sin(x / 90) * 6);
  pen.lineTo(r + 20, b);
  pen.fill();
  for (let i = 0; i < 26; i++) {
    const [x, y, size] = [-wide + chance() * wide * 2, ground + 60 + chance() * 90, 26 + chance() * 30];
    pen.fillStyle = paints.tree;
    for (let tier = 0; tier < 3; tier++) {
      pen.beginPath();
      pen.moveTo(x - size * (0.5 - tier * 0.12), y - tier * size * 0.42);
      pen.lineTo(x, y - size * 0.7 - tier * size * 0.42);
      pen.lineTo(x + size * (0.5 - tier * 0.12), y - tier * size * 0.42);
      pen.fill();
    }
    pen.fillStyle = paints.snow;
    pen.beginPath();
    pen.moveTo(x - size * 0.12, y - size * 1.2);
    pen.lineTo(x, y - size * 1.54);
    pen.lineTo(x + size * 0.12, y - size * 1.2);
    pen.fill();
  }
}

let specks: HTMLCanvasElement | null = null;
/** Dust, scratches and dark corners. In pixels, over the top of everything. */
export function aged(pen: Pen, wide: number, high: number, time: number, strength = 1): void {
  if (!specks) {
    const [tile, dots] = canvas(256, 256);
    const image = dots.createImageData(256, 256);
    const chance = random(4);
    for (let i = 0; i < 256 * 256; i++) {
      const value = chance();
      image.data.fill(value < 0.5 ? 0 : 255, i * 4, i * 4 + 3);
      image.data[i * 4 + 3] = Math.abs(value - 0.5) * 46;
    }
    dots.putImageData(image, 0, 0);
    specks = tile;
  }
  const chance = random(Math.floor(time * 12) + 1);
  pen.save();
  pen.globalAlpha = strength;
  const pattern = pen.createPattern(specks, 'repeat')!;
  pattern.setTransform(new DOMMatrix().translate(chance() * 256, chance() * 256).scale(1.4));
  pen.fillStyle = pattern;
  pen.fillRect(0, 0, wide, high);
  if (chance() < 0.3) {
    pen.fillStyle = 'rgba(239,236,228,.16)';
    pen.fillRect(chance() * wide, 0, 1.5, high);
  }
  const dark = pen.createRadialGradient(wide / 2, high / 2, Math.min(wide, high) * 0.45, wide / 2, high / 2, Math.hypot(wide, high) * 0.56);
  dark.addColorStop(0, 'rgba(0,0,0,0)');
  dark.addColorStop(1, 'rgba(0,0,0,.62)');
  pen.fillStyle = dark;
  pen.fillRect(0, 0, wide, high);
  pen.restore();
}
