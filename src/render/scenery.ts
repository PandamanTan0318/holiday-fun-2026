import { zoneAt, type Zone } from '../core';
import { PALETTE, type SkyColours } from './palette';
import { ellipse, hash, polygon } from './shapes';
import { drawSpectator, spectatorAt } from './spectators';

export interface View {
  readonly width: number;
  readonly height: number;
}

type Ctx = CanvasRenderingContext2D;

export function drawSky(ctx: Ctx, view: View, sky: SkyColours, time: number): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, view.height * 0.85);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(1, sky.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, view.width, view.height);

  const night = Math.max(0, (sky.night - 0.1) / 0.9);
  if (night > 0) {
    for (let i = 0; i < 70; i++) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * (1 + hash(i) * 2) + i);
      ctx.globalAlpha = night * twinkle;
      ellipse(ctx, '#fff', hash(i + 500) * view.width, hash(i + 900) * view.height * 0.5, 0.7 + hash(i) * 1.1, 0.7 + hash(i) * 1.1);
    }
    drawAurora(ctx, view, night, time);
    ctx.globalAlpha = 1;
  }

  // A low sun by day, a moon by night, in the same place.
  const x = view.width * 0.82;
  const y = view.height * 0.2;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 150);
  glow.addColorStop(0, 'rgb(255 244 214 / 55%)');
  glow.addColorStop(1, 'rgb(255 244 214 / 0%)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 150, y - 150, 300, 300);
  ellipse(ctx, '#fff6df', x, y, 30, 30);
  ctx.globalAlpha = night * 0.5;
  ellipse(ctx, '#d9d3c8', x - 9, y - 7, 7, 7);
  ellipse(ctx, '#d9d3c8', x + 10, y + 8, 5, 5);
  ctx.globalAlpha = 1;
}

function drawAurora(ctx: Ctx, view: View, night: number, time: number): void {
  const strength = Math.max(0, (night - 0.5) * 2);
  if (strength === 0) return;
  for (const [offset, colour] of [[0, '120 240 190'], [46, '150 140 250']] as const) {
    const top = view.height * 0.1 + offset;
    const fill = ctx.createLinearGradient(0, top - 30, 0, top + 110);
    fill.addColorStop(0, `rgb(${colour} / 0%)`);
    fill.addColorStop(0.4, `rgb(${colour} / 32%)`);
    fill.addColorStop(1, `rgb(${colour} / 0%)`);
    ctx.globalAlpha = strength;
    ctx.fillStyle = fill;
    ctx.beginPath();
    const wave = (x: number) => Math.sin(x / 150 + time * 0.25 + offset) * 22 + Math.sin(x / 61 - time * 0.2) * 8;
    for (let x = 0; x <= view.width + 16; x += 16) ctx.lineTo(x, top - 30 + wave(x));
    for (let x = view.width + 16; x > -16; x -= 16) ctx.lineTo(x, top + 110 + wave(x));
    ctx.fill();
  }
}

/** Jagged, snow-capped peaks. The slowest layer. */
export function drawPeaks(ctx: Ctx, view: View, baseline: number, scroll: number): void {
  const spacing = 210;
  const first = Math.floor(scroll / spacing) - 1;
  const last = Math.ceil((scroll + view.width) / spacing) + 1;
  for (let i = first; i <= last; i++) {
    const x = (i + (hash(i) - 0.5) * 0.4) * spacing - scroll;
    const h = 90 + hash(i + 50) * 80;
    const w = h * 1.15;
    polygon(ctx, PALETTE.farHills, [[x - w, baseline + 40], [x, baseline - h], [x + w, baseline + 40]]);
    const cap = h * 0.34;
    const capWidth = (w * cap) / (h + 40);
    polygon(ctx, '#e9e6f5', [
      [x, baseline - h],
      [x + capWidth, baseline - h + cap],
      [x + capWidth * 0.4, baseline - h + cap * 0.78],
      [x, baseline - h + cap * 1.12],
      [x - capWidth * 0.45, baseline - h + cap * 0.75],
      [x - capWidth, baseline - h + cap],
    ]);
  }
  ctx.fillStyle = PALETTE.farHills;
  ctx.fillRect(0, baseline + 39, view.width, view.height);
}

