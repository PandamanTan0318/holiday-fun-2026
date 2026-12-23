import { drawPanda } from '../../src/render/panda';
import type { Pen } from './papers';

export interface Glass {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Where the glass is on a screen of this size. The header is above it and the buttons below. */
export function glassIn(width: number, height: number): Glass {
  const side = Math.max(26, width * 0.055);
  const top = height < 500 ? 74 : width < 700 ? 128 : 124;
  const under = height < 500 ? 104 : width < 700 ? 214 : 158;
  return { x: side, y: top, w: width - side * 2, h: height - top - under };
}

const noise = (n: number): number => {
  const s = Math.sin(n * 127.1 + 74.7) * 43758.5453;
  return s - Math.floor(s);
};

function hill(pen: Pen, w: number, h: number, colour: string, base: number, rise: number, waves: number, shift: number): (x: number) => number {
  const at = (x: number): number => base - (Math.sin((x / w) * waves + shift) * 0.6 + Math.sin((x / w) * waves * 2.3 + shift * 2) * 0.4) * rise;
  pen.fillStyle = colour;
  pen.beginPath();
  pen.moveTo(0, h);
  for (let x = 0; x <= w + 8; x += 8) pen.lineTo(x, at(x));
  pen.lineTo(w, h);
  pen.fill();
  return at;
}

function pine(pen: Pen, x: number, y: number, tall: number, colour: string): void {
  pen.fillStyle = '#6b5a6b';
  pen.fillRect(x - tall * 0.04, y - tall * 0.16, tall * 0.08, tall * 0.18);
  for (let i = 0; i < 3; i++) {
    const top = y - tall + i * tall * 0.24;
    const wide = tall * (0.17 + i * 0.08);
    pen.fillStyle = colour;
    pen.beginPath();
    pen.moveTo(x, top);
    pen.lineTo(x + wide, top + tall * 0.38);
    pen.lineTo(x - wide, top + tall * 0.38);
    pen.fill();
    pen.fillStyle = '#f4f8ff';
    pen.beginPath();
    pen.moveTo(x, top);
    pen.lineTo(x + wide * 0.5, top + tall * 0.19);
    pen.quadraticCurveTo(x + wide * 0.1, top + tall * 0.13, x - wide * 0.28, top + tall * 0.105);
    pen.fill();
  }
}

/** The country outside on a bright winter morning, without its snow. Painted once for each size. */
export function paintCountry(w: number, h: number, ratio: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w * ratio));
  canvas.height = Math.max(1, Math.ceil(h * ratio));
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  pen.scale(ratio, ratio);
  const sky = pen.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, '#4f86c6');
  sky.addColorStop(0.55, '#8dbbe4');
  sky.addColorStop(1, '#fbd8c4');
  pen.fillStyle = sky;
  pen.fillRect(0, 0, w, h);
  const size = Math.min(w, h);
  const sun = pen.createRadialGradient(w * 0.24, h * 0.56, 0, w * 0.24, h * 0.56, size * 0.6);
  sun.addColorStop(0, 'rgb(255 244 214 / 95%)');
  sun.addColorStop(0.1, 'rgb(255 236 200 / 70%)');
  sun.addColorStop(1, 'rgb(255 226 196 / 0%)');
  pen.fillStyle = sun;
  pen.fillRect(0, 0, w, h);

  hill(pen, w, h, '#a9b9e0', h * 0.67, h * 0.07, 7, 1.2);
  const far = hill(pen, w, h, '#c3d2ee', h * 0.74, h * 0.04, 5, 4);
  for (let i = 0; i < 26; i++) {
    const x = noise(i) * w;
    pine(pen, x, far(x) + 4, size * (0.045 + noise(i + 0.5) * 0.03), '#6f8fb4');
  }
  const middle = hill(pen, w, h, '#dde8f8', h * 0.82, h * 0.035, 4, 2.4);
  const cabin = { x: w * 0.3, y: middle(w * 0.3) + size * 0.01, s: size * 0.09 };
  for (let i = 0; i < 15; i++) {
    const x = noise(i + 60) * w;
    if (Math.abs(x - cabin.x) > cabin.s * 1.8) pine(pen, x, middle(x) + 5, size * (0.09 + noise(i + 60.5) * 0.06), '#33688a');
  }
  drawCabin(pen, cabin.x, cabin.y, cabin.s);
  hill(pen, w, h, '#f6f9ff', h * 0.91, h * 0.025, 3.4, 0.4);
  return canvas;
}

