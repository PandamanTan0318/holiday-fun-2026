import { PALETTE } from './palette';

function ellipse(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle = 0,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw the panda centred on the origin. `spread` throws its limbs out. */
export function drawPanda(ctx: CanvasRenderingContext2D, radius: number, spread: boolean): void {
  const r = radius;
  const { pandaBlack, pandaWhite, cheek } = PALETTE;
  const reach = spread ? 1.12 : 0.85;

  for (const side of [-1, 1]) {
    // Arm, leg, ear.
    ellipse(ctx, pandaBlack, side * r * reach, r * (spread ? -0.05 : 0.25), r * 0.4, r * 0.25, side * -0.5);
    ellipse(ctx, pandaBlack, side * r * reach * 0.62, r * 0.88, r * 0.3, r * 0.34, side * -0.4);
    ellipse(ctx, pandaBlack, side * r * 0.66, r * -0.78, r * 0.32, r * 0.32);
  }

  ellipse(ctx, pandaWhite, 0, 0, r, r);

  for (const side of [-1, 1]) {
    ellipse(ctx, pandaBlack, side * r * 0.4, r * -0.12, r * 0.22, r * 0.29, side * 0.5);
    ellipse(ctx, pandaWhite, side * r * 0.37, r * -0.15, r * 0.09, r * 0.09);
    ellipse(ctx, cheek, side * r * 0.62, r * 0.27, r * 0.14, r * 0.09);
  }
  ellipse(ctx, pandaBlack, 0, r * 0.16, r * 0.13, r * 0.09);

  ctx.strokeStyle = pandaBlack;
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, r * 0.28, r * 0.17, 0.2, Math.PI - 0.2);
  ctx.stroke();
}
