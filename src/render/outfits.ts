import type { OutfitId } from '../core';
import { PALETTE } from './palette';
import { drawPanda, type OutfitLook } from './panda';
import { ellipse, polygon } from './shapes';

type Hat = NonNullable<OutfitLook['hat']>;

/** A cap shape sitting on the head, from ear to ear. */
function dome(ctx: CanvasRenderingContext2D, colour: string, r: number, wide: number, tall: number, brim: number): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-r * wide, r * brim);
  ctx.bezierCurveTo(-r * wide, r * (brim - tall * 1.3), r * wide, r * (brim - tall * 1.3), r * wide, r * brim);
  ctx.quadraticCurveTo(0, r * (brim - 0.2), -r * wide, r * brim);
  ctx.fill();
}

/** A band that follows the curve of the forehead. */
function band(ctx: CanvasRenderingContext2D, colour: string, r: number, wide: number, at: number, thick: number): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = r * thick;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * wide, r * at);
  ctx.quadraticCurveTo(0, r * (at - 0.2), r * wide, r * at);
  ctx.stroke();
}

const bobbleHat: Hat = (ctx, r, time) => {
  const sway = Math.sin(time * 5) * 0.04;
  dome(ctx, '#3f7fc4', r, 0.62, 0.78, -0.62);
  ctx.strokeStyle = '#8fc0ee';
  ctx.lineWidth = r * 0.07;
  for (const x of [-0.3, 0, 0.3]) {
    ctx.beginPath();
    ctx.moveTo(r * x, r * -0.78);
    ctx.lineTo(r * x * 0.62, r * (-1.24 + Math.abs(x) * 0.25));
    ctx.stroke();
  }
  band(ctx, '#f7fbff', r, 0.6, -0.64, 0.2);
  ellipse(ctx, '#f7fbff', r * sway, r * -1.42, r * 0.2, r * 0.2);
  ellipse(ctx, '#cfdcf0', r * (sway + 0.05), r * -1.36, r * 0.1, r * 0.1);
};

const goggles: Hat = (ctx, r) => {
  band(ctx, '#23212b', r, 0.86, -0.5, 0.12);
  for (const side of [-1, 1]) {
    ellipse(ctx, '#f0803c', side * r * 0.27, r * -0.64, r * 0.29, r * 0.21, side * 0.12);
    ellipse(ctx, '#7fd4ea', side * r * 0.27, r * -0.64, r * 0.21, r * 0.14, side * 0.12);
    ellipse(ctx, '#e8fbff', side * r * 0.27 - r * 0.07, r * -0.69, r * 0.07, r * 0.035, -0.4);
  }
};

const lampHelmet: Hat = (ctx, r, time) => {
  dome(ctx, '#e8a72c', r, 0.72, 0.7, -0.56);
  ctx.strokeStyle = '#c7831a';
  ctx.lineWidth = r * 0.08;
  ctx.beginPath();
  ctx.moveTo(0, r * -0.72);
  ctx.lineTo(0, r * -1.22);
  ctx.stroke();
  band(ctx, '#c7831a', r, 0.76, -0.55, 0.12);
  ellipse(ctx, `rgb(255 240 184 / ${35 + Math.sin(time * 9) * 6}%)`, 0, r * -0.84, r * 0.42, r * 0.42);
  ellipse(ctx, '#6b6a86', 0, r * -0.84, r * 0.2, r * 0.2);
  ellipse(ctx, '#fff8dc', 0, r * -0.84, r * 0.14, r * 0.14);
};

const bambooHat: Hat = (ctx, r) => {
  // A wide straw cone, with a sprig of bamboo in it.
  polygon(ctx, '#d9b56a', [[-r * 1.12, r * -0.5], [0, r * -1.45], [r * 1.12, r * -0.5]]);
  ellipse(ctx, '#c39a4c', 0, r * -0.5, r * 1.12, r * 0.15);
  ctx.strokeStyle = '#b98f45';
  ctx.lineWidth = r * 0.045;
  for (const t of [0.35, 0.65]) {
    ctx.beginPath();
    ctx.moveTo(-r * 1.12 * t, r * (-1.45 + 0.95 * t));
    ctx.quadraticCurveTo(0, r * (-1.45 + 0.95 * t + 0.14), r * 1.12 * t, r * (-1.45 + 0.95 * t));
    ctx.stroke();
  }
  ellipse(ctx, PALETTE.bambooDark, r * 0.42, r * -1.2, r * 0.26, r * 0.08, -0.9);
  ellipse(ctx, PALETTE.bamboo, r * 0.6, r * -1.02, r * 0.27, r * 0.08, -0.35);
  ellipse(ctx, PALETTE.bambooLight, r * 0.3, r * -1.02, r * 0.09, r * 0.09);
};

