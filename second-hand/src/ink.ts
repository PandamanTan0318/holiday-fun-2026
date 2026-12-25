import type { Pose } from './task';

export type Pen = CanvasRenderingContext2D;

/** One dark line round everything, and flat colours inside. */
export const INK = '#231942';
export const PAPER = '#fff6e3';
export const RED = '#ee4b4b';
export const GOLD = '#ffc93c';
export const TEAL = '#2fb8a6';
export const BLUE = '#5b8def';
export const PINK = '#ff9fc6';
export const LINE = 3;

export const DISPLAY = '"Rammetto One", "Arial Black", sans-serif';
export const BODY = 'Mitr, "Trebuchet MS", sans-serif';

/** Fill and outline whatever `trace` draws. */
export function shape(pen: Pen, fill: string | null, trace: () => void, line = LINE, colour = INK): void {
  pen.beginPath();
  trace();
  if (fill) {
    pen.fillStyle = fill;
    pen.fill();
  }
  if (!line) return;
  pen.strokeStyle = colour;
  pen.lineWidth = line;
  pen.lineJoin = pen.lineCap = 'round';
  pen.stroke();
}

export const oval = (pen: Pen, fill: string | null, x: number, y: number, rx: number, ry = rx, line = LINE, turn = 0): void =>
  shape(pen, fill, () => pen.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2), line);

export const box = (pen: Pen, fill: string | null, x: number, y: number, wide: number, tall: number, round = 3, line = LINE): void =>
  shape(pen, fill, () => pen.roundRect(x, y, wide, tall, round), line);

/** Straight through corners. */
export const poly = (pen: Pen, fill: string | null, corners: readonly number[], line = LINE, closed = true): void =>
  shape(pen, fill, () => {
    for (let i = 0; i < corners.length; i += 2) pen.lineTo(corners[i]!, corners[i + 1]!);
    if (closed) pen.closePath();
  }, line);

export const stroke = (pen: Pen, colour: string, wide: number, trace: () => void): void => shape(pen, null, trace, wide, colour);

/** A line with an outline: a limb, a rope, a stem. */
export function limb(pen: Pen, colour: string, wide: number, trace: () => void, line = LINE): void {
  stroke(pen, INK, wide + line * 2, trace);
  stroke(pen, colour, wide, trace);
}

export function write(pen: Pen, text: string, x: number, y: number, size: number, colour = INK, font = DISPLAY, weight = 400): void {
  pen.font = `${weight} ${size}px ${font}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = colour;
  pen.fillText(text, x, y);
}

/** Lettering with a thick outline, made to fit a width. */
export function shout(pen: Pen, text: string, x: number, y: number, size: number, wide: number, colour = PAPER): void {
  pen.font = `400 ${size}px ${DISPLAY}`;
  const spare = wide / pen.measureText(text).width;
  const fitted = size * Math.min(1, spare);
  pen.font = `400 ${fitted}px ${DISPLAY}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  pen.strokeStyle = INK;
  pen.lineWidth = fitted * 0.3;
  pen.strokeText(text, x, y + fitted * 0.06);
  pen.fillStyle = colour;
  pen.fillText(text, x, y);
}

export function at(pen: Pen, x: number, y: number, turn: number, size: number, draw: () => void): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.scale(size, size);
  draw();
  pen.restore();
}

export type Eyes = 'open' | 'shut' | 'wide' | 'cross' | 'happy';
export type Mouth = 'smile' | 'grin' | 'flat' | 'oh' | 'sad' | 'kiss' | 'wobble';

export interface Face {
  readonly skin: string;
  readonly hair?: string;
  readonly cut?: 'short' | 'long' | 'bun' | 'bald' | 'quiff' | 'curls';
  readonly eyes: Eyes;
  readonly mouth: Mouth;
  readonly brow?: 'up' | 'cross';
  readonly beard?: string;
  readonly moustache?: string;
  readonly cheeks?: boolean;
  readonly hat?: string;
}

