import { random } from './chance';
import type { Kind } from './statements';
import type { Drawing, Stroke } from './strokes';

/** What Constable Nibs draws, if you’d rather not. Nobody’s ever shown Nibs how. */
const [BLACK, RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE, BROWN, PINK, WHITE] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const [FINE, BLUNT, SIDE] = [0, 1, 2];

const whole = (points: number[]): number[] => points.map((value) => Math.max(0, Math.min(1000, Math.round(value))));
const line = (colour: number, width: number, ...points: number[]): Stroke => ({ colour, width, points: whole(points) });
/** Part of an oval, in turns, that doesn’t quite meet itself. */
function oval(colour: number, width: number, x: number, y: number, rx: number, ry: number, from = 0, to = 1.03): Stroke {
  const chance = random(x + y * 3 + rx);
  const steps = Math.max(5, Math.ceil(Math.abs(to - from) * 26));
  const points: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const turn = (from + ((to - from) * i) / steps) * Math.PI * 2;
    const out = 1 + (chance() - 0.5) * 0.05;
    points.push(x + Math.cos(turn) * rx * out, y + Math.sin(turn) * ry * out);
  }
  return line(colour, width, ...points);
}
/** Backwards and forwards between two sides, from the top down. Each side is x at the top, then x at the bottom. */
function scribble(colour: number, width: number, top: number, bottom: number, left: readonly [number, number], right: readonly [number, number], gap: number): Stroke {
  const points: number[] = [];
  const rows = Math.max(2, Math.round((bottom - top) / gap));
  for (let i = 0; i <= rows; i++) {
    const part = i / rows;
    const y = top + (bottom - top) * part;
    const ends = [left[0] + (left[1] - left[0]) * part, right[0] + (right[1] - right[0]) * part];
    points.push(ends[i % 2]!, y);
  }
  return line(colour, width, ...points);
}
/** The same, inside an oval. */
function fill(colour: number, width: number, x: number, y: number, rx: number, ry: number, gap: number): Stroke {
  const points: number[] = [];
  const rows = Math.max(2, Math.round((ry * 2) / gap));
  for (let i = 0; i <= rows; i++) {
    const down = -1 + (2 * (i + 0.5)) / (rows + 1);
    points.push(x + (i % 2 ? 1 : -1) * rx * Math.sqrt(1 - down * down), y + ry * down);
  }
  return line(colour, width, ...points);
}

