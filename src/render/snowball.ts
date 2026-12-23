import { PALETTE } from './palette';
import { ellipse, hash } from './shapes';

/**
 * The snowball, centred on the origin. The lumps turn with the roll, the light
 * does not. `lean` counters the slope so the light keeps coming from the sky.
 */
export function drawSnowball(
  ctx: CanvasRenderingContext2D,
  radius: number,
  roll: number,
  lean: number,
): void {
  ctx.save();
  ctx.rotate(roll);
  // A slightly lumpy outline makes the rolling readable.
  ctx.beginPath();
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = radius * (1 + 0.012 * Math.sin(a * 5) + 0.01 * Math.sin(a * 9 + 1));
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.snow;
  ctx.fill();
  ctx.clip();

  ctx.save();
  ctx.rotate(-roll - lean);
  const shade = ctx.createRadialGradient(radius * 0.3, radius * -0.4, radius * 0.3, 0, 0, radius * 1.05);
  shade.addColorStop(0, 'rgb(169 187 221 / 0%)');
  shade.addColorStop(0.6, 'rgb(169 187 221 / 25%)');
  shade.addColorStop(1, 'rgb(127 155 208 / 85%)');
  ctx.fillStyle = shade;
  ctx.fillRect(-radius * 1.1, -radius * 1.1, radius * 2.2, radius * 2.2);
  ctx.restore();

  // Dimples, spread over the whole ball.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const d = radius * Math.sqrt((i + 0.5) / 16) * 0.95;
    const size = 2 + hash(i) * radius * 0.07;
    ellipse(ctx, 'rgb(169 187 221 / 45%)', Math.cos(a) * d, Math.sin(a) * d, size * 1.3, size, a);
  }
  ctx.restore();
}
