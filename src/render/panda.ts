import { PALETTE } from './palette';
import { ellipse, star } from './shapes';

export type Pose = 'tucked' | 'waving' | 'flying' | 'dizzy';

export interface PandaLook {
  readonly pose: Pose;
  /** 0 is content, 1 is overjoyed. */
  readonly joy: number;
  /** Seconds, used for blinking, flapping and the scarf. */
  readonly time: number;
  /** What it wears. The red scarf, unless told otherwise. */
  readonly outfit?: OutfitLook;
}

export interface OutfitLook {
  readonly scarf: string;
  readonly scarfDark: string;
  readonly stripe: string;
  /** Draws what goes on its head, for a panda of radius `r` around the origin. */
  readonly hat?: (ctx: CanvasRenderingContext2D, r: number, time: number) => void;
}

const RED_SCARF: OutfitLook = { scarf: PALETTE.scarf, scarfDark: PALETTE.scarfDark, stripe: '#ffd9c9' };

/** Eyes are shut for a moment every few seconds. */
export function isBlinking(time: number): boolean {
  return time % 3.4 > 3.27;
}

function drawScarfTail(ctx: CanvasRenderingContext2D, r: number, time: number, colour: string): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = r * 0.26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, r * 0.62);
  for (let i = 1; i <= 6; i++) {
    const wave = Math.sin(time * 14 - i * 0.9) * r * 0.05 * i;
    ctx.lineTo(-r * (0.6 + i * 0.2), r * (0.6 - i * 0.06) + wave);
  }
  ctx.stroke();
}

function drawEyes(ctx: CanvasRenderingContext2D, r: number, look: PandaLook): void {
  const { pandaBlack, pandaWhite } = PALETTE;
  for (const side of [-1, 1]) {
    const x = side * r * 0.38;
    const y = r * -0.13;
    ellipse(ctx, pandaBlack, side * r * 0.4, r * -0.11, r * 0.24, r * 0.31, side * 0.5);
    ctx.strokeStyle = pandaWhite;
    ctx.lineWidth = r * 0.065;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (look.pose === 'dizzy') {
      for (let i = 0; i <= 14; i++) {
        const a = side * (i * 0.75 + look.time * 5);
        const d = r * 0.011 * i;
        ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      ctx.stroke();
    } else if (look.joy > 0.8) {
      ctx.arc(x, y + r * 0.04, r * 0.11, Math.PI + 0.2, -0.2);
      ctx.stroke();
    } else if (isBlinking(look.time)) {
      ctx.moveTo(x - r * 0.1, y);
      ctx.lineTo(x + r * 0.1, y);
      ctx.stroke();
    } else {
      ellipse(ctx, pandaWhite, x, y, r * 0.12, r * 0.13);
      ellipse(ctx, pandaBlack, x + r * 0.03, y, r * 0.065, r * 0.075);
      ellipse(ctx, pandaWhite, x + r * 0.055, y - r * 0.035, r * 0.025, r * 0.025);
    }
  }
}

function drawMouth(ctx: CanvasRenderingContext2D, r: number, look: PandaLook): void {
  ctx.strokeStyle = PALETTE.pandaBlack;
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (look.pose === 'dizzy') {
    for (let i = 0; i <= 8; i++) {
      ctx.lineTo(r * (-0.2 + i * 0.05), r * 0.4 + Math.sin(i * 1.6) * r * 0.045);
    }
    ctx.stroke();
    return;
  }
  const open = look.pose === 'flying' ? 1 : Math.max(0, (look.joy - 0.35) / 0.65);
  if (open === 0) {
    ctx.arc(0, r * 0.28, r * 0.17, 0.2, Math.PI - 0.2);
    ctx.stroke();
    return;
  }
  const width = r * (0.15 + open * 0.08);
  ctx.fillStyle = PALETTE.pandaBlack;
  ctx.ellipse(0, r * 0.31, width, r * (0.08 + open * 0.2), 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, PALETTE.tongue, 0, r * (0.36 + open * 0.05), width * 0.55, r * 0.07 * open);
}

/** Draw the panda centred on the origin. */
export function drawPanda(ctx: CanvasRenderingContext2D, radius: number, look: PandaLook): void {
  const r = radius;
  const { pandaBlack, pandaWhite, cheek } = PALETTE;
  const { scarf, scarfDark, stripe, hat } = look.outfit ?? RED_SCARF;
  const flying = look.pose === 'flying';
  const reach = flying ? 1.12 : look.pose === 'dizzy' ? 1 : 0.85;
  const flap = flying ? Math.sin(look.time * 22) * 0.18 : 0;

  if (look.pose !== 'tucked') drawScarfTail(ctx, r, look.time, scarfDark);

  for (const side of [-1, 1]) {
    // Arm, leg, foot pad, ear.
    if (look.pose === 'waving' && side === 1) {
      const wave = Math.sin(look.time * 7) * 0.25;
      ellipse(ctx, pandaBlack, r * (1.08 + wave * 0.2), r * -0.3, r * 0.45, r * 0.24, -0.95 + wave);
    } else {
      const armY = flying ? -0.2 + flap : 0.25;
      const armAngle = side * (flying ? -0.6 - flap : -0.5);
      ellipse(ctx, pandaBlack, side * r * reach, r * armY, r * 0.42, r * 0.25, armAngle);
    }
    const legX = side * r * reach * 0.62;
    const legY = r * (0.88 + (flying ? side * flap * 0.4 : 0));
    ellipse(ctx, pandaBlack, legX, legY, r * 0.31, r * 0.35, side * -0.4);
    ellipse(ctx, cheek, legX * 1.04, legY + r * 0.08, r * 0.12, r * 0.13);
    ellipse(ctx, pandaBlack, side * r * 0.66, r * -0.78, r * 0.32, r * 0.32);
    ellipse(ctx, '#57505f', side * r * 0.66, r * -0.76, r * 0.16, r * 0.17);
  }

  ellipse(ctx, pandaWhite, 0, 0, r, r);
  // Soft shade along the bottom of the body.
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ellipse(ctx, '#e4eaf6', 0, r * 1.12, r * 1.1, r * 0.52);
  // Scarf, wrapped around the body and clipped to it.
  ctx.strokeStyle = scarf;
  ctx.lineWidth = r * 0.2;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.35, r * 1.02, r * 0.38, 0, 0, Math.PI);
  ctx.stroke();
  // Cream stripe along the scarf.
  ctx.strokeStyle = stripe;
  ctx.lineWidth = r * 0.04;
  ctx.stroke();
  ctx.restore();

  drawEyes(ctx, r, look);
  for (const side of [-1, 1]) ellipse(ctx, cheek, side * r * 0.64, r * 0.2, r * 0.15, r * 0.1);
  ellipse(ctx, pandaBlack, 0, r * 0.12, r * 0.13, r * 0.09);
  ellipse(ctx, '#6d6878', -r * 0.03, r * 0.09, r * 0.05, r * 0.025);
  drawMouth(ctx, r, look);
  hat?.(ctx, r, look.time);

  if (look.pose === 'dizzy') {
    for (let i = 0; i < 4; i++) {
      const a = look.time * 4 + (i * Math.PI) / 2;
      star(ctx, PALETTE.gold, Math.cos(a) * r * 1.05, r * -1.25 + Math.sin(a) * r * 0.25, r * 0.2, a);
    }
  }
}