export const NIBS: Readonly<Record<Kind, Drawing>> = {
  face: [
    fill(PINK, SIDE, 500, 540, 165, 170, 70),
    scribble(RED, SIDE, 90, 345, [480, 330], [510, 690], 56),
    line(BLACK, FINE, 290, 385, 330, 300, 400, 170, 490, 60, 560, 130, 640, 240, 715, 385),
    fill(WHITE, SIDE, 500, 375, 225, 34, 26),
    oval(BLACK, FINE, 500, 380, 245, 46),
    oval(BLACK, FINE, 490, 58, 46, 44),
    oval(BLACK, FINE, 500, 560, 222, 222, -0.05, 0.55),
    line(BLACK, FINE, 285, 560, 250, 640, 300, 680, 270, 760, 340, 780, 340, 870, 420, 850, 460, 940, 520, 870, 590, 930, 620, 850, 690, 850, 680, 760, 745, 730, 710, 660, 755, 610, 722, 545),
    line(BLACK, FINE, 365, 655, 425, 700, 500, 672, 575, 700, 640, 652),
    oval(BLACK, FINE, 500, 755, 62, 26, 0, 0.5),
    fill(RED, BLUNT, 500, 600, 34, 30, 20),
    oval(BLACK, BLUNT, 415, 520, 9, 14),
    oval(BLACK, BLUNT, 590, 515, 9, 14),
    line(BLACK, FINE, 370, 465, 410, 445, 455, 462),
    line(BLACK, FINE, 550, 460, 595, 440, 635, 465),
  ],
  hand: [
    fill(GREEN, SIDE, 510, 370, 175, 235, 62),
    line(GREEN, SIDE, 330, 560, 235, 480, 190, 400),
    oval(BLACK, FINE, 510, 370, 235, 300, 0.32, 1.12),
    line(BLACK, FINE, 345, 600, 230, 545, 150, 440, 145, 370, 200, 335, 255, 390, 300, 440),
    line(BLACK, FINE, 640, 625, 700, 500),
    fill(WHITE, SIDE, 490, 730, 190, 60, 50),
    oval(BLACK, FINE, 490, 730, 240, 92),
    line(BLACK, FINE, 380, 710, 395, 740, 415, 712, 430, 745),
    line(BLACK, FINE, 540, 720, 555, 750, 575, 718, 595, 748),
    line(YELLOW, BLUNT, 510, 270, 510, 420),
    line(YELLOW, BLUNT, 440, 345, 580, 345),
  ],
  coat: [
    scribble(RED, SIDE, 120, 860, [380, 230], [620, 770], 62),
    line(BLACK, FINE, 350, 70, 300, 300, 230, 560, 165, 900, 500, 925, 835, 900, 765, 560, 700, 300, 650, 70),
    line(WHITE, SIDE, 215, 880, 500, 900, 790, 880),
    line(BLACK, FINE, 180, 835, 260, 850, 380, 840, 500, 858, 640, 842, 740, 852, 822, 835),
    line(BLACK, SIDE, 285, 530, 500, 545, 715, 530),
    line(YELLOW, BLUNT, 440, 480, 560, 480, 560, 600, 440, 600, 440, 480),
    line(BLACK, FINE, 500, 90, 495, 300, 500, 470),
    oval(BLACK, BLUNT, 540, 220, 10, 10),
    oval(BLACK, BLUNT, 540, 350, 10, 10),
    oval(YELLOW, FINE, 500, 740, 36, 36),
  ],
  boot: [
    scribble(BLACK, SIDE, 260, 700, [340, 330], [540, 560], 60),
    line(BLACK, SIDE, 350, 740, 520, 740, 700, 760, 780, 770),
    line(BLACK, BLUNT, 295, 250, 285, 820, 840, 825, 850, 745, 760, 690, 610, 660, 595, 250),
    line(BROWN, BLUNT, 270, 860, 480, 868, 850, 862),
    fill(WHITE, SIDE, 445, 190, 150, 44, 40),
    oval(BLACK, FINE, 445, 190, 205, 74),
    line(YELLOW, BLUNT, 300, 600, 600, 600),
    line(YELLOW, BLUNT, 400, 555, 490, 555, 490, 645, 400, 645, 400, 555),
  ],
  beast: [
    fill(BROWN, SIDE, 420, 540, 220, 90, 60),
    line(BROWN, SIDE, 610, 480, 700, 370, 760, 340),
    line(BLACK, FINE, 190, 540, 230, 450, 400, 430, 580, 440, 650, 330, 720, 270, 850, 330, 870, 385, 800, 410, 720, 420, 690, 560, 600, 630, 400, 645, 230, 620, 190, 545),
    line(BROWN, BLUNT, 260, 620, 215, 760, 250, 900),
    line(BROWN, BLUNT, 340, 640, 350, 770, 300, 900),
    line(BROWN, BLUNT, 540, 640, 590, 760, 560, 900),
    line(BROWN, BLUNT, 620, 610, 720, 720, 700, 860),
    line(BLACK, FINE, 690, 285, 660, 180, 580, 110),
    line(BLACK, FINE, 668, 200, 590, 200),
    line(BLACK, FINE, 660, 180, 680, 90),
    line(BLACK, FINE, 745, 275, 770, 170, 860, 100),
    line(BLACK, FINE, 765, 190, 850, 200),
    line(BLACK, FINE, 770, 170, 750, 70),
    oval(BLACK, BLUNT, 760, 335, 5, 8),
    fill(RED, BLUNT, 872, 362, 26, 24, 16),
    line(BLACK, FINE, 190, 520, 130, 470, 150, 540),
  ],
  ride: [
    fill(BROWN, SIDE, 330, 260, 130, 140, 60),
    oval(BLACK, FINE, 330, 260, 185, 195, 0.35, 1.12),
    line(BLACK, FINE, 270, 95, 330, 130, 390, 85),
    scribble(RED, SIDE, 440, 660, [130, 220], [790, 720], 58),
    line(BLACK, BLUNT, 70, 240, 90, 450, 190, 700, 720, 705, 830, 600, 850, 440, 780, 400, 640, 470, 380, 460, 90, 430),
    line(YELLOW, BLUNT, 90, 840, 400, 850, 780, 845, 930, 770, 950, 660, 880, 620, 845, 680),
    line(YELLOW, BLUNT, 280, 710, 270, 840),
    line(YELLOW, BLUNT, 650, 710, 665, 840),
    line(YELLOW, FINE, 200, 560, 300, 590, 420, 555, 540, 592, 660, 555, 760, 580),
  ],
  wish: [
    fill(BLUE, SIDE, 500, 580, 230, 180, 74),
    oval(BLACK, FINE, 500, 560, 320, 300, -0.18, 0.68),
    oval(BLACK, FINE, 500, 285, 190, 34),
    fill(ORANGE, BLUNT, 500, 560, 120, 66, 22),
    line(ORANGE, BLUNT, 600, 560, 700, 490, 690, 630, 605, 565),
    oval(BLACK, FINE, 500, 560, 130, 76),
    oval(BLACK, BLUNT, 430, 545, 6, 8),
    line(BLACK, FINE, 385, 590, 410, 600, 440, 590),
    oval(BLUE, FINE, 350, 470, 18, 18),
    oval(BLUE, FINE, 325, 400, 12, 12),
    line(GREEN, BLUNT, 640, 800, 660, 720, 630, 660),
    line(PURPLE, BLUNT, 330, 810, 400, 825),
  ],
};

