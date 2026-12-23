import { PALETTE } from './palette';
import { drawPanda } from './panda';
import { ellipse, hash, polygon } from './shapes';

type Ctx = CanvasRenderingContext2D;

export type SpectatorKind = 'snowman' | 'cub' | null;

/** Who stands at place `i` on the far hill. Most places are empty. */
export function spectatorAt(i: number): SpectatorKind {
  const n = hash(i + 431);
  if (n < 0.1) return 'snowman';
  return n < 0.26 ? 'cub' : null;
}

/** Draw a spectator with its feet on the origin. `cheer` runs from 0 to 1. */
export function drawSpectator(ctx: Ctx, kind: SpectatorKind, i: number, cheer: number, time: number): void {
  if (kind === 'snowman') drawSnowman(ctx);
  else if (kind === 'cub') {
    const hop = Math.abs(Math.sin(time * 9 + i)) * 12 * cheer;
    ctx.save();
    ctx.translate(0, -12 - hop);
    drawFlag(ctx, Math.sin(time * (4 + cheer * 8) + i) * 0.3, i);
    drawPanda(ctx, 11, { pose: 'waving', joy: 0.4 + cheer * 0.6, time: time + i });
    ctx.restore();
  }
}

function drawFlag(ctx: Ctx, angle: number, i: number): void {
  ctx.save();
  ctx.translate(-11, 0);
  ctx.rotate(-0.25 + angle);
  ctx.fillStyle = PALETTE.pineDark;
  ctx.fillRect(-1, -30, 2, 32);
  polygon(ctx, i % 2 ? PALETTE.scarf : PALETTE.gold, [[-1, -30], [-17, -25], [-1, -19]]);
  ctx.restore();
}

function drawSnowman(ctx: Ctx): void {
  for (const [y, r] of [[-9, 11], [-25, 8], [-37, 6]] as const) {
    ellipse(ctx, PALETTE.snowDeep, 0, y, r, r);
    ellipse(ctx, PALETTE.snow, r * 0.12, y - r * 0.1, r * 0.88, r * 0.88);
  }
  ctx.fillStyle = PALETTE.scarf;
  ctx.fillRect(-6, -32, 12, 3);
  ellipse(ctx, PALETTE.pandaBlack, -2, -38, 1, 1);
  ellipse(ctx, PALETTE.pandaBlack, 2.5, -38, 1, 1);
  polygon(ctx, '#f08a3c', [[0, -37], [8, -35.5], [0, -34.5]]);
}