/** A rolling ridge line that scrolls slower than the slope. */
export function drawHills(ctx: Ctx, view: View, color: string, baseline: number, scroll: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, view.height);
  for (let x = 0; x <= view.width + 8; x += 8) ctx.lineTo(x, baseline + ridge(x + scroll));
  ctx.lineTo(view.width + 8, view.height);
  ctx.fill();
}

function ridge(t: number): number {
  return -Math.sin(t / 130) * 28 - Math.sin(t / 57) * 10;
}

/** How much slower than the slope the near hills scroll. */
export const HILL_SPEED = 0.14;

/**
 * The zone whose plants grow at `t` on the near hills. The hills are far off,
 * so a zone's scenery fills the middle of the view while the panda is in it.
 */
export function zoneOnHills(t: number, viewWidth: number): Zone {
  return zoneAt((t - viewWidth * 0.5) / HILL_SPEED);
}

/** Plants, rocks and ice on the ridge that `drawHills` draws for the same arguments. */
export function drawGrowth(ctx: Ctx, view: View, baseline: number, scroll: number): void {
  const spacing = 46;
  const first = Math.floor(scroll / spacing) - 1;
  const last = Math.ceil((scroll + view.width) / spacing) + 1;
  for (let i = first; i <= last; i++) {
    if (hash(i + 77) < 0.35) continue;
    const t = (i + hash(i) * 0.7) * spacing;
    const size = 34 + hash(i + 9) * 34;
    ctx.save();
    ctx.translate(t - scroll, baseline + ridge(t) + 5);
    const zone = zoneOnHills(t, view.width);
    // A few pines everywhere keep the zones from looking pasted together.
    if (zone === 'slopes' || hash(i + 600) < 0.2) drawPine(ctx, 0, 0, size);
    else if (zone === 'grove') drawStalks(ctx, i, size);
    else if (zone === 'boulders') drawBoulder(ctx, i, size);
    else drawIce(ctx, i, size);
    ctx.restore();
  }
}

/** A far clump of bamboo, muted so it does not look like one to catch. */
function drawStalks(ctx: Ctx, i: number, size: number): void {
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * 7;
    const height = size * (0.9 + hash(i * 4 + k) * 0.6);
    const lean = (hash(i * 4 + k + 9) - 0.5) * 12;
    ctx.strokeStyle = k % 2 ? '#5d8a80' : '#4a7470';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + lean, -height);
    ctx.stroke();
    ellipse(ctx, '#6f9c8e', x + lean - 6, -height + 3, 8, 2.5, -0.5);
    ellipse(ctx, '#6f9c8e', x + lean + 6, -height + 7, 8, 2.5, 0.5);
  }
}

function drawBoulder(ctx: Ctx, i: number, size: number): void {
  const w = size * (0.6 + hash(i + 31) * 0.4);
  const h = size * 0.62;
  polygon(ctx, '#7d7a9c', [[-w * 0.5, 0], [-w * 0.42, -h * 0.6], [-w * 0.1, -h], [w * 0.3, -h * 0.85], [w * 0.52, 0]]);
  polygon(ctx, '#9693b3', [[-w * 0.1, -h], [w * 0.3, -h * 0.85], [w * 0.52, 0], [w * 0.12, 0]]);
  polygon(ctx, PALETTE.snowShade, [[-w * 0.3, -h * 0.74], [-w * 0.1, -h * 1.04], [w * 0.32, -h * 0.88], [w * 0.1, -h * 0.72]]);
}

function drawIce(ctx: Ctx, i: number, size: number): void {
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * 11;
    const h = size * (0.55 + hash(i * 3 + k) * 0.75);
    const tip = x + (k - 1) * 6;
    polygon(ctx, '#9db9e6', [[x - 6, 0], [tip, -h], [x + 6, 0]]);
    polygon(ctx, '#d5e6fb', [[x, 0], [tip, -h], [x + 6, 0]]);
  }
}