function drawCabin(pen: Pen, x: number, y: number, s: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(s, s);
  pen.fillStyle = '#8c4a3a';
  pen.fillRect(-0.8, -0.8, 1.6, 0.85);
  pen.fillStyle = '#6f382e';
  for (let i = 0; i < 4; i++) pen.fillRect(-0.8, -0.8 + i * 0.21, 1.6, 0.03);
  pen.fillRect(0.34, -1.75, 0.26, 0.7);
  pen.fillStyle = '#ffdf8e';
  pen.fillRect(-0.55, -0.58, 0.4, 0.34);
  pen.fillStyle = '#4b2622';
  pen.fillRect(0.12, -0.6, 0.36, 0.65);
  pen.fillStyle = '#f8fbff';
  pen.beginPath();
  pen.moveTo(-1.05, -0.72);
  pen.quadraticCurveTo(-0.2, -1.5, 0, -1.62);
  pen.quadraticCurveTo(0.2, -1.5, 1.05, -0.72);
  pen.quadraticCurveTo(0.9, -0.62, 0, -1.22);
  pen.quadraticCurveTo(-0.9, -0.62, -1.05, -0.72);
  pen.fill();
  pen.beginPath();
  pen.roundRect(0.3, -1.8, 0.34, 0.12, 0.05);
  pen.fill();
  pen.restore();
}

/** Small pictures of snowflakes, for the ones outside to look like. */
export type Sprites = readonly HTMLCanvasElement[];

/** Which picture snowflake `i` outside is in. Every fourth is plain snow, and the rest take turns. */
export const pictureFor = (i: number, count: number): number | undefined => (i % 4 && count ? (i - 1 - Math.floor(i / 4)) % count : undefined);

/** Falling snow. Once there are snowflakes in the window, it falls in their shapes. */
export function drawSnow(pen: Pen, w: number, h: number, time: number, sprites: Sprites, count: number, size: number): void {
  for (let i = 0; i < count; i++) {
    const near = noise(i + 0.2);
    const pace = 0.035 + near * 0.06;
    const y = ((noise(i + 0.4) + time * pace) % 1.12) * h - h * 0.06;
    const x = ((noise(i + 0.6) + Math.sin(time * 0.35 + i) * 0.02 + time * 0.004 * (near - 0.3) + 10) % 1) * w;
    const sprite = sprites[pictureFor(i, sprites.length) ?? -1];
    if (!sprite) {
      pen.fillStyle = 'rgb(255 255 255 / 90%)';
      pen.beginPath();
      pen.arc(x, y, size * (0.05 + near * 0.09), 0, Math.PI * 2);
      pen.fill();
      continue;
    }
    const wide = size * (0.55 + near * near * 1.15);
    pen.save();
    pen.translate(x, y);
    pen.rotate(time * (noise(i + 0.8) - 0.5) * 1.3 + i);
    pen.scale(0.45 + 0.55 * Math.abs(Math.cos(time * 0.7 * (0.4 + noise(i + 0.9)) + i)), 1);
    pen.drawImage(sprite, -wide / 2, -wide / 2, wide, wide);
    pen.restore();
  }
}

/** The panda comes to see once something hangs in the window. */
export function drawVisitor(pen: Pen, w: number, h: number, time: number, here: number, joy: number): void {
  if (here <= 0) return;
  const size = Math.min(w * 0.1, h * 0.085, 62);
  const up = 1 - (1 - here) ** 3;
  pen.save();
  pen.translate(w * 0.8, h * 0.93 - size * 1.1 + (1 - up) * size * 3 - Math.abs(Math.sin(time * 7)) * joy * size * 0.35);
  drawPanda(pen, size, { pose: 'waving', joy: 0.45 + joy * 0.55, time });
  pen.restore();
}

export interface Hanging {
  /** Null while it is on its way here, or on the table. */
  readonly picture: HTMLCanvasElement | null;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** Share of the radius that the paper reaches up to its thread. */
  readonly top: number;
  readonly seed: number;
  readonly chosen: boolean;
}

/** Room for the shadow around a picture. Matches Look.ROOM. */
const ROOM = 1.06;

