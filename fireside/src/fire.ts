import { clamp, line, noise, oval, type Pen } from './shape';

/** The flames are worked out on a small grid and drawn larger, which also softens them. */
const COLUMNS = 104;
const ROWS = 96;
/** How large that grid is in the room. */
export const FLAMES = { width: 290, height: 232 } as const;
const STEP = 1 / 30;

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  readonly lasts: number;
  readonly size: number;
}

/** Bands of colour from the edge of a flame to its heart, with how hot each starts. */
const BANDS: readonly (readonly [heat: number, r: number, g: number, b: number, a: number])[] = [
  [0, 150, 30, 14, 0],
  [0.1, 176, 38, 16, 0.55],
  [0.2, 226, 74, 22, 0.94],
  [0.4, 248, 132, 34, 1],
  [0.62, 255, 184, 62, 1],
  [0.86, 255, 226, 130, 1],
  [1.15, 255, 246, 206, 1],
];

const HEATS = 256;
const HOTTEST = 1.4;

function colours(): Uint8ClampedArray {
  const table = new Uint8ClampedArray(HEATS * 4);
  for (let i = 0; i < HEATS; i++) {
    const heat = (i / (HEATS - 1)) * HOTTEST;
    let band = 0;
    while (band < BANDS.length - 1 && BANDS[band + 1]![0] <= heat) band++;
    const [from, ...low] = BANDS[band]!;
    const [to, ...high] = BANDS[Math.min(BANDS.length - 1, band + 1)]!;
    // Flat colour for most of a band, then a quick change to the next one.
    const t = to > from ? clamp((heat - from) / (to - from)) : 0;
    const mix = clamp((t - 0.45) / 0.55) ** 1.5;
    for (let c = 0; c < 4; c++) table[i * 4 + c] = (low[c]! + (high[c]! - low[c]!) * mix) * (c === 3 ? 255 : 1);
  }
  return table;
}

const GRID = 64;
const lattice = Float32Array.from({ length: GRID * GRID }, (_, i) => noise(i * 1.37 + 9));

/** Smooth noise between 0 and 1 that repeats every 64 units. */
function cloud(x: number, y: number): number {
  const left = Math.floor(x);
  const top = Math.floor(y);
  let u = x - left;
  let v = y - top;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const x0 = left & (GRID - 1);
  const x1 = (left + 1) & (GRID - 1);
  const y0 = (top & (GRID - 1)) * GRID;
  const y1 = ((top + 1) & (GRID - 1)) * GRID;
  const a = lattice[y0 + x0]!;
  const b = lattice[y0 + x1]!;
  const c = lattice[y1 + x0]!;
  const d = lattice[y1 + x1]!;
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}

/** The fire. Its foot is at 0, 0 and the flames rise from there. */
export class Fire {
  /** How bright the room is, around 1, and up to about 1.5 just after a new log. */
  glow = 1;
  /** Slower and steadier, for people who prefer less movement. */
  calm = false;
  private flare = 0;
  private time = 40;
  private due = 0;
  private untilPop = 1;
  private readonly sparks: Spark[] = [];
  private readonly canvas = document.createElement('canvas');
  private readonly pen: Pen | null;
  private readonly image: ImageData | undefined;
  private static table: Uint8ClampedArray | undefined;

  constructor(private readonly random: () => number = Math.random) {
    this.canvas.width = COLUMNS;
    this.canvas.height = ROWS;
    this.pen = this.canvas.getContext('2d');
    this.image = this.pen?.createImageData(COLUMNS, ROWS);
    this.burn();
  }

  feed(): void {
    this.flare = 1;
    this.spit(this.calm ? 8 : 46);
  }

  /** Throw out sparks. */
  spit(count: number): void {
    for (let i = 0; i < count && this.sparks.length < 140; i++) {
      this.sparks.push({
        x: (this.random() - 0.5) * 130,
        y: -20 - this.random() * 40,
        vx: (this.random() - 0.5) * 70,
        vy: -70 - this.random() * 150,
        life: 0,
        lasts: 0.7 + this.random() * 1.5,
        size: 1.1 + this.random() * 1.7,
      });
    }
  }

  /** Returns how loudly a log popped just now, from 0 for not at all to 1. */
  advance(seconds: number): number {
    const pace = this.calm ? 0.35 : 1;
    this.time += seconds * pace;
    this.flare = Math.max(0, this.flare - seconds / 5);
    const flicker = (cloud(this.time * 3.1, 3) - 0.5) * 0.2 + (cloud(this.time * 8.3, 17) - 0.5) * 0.1;
    this.glow = 1 + flicker * pace + this.flare * 0.4;

    for (const spark of this.sparks) {
      spark.life += seconds;
      spark.vx += (cloud(spark.y * 0.05, this.time + spark.size * 9) - 0.5) * 420 * seconds;
      spark.vy *= Math.exp(-0.5 * seconds);
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      if (this.sparks[i]!.life > this.sparks[i]!.lasts) this.sparks.splice(i, 1);
    }

    this.due -= seconds;
    if (this.due <= 0) {
      this.due = Math.max(0, this.due + STEP);
      this.burn();
    }

    this.untilPop -= seconds * (1 + this.flare * 3);
    if (this.untilPop > 0) return 0;
    // Pops come in clusters, with quiet between them.
    this.untilPop = this.random() < 0.72 ? 0.03 + this.random() * 0.3 : 0.8 + this.random() * 2.2;
    const pop = 0.15 + this.random() ** 4 * 0.85;
    if (pop > 0.3) this.spit(this.calm ? 1 : Math.ceil(pop * 7));
    return pop;
  }

