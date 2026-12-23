import { ellipse, shape, speck, TAU, trace, type Pen } from './draw';
import type { Mood } from './moods';

export interface View {
  readonly width: number;
  readonly height: number;
  /** Where the walls begin, below the roofs. */
  readonly eaves: number;
  /** Pixels that the street has scrolled. */
  readonly scroll: number;
  /** Seconds, held still for people who prefer less motion. */
  readonly time: number;
  /** How far through the song the sleigh is, from 0 to 1. */
  readonly progress: number;
}

/** Sky, far hills and the landmark that stands behind the rooftops. */
export function drawBackdrop(pen: Pen, mood: Mood, view: View): void {
  const { width, height, eaves, time } = view;
  const sky = pen.createLinearGradient(0, 0, 0, eaves + 60);
  sky.addColorStop(0, mood.sky[0]);
  sky.addColorStop(0.6, mood.sky[1]);
  sky.addColorStop(1, mood.sky[2]);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, width, height);

  pen.fillStyle = '#fff8e4';
  for (let i = 0; i < 90; i++) {
    const twinkle = 0.35 + 0.35 * Math.sin(time * (0.6 + speck(i, 2) * 1.6) + i * 9);
    pen.globalAlpha = twinkle * (1 - mood.flakes * 0.8);
    const r = 0.5 + speck(i, 3) * 1.1;
    ellipse(pen, speck(i, 0) * width, speck(i, 1) ** 1.4 * eaves * 0.8, r);
  }
  pen.globalAlpha = 1;

  if (mood.aurora) drawAurora(pen, view);
  if (mood.landmark !== 'star') drawMoon(pen, view, mood);

  const ridge = (rate: number, base: number, rise: number, colour: string, seed: number): void => {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.moveTo(0, height);
    for (let x = 0; x <= width + 24; x += 24) {
      const at = (x + view.scroll * rate) / 170 + seed;
      const y = base - rise * (0.5 + 0.3 * Math.sin(at) + 0.2 * Math.sin(at * 2.3 + 1));
      pen.lineTo(x, y);
    }
    pen.lineTo(width, height);
    pen.fill();
  };
  ridge(0.08, eaves, 90, mood.hills[0], 0);

  const spacing = Math.max(620, width * 0.95);
  const from = width * 0.8 - view.scroll * 0.2;
  const first = Math.floor((-from - 200) / spacing);
  for (let k = first; from + k * spacing < width + 200; k++) {
    pen.save();
    pen.translate(from + k * spacing, eaves - 30);
    // One unit is the height from the eaves to just under the top of the sky.
    const size = Math.min(eaves * (width < 700 ? 0.56 : 0.72), 260);
    pen.scale(size, size);
    LANDMARKS[mood.landmark](pen, mood, view);
    pen.restore();
  }
  ridge(0.14, eaves - 4, 56, mood.hills[1], 4);
}

function drawMoon(pen: Pen, view: View, mood: Mood): void {
  const r = Math.min(46, view.eaves * 0.17);
  const x = view.width * 0.62;
  const y = view.eaves * 0.3;
  const halo = pen.createRadialGradient(x, y, r * 0.8, x, y, r * 4);
  halo.addColorStop(0, 'rgba(255,248,222,.3)');
  halo.addColorStop(1, 'rgba(255,248,222,0)');
  pen.globalAlpha = 1 - mood.flakes * 0.6;
  pen.fillStyle = halo;
  ellipse(pen, x, y, r * 4);
  pen.fillStyle = '#fdf3d7';
  ellipse(pen, x, y, r);
  pen.fillStyle = 'rgba(214,190,150,.35)';
  ellipse(pen, x - r * 0.3, y - r * 0.2, r * 0.22);
  ellipse(pen, x + r * 0.28, y + r * 0.3, r * 0.3, r * 0.24);
  ellipse(pen, x + r * 0.3, y - r * 0.42, r * 0.13);
  pen.globalAlpha = 1;
}

function drawAurora(pen: Pen, { width, eaves, time }: View): void {
  pen.save();
  pen.globalCompositeOperation = 'lighter';
  for (const [offset, colour] of [[0, '110,240,180'], [2.2, '90,200,230'], [4.1, '190,130,230']] as const) {
    for (let x = -10; x < width + 20; x += 10) {
      const at = x / 210 + offset;
      const y = eaves * (0.34 + 0.12 * Math.sin(at + time * 0.13) + 0.05 * Math.sin(at * 2.7 - time * 0.21));
      const tall = eaves * (0.3 + 0.12 * Math.sin(at * 3.1 + time * 0.3));
      const strength = 0.1 + 0.07 * Math.sin(at * 5.3 + time * 0.5);
      const curtain = pen.createLinearGradient(0, y - tall, 0, y + 14);
      curtain.addColorStop(0, `rgba(${colour},0)`);
      curtain.addColorStop(0.8, `rgba(${colour},${strength.toFixed(3)})`);
      curtain.addColorStop(1, `rgba(${colour},0)`);
      pen.fillStyle = curtain;
      pen.fillRect(x, y - tall, 10, tall + 14);
    }
  }
  pen.restore();
}