/** A head about 40 units tall, with its middle at the origin. */
export function face(pen: Pen, look: Face): void {
  const { hair = '#5b3a29', cut = 'short' } = look;
  if (cut === 'long') for (const x of [-22, 9]) shape(pen, hair, () => pen.roundRect(x, -14, 13, 42, 6));
  if (cut === 'bun') oval(pen, hair, 0, -23, 9);
  if (cut === 'curls') for (const [x, y] of [[-16, -6], [16, -6], [-13, -16], [13, -16], [0, -21], [-18, 5], [18, 5]] as const) oval(pen, hair, x, y, 8);
  oval(pen, look.skin, -17, 2, 4.5, 5.5);
  oval(pen, look.skin, 17, 2, 4.5, 5.5);
  oval(pen, look.skin, 0, 0, 17, 19);
  if (look.beard) {
    shape(pen, look.beard, () => {
      pen.moveTo(-17, 2);
      pen.bezierCurveTo(-12, 8, 12, 8, 17, 2);
      pen.bezierCurveTo(20, 28, 6, 34, 0, 44);
      pen.bezierCurveTo(-6, 34, -20, 28, -17, 2);
    });
  }
  if (cut !== 'bald' && cut !== 'curls') {
    shape(pen, hair, () => {
      pen.moveTo(-17.5, -1);
      pen.bezierCurveTo(-20, -27, 20, -27, 17.5, -1);
      if (cut === 'quiff') pen.bezierCurveTo(14, -10, 8, -12, -2, -11);
      else pen.bezierCurveTo(12, -12, 2, -13, -6, -12);
      pen.bezierCurveTo(-12, -11, -16, -8, -17.5, -1);
    });
    if (cut === 'quiff') shape(pen, hair, () => {
      pen.moveTo(-10, -18);
      pen.bezierCurveTo(-4, -32, 14, -30, 15, -19);
      pen.bezierCurveTo(8, -23, 0, -20, -10, -18);
    });
  }
  if (look.cheeks) {
    pen.fillStyle = 'rgb(238 75 75 / 35%)';
    for (const x of [-10.5, 10.5]) {
      pen.beginPath();
      pen.arc(x, 6, 4, 0, Math.PI * 2);
      pen.fill();
    }
  }
  for (const x of [-6.5, 6.5]) {
    if (look.eyes === 'shut') stroke(pen, INK, 2.2, () => pen.arc(x, -1, 3.6, 0.3, Math.PI - 0.3));
    else if (look.eyes === 'happy') stroke(pen, INK, 2.2, () => pen.arc(x, 1, 3.6, Math.PI + 0.3, -0.3));
    else if (look.eyes === 'cross') {
      stroke(pen, INK, 2.2, () => { pen.moveTo(x - 3, -3); pen.lineTo(x + 3, 3); });
      stroke(pen, INK, 2.2, () => { pen.moveTo(x + 3, -3); pen.lineTo(x - 3, 3); });
    } else {
      if (look.eyes === 'wide') oval(pen, '#fff', x, -1, 5, 6, 1.8);
      oval(pen, INK, x, -1, 2.3, 3, 0);
    }
  }
  if (look.brow) {
    const tilt = look.brow === 'cross' ? 2.5 : -1.5;
    for (const side of [-1, 1]) stroke(pen, INK, 2.2, () => { pen.moveTo(side * 10.5, -8 - tilt); pen.lineTo(side * 3.5, -8 + tilt); });
  }
  if (look.moustache) shape(pen, look.moustache, () => {
    pen.moveTo(0, 5);
    pen.bezierCurveTo(6, 2, 12, 6, 14, 10);
    pen.bezierCurveTo(8, 11, 3, 11, 0, 8);
    pen.bezierCurveTo(-3, 11, -8, 11, -14, 10);
    pen.bezierCurveTo(-12, 6, -6, 2, 0, 5);
  }, 2);
  const mouthY = look.moustache ? 13 : 9;
  switch (look.mouth) {
    case 'smile': stroke(pen, INK, 2.2, () => pen.arc(0, mouthY - 3, 5.5, 0.35, Math.PI - 0.35)); break;
    case 'sad': stroke(pen, INK, 2.2, () => pen.arc(0, mouthY + 4, 5, Math.PI + 0.4, -0.4)); break;
    case 'flat': stroke(pen, INK, 2.2, () => { pen.moveTo(-5, mouthY); pen.lineTo(5, mouthY); }); break;
    case 'wobble': stroke(pen, INK, 2.2, () => { pen.moveTo(-6, mouthY); pen.quadraticCurveTo(-3, mouthY - 4, 0, mouthY); pen.quadraticCurveTo(3, mouthY + 4, 6, mouthY); }); break;
    case 'oh': oval(pen, '#7a1f3d', 0, mouthY + 1, 3.6, 4.6, 2); break;
    case 'kiss': oval(pen, RED, 0, mouthY, 3, 2.6, 2); break;
    case 'grin': shape(pen, '#7a1f3d', () => { pen.moveTo(-8, mouthY - 3); pen.lineTo(8, mouthY - 3); pen.bezierCurveTo(7, mouthY + 8, -7, mouthY + 8, -8, mouthY - 3); pen.closePath(); }, 2.2);
  }
  if (!look.beard || look.moustache) stroke(pen, INK, 2, () => { pen.moveTo(0, 1); pen.quadraticCurveTo(3.5, 5, 0, 5.4); });
  if (look.hat) {
    poly(pen, look.hat, [-11, -17, 0, -44, 11, -17]);
    oval(pen, PAPER, 0, -44, 4);
  }
}

