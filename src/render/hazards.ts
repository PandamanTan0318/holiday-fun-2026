import type { Bamboo, Gap, Rock } from '../core';
import { PALETTE } from './palette';
import { ellipse, hash, polygon, star } from './shapes';
import { drawBamboo } from './scenery';

type Ctx = CanvasRenderingContext2D;

/** Silhouette of a rock in units of its size, from the uphill foot. */
const OUTLINE = [[-0.04, 0], [0.06, 0.55], [0.26, 0.92], [0.5, 1], [0.76, 0.86], [0.95, 0.48], [1.04, 0]] as const;

/**
 * Draw a rock with its uphill foot on the origin. One that the snowball can
 * crush is pale and cracked. One that would wreck the panda is dark and
 * outlined in red, so the two differ in more than colour.
 */
export function drawRock(ctx: Ctx, rock: Rock, crushable: boolean): void {
  const { width: w, height: h, id } = rock;
  if (rock.crushed) {
    for (let i = 0; i < 6; i++) {
      const size = 3 + hash(id * 7 + i) * 5;
      ellipse(ctx, i % 2 ? PALETTE.rock : PALETTE.rockLight, w * hash(id + i * 3), -size * 0.5, size, size * 0.7, i);
    }
    return;
  }

  const outline = OUTLINE.map(([x, y], i) => [x * w, -y * h * (i === 3 ? 1 : 0.94 + hash(id + i) * 0.06)] as const);
  if (!crushable) {
    ctx.strokeStyle = PALETTE.scarf;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const [x, y] of outline) ctx.lineTo(x, y);
    ctx.stroke();
  }
  polygon(ctx, crushable ? '#a9c4e8' : PALETTE.rockDark, outline);
  // Lit face.
  polygon(ctx, crushable ? '#d3e3f7' : PALETTE.rock, [
    [w * 0.5, -h * 0.96], [w * 0.76, -h * 0.82], [w * 0.95, -h * 0.45], [w * 0.98, 0], [w * 0.58, 0], [w * 0.44, -h * 0.5],
  ]);
  // Snow cap.
  polygon(ctx, PALETTE.snow, [
    [w * 0.14, -h * 0.76], [w * 0.26, -h * 0.94], [w * 0.5, -h * 1.03], [w * 0.77, -h * 0.88],
    [w * 0.84, -h * 0.72], [w * 0.66, -h * 0.78], [w * 0.5, -h * 0.7], [w * 0.34, -h * 0.8],
  ]);
  if (crushable) {
    ctx.strokeStyle = PALETTE.ice;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, -h * 0.72);
    ctx.lineTo(w * 0.4, -h * 0.48);
    ctx.lineTo(w * 0.56, -h * 0.3);
    ctx.lineTo(w * 0.46, -h * 0.06);
    ctx.moveTo(w * 0.4, -h * 0.48);
    ctx.lineTo(w * 0.2, -h * 0.34);
    ctx.moveTo(w * 0.56, -h * 0.3);
    ctx.lineTo(w * 0.8, -h * 0.4);
    ctx.stroke();
  }
}

/** Cut a crevasse into the snow, with its uphill lip on the origin. */
export function drawGap(ctx: Ctx, gap: Gap, depth: number): void {
  const w = gap.width;
  const fill = ctx.createLinearGradient(0, 0, 0, Math.min(depth, 190));
  fill.addColorStop(0, PALETTE.ice);
  fill.addColorStop(0.35, '#3c4f8a');
  fill.addColorStop(1, PALETTE.abyss);
  ctx.fillStyle = fill;
  ctx.fillRect(0, -1, w, depth);
  // Icy walls that narrow with depth.
  for (const [edge, dir] of [[0, 1], [w, -1]] as const) {
    const wall: [number, number][] = [[edge, -1]];
    for (let i = 0; i <= 5; i++) wall.push([edge + dir * (3 + hash(gap.id * 5 + i + edge) * w * 0.13), 10 + i * 34]);
    wall.push([edge, depth]);
    polygon(ctx, PALETTE.snowDeep, wall);
    // Overhanging lip.
    ellipse(ctx, PALETTE.snow, edge, 3, 9, 6);
  }
}

/** Bamboo to catch, floating with its centre on the origin. */
export function drawPickup(ctx: Ctx, bamboo: Bamboo, time: number): void {
  if (bamboo.caught) return;
  const bob = Math.sin(time * 3 + bamboo.id) * 4;
  ctx.save();
  ctx.translate(0, bob);
  const reach = bamboo.golden ? 62 + Math.sin(time * 6) * 6 : 42;
  if (bamboo.golden) {
    for (let i = 0; i < 5; i++) {
      const a = time * 1.6 + (i * Math.PI * 2) / 5;
      star(ctx, PALETTE.goldLight, Math.cos(a) * 40, Math.sin(a) * 40, 5, a);
    }
  }
  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, reach);
  glow.addColorStop(0, 'rgb(255 209 102 / 75%)');
  glow.addColorStop(1, 'rgb(255 209 102 / 0%)');
  ctx.fillStyle = glow;
  ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
  ctx.rotate(0.25 + Math.sin(time * 2 + bamboo.id) * 0.12);
  ctx.translate(0, 26);
  ctx.scale(0.95, 0.95);
  drawBamboo(ctx, 54, bamboo.golden);
  ctx.restore();
}

/** A flag where the best earlier run ended, with its foot on the origin. */
export function drawFurthestFlag(ctx: Ctx, time: number): void {
  ctx.fillStyle = PALETTE.pineDark;
  ctx.fillRect(-2.5, -120, 5, 124);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(2, -118);
  for (let i = 1; i <= 6; i++) ctx.lineTo(2 + i * 9, -118 + Math.sin(time * 6 - i) * i * 0.6);
  for (let i = 6; i >= 0; i--) ctx.lineTo(2 + i * 9, -86 + Math.sin(time * 6 - i) * i * 0.6);
  ctx.fill();
  // A paw print.
  ellipse(ctx, PALETTE.pandaBlack, 28, -98, 7, 5.5);
  for (const [x, y] of [[19, -104], [25, -109], [32, -109], [38, -104]] as const) {
    ellipse(ctx, PALETTE.pandaBlack, x, y, 2.4, 3);
  }
  ellipse(ctx, PALETTE.scarf, 0, -121, 5, 5);
  ellipse(ctx, PALETTE.snow, 0, 2, 16, 6);
}