/** Sergeant Holt’s, from when she was seven. */
export const OLD_ONE: Drawing = [
  fill(PINK, BLUNT, 500, 250, 92, 88, 30),
  oval(BLACK, FINE, 500, 250, 115, 110),
  scribble(RED, BLUNT, 60, 165, [490, 400], [510, 600], 24),
  line(BLACK, FINE, 385, 170, 500, 40, 615, 170, 385, 170),
  oval(BLACK, FINE, 460, 240, 6, 8),
  oval(BLACK, FINE, 545, 240, 6, 8),
  oval(BLACK, FINE, 500, 280, 50, 34, 0.02, 0.48),
  scribble(RED, SIDE, 400, 690, [420, 340], [580, 660], 56),
  line(BLACK, FINE, 400, 365, 300, 730, 700, 730, 600, 365, 400, 365),
  line(RED, BLUNT, 390, 450, 210, 380, 150, 280),
  line(RED, BLUNT, 610, 450, 790, 380, 850, 280),
  oval(BLACK, BLUNT, 370, 830, 82, 82),
  oval(BLACK, BLUNT, 630, 830, 82, 82),
  line(BLACK, FINE, 290, 830, 450, 830),
  line(BLACK, FINE, 370, 750, 370, 910),
  line(BLACK, FINE, 550, 830, 710, 830),
  line(BLACK, FINE, 630, 750, 630, 910),
];

/** The end of the title, one letter after another, on a sheet of its own 2400 wide and 1000 high. */
export const LETTERS: readonly (readonly number[])[] = [
  [70, 120, 60, 420, 75, 450], [50, 130, 200, 160, 250, 290, 180, 420, 60, 450],
  [340, 450, 350, 130, 480, 140, 520, 220, 450, 300, 350, 310], [430, 300, 545, 455],
  [610, 450, 690, 220, 740, 110, 800, 260, 870, 450], [650, 330, 830, 320],
  [930, 120, 1000, 440, 1080, 220, 1160, 445, 1240, 110],
  [150, 590, 140, 920], [340, 580, 350, 930], [145, 760, 345, 745],
  [500, 590, 500, 920], [430, 590, 570, 580], [425, 925, 580, 915],
  [680, 930, 700, 590, 830, 800, 960, 580, 985, 925],
  [1130, 580, 1120, 810], [1118, 905, 1124, 915],
];
