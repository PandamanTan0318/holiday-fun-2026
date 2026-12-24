import { GOLD, INK, PAPER, RED, arc, type Pen } from './ink';

export type Pose = 'sit' | 'crouch' | 'fly' | 'puff' | 'innocent';
export interface Look {
  readonly pose: Pose;
  /** 1 for right, -1 for left. */
  readonly way: number;
  /** How far back she’s wound up, from 0 to 1. */
  readonly pull?: number;
  /** Where she’s going, for a cat in the air. */
  readonly angle?: number;
  readonly time: number;
}
const EYE = '#c5ec5a';

function ears(pen: Pen, r: number): void {
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(side * r * 0.2, -r * 0.7);
    pen.lineTo(side * r * 0.85, -r * 1.55);
    pen.lineTo(side * r * 0.95, -r * 0.25);
    pen.fill();
    pen.fillStyle = '#d97a86';
    pen.beginPath();
    pen.moveTo(side * r * 0.52, -r * 0.85);
    pen.lineTo(side * r * 0.78, -r * 1.25);
    pen.lineTo(side * r * 0.82, -r * 0.6);
    pen.fill();
    pen.fillStyle = INK;
  }
}
/** Her face, looking along `way`. `wide` is how big her pupils are. */
function face(pen: Pen, x: number, y: number, r: number, way: number, wide: number, time: number, shut = false): void {
  pen.save();
  pen.translate(x, y);
  pen.fillStyle = INK;
  ears(pen, r);
  pen.beginPath();
  pen.ellipse(0, 0, r * 1.08, r * 0.92, 0, 0, Math.PI * 2);
  pen.fill();
  const blink = shut || time % 3.7 < 0.12;
  for (const side of [-1, 1]) {
    const ex = side * r * 0.42 + way * r * 0.12;
    if (blink) {
      arc(pen, EYE, r * 0.12, ex, -r * 0.18, r * 0.24, shut ? 0.55 : 0.05, shut ? 0.95 : 0.45);
      continue;
    }
    pen.fillStyle = EYE;
    pen.beginPath();
    pen.ellipse(ex, -r * 0.08, r * 0.32, r * 0.36, 0, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = INK;
    pen.beginPath();
    pen.ellipse(ex + way * r * 0.07, -r * 0.08, r * (0.07 + wide * 0.18), r * 0.29, 0, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.arc(ex + r * 0.1, -r * 0.2, r * 0.07, 0, Math.PI * 2);
    pen.fill();
  }
  pen.fillStyle = '#e88a94';
  pen.beginPath();
  pen.moveTo(way * r * 0.12 - r * 0.12, r * 0.3);
  pen.lineTo(way * r * 0.12 + r * 0.12, r * 0.3);
  pen.lineTo(way * r * 0.12, r * 0.45);
  pen.fill();
  pen.strokeStyle = PAPER;
  pen.lineWidth = Math.max(1.4, r * 0.06);
  pen.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (const tilt of [-0.08, 0.16]) {
      pen.beginPath();
      pen.moveTo(side * r * 0.62 + way * r * 0.1, r * (0.36 + tilt * 0.4));
      pen.lineTo(side * r * 1.35 + way * r * 0.1, r * (0.3 + tilt * 1.6));
      pen.stroke();
    }
  }
  pen.restore();
}
function bow(pen: Pen, x: number, y: number, r: number): void {
  pen.fillStyle = RED;
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(x - r, y - r * 0.6);
  pen.lineTo(x - r, y + r * 0.6);
  pen.lineTo(x + r, y - r * 0.6);
  pen.lineTo(x + r, y + r * 0.6);
  pen.closePath();
  pen.fill();
  pen.fillStyle = GOLD;
  pen.beginPath();
  pen.arc(x, y, r * 0.3, 0, Math.PI * 2);
  pen.fill();
}
function tail(pen: Pen, wide: number, ...points: readonly number[]): void {
  pen.strokeStyle = INK;
  pen.lineWidth = wide;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(points[0]!, points[1]!);
  pen.bezierCurveTo(points[2]!, points[3]!, points[4]!, points[5]!, points[6]!, points[7]!);
  pen.stroke();
}

/** A black cat with a red bow. The pen is at the middle of her, and her feet are 25 below. */
export function drawCat(pen: Pen, look: Look): void {
  const { pose, way, time } = look;
  const pull = look.pull ?? 0;
  pen.save();
  if (pose === 'fly') {
    // Stretched out along the way she’s going.
    const angle = look.angle ?? 0;
    pen.rotate(way > 0 ? angle : angle + Math.PI);
    pen.scale(way, 1);
    tail(pen, 9, -34, 0, -52, -4, -62, 12 + Math.sin(time * 16) * 6, -80, Math.sin(time * 16 + 1) * 9);
    pen.fillStyle = INK;
    pen.beginPath();
    pen.ellipse(-4, 2, 40, 16, 0, 0, Math.PI * 2);
    pen.fill();
    tail(pen, 11, -30, 8, -40, 14, -46, 16, -56, 16);
    tail(pen, 11, -28, 4, -38, 6, -46, 4, -58, 5);
    tail(pen, 11, 24, 8, 36, 14, 44, 16, 56, 14);
    tail(pen, 11, 24, 4, 38, 2, 46, 2, 58, 1);
    bow(pen, 20, 6, 10);
    face(pen, 32, -8, 17, 1, 1, 1);
    pen.restore();
    return;
  }
  if (pose === 'puff') {
    pen.fillStyle = INK;
    pen.beginPath();
    for (let i = 0; i < 44; i++) {
      const r = i % 2 ? 48 : 66 + Math.sin(i * 9 + time * 40) * 5;
      pen.lineTo(Math.cos((i / 44) * Math.PI * 2) * r * 1.1, Math.sin((i / 44) * Math.PI * 2) * r * 0.92);
    }
    pen.fill();
    for (const [x, y] of [[-46, 48], [-20, 58], [20, 58], [46, 48]] as const) tail(pen, 11, x * 0.6, 30, x * 0.8, 42, x, y, x * 1.1, y);
    face(pen, 6 * way, -8, 27, way, 0.1, 1);
    pen.restore();
    return;
  }
  if (pose === 'crouch') {
    // Bottom up, and a wiggle.
    pen.scale(way, 1);
    const wiggle = Math.sin(time * 26) * (1 + pull * 3);
    const back = -pull * 10;
    tail(pen, 9, -34 + back + wiggle, -8, -52 + back, -20, -44 + back, -44, -60 + back + wiggle * 2, -52);
    pen.fillStyle = INK;
    pen.beginPath();
    pen.moveTo(34, 24);
    pen.quadraticCurveTo(30, -2, 4, -2);
    pen.quadraticCurveTo(-14 + back + wiggle, -24 - pull * 6, -34 + back + wiggle, -12 - pull * 6);
    pen.quadraticCurveTo(-48 + back, 2, -40 + back, 24);
    pen.closePath();
    pen.fill();
    tail(pen, 11, 24, 18, 30, 20, 36, 20, 42, 20);
    bow(pen, 20, 10, 10);
    face(pen, 28 - pull * 4, -4 + pull * 6, 18, 1, 0.35 + pull * 0.65, 1);
    pen.restore();
    return;
  }
  // Sitting up.
  const sway = Math.sin(time * 2.2) * 7;
  pen.scale(way, 1);
  if (pose === 'innocent') tail(pen, 9, -14, 20, -40, 26, -20, 34, 14, 21);
  else tail(pen, 9, -16, 19, -46, 24, -38 + sway, -4, -50 + sway, -14);
  pen.fillStyle = INK;
  pen.beginPath();
  pen.moveTo(22, 25);
  pen.bezierCurveTo(20, -4, 16, -20, 2, -24);
  pen.bezierCurveTo(-22, -18, -32, 6, -24, 25);
  pen.closePath();
  pen.fill();
  pen.strokeStyle = PAPER;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(6, 22);
  pen.quadraticCurveTo(7, 10, 5, 4);
  pen.stroke();
  bow(pen, 5, -13, 11);
  if (pose === 'innocent') {
    pen.strokeStyle = GOLD;
    pen.lineWidth = 5;
    pen.beginPath();
    pen.ellipse(6, -74 + Math.sin(time * 3) * 2, 20, 6, 0, 0, Math.PI * 2);
    pen.stroke();
  }
  face(pen, 6, -34, 21, 1, 0.45, time, pose === 'innocent' && time % 2.4 < 1.5);
  pen.restore();
}