const earmuffs: Hat = (ctx, r) => {
  ctx.strokeStyle = '#6b4a8f';
  ctx.lineWidth = r * 0.12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(0, r * -0.42, r * 0.92, r * 0.8, 0, Math.PI * 1.04, Math.PI * 1.96);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ellipse(ctx, '#b48ad6', side * r * 0.92, r * -0.36, r * 0.24, r * 0.32, side * -0.2);
    ellipse(ctx, '#d8bdec', side * r * 0.96, r * -0.42, r * 0.12, r * 0.17, side * -0.2);
  }
};

const santaHat: Hat = (ctx, r, time) => {
  const flop = Math.sin(time * 6) * 0.06;
  ctx.fillStyle = '#d4323c';
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, r * -0.62);
  ctx.bezierCurveTo(-r * 0.5, r * -1.5, r * 0.3, r * -1.75, r * (0.98 + flop), r * (-1.02 + flop));
  ctx.quadraticCurveTo(r * 0.62, r * -1.2, r * 0.62, r * -0.62);
  ctx.quadraticCurveTo(0, r * -0.84, -r * 0.62, r * -0.62);
  ctx.fill();
  band(ctx, '#f7fbff', r, 0.62, -0.64, 0.24);
  ellipse(ctx, '#f7fbff', r * (0.99 + flop), r * (-0.96 + flop), r * 0.17, r * 0.17);
};

const crown: Hat = (ctx, r) => {
  const { gold, goldDark, goldLight } = PALETTE;
  polygon(ctx, gold, [
    [-r * 0.52, r * -0.68], [-r * 0.62, r * -1.34], [-r * 0.3, r * -1.02], [0, r * -1.5],
    [r * 0.3, r * -1.02], [r * 0.62, r * -1.34], [r * 0.52, r * -0.68], [0, r * -0.8],
  ]);
  band(ctx, goldDark, r, 0.5, -0.7, 0.13);
  for (const [x, y] of [[-0.62, -1.34], [0, -1.5], [0.62, -1.34]] as const) ellipse(ctx, goldLight, r * x, r * y, r * 0.09, r * 0.09);
  ellipse(ctx, '#e5484d', 0, r * -1.02, r * 0.1, r * 0.12);
};

/** How each outfit looks. The scarf changes colour with the hat. */
export const OUTFIT_LOOKS: Readonly<Record<OutfitId, OutfitLook>> = {
  'red-scarf': { scarf: PALETTE.scarf, scarfDark: PALETTE.scarfDark, stripe: '#ffd9c9' },
  'bobble-hat': { scarf: '#3f7fc4', scarfDark: '#2c5f98', stripe: '#d8ebff', hat: bobbleHat },
  goggles: { scarf: '#f0803c', scarfDark: '#c25d20', stripe: '#ffe4cf', hat: goggles },
  'lamp-helmet': { scarf: '#6b6a86', scarfDark: '#4a4965', stripe: '#ffd166', hat: lampHelmet },
  'bamboo-hat': { scarf: PALETTE.bamboo, scarfDark: PALETTE.bambooDark, stripe: '#e4f5c8', hat: bambooHat },
  earmuffs: { scarf: '#8a5fb5', scarfDark: '#6b4a8f', stripe: '#ecdcf8', hat: earmuffs },
  'santa-hat': { scarf: '#2f8a5b', scarfDark: '#1f6641', stripe: '#ffffff', hat: santaHat },
  crown: { scarf: PALETTE.gold, scarfDark: PALETTE.goldDark, stripe: '#fff8dc', hat: crown },
};

/** A small picture of the panda in an outfit, or just its outline when `earned` is false. */
export function drawInOutfit(canvas: HTMLCanvasElement, id: OutfitId, earned: boolean): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = canvas.width;
  ctx.save();
  ctx.translate(size / 2, size * 0.62);
  drawPanda(ctx, size * 0.27, { pose: 'tucked', joy: 0.6, time: 0, outfit: OUTFIT_LOOKS[id] });
  ctx.restore();
  if (earned) return;
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = '#a9bbdd';
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';
}