  private burn(): void {
    if (!this.image) return;
    const { data } = this.image;
    const table = (Fire.table ??= colours());
    const t = this.time;
    const tall = 0.92 + this.flare * 0.3;
    for (let row = 0; row < ROWS; row++) {
      const up = (1 - (row + 0.5) / ROWS) / tall;
      for (let column = 0; column < COLUMNS; column++) {
        const x = ((column + 0.5) / COLUMNS) * 2 - 1;
        // The higher a flame gets, the more it sways.
        const sway = (cloud(up * 1.6 - t * 1.5, 5.5) - 0.5) * 0.5 * up;
        const u = (x + sway) * (1 + up * 0.45);
        const tongues = cloud(u * 3.6 + 31, up * 1.7 - t * 1.75 + 50);
        const licks = cloud(u * 8.5 + 7, up * 3.6 - t * 3.3 + 90);
        // Three heaps of flame, the middle one tallest.
        const heap = Math.max(1 - (u * 1.55) ** 2, 0.74 - ((u + 0.5) * 3.1) ** 2, 0.7 - ((u - 0.52) * 3.2) ** 2, 0);
        const heat = (heap * 1.5 - up * 1.75 + (tongues - 0.5) * 1.35 + (licks - 0.5) * 0.55 * (0.4 + up)) * Math.min(1, heap * 2.6);
        const i = (row * COLUMNS + column) * 4;
        const shade = Math.round(clamp(heat / HOTTEST) * (HEATS - 1)) * 4;
        data[i] = table[shade]!;
        data[i + 1] = table[shade + 1]!;
        data[i + 2] = table[shade + 2]!;
        data[i + 3] = table[shade + 3]!;
      }
    }
    this.pen?.putImageData(this.image, 0, 0);
  }

  draw(pen: Pen): void {
    drawLog(pen, -8, -38, 176, 0.09, 24);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(this.canvas, -FLAMES.width / 2, -FLAMES.height - 16, FLAMES.width, FLAMES.height);
    drawLog(pen, -46, -18, 168, -0.12, 27);
    drawLog(pen, 52, -17, 160, 0.13, 26);
    // Embers under the logs breathe with the fire.
    for (let i = 0; i < 26; i++) {
      const hot = 0.35 + 0.65 * cloud(this.time * 0.9 + i * 3.1, i * 0.7);
      pen.globalAlpha = hot;
      oval(pen, hot > 0.7 ? '#ffb347' : '#e2501f', (noise(i) - 0.5) * 230, -3 - noise(i + 40) * 6, 5 + noise(i + 80) * 8, 3.4);
    }
    // A few short flames in front, so that the logs sit in the fire.
    for (const [x, size, beat] of [[-74, 26, 0], [6, 34, 2], [80, 24, 4]] as const) {
      const lick = size * (0.7 + 0.6 * cloud(this.time * 2.6 + beat * 5, beat));
      const lean = (cloud(this.time * 2, beat + 20) - 0.5) * 18;
      pen.globalAlpha = 0.92;
      for (const [grow, colour] of [[1, '#f07c22'], [0.6, '#ffd166']] as const) {
        const h = lick * grow;
        const w = size * 0.36 * grow;
        pen.fillStyle = colour;
        pen.beginPath();
        pen.moveTo(x + lean * grow, -8 - h);
        pen.bezierCurveTo(x + w * 0.4, -8 - h * 0.6, x + w * 1.5, -8 - h * 0.3, x + w, -5);
        pen.quadraticCurveTo(x, 0, x - w, -5);
        pen.bezierCurveTo(x - w * 1.5, -8 - h * 0.3, x - w * 0.3, -8 - h * 0.5, x + lean * grow, -8 - h);
        pen.fill();
      }
    }
    pen.globalAlpha = 1;
  }

  drawSparks(pen: Pen): void {
    for (const spark of this.sparks) {
      const left = 1 - spark.life / spark.lasts;
      pen.globalAlpha = Math.min(1, left * 2);
      oval(pen, left > 0.5 ? '#ffe39a' : '#ff8a3a', spark.x, spark.y, spark.size * (0.5 + left * 0.6));
    }
    pen.globalAlpha = 1;
  }
}

export function drawLog(pen: Pen, x: number, y: number, long: number, turn: number, thick: number): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  const half = long / 2;
  line(pen, '#2c1512', thick, `M${-half} 0H${half}`);
  line(pen, '#59301f', thick * 0.6, `M${-half} ${-thick * 0.16}H${half}`);
  line(pen, '#7a4629', 2, `M${-half + 8} ${-thick * 0.3}H${half * 0.3}M${-half * 0.4} ${-thick * 0.02}H${half - 14}`);
  // Glowing cracks.
  line(pen, '#ff7a2a', 1.8, `M${-half * 0.5} ${thick * 0.2}l14 3l10 -4M${half * 0.2} ${thick * 0.16}l12 4l16 -2`);
  oval(pen, '#c98a56', half + thick * 0.28, 0, thick * 0.3, thick * 0.47);
  oval(pen, '#a4663c', half + thick * 0.28, 0, thick * 0.17, thick * 0.28);
  pen.restore();
}
