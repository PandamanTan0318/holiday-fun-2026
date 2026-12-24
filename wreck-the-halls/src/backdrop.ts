import type { Hall } from './halls';
import { GOLD, GREEN, INK, PAPER, RED, arc, chance, cut, disc, flat, leaf, line, nicks, shape, type Pen } from './ink';

const W = 1200;
const H = 900;
const LOW = 840;

const PAPERS: Record<Hall['paper'], (pen: Pen, tint: string) => void> = {
  stripes: (pen, tint) => {
    for (let x = 0; x < W; x += 100) {
      flat(pen, tint, x, 0, x + 50, 0, x + 50, LOW, x, LOW);
      for (let y = 60; y < 700; y += 120) for (let i = 0; i < 4; i++) disc(pen, '#fbd3bd', x + 75 + Math.cos(i * 1.57) * 9, y + (x % 200 ? 60 : 0) + Math.sin(i * 1.57) * 9, 6, 6, 0);
    }
  },
  boards: (pen, tint) => {
    for (let x = 0; x < W; x += 60) {
      if ((x / 60) % 2) flat(pen, tint, x, 0, x + 60, 0, x + 60, LOW, x, LOW);
      line(pen, '#7fb391', 3, x, 0, x, LOW);
    }
    // Bunting that never gets taken down.
    for (let i = 0; i < 24; i++) {
      const x = 25 + i * 50;
      const y = 116 + Math.sin((i % 8) * 0.45) * 34;
      flat(pen, [RED, PAPER, '#5b93b5'][i % 3]!, x - 17, y, x + 17, y, x, y + 34);
    }
  },
  bars: (pen, tint) => {
    for (let y = 130; y < 700; y += 58) line(pen, tint, 13, 700, y, 1160, y);
    for (const x of [700, 853, 1006, 1160]) line(pen, tint, 18, x, 100, x, LOW);
    flat(pen, tint, 60, 420, 560, 420, 560, 700, 60, 700);
    for (let i = 0; i < 5; i++) line(pen, '#f6d06a', 6, 90, 465 + i * 46, 200 + chance(i) * 320, 465 + i * 46);
  },
  panels: (pen, tint) => {
    for (let x = 20; x < W; x += 197) {
      flat(pen, tint, x, 70, x + 170, 70, x + 170, 560, x, 560);
      flat(pen, '#a4cbe0', x + 14, 84, x + 156, 84, x + 156, 546, x + 14, 546);
    }
  },
  stones: (pen, tint) => {
    for (let row = 0; row < 10; row++) for (let i = -1; i < 9; i++) {
      const x = i * 150 + (row % 2) * 75;
      if (chance(row * 17 + i) > 0.45) flat(pen, tint, x + 8, row * 84 + 8, x + 138, row * 84 + 6, x + 140, row * 84 + 74, x + 6, row * 84 + 76);
      else nicks(pen, tint, x + 20, row * 84 + 24, 3, 6, 18, 50, 0, 6);
    }
  },
  stars: (pen, tint) => {
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      flat(pen, tint, 600, 420, 600 + Math.cos(angle) * 1100, 420 + Math.sin(angle) * 1100, 600 + Math.cos(angle + 0.17) * 1100, 420 + Math.sin(angle + 0.17) * 1100);
    }
    for (let i = 0; i < 22; i++) disc(pen, '#f7e2a0', 30 + ((i * 271) % 1150), 40 + ((i * 163) % 740), 7, 7, 0);
  },
  swags: (pen, tint) => {
    for (let y = 170; y < LOW; y += 90) for (let x = (y / 90) % 2 ? 0 : 60; x < W + 60; x += 120) {
      pen.fillStyle = tint;
      pen.beginPath();
      pen.arc(x, y, 58, 0, Math.PI);
      pen.fill();
      arc(pen, '#f8c47c', 4, x, y, 44, 0.05, 0.45);
    }
  },
  pipes: (pen, tint) => {
    for (let x = 0; x < W; x += 200) {
      shape(pen, tint, (pen) => {
        pen.moveTo(x + 24, LOW);
        pen.lineTo(x + 24, 260);
        pen.arc(x + 100, 260, 76, Math.PI, 0);
        pen.lineTo(x + 176, LOW);
      }, 0);
      nicks(pen, '#8ccfc5', x + 60, 226, 5, 20, 0, 0, 46, 7);
    }
  },
  embers: (pen, tint) => {
    for (let i = 0; i < 9; i++) flat(pen, tint, i * 150 - 40, LOW, i * 150 + 30, 200 + chance(i) * 170, i * 150 + 100, LOW);
    for (let i = 0; i < 40; i++) disc(pen, '#ffc45c', chance(i) * W, chance(i + 60) * 760, 3 + chance(i + 9) * 5, 3 + chance(i + 9) * 5, 0);
    // Spears hold the roof up.
    for (const x of [130, 480, 720, 1070]) {
      line(pen, '#b84a22', 16, x, 30, x, LOW);
      flat(pen, '#b84a22', x - 26, 78, x, 10, x + 26, 78);
    }
  },
};

/** The boughs of holly the song goes on about. */
function garland(pen: Pen): void {
  const swags = 5;
  for (let s = 0; s < swags; s++) {
    for (let i = 0; i <= 13; i++) {
      const t = i / 13;
      const x = (s + t) * (W / swags);
      const y = 14 + Math.sin(t * Math.PI) * 46;
      const turn = chance(s * 40 + i) * 0.9 - 0.45;
      for (const side of [-1, 1]) {
        pen.save();
        pen.translate(x, y);
        pen.rotate(turn + side * 0.9 + (0.5 - t));
        leaf(pen, ['#1f7a55', '#2f9468', '#176046'][i % 3]!, 0, -28, 7, -14, 17, -11, 10, 0, 16, 14, 4, 13, 0, 27, -4, 13, -16, 14, -10, 0, -17, -11, -7, -14);
        pen.restore();
      }
      if (i % 4 === 2) for (const [dx, dy] of [[-6, 2], [5, -3], [1, 8]] as const) disc(pen, RED, x + dx * 1.3, y + dy * 1.3, 8, 8, 3);
    }
  }
  for (let s = 1; s < swags; s++) {
    const x = s * (W / swags);
    cut(pen, RED, x, 14, x - 30, 0, x - 32, 30);
    cut(pen, RED, x, 14, x + 30, 0, x + 32, 30);
    cut(pen, RED, x - 4, 16, x - 18, 62, x - 6, 56, x, 22);
    cut(pen, RED, x + 4, 16, x + 18, 62, x + 6, 56, x, 22);
    disc(pen, GOLD, x, 15, 8);
  }
}

/** The room before anything’s in it. Drawn once, 1200 by 900. */
export function drawBackdrop(pen: Pen, hall: Hall): void {
  pen.fillStyle = hall.wall;
  pen.fillRect(0, 0, W, H);
  PAPERS[hall.paper](pen, hall.wall2);
  // A skirting board and a floor.
  flat(pen, hall.wall2, 0, LOW - 26, W, LOW - 26, W, LOW, 0, LOW);
  line(pen, INK, 5, 0, LOW - 28, W, LOW - 28);
  pen.fillStyle = hall.floor;
  pen.fillRect(0, LOW, W, H - LOW);
  line(pen, INK, 6, 0, LOW, W, LOW);
  nicks(pen, '#ffffff40', 24, LOW + 18, 12, 102, 0, 62, 0, 4);
  nicks(pen, '#00000040', 70, LOW + 38, 12, 102, 0, 62, 0, 4);
  garland(pen);
}
