import { PALETTE } from './palette';

export interface View {
  readonly width: number;
  readonly height: number;
}

export function drawSky(ctx: CanvasRenderingContext2D, view: View): void {
  const sky = ctx.createLinearGradient(0, 0, 0, view.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.width, view.height);
}

/** A rolling ridge line that scrolls slower than the slope. */
export function drawHills(
  ctx: CanvasRenderingContext2D,
  view: View,
  color: string,
  baseline: number,
  scroll: number,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, view.height);
  for (let x = 0; x <= view.width + 8; x += 8) {
    const t = x + scroll;
    ctx.lineTo(x, baseline - Math.sin(t / 130) * 34 - Math.sin(t / 57) * 14);
  }
  ctx.lineTo(view.width + 8, view.height);
  ctx.fill();
}

/** One bamboo stalk growing up from the origin. */
export function drawBamboo(ctx: CanvasRenderingContext2D, height: number): void {
  const segment = height / 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = PALETTE.bamboo;
    ctx.fillRect(-5, -(i + 1) * segment, 10, segment);
    ctx.fillStyle = PALETTE.bambooDark;
    ctx.fillRect(-6, -(i + 1) * segment, 12, 3);
  }
  for (const [side, at] of [[-1, 0.7], [1, 0.85], [-1, 1]] as const) {
    ctx.beginPath();
    ctx.ellipse(side * 15, -height * at - 5, 15, 5, side * -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