/** Landmarks stand on y = 0 and reach up to about y = -1. */
const LANDMARKS: Record<Mood['landmark'], (pen: Pen, mood: Mood, view: View) => void> = {
  tree(pen, mood, { time }) {
    pen.fillStyle = '#5a3a2a';
    pen.fillRect(-0.05, -0.12, 0.1, 0.2);
    for (let tier = 0; tier < 5; tier++) {
      const y = -0.05 - tier * 0.165;
      const w = 0.42 - tier * 0.07;
      shape(pen, tier % 2 ? '#1d5a44' : '#17503d', [[-w, y], [w, y], [0, y - 0.32]]);
      pen.strokeStyle = mood.snow;
      pen.lineWidth = 0.018;
      pen.lineCap = 'round';
      trace(pen, [[-w, y], [-w * 0.55, y + 0.012], [-w * 0.15, y - 0.004]]);
      pen.stroke();
    }
    const bulbs = ['#ffd45e', '#ff7a5c', '#8fd8ff', '#ffb3d1'];
    for (let i = 0; i < 34; i++) {
      const up = i / 34;
      const y = -0.08 - up * 0.76;
      const x = Math.sin(i * 2.4) * 0.34 * (1 - up);
      const lit = 0.55 + 0.45 * Math.sin(time * 2.2 + i * 1.9);
      pen.fillStyle = bulbs[i % bulbs.length] ?? '#ffd45e';
      pen.globalAlpha = 0.18 * lit;
      ellipse(pen, x, y, 0.038);
      pen.globalAlpha = 0.5 + 0.5 * lit;
      ellipse(pen, x, y, 0.0125);
    }
    pen.globalAlpha = 1;
    drawStar(pen, 0, -1.02, 0.075, '#ffe08a');
  },

  church(pen, mood) {
    const stone = '#30486a';
    pen.fillStyle = stone;
    pen.fillRect(-0.1, -0.55, 0.2, 0.6);
    pen.fillRect(0.08, -0.22, 0.45, 0.3);
    shape(pen, '#22365a', [[0.06, -0.22], [0.14, -0.42], [0.47, -0.42], [0.55, -0.22]]);
    shape(pen, '#22365a', [[-0.13, -0.54], [0, -1], [0.13, -0.54]]);
    pen.strokeStyle = mood.snow;
    pen.lineWidth = 0.02;
    pen.lineCap = 'round';
    trace(pen, [[-0.13, -0.54], [0, -1], [0.13, -0.54]]);
    pen.stroke();
    trace(pen, [[0.14, -0.42], [0.47, -0.42]]);
    pen.stroke();
    pen.fillStyle = '#ffd98a';
    pen.beginPath();
    pen.roundRect(-0.03, -0.46, 0.06, 0.13, [0.03, 0.03, 0, 0]);
    pen.roundRect(0.18, -0.16, 0.05, 0.12, [0.025, 0.025, 0, 0]);
    pen.roundRect(0.3, -0.16, 0.05, 0.12, [0.025, 0.025, 0, 0]);
    pen.roundRect(0.42, -0.16, 0.05, 0.12, [0.025, 0.025, 0, 0]);
    pen.fill();
  },

  star(pen, _mood, { time }) {
    const pulse = 1 + 0.06 * Math.sin(time * 1.4);
    const halo = pen.createRadialGradient(0, -0.72, 0, 0, -0.72, 0.5);
    halo.addColorStop(0, 'rgba(255,240,200,.55)');
    halo.addColorStop(1, 'rgba(255,240,200,0)');
    pen.fillStyle = halo;
    ellipse(pen, 0, -0.72, 0.5);
    pen.fillStyle = '#fff6da';
    for (const [long, wide] of [[0.34, 0.022], [0.17, 0.03]] as const) {
      pen.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = (i % 2 ? wide : long) * pulse;
        const turn = (i / 8) * TAU - Math.PI / 2 + (long < 0.2 ? Math.PI / 4 : 0);
        const down = i === 4 && long > 0.2 ? 1.7 : 1;
        pen.lineTo(Math.cos(turn) * r, -0.72 + Math.sin(turn) * r * down);
      }
      pen.fill();
    }
  },

  belfry(pen, mood, { time }) {
    pen.fillStyle = '#5c4a44';
    pen.fillRect(-0.24, -0.62, 0.09, 0.7);
    pen.fillRect(0.15, -0.62, 0.09, 0.7);
    pen.fillRect(-0.26, -0.3, 0.52, 0.4);
    pen.fillRect(-0.27, -0.66, 0.54, 0.07);
    pen.fillStyle = '#b8923f';
    pen.beginPath();
    pen.moveTo(-0.2, -0.65);
    pen.bezierCurveTo(-0.42, -0.86, -0.1, -0.9, 0, -1.06);
    pen.bezierCurveTo(0.1, -0.9, 0.42, -0.86, 0.2, -0.65);
    pen.fill();
    pen.strokeStyle = mood.snow;
    pen.lineWidth = 0.03;
    pen.lineCap = 'round';
    trace(pen, [[-0.26, -0.66], [0.26, -0.66]]);
    pen.stroke();
    for (const [x, size, beat] of [[-0.075, 0.075, 0], [0.075, 0.055, 1.3]] as const) {
      pen.save();
      pen.translate(x, -0.58);
      pen.rotate(Math.sin(time * 4.4 + beat) * 0.35);
      pen.fillStyle = '#e8b647';
      pen.beginPath();
      pen.moveTo(-size * 0.5, 0.03);
      pen.quadraticCurveTo(-size * 0.55, size * 1.9, -size, size * 2.3);
      pen.lineTo(size, size * 2.3);
      pen.quadraticCurveTo(size * 0.55, size * 1.9, size * 0.5, 0.03);
      pen.fill();
      ellipse(pen, 0, size * 2.45, size * 0.28);
      pen.restore();
    }
  },

  menorah(pen, _mood, { time, progress }) {
    pen.strokeStyle = '#f0c65a';
    pen.lineCap = 'round';
    pen.lineWidth = 0.03;
    const top = -0.62;
    trace(pen, [[0, 0.1], [0, top - 0.09]]);
    pen.stroke();
    for (let arm = 1; arm <= 4; arm++) {
      pen.beginPath();
      pen.arc(0, top, arm * 0.105, 0, Math.PI);
      pen.stroke();
    }
    // The middle flame is always lit, and lights the rest as the hymn goes on.
    const lit = Math.min(8, Math.floor(progress * 8) + 1);
    for (let i = -4; i <= 4; i++) {
      const base = i === 0 ? top - 0.09 : top;
      const x = i * 0.105;
      pen.fillStyle = '#fdf8ea';
      pen.fillRect(x - 0.014, base - 0.1, 0.028, 0.1);
      // Lit from the newest candle, on the left, towards the right.
      const order = i < 0 ? i + 4 : i + 3;
      if (i !== 0 && order >= lit) continue;
      const sway = Math.sin(time * 6 + i * 2) * 0.006;
      pen.fillStyle = 'rgba(255,196,90,.22)';
      ellipse(pen, x, base - 0.14, 0.075);
      pen.fillStyle = '#ffb13d';
      ellipse(pen, x + sway, base - 0.14, 0.018, 0.038);
      pen.fillStyle = '#fff6d0';
      ellipse(pen, x + sway, base - 0.13, 0.009, 0.02);
    }
  },

  clock(pen, mood, { progress }) {
    pen.fillStyle = '#6b4c78';
    pen.fillRect(-0.17, -0.72, 0.34, 0.8);
    pen.fillStyle = '#54395f';
    pen.fillRect(-0.2, -0.74, 0.4, 0.05);
    shape(pen, '#472f55', [[-0.2, -0.74], [0, -1.08], [0.2, -0.74]]);
    pen.strokeStyle = mood.snow;
    pen.lineWidth = 0.02;
    pen.lineCap = 'round';
    trace(pen, [[-0.2, -0.74], [0, -1.08], [0.2, -0.74]]);
    pen.stroke();
    pen.fillStyle = 'rgba(255,214,130,.25)';
    ellipse(pen, 0, -0.54, 0.2);
    pen.fillStyle = '#fff1cb';
    ellipse(pen, 0, -0.54, 0.135);
    pen.fillStyle = '#3a2947';
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * TAU;
      ellipse(pen, Math.cos(turn) * 0.112, -0.54 + Math.sin(turn) * 0.112, 0.008);
    }
    // Ten minutes to midnight when the song begins, and midnight as it ends.
    const minutes = -10 * (1 - progress);
    pen.strokeStyle = '#3a2947';
    for (const [turn, length, thick] of [[(minutes / 60) * TAU, 0.1, 0.014], [(minutes / 720) * TAU, 0.065, 0.02]] as const) {
      pen.lineWidth = thick;
      trace(pen, [[0, -0.54], [Math.sin(turn) * length, -0.54 - Math.cos(turn) * length]]);
      pen.stroke();
    }
  },
};

export function drawStar(pen: Pen, x: number, y: number, r: number, colour: string): void {
  pen.fillStyle = colour;
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const turn = (i / 10) * TAU - Math.PI / 2;
    const reach = i % 2 ? r * 0.45 : r;
    pen.lineTo(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
  }
  pen.fill();
}