export function drawHanging(pen: Pen, from: number, { picture, x, y, radius, top, seed, chosen }: Hanging, time: number): void {
  if (!picture) return;
  const sway = Math.sin(time * 0.6 + seed * 9) * 0.012;
  const spin = chosen ? 0 : Math.sin(time * 0.33 + seed * 20) * 0.62;
  pen.save();
  pen.translate(x, from);
  pen.rotate(sway);
  const drop = y - from;
  pen.strokeStyle = 'rgb(255 255 255 / 80%)';
  pen.lineWidth = 1.4;
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(0, drop - radius * top + 2);
  pen.stroke();
  pen.translate(0, drop);
  if (chosen) {
    const glow = pen.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 1.45);
    glow.addColorStop(0, 'rgb(255 247 214 / 85%)');
    glow.addColorStop(1, 'rgb(255 247 214 / 0%)');
    pen.fillStyle = glow;
    pen.fillRect(-radius * 1.5, -radius * 1.5, radius * 3, radius * 3);
  }
  pen.scale(Math.cos(spin), 1);
  const wide = radius * ROOM;
  pen.drawImage(picture, -wide, -wide, wide * 2, wide * 2);
  pen.restore();
}

/** The wall, frame and sill around the glass. The glass itself is left open. */
export function paintWall(width: number, height: number, glass: Glass, ratio: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  pen.scale(ratio, ratio);
  pen.fillStyle = '#f6d5a2';
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = 'rgb(214 148 84 / 20%)';
  for (let x = width / 2 % 34; x < width; x += 34) pen.fillRect(x, 0, 2, height);
  const { x, y, w, h } = glass;
  const rim = Math.min(18, w * 0.035);
  pen.fillStyle = 'rgb(140 80 40 / 26%)';
  pen.fillRect(x - rim + 5, y - rim + 9, w + rim * 2, h + rim * 2);
  pen.fillStyle = '#fffaf0';
  pen.fillRect(x - rim, y - rim, w + rim * 2, h + rim * 2);
  pen.fillStyle = '#e8d5bb';
  pen.fillRect(x - 5, y - 5, w + 10, h + 10);

  const sill = y + h + rim * 0.6;
  pen.fillStyle = 'rgb(140 80 40 / 24%)';
  pen.fillRect(x - rim * 2 + 6, sill + 20, w + rim * 4 - 12, 13);
  pen.fillStyle = '#fffaf0';
  pen.fillRect(x - rim * 2, sill, w + rim * 4, 13);
  pen.fillStyle = '#e8d2b4';
  pen.fillRect(x - rim * 2, sill + 13, w + rim * 4, 10);

  // Just the frame: the country and the snow show through.
  pen.clearRect(x, y, w, h);
  const columns = w > h * 1.1 ? 3 : 2;
  const bar = Math.min(12, w * 0.02);
  const cross = (left: number, top: number, wide: number, tall: number): void => {
    pen.fillStyle = '#fffaf0';
    pen.fillRect(left, top, wide, tall);
    pen.fillStyle = 'rgb(150 100 60 / 22%)';
    if (wide < tall) pen.fillRect(left + wide - 2.5, top, 2.5, tall);
    else pen.fillRect(left, top + tall - 2.5, wide, 2.5);
  };
  for (let i = 1; i < columns; i++) cross(x + (w * i) / columns - bar / 2, y, bar, h);
  cross(x, y + h * 0.5 - bar / 2, w, bar);

  // Snow piled in the bottom corners of each pane.
  pen.fillStyle = 'rgb(255 255 255 / 92%)';
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < columns; i++) {
      const left = x + (w * i) / columns + (i ? bar / 2 : 0);
      const right = x + (w * (i + 1)) / columns - (i < columns - 1 ? bar / 2 : 0);
      const foot = row ? y + h : y + h * 0.5 - bar / 2;
      const deep = Math.min(26, h * 0.05) * (0.7 + noise(i + row * 7) * 0.5);
      pen.beginPath();
      pen.moveTo(left, foot);
      pen.lineTo(left, foot - deep);
      pen.quadraticCurveTo(left + (right - left) * 0.12, foot - 4, left + (right - left) * 0.5, foot - 3);
      pen.quadraticCurveTo(right - (right - left) * 0.1, foot - 3, right, foot - deep * 0.7);
      pen.lineTo(right, foot);
      pen.fill();
    }
  }
  return canvas;
}
