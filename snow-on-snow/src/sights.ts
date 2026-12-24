import { arc, blob, BLUE, box, BROWN, chance, cut, GOLD, GREEN, INK, line, PALE, PINK, RED, SKY, type Pen } from './ink';

/**
 * Pictures of the landmarks. Standing ones are 1 high with their feet at 0, drawn upwards into negative y.
 * Ones up in the air have their lowest point at 0, and `size` is how big a 1 is, as a share of how high up they are.
 */
export interface Sight {
  /** How far from the middle, as a share of its height. */
  readonly x: number;
  readonly size?: number;
  readonly draw: (pen: Pen, t: number) => void;
  /** What still shines when it’s under the snow. */
  readonly lit?: (pen: Pen, t: number) => void;
}

const LIT = '#ffd15c';
const crowd = (pen: Pen, colour: string, list: readonly (readonly [number, number, number])[]): void => list.forEach(([x, y, r]) => blob(pen, colour, x, y, r));

export const SIGHTS: Record<string, Sight> = {
  mat: {
    x: -1.6,
    draw(pen) {
      box(pen, BROWN, -5, -1, 10, 1);
      for (let i = 0; i < 40; i++) line(pen, '#5a2f1f', 0.08, -4.9 + i * 0.25, -1, -5 + i * 0.25, -1.25);
      box(pen, RED, -5, -0.55, 10, 0.2);
    },
  },
  daisy: {
    x: 0.62,
    draw(pen, t) {
      const lean = Math.sin(t * 1.3) * 0.03;
      line(pen, GREEN, 0.05, 0, 0, 0.02 + lean, -0.45, lean, -0.8);
      cut(pen, GREEN, 0, -0.1, -0.3, -0.32, -0.12, -0.05);
      cut(pen, GREEN, 0, -0.1, 0.3, -0.36, 0.1, -0.04);
      for (let i = 0; i < 12; i++) blob(pen, PALE, lean + Math.cos((i / 6) * Math.PI) * 0.14, -0.82 + Math.sin((i / 6) * Math.PI) * 0.14, 0.09, 0.035, (i / 6) * Math.PI);
      blob(pen, GOLD, lean, -0.82, 0.075);
    },
  },
  hedgehog: {
    x: -0.75,
    draw(pen, t) {
      const breath = 1 + Math.sin(t * 1.6) * 0.02;
      pen.save();
      pen.scale(1, breath);
      pen.fillStyle = BROWN;
      pen.beginPath();
      for (let i = 0; i <= 30; i++) {
        const angle = Math.PI + (i / 30) * Math.PI;
        const far = i % 2 ? 1 : 0.84;
        pen.lineTo(Math.cos(angle) * 0.8 * far, Math.sin(angle) * far);
      }
      pen.fill();
      pen.restore();
      cut(pen, PINK, 0.42, 0, 1.02, -0.08, 0.6, -0.4);
      blob(pen, INK, 1.02, -0.09, 0.06);
      arc(pen, INK, 0.035, 0.68, -0.2, 0.05, 0, 0.5);
    },
  },
  welly: {
    x: 0.7,
    draw(pen) {
      for (const [dx, colour] of [[0.32, '#1f4f41'], [-0.1, GREEN]] as const) {
        pen.save();
        pen.translate(dx, 0);
        cut(pen, colour, -0.2, -1, 0.16, -1, 0.16, -0.36, 0.44, -0.24, 0.48, -0.05, -0.2, -0.05);
        box(pen, INK, -0.2, -0.06, 0.68, 0.06);
        box(pen, PALE, -0.2, -0.94, 0.36, 0.05);
        box(pen, GOLD, -0.2, -0.76, 0.07, 0.1);
        pen.restore();
      }
    },
  },
  gnome: {
    x: -0.72,
    draw(pen, t) {
      cut(pen, BLUE, -0.2, -0.08, 0.2, -0.08, 0.15, -0.48, -0.15, -0.48);
      blob(pen, INK, -0.12, -0.04, 0.12, 0.05);
      blob(pen, INK, 0.14, -0.04, 0.12, 0.05);
      box(pen, INK, -0.18, -0.27, 0.36, 0.05);
      blob(pen, PINK, 0, -0.56, 0.13);
      cut(pen, PALE, -0.14, -0.55, 0.14, -0.55, 0, -0.26);
      cut(pen, RED, -0.17, -0.61, 0.17, -0.61, 0.03, -1);
      blob(pen, PINK, 0, -0.55, 0.045);
      line(pen, BROWN, 0.03, 0.16, -0.38, 0.62, -0.78);
      line(pen, INK, 0.01, 0.62, -0.78, 0.62, -0.3 + Math.sin(t) * 0.03);
      blob(pen, GOLD, 0.62, -0.25 + Math.sin(t) * 0.03, 0.04, 0.07);
    },
  },
  bench: {
    x: 0.95,
    draw(pen) {
      for (const x of [-0.75, 0.75]) {
        line(pen, INK, 0.07, x, 0, x, -0.5, x * 1.05, -1);
        line(pen, INK, 0.07, x * 0.8, 0, x * 0.8, -0.45);
      }
      for (const y of [-0.98, -0.8, -0.62]) box(pen, BROWN, -0.98, y, 1.96, 0.11);
      box(pen, '#94583d', -1.02, -0.47, 2.04, 0.1);
      box(pen, GOLD, -0.12, -0.77, 0.24, 0.07);
    },
  },
  postbox: {
    x: -0.62,
    draw(pen) {
      box(pen, INK, -0.19, -0.1, 0.38, 0.1);
      box(pen, RED, -0.17, -0.84, 0.34, 0.74);
      pen.fillStyle = RED;
      pen.beginPath();
      pen.ellipse(0, -0.86, 0.21, 0.13, 0, Math.PI, 0);
      pen.fill();
      box(pen, '#a92c1c', -0.21, -0.88, 0.42, 0.05);
      box(pen, INK, -0.11, -0.76, 0.22, 0.045);
      box(pen, PALE, -0.08, -0.66, 0.16, 0.14);
      box(pen, '#a92c1c', 0.1, -0.84, 0.07, 0.74);
    },
  },
  snowman: {
    x: 0.7,
    draw(pen) {
      blob(pen, PALE, 0, -0.24, 0.29, 0.26);
      blob(pen, PALE, 0, -0.57, 0.2);
      box(pen, RED, -0.17, -0.55, 0.34, 0.07);
      cut(pen, RED, 0.06, -0.52, 0.16, -0.52, 0.2, -0.28, 0.1, -0.28);
      blob(pen, INK, -0.07, -0.65, 0.025);
      blob(pen, INK, 0.07, -0.65, 0.025);
      cut(pen, '#ef7d23', 0, -0.62, 0, -0.57, 0.24, -0.58);
      box(pen, INK, -0.2, -0.77, 0.4, 0.05);
      box(pen, INK, -0.13, -1, 0.26, 0.24);
      for (const y of [-0.38, -0.27, -0.16]) blob(pen, INK, 0, y, 0.022);
      line(pen, BROWN, 0.03, -0.18, -0.44, -0.46, -0.6, -0.52, -0.72);
      line(pen, BROWN, 0.03, 0.18, -0.44, 0.44, -0.4);
    },
  },
  bus: {
    x: -1.02,
    draw(pen) {
      box(pen, RED, -1.05, -1, 2.1, 0.9);
      box(pen, PALE, -1.05, -0.56, 2.1, 0.05);
      box(pen, INK, -1, -0.92, 2, 0.27);
      box(pen, INK, -1, -0.48, 1.62, 0.22);
      box(pen, INK, 0.72, -0.48, 0.24, 0.38);
      box(pen, PALE, 0.62, -0.62, 0.38, 0.1);
      blob(pen, INK, -0.62, -0.1, 0.13);
      blob(pen, INK, 0.5, -0.1, 0.13);
      blob(pen, SKY, -0.62, -0.1, 0.05);
      blob(pen, SKY, 0.5, -0.1, 0.05);
      pen.fillStyle = INK;
      pen.font = '0.1px Rowdies';
      pen.fillText('9', 0.78, -0.535);
    },
    lit(pen) {
      for (let i = 0; i < 6; i++) {
        box(pen, LIT, -0.96 + i * 0.33, -0.89, 0.27, 0.21);
        if (i < 5) box(pen, LIT, -0.96 + i * 0.33, -0.45, 0.27, 0.17);
      }
    },
  },
  cottage: {
    x: 0.85,
    draw(pen) {
      box(pen, INK, 0.4, -1, 0.2, 0.45);
      box(pen, RED, 0.37, -1, 0.26, 0.07);
      box(pen, PINK, -0.8, -0.5, 1.6, 0.5);
      for (let i = 0; i < 26; i++) box(pen, '#e09a80', -0.78 + chance(i) * 1.46, -0.48 + chance(i + 40) * 0.42, 0.09, 0.03);
      cut(pen, INK, -0.95, -0.46, 0.95, -0.46, 0.62, -0.88, -0.62, -0.88);
      cut(pen, PALE, -0.66, -0.83, 0.66, -0.83, 0.62, -0.9, -0.62, -0.9);
      box(pen, GREEN, -0.11, -0.36, 0.22, 0.36);
      blob(pen, RED, 0, -0.25, 0.055);
      for (const x of [-0.6, 0.32]) box(pen, INK, x, -0.38, 0.28, 0.23);
    },
    lit(pen) {
      for (const x of [-0.6, 0.32]) {
        box(pen, LIT, x + 0.02, -0.36, 0.11, 0.19);
        box(pen, LIT, x + 0.15, -0.36, 0.11, 0.19);
      }
    },
  },
  oak: {
    x: -0.72,
    draw(pen) {
      cut(pen, INK, -0.08, 0, 0.09, 0, 0.05, -0.45, -0.05, -0.45);
      const limb = (x: number, y: number, long: number, turn: number, deep: number): void => {
        const nx = x + Math.sin(turn) * long;
        const ny = y - Math.cos(turn) * long;
        line(pen, INK, 0.012 * deep, x, y, nx, ny);
        if (deep > 1) for (const side of [-1, 0.25, 1.1]) limb(nx, ny, long * 0.68, turn + side * 0.52, deep - 1);
      };
      limb(0, -0.4, 0.2, -0.35, 5);
      limb(0, -0.4, 0.21, 0.4, 5);
      blob(pen, BROWN, 0.2, -0.62, 0.035, 0.05);
      blob(pen, GOLD, 0.187, -0.64, 0.012);
      blob(pen, GOLD, 0.213, -0.64, 0.012);
    },
  },
  church: {
    x: 0.62,
    draw(pen) {
      box(pen, SKY, -0.62, -0.26, 0.56, 0.26);
      cut(pen, INK, -0.66, -0.25, -0.02, -0.25, -0.1, -0.4, -0.58, -0.4);
      box(pen, '#a8cbd9', -0.12, -0.52, 0.26, 0.52);
      cut(pen, INK, -0.15, -0.51, 0.17, -0.51, 0.01, -0.95);
      line(pen, GOLD, 0.012, 0.01, -0.94, 0.01, -1);
      cut(pen, GOLD, -0.03, -0.99, 0.03, -1.01, 0.04, -0.97);
      blob(pen, PALE, 0.01, -0.4, 0.06);
      line(pen, INK, 0.012, 0.01, -0.4, 0.01, -0.44);
      line(pen, INK, 0.012, 0.01, -0.4, 0.035, -0.39);
      cut(pen, INK, -0.05, 0, 0.07, 0, 0.07, -0.13, 0.01, -0.19, -0.05, -0.13);
      for (let i = 0; i < 4; i++) box(pen, INK, -0.57 + i * 0.12, -0.19, 0.06, 0.13);
    },
    lit(pen) {
      for (let i = 0; i < 4; i++) box(pen, LIT, -0.565 + i * 0.12, -0.185, 0.05, 0.12);
      box(pen, LIT, -0.03, -0.3, 0.08, 0.05);
    },
  },
  wheel: {
    x: -0.62,
    draw(pen, t) {
      line(pen, INK, 0.03, -0.24, 0, 0, -0.52, 0.24, 0);
      arc(pen, RED, 0.022, 0, -0.52, 0.46);
      arc(pen, INK, 0.008, 0, -0.52, 0.4);
      for (let i = 0; i < 16; i++) {
        const angle = (i / 8) * Math.PI + t * 0.12;
        const x = Math.cos(angle) * 0.45;
        const y = -0.52 + Math.sin(angle) * 0.45;
        line(pen, INK, 0.006, 0, -0.52, x, y);
        blob(pen, i % 2 ? GOLD : PALE, x, y + 0.02, 0.03);
      }
      blob(pen, RED, 0, -0.52, 0.05);
    },
    lit(pen, t) {
      for (let i = 0; i < 16; i++) blob(pen, LIT, Math.cos((i / 8) * Math.PI + t * 0.12) * 0.45, -0.5 + Math.sin((i / 8) * Math.PI + t * 0.12) * 0.45, 0.016);
    },
  },
  eiffel: {
    x: 0.55,
    draw(pen) {
      pen.fillStyle = BROWN;
      pen.beginPath();
      pen.moveTo(-0.2, 0);
      pen.quadraticCurveTo(-0.05, -0.32, -0.013, -0.96);
      pen.lineTo(0, -1);
      pen.lineTo(0.013, -0.96);
      pen.quadraticCurveTo(0.05, -0.32, 0.2, 0);
      pen.lineTo(0.12, 0);
      pen.quadraticCurveTo(0, -0.24, -0.12, 0);
      pen.fill();
      box(pen, INK, -0.125, -0.19, 0.25, 0.022);
      box(pen, INK, -0.075, -0.36, 0.15, 0.018);
      box(pen, INK, -0.022, -0.9, 0.044, 0.018);
      for (let i = 0; i < 9; i++) line(pen, PINK, 0.004, -0.04 + i * 0.002, -0.4 - i * 0.055, 0.04 - i * 0.004, -0.44 - i * 0.055);
    },
    lit(pen, t) {
      for (let i = 0; i < 14; i++) if (chance(i + Math.floor(t * 3)) > 0.4) blob(pen, LIT, (chance(i) - 0.5) * 0.09 * (1.4 - i / 12), -0.2 - i * 0.055, 0.008);
    },
  },
  tallest: {
    x: -0.45,
    draw(pen) {
      const steps = [[0.13, 0.3], [0.1, 0.48], [0.07, 0.64], [0.045, 0.78], [0.02, 0.9], [0.007, 1]] as const;
      let from = 0;
      for (const [half, to] of steps) {
        box(pen, BLUE, -half, -to, half, to - from);
        box(pen, SKY, 0, -to, half, to - from);
        from = to;
      }
    },
    lit(pen) {
      for (let i = 0; i < 36; i++) box(pen, LIT, (chance(i) - 0.5) * 0.12 * (1 - i / 50), -0.03 - i * 0.021, 0.012, 0.009);
    },
  },
  nevis: {
    x: 0.7,
    draw(pen) {
      cut(pen, GREEN, -1.1, 0, -0.62, -0.42, -0.4, -0.5, -0.16, -0.92, 0.04, -1, 0.3, -0.78, 0.55, -0.4, 1.15, 0);
      cut(pen, PALE, -0.24, -0.79, -0.16, -0.92, 0.04, -1, 0.3, -0.78, 0.17, -0.7, 0.08, -0.8, -0.05, -0.68);
      cut(pen, '#1f5042', 0.04, -0.6, 0.55, -0.4, 1.15, 0, 0.3, 0);
      line(pen, PALE, 0.012, -0.7, -0.2, -0.4, -0.32, -0.3, -0.16);
    },
  },
  everest: {
    x: -0.55,
    draw(pen) {
      cut(pen, BLUE, -1.2, 0, -0.75, -0.46, -0.55, -0.4, -0.2, -0.8, 0, -1, 0.2, -0.74, 0.44, -0.6, 0.62, -0.68, 1.2, 0);
      cut(pen, INK, 0, -1, 0.2, -0.74, 0.44, -0.6, 0.62, -0.68, 1.2, 0, 0.3, 0, 0.1, -0.5);
      cut(pen, PALE, 0, -1, -0.2, -0.8, -0.36, -0.62, -0.18, -0.66, -0.08, -0.52, 0.03, -0.72, 0.14, -0.6, 0.2, -0.74);
      cut(pen, PALE, 0.62, -0.68, 0.5, -0.63, 0.6, -0.54, 0.76, -0.5);
    },
  },
  plane: {
    x: 0.5, size: 0.2,
    draw(pen) {
      cut(pen, PALE, -1.6, -0.62, -0.4, -0.52, -0.4, -0.4, -1.6, -0.54);
      blob(pen, PALE, 0.5, -0.42, 1, 0.2);
      cut(pen, RED, -0.45, -0.45, -0.2, -0.55, -0.45, -1, -0.68, -1);
      cut(pen, RED, 0.3, -0.38, 0.75, -0.38, 0.2, 0, 0, 0);
      for (let i = 0; i < 7; i++) blob(pen, INK, 0.05 + i * 0.15, -0.46, 0.04);
      cut(pen, INK, 1.2, -0.55, 1.36, -0.5, 1.4, -0.44, 1.18, -0.46);
    },
  },
  balloon: {
    x: -0.4, size: 0.26,
    draw(pen, t) {
      const sway = Math.sin(t) * 0.05;
      line(pen, INK, 0.018, sway, 0, -sway, -0.25, 0, -0.45);
      blob(pen, RED, 0, -0.72, 0.24, 0.28);
      cut(pen, RED, -0.05, -0.4, 0.05, -0.4, 0, -0.47);
      blob(pen, PINK, -0.09, -0.82, 0.045, 0.08, 0.4);
    },
  },
  lights: {
    x: 0.1, size: 0.4,
    draw(pen, t) {
      for (const [y, colour] of [[0, '#4fc79a'], [0.24, '#8fe0b5'], [0.42, PINK]] as const) {
        pen.globalAlpha *= 0.75;
        pen.fillStyle = colour;
        pen.beginPath();
        for (let i = 0; i <= 30; i++) pen.lineTo(-2.6 + i * 0.18, -y - 0.1 + Math.sin(i * 0.6 + t * 0.7 + y * 4) * 0.1);
        for (let i = 30; i >= 0; i--) pen.lineTo(-2.6 + i * 0.18, -y - 0.42 - chance(i + y) * 0.22 + Math.sin(i * 0.6 + t * 0.7 + y * 4) * 0.1);
        pen.fill();
      }
      pen.globalAlpha = 1;
    },
  },
  station: {
    x: -0.5, size: 0.24,
    draw(pen) {
      line(pen, PALE, 0.09, -1.2, -0.5, 1.2, -0.5);
      for (const x of [-1.1, -0.75, 0.75, 1.1]) {
        box(pen, BLUE, x - 0.13, -1, 0.26, 0.43);
        box(pen, BLUE, x - 0.13, -0.43, 0.26, 0.43);
        line(pen, SKY, 0.02, x, -0.98, x, -0.02);
      }
      box(pen, PALE, -0.45, -0.66, 0.9, 0.32);
      box(pen, RED, -0.1, -0.78, 0.24, 0.56);
      blob(pen, GOLD, 0.32, -0.5, 0.07);
    },
  },
  telly: {
    x: 0.45, size: 0.18,
    draw(pen, t) {
      box(pen, BLUE, -1.1, -0.6, 0.75, 0.34);
      box(pen, BLUE, 0.35, -0.6, 0.75, 0.34);
      box(pen, GOLD, -0.3, -0.8, 0.6, 0.7);
      box(pen, INK, -0.22, -0.7, 0.44, 0.36);
      box(pen, Math.sin(t * 9) > 0 ? SKY : PALE, -0.19, -0.67, 0.38, 0.3);
      line(pen, PALE, 0.05, 0, -0.8, -0.18, -1);
      line(pen, PALE, 0.05, 0, -0.8, 0.18, -1);
    },
  },
  moon: {
    x: -0.45, size: 0.34,
    draw(pen, t) {
      blob(pen, '#f6ecc9', 0, -0.5, 0.5);
      crowd(pen, '#ddcfa0', [[-0.25, -0.75, 0.09], [0.28, -0.3, 0.11], [0.1, -0.86, 0.06], [-0.32, -0.32, 0.06]]);
      const blink = t % 5 < 0.15 ? 0.008 : 0.035;
      blob(pen, INK, -0.13, -0.56, 0.035, blink);
      blob(pen, INK, 0.13, -0.56, 0.035, blink);
      arc(pen, INK, 0.03, 0, -0.46, 0.12, 0.08, 0.42);
    },
  },
  venus: {
    x: 0.5, size: 0.24,
    draw(pen) {
      blob(pen, '#f0a24b', 0, -0.5, 0.5);
      for (const [y, half] of [[-0.75, 0.38], [-0.56, 0.46], [-0.33, 0.42]] as const) line(pen, '#f8cd8d', 0.07, -half, y, half * 0.6, y + 0.05);
    },
  },
  sun: {
    x: -0.4, size: 0.44,
    draw(pen, t) {
      for (let i = 0; i < 16; i++) {
        const angle = (i / 8) * Math.PI + t * 0.05;
        const far = i % 2 ? 0.44 : 0.5;
        cut(pen, i % 2 ? RED : GOLD, Math.cos(angle - 0.14) * 0.3, -0.5 + Math.sin(angle - 0.14) * 0.3, Math.cos(angle) * far, -0.5 + Math.sin(angle) * far, Math.cos(angle + 0.14) * 0.3, -0.5 + Math.sin(angle + 0.14) * 0.3);
      }
      blob(pen, GOLD, 0, -0.5, 0.33);
      blob(pen, INK, -0.11, -0.55, 0.03);
      blob(pen, INK, 0.11, -0.55, 0.03);
      blob(pen, INK, 0, -0.42, 0.04, 0.05);
    },
  },
  neptune: {
    x: 0.45, size: 0.26,
    draw(pen) {
      blob(pen, '#3f7fd0', 0, -0.5, 0.42);
      line(pen, '#86b9ee', 0.05, -0.3, -0.66, 0.2, -0.62);
      line(pen, '#86b9ee', 0.04, -0.1, -0.36, 0.33, -0.4);
      pen.strokeStyle = PALE;
      pen.lineWidth = 0.02;
      pen.beginPath();
      pen.ellipse(0, -0.5, 0.62, 0.12, -0.3, -0.2, Math.PI + 0.2);
      pen.stroke();
    },
  },
  comets: {
    x: -0.35, size: 0.34,
    draw(pen, t) {
      [[-0.6, -0.7], [0.5, -0.85], [0.1, -0.4], [-0.9, -0.2], [0.9, -0.25]].forEach(([x, y], i) => {
        const bob = Math.sin(t * 1.4 + i) * 0.03;
        cut(pen, i % 2 ? SKY : PALE, x!, y! - 0.08 + bob, x!, y! + 0.08 + bob, x! + 0.5, y! - 0.18 + bob);
        blob(pen, PALE, x!, y! + bob, 0.1);
        blob(pen, INK, x! - 0.03, y! + bob, 0.015);
        blob(pen, INK, x! + 0.03, y! + bob, 0.015);
      });
    },
  },
  star: {
    x: 0.35, size: 0.4,
    draw(pen, t) {
      const glow = 0.4 + Math.sin(t * 2) * 0.03;
      line(pen, GREEN, 0.03, 0, -0.95, 0.12, -1.25, -0.05, -1.6, 0.1, -2.4);
      blob(pen, '#f0b63a55', 0, -0.5, 0.5);
      pen.fillStyle = GOLD;
      pen.beginPath();
      for (let i = 0; i < 10; i++) {
        const far = i % 2 ? glow * 0.42 : glow;
        pen.lineTo(Math.sin((i / 5) * Math.PI) * far, -0.5 - Math.cos((i / 5) * Math.PI) * far);
      }
      pen.fill();
      blob(pen, '#fff4cf', 0, -0.5, 0.1);
      box(pen, GREEN, -0.08, -1, 0.16, 0.13);
    },
  },
};