function drawPine(ctx: Ctx, x: number, y: number, height: number): void {
  ctx.fillStyle = PALETTE.pineDark;
  ctx.fillRect(x - 2, y - height * 0.2, 4, height * 0.2);
  for (let i = 0; i < 3; i++) {
    const top = y - height + i * height * 0.24;
    const bottom = top + height * 0.4;
    const w = height * (0.15 + i * 0.07);
    polygon(ctx, PALETTE.pine, [[x, top], [x + w, bottom], [x - w, bottom]]);
    polygon(ctx, PALETTE.snowShade, [[x, top], [x + w * 0.45, top + height * 0.18], [x, top + height * 0.13], [x - w * 0.45, top + height * 0.18]]);
  }
}

/** Snowmen and cheering cubs among the pines. Same arguments as `drawGrowth`. */
export function drawCrowd(ctx: Ctx, view: View, baseline: number, scroll: number, cheer: number, time: number): void {
  const spacing = 46;
  const last = Math.ceil((scroll + view.width) / spacing) + 1;
  for (let i = Math.floor(scroll / spacing) - 1; i <= last; i++) {
    const kind = spectatorAt(i);
    if (!kind) continue;
    const t = (i + 0.5) * spacing;
    ctx.save();
    ctx.translate(t - scroll, baseline + ridge(t) + 8);
    drawSpectator(ctx, kind, i, cheer, time);
    ctx.restore();
  }
}

/** Streaks of wind along the slope. `rush` is 0 to 1. Draw in slope space. */
export function drawWind(ctx: Ctx, left: number, right: number, scroll: number, rush: number): void {
  const width = right - left;
  const count = Math.round(rush * 16);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const length = 60 + hash(i) * 150 * rush;
    const x = left + wrap(hash(i + 40) * width - scroll * (1.4 + hash(i + 80)), width);
    const y = -20 - hash(i + 120) * 300;
    ctx.strokeStyle = `rgb(255 255 255 / ${(0.12 + hash(i + 160) * 0.22) * 100}%)`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y);
    ctx.stroke();
  }
}

const GREEN = { stalk: PALETTE.bamboo, dark: PALETTE.bambooDark, light: PALETTE.bambooLight };
const GOLDEN = { stalk: PALETTE.gold, dark: PALETTE.goldDark, light: PALETTE.goldLight };

/** One bamboo stalk growing up from the origin. */
export function drawBamboo(ctx: Ctx, height: number, golden = false): void {
  const colours = golden ? GOLDEN : GREEN;
  const segment = height / 4;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = colours.stalk;
    ctx.fillRect(-5, -segment, 10, segment + 1);
    ctx.fillStyle = colours.light;
    ctx.fillRect(-3, -segment + 4, 2.5, segment - 6);
    ctx.fillStyle = colours.dark;
    ctx.fillRect(-6, -segment, 12, 3);
    ctx.translate(0, -segment);
    if (i > 0) {
      const side = i % 2 === 0 ? 1 : -1;
      ellipse(ctx, colours.dark, side * 15, -4, 16, 4.5, side * -0.45);
      ellipse(ctx, colours.stalk, side * 13, 4, 13, 4, side * 0.25);
    }
  }
  ellipse(ctx, PALETTE.snow, 0, -1, 8, 4);
  ctx.restore();
}

/** Snowfall in front of everything. It wraps around the view. */
export function drawSnowfall(ctx: Ctx, view: View, scroll: number, time: number, blizzard: number): void {
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 60 + blizzard * 120; i++) {
    const depth = 0.35 + hash(i) * 0.65;
    const x = hash(i + 100) * view.width - scroll * depth * 0.45 + Math.sin(time * 1.3 + i) * 12;
    const y = hash(i + 200) * view.height + time * 62 * depth;
    ctx.globalAlpha = 0.3 + depth * 0.5;
    ctx.beginPath();
    ctx.arc(wrap(x, view.width), wrap(y, view.height), depth * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}
