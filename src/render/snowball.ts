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
  tension = 0,
  /** 0 to 1. Tints the ball gold while golden bamboo is working. */
  golden = 0,
): void {
  if (tension > 0) {
    // A warm halo warns that this ball is worth banking.
    const halo = ctx.createRadialGradient(0, 0, radius * 0.9, 0, 0, radius * 1.32);
    halo.addColorStop(0, `rgb(255 209 102 / ${tension * 85}%)`);
    halo.addColorStop(1, 'rgb(255 209 102 / 0%)');
    ctx.fillStyle = halo;
    ctx.fillRect(-radius * 1.4, -radius * 1.4, radius * 2.8, radius * 2.8);
  }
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
  if (golden > 0) {
    ctx.fillStyle = `rgb(255 209 102 / ${golden * 55}%)`;
    ctx.fillRect(-radius * 1.1, -radius * 1.1, radius * 2.2, radius * 2.2);
  }
  ctx.restore();

  if (tension > 0) drawCracks(ctx, radius, tension);

  // Dimples, spread over the whole ball.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const d = radius * Math.sqrt((i + 0.5) / 16) * 0.95;
    const size = 2 + hash(i) * radius * 0.07;
    ellipse(ctx, 'rgb(169 187 221 / 45%)', Math.cos(a) * d, Math.sin(a) * d, size * 1.3, size, a);
  }
  ctx.restore();
}

/** Cracks creep in from the edge as the ball strains to hold together. */
function drawCracks(ctx: CanvasRenderingContext2D, radius: number, tension: number): void {
  ctx.strokeStyle = PALETTE.ice;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + hash(i) * 0.5;
    const reach = tension * (0.35 + hash(i + 20) * 0.3);
    ctx.beginPath();
    for (let k = 0; k <= 4; k++) {
      const a = angle + (hash(i * 5 + k) - 0.5) * 0.28;
      const d = radius * (1 - (reach * k) / 4);
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.stroke();
  }
}
