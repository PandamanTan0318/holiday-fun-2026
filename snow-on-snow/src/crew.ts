import { arc, blob, BLUE, box, BROWN, cut, GOLD, GREEN, INK, line, PALE, PINK, RED, SKY, type Pen } from './ink';
import { drawFlake, makeFlake } from './flake';

/** The helpers, each in a square 100 wide with its feet at 0. `t` is seconds and `busy` how hard they’re at it. */
type Drawn = (pen: Pen, t: number) => void;

const face = (pen: Pen, x: number, y: number, r: number, skin = PINK): void => {
  blob(pen, skin, x, y, r);
  blob(pen, INK, x - r * 0.35, y - r * 0.05, r * 0.13);
  blob(pen, INK, x + r * 0.35, y - r * 0.05, r * 0.13);
};
const beat = (t: number, speed: number): number => Math.sin(t * speed);

export const CREW: Record<string, Drawn> = {
  scissors(pen, t) {
    const open = 0.32 + beat(t, 6) * 0.2;
    pen.save();
    pen.translate(0, -46);
    for (const side of [-1, 1]) {
      pen.save();
      pen.rotate(side * open);
      cut(pen, side > 0 ? PALE : SKY, -5, 4, 5, 4, 3, -42, side * 5, -44);
      arc(pen, RED, 8, side * -5, 24, 13);
      line(pen, RED, 8, 0, 3, side * -3, 11);
      pen.restore();
    }
    blob(pen, INK, 0, 0, 4);
    pen.restore();
  },
  pillow(pen, t) {
    pen.save();
    pen.translate(0, -44 + beat(t, 5) * 5);
    pen.rotate(beat(t, 5) * 0.16);
    pen.fillStyle = PALE;
    pen.beginPath();
    pen.moveTo(-42, -28);
    pen.quadraticCurveTo(0, -18, 42, -28);
    pen.quadraticCurveTo(32, 0, 42, 28);
    pen.quadraticCurveTo(0, 18, -42, 28);
    pen.quadraticCurveTo(-32, 0, -42, -28);
    pen.fill();
    for (const x of [-22, -8, 6, 20]) line(pen, RED, 4, x, -21, x + 3, 21);
    pen.restore();
    for (let i = 0; i < 3; i++) {
      const fall = (t * 0.7 + i / 3) % 1;
      blob(pen, PALE, -28 + i * 27 + beat(t + i, 3) * 5, -22 + fall * 24, 5, 2.4, i + t);
    }
  },
  granny(pen, t) {
    cut(pen, BLUE, -30, 0, 30, 0, 19, -46, -19, -46);
    blob(pen, SKY, 0, -40, 24, 12);
    face(pen, 0, -60, 17);
    blob(pen, PALE, 0, -80, 11);
    pen.fillStyle = PALE;
    pen.beginPath();
    pen.arc(0, -62, 18, Math.PI, 0);
    pen.fill();
    arc(pen, INK, 2.4, -6, -59, 6);
    arc(pen, INK, 2.4, 6, -59, 6);
    drawFlake(pen, makeFlake(12), 0, -22, 17, 0, PALE, 0.13);
    const tug = beat(t, 9) * 4;
    line(pen, GOLD, 4, 26, -34 + tug, 7, -22);
    line(pen, GOLD, 4, -26, -34 - tug, -7, -22);
  },
  cloud(pen, t) {
    const puff = beat(t, 2) * 2;
    for (const [x, y, r] of [[-24, -40, 18], [0, -50, 24 + puff], [25, -40, 18], [0, -35, 20]] as const) blob(pen, PALE, x, y, r);
    box(pen, PALE, -34, -38, 68, 16);
    blob(pen, INK, -9, -44, 3);
    blob(pen, INK, 9, -44, 3);
    arc(pen, INK, 2.6, 0, -40, 6, 0.08, 0.42);
    // It came with a patch.
    cut(pen, RED, 18, -40, 32, -43, 34, -30, 20, -28);
    for (let i = 0; i < 3; i++) blob(pen, SKY, -20 + i * 20, -17 + ((t * 18 + i * 9) % 17), 3);
  },
  penguin(pen, t) {
    const rock = beat(t, 5);
    pen.save();
    pen.rotate(rock * 0.09);
    blob(pen, GOLD, -11, -2, 10, 4);
    blob(pen, GOLD, 11, -2, 10, 4);
    blob(pen, INK, 0, -40, 25, 39);
    blob(pen, PALE, 0, -32, 17, 28);
    blob(pen, PALE, -7, -60, 8);
    blob(pen, PALE, 7, -60, 8);
    blob(pen, INK, -6, -61, 2.8);
    blob(pen, INK, 6, -61, 2.8);
    cut(pen, GOLD, -6, -55, 6, -55, 0, -46);
    line(pen, INK, 9, 20, -44, 33, -30);
    pen.restore();
    cut(pen, RED, 22, -28, 48, -28, 44, -4, 26, -4);
    blob(pen, PALE, 35, -29, 13, 5 + rock);
  },
  jack(pen, t) {
    cut(pen, BLUE, -14, 0, -4, 0, 0, -26, 6, 0, 16, 0, 12, -48, -12, -48);
    cut(pen, SKY, -17, -26, 0, -20, 17, -26, 11, -54, -11, -54);
    face(pen, 0, -64, 14, '#cfe8f2');
    line(pen, RED, 3.4, 3, -62, 14, -60);
    for (let i = -2; i <= 2; i++) cut(pen, PALE, i * 6 - 5, -72, i * 6 + 5, -72, i * 9, -92 + Math.abs(i) * 5);
    const wave = beat(t, 4) * 7;
    line(pen, SKY, 7, 12, -48, 30, -58 + wave);
    line(pen, GOLD, 3.5, 30, -58 + wave, 42, -72 + wave);
    drawFlake(pen, makeFlake(5), 43, -76 + wave, 11, t, PALE, 0.16);
    line(pen, SKY, 7, -12, -48, -25, -32);
  },
  queen(pen, t) {
    cut(pen, SKY, -36, 0, 36, 0, 12, -50, -12, -50);
    cut(pen, PALE, -14, 0, 14, 0, 7, -50, -7, -50);
    cut(pen, INK, -26, -34, -15, -70, 15, -70, 26, -34, 12, -52, -12, -52);
    face(pen, 0, -64, 13, '#dcecf3');
    line(pen, INK, 2.5, -8, -70, -2, -67);
    line(pen, INK, 2.5, 8, -70, 2, -67);
    line(pen, RED, 2.5, -4, -56, 4, -56);
    cut(pen, GOLD, -14, -74, 14, -74, 18, -94, 8, -83, 0, -98 - beat(t, 2) * 2, -8, -83, -18, -94);
    // Her clipboard.
    pen.save();
    pen.translate(24, -34);
    pen.rotate(0.2 + beat(t, 3) * 0.05);
    box(pen, BROWN, -9, -13, 18, 26);
    box(pen, PALE, -6, -9, 12, 19);
    pen.restore();
  },
  yeti(pen, t) {
    const step = beat(t, 3);
    blob(pen, PALE, -13, -8, 13, 9 + step * 2);
    blob(pen, PALE, 13, -8, 13, 9 - step * 2);
    blob(pen, PALE, 0, -42, 32, 36);
    for (let i = 0; i < 9; i++) cut(pen, PALE, -30 + i * 7, -14, -22 + i * 7, -14, -26 + i * 7, -4);
    line(pen, PALE, 15, -26, -50, -39, -30 + step * 5);
    line(pen, PALE, 15, 26, -50, 39, -30 - step * 5);
    blob(pen, SKY, 0, -56, 18, 14);
    blob(pen, INK, -7, -59, 3);
    blob(pen, INK, 7, -59, 3);
    cut(pen, INK, -9, -51, 9, -51, 0, -45);
    cut(pen, PALE, -6, -51, -2, -51, -4, -47);
    // It’s his lanyard. He doesn’t exist, but he has to sign in.
    line(pen, RED, 3, -14, -42, 0, -26, 14, -42);
    box(pen, GOLD, -6, -27, 12, 9);
  },
  glacier(pen, t) {
    const creep = beat(t, 0.8) * 2;
    cut(pen, SKY, -46 + creep, 0, 46 + creep, 0, 38, -46, 22, -38, 12, -78, -6, -60, -20, -70, -34, -40);
    cut(pen, PALE, 12, -78, -6, -60, -20, -70, -26, -56, -10, -44, 0, -50, 14, -44, 20, -46);
    line(pen, BLUE, 2.5, -30, -20, -12, -24, 6, -18);
    line(pen, BLUE, 2.5, 8, -32, 26, -28);
    blob(pen, INK, -10, -34, 3);
    blob(pen, INK, 8, -34, 3);
    line(pen, INK, 3, -4, -27, 3, -27);
    // Reversing.
    if (t % 1 < 0.5) blob(pen, RED, -36 + creep, -8, 6);
  },
  age(pen, t) {
    const nod = beat(t, 2.4) * 3;
    for (const x of [-24, -8, 12, 26]) box(pen, BROWN, x - 6, -20, 12, 20);
    blob(pen, BROWN, 4, -42, 36, 28);
    blob(pen, BROWN, -24, -56 + nod, 19, 20);
    for (let i = 0; i < 8; i++) cut(pen, '#5d3222', -28 + i * 8, -26, -18 + i * 8, -26, -23 + i * 8, -13);
    line(pen, BROWN, 10, -38, -50 + nod, -45, -28 + nod, -38, -14 + nod);
    pen.strokeStyle = PALE;
    pen.lineWidth = 6;
    pen.beginPath();
    pen.moveTo(-32, -42 + nod);
    pen.quadraticCurveTo(-34, -20 + nod, -50, -30 + nod);
    pen.stroke();
    blob(pen, '#5d3222', -12, -54 + nod, 8, 12);
    blob(pen, INK, -30, -61 + nod, 3);
    // The key.
    pen.save();
    pen.translate(30, -70);
    pen.scale(Math.cos(t * 2), 1);
    line(pen, GOLD, 5, 0, 8, 0, 0);
    arc(pen, GOLD, 5, -7, -6, 6);
    arc(pen, GOLD, 5, 7, -6, 6);
    pen.restore();
  },
  comet(pen, t) {
    pen.save();
    pen.translate(-14, -34 + beat(t, 2) * 4);
    pen.rotate(-0.5);
    for (const [y, long, colour] of [[-13, 52, SKY], [0, 74, PALE], [13, 56, SKY]] as const) {
      cut(pen, colour, 0, y - 9, 0, y + 9, long + beat(t * 2 + y, 4) * 5, y);
    }
    blob(pen, PALE, 0, 0, 23);
    blob(pen, SKY, -10, 9, 4);
    blob(pen, SKY, 9, -12, 5);
    pen.rotate(0.5);
    blob(pen, INK, -8, -3, 3);
    blob(pen, INK, 7, -3, 3);
    arc(pen, INK, 2.8, 0, 2, 7, 0.05, 0.45);
    // The hat it keeps leaving behind.
    box(pen, INK, -15, -25, 30, 5);
    box(pen, INK, -9, -40, 18, 16);
    box(pen, RED, -9, -29, 18, 4);
    pen.restore();
  },
  winter(pen, t) {
    box(pen, BROWN, -30, -92, 60, 92);
    box(pen, '#23466f', -23, -85, 46, 85);
    blob(pen, GOLD, 9, -68, 7);
    cut(pen, GREEN, -20, -8, 2, -8, -9, -52);
    cut(pen, PALE, -14, -34, -4, -34, -9, -52);
    pen.fillStyle = PALE;
    pen.fillRect(-23, -10, 46, 10);
    for (let i = 0; i < 9; i++) blob(pen, PALE, -20 + ((i * 17) % 42), -84 + ((t * 26 + i * 31) % 76), 2.6);
    // The door, open.
    cut(pen, RED, 30, -92, 48, -84, 48, 8, 30, 0);
    blob(pen, GOLD, 43, -38, 3.4);
    cut(pen, PALE, -40, 0, 40, 0, 48, 8, -30, 5);
  },
};