/** Head and shoulders, or a whole short body, standing on `y`. */
export function body(pen: Pen, colour: string, wide: number, tall: number): void {
  shape(pen, colour, () => {
    pen.moveTo(-wide / 2, tall);
    pen.lineTo(-wide / 2, 14);
    pen.quadraticCurveTo(-wide / 2, 0, -wide / 2 + 12, -2);
    pen.lineTo(wide / 2 - 12, -2);
    pen.quadraticCurveTo(wide / 2, 0, wide / 2, 14);
    pen.lineTo(wide / 2, tall);
    pen.closePath();
  });
}

type Capsule = readonly [x0: number, y0: number, x1: number, y1: number, wide: number];

/** Each pose is fat lines, inked wide and then filled in, so they run together like a drawn glove. The fingertip is the origin. */
const POSES: Readonly<Record<Pose, readonly Capsule[]>> = {
  point: [[1, 4, 7, 24, 9], [10, 36, 16, 38, 22], [-3, 30, 6, 38, 8], [15, 25, 15, 32, 8.5], [22, 28, 21, 34, 8.5], [27, 33, 25, 38, 8]],
  grip: [[4, 14, 12, 14, 24], [-7, 3, -7, 10, 9], [1, 0, 1, 8, 9], [9, 1, 9, 8, 9], [17, 5, 16, 12, 8.5], [-9, 14, 2, 17, 8.5]],
  flat: [[4, 24, 12, 24, 23], [-9, 0, -4, 18, 8.5], [1, -5, 4, 16, 9], [12, -3, 11, 16, 9], [22, 3, 18, 20, 8.5], [-15, 20, -2, 28, 8.5]],
  walk: [[-8, 4, 0, -20, 9.5], [9, 4, 6, -20, 9.5], [2, -32, 6, -34, 24], [-9, -30, -4, -24, 8], [17, -28, 16, -22, 8]],
};
const CUFFS: Readonly<Record<Pose, readonly [number, number, number]>> = { point: [16, 53, 0.1], grip: [10, 32, 0.1], flat: [9, 42, 0.05], walk: [5, -50, 0] };

export const cuffOf = (pose: Pose): readonly [number, number] => [CUFFS[pose][0], CUFFS[pose][1]];

export function glove(pen: Pen, pose: Pose, colour = '#ffffff'): void {
  const [cx, cy, turn] = CUFFS[pose];
  for (const pass of [0, 1]) {
    for (const [x0, y0, x1, y1, wide] of POSES[pose]) {
      stroke(pen, pass ? colour : INK, pass ? wide : wide + LINE * 2, () => {
        pen.moveTo(x0, y0);
        pen.lineTo(x1, y1 + 0.01);
      });
    }
  }
  // Where one finger stops and the next begins.
  const creases: Readonly<Record<Pose, readonly (readonly [number, number, number, number])[]>> = {
    point: [[18.5, 24, 18.5, 31], [24.5, 29, 24, 35], [2, 35, 6, 33]],
    grip: [[-3, 1, -3, 9], [5, 1, 5, 9], [13, 4, 13, 10], [-3, 20, 3, 21]],
    flat: [[-2, 12, 0, 20], [7.5, 12, 7.5, 19], [15, 13, 14, 19]],
    walk: [[2, -24, 2, -14]],
  };
  for (const [x0, y0, x1, y1] of creases[pose]) stroke(pen, INK, 1.8, () => { pen.moveTo(x0, y0); pen.lineTo(x1, y1); });
  at(pen, cx, cy, turn, 1, () => {
    box(pen, colour, -14, -5, 28, 10, 5);
    oval(pen, RED, 0, 0, 2.2, 2.2, 1.6);
  });
}

/** Bits of paper going outwards, for whenever something has gone right. */
export function confetti(pen: Pen, ago: number, x: number, y: number, count = 26): void {
  if (ago > 1.6) return;
  const colours = [RED, GOLD, TEAL, BLUE, PINK, PAPER];
  for (let i = 0; i < count; i++) {
    const way = i * 2.399;
    const speed = 60 + ((i * 37) % 70);
    const px = x + Math.cos(way) * speed * ago;
    const py = y + Math.sin(way) * speed * ago - 40 * ago + 95 * ago * ago;
    at(pen, px, py, way + ago * 7, 1, () => box(pen, colours[i % colours.length]!, -3, -2, 6, 4, 0.5, 1.4));
  }
}
