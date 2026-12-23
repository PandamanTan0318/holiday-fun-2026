import { Look, PAPERS, type Pen } from './papers';
import { halfAngle, layers, pathData, RIM, type Folds, type Piece, type Point } from './shape';
import type { Sheet } from './flake';

/** Where the middle of the snowflake is on the table, how large, and turned how far. */
export interface Place {
  x: number;
  y: number;
  /** Pixels to a unit of paper. */
  scale: number;
  turn: number;
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface Flap {
  readonly from: number;
  readonly to: number;
  /** The fold it swings about, by the number of the layer after it. */
  readonly fold: number;
}

interface Stage {
  readonly from: number;
  readonly to: number;
  readonly flaps: readonly Flap[];
}

/** The order in which a sheet opens up. Six points need a fold in thirds. */
export function stages(folds: Folds): Stage[] {
  if (folds === 6) {
    return [
      { from: 0, to: 1, flaps: [{ from: 1, to: 2, fold: 1 }] },
      { from: 0, to: 2, flaps: [{ from: 2, to: 4, fold: 2 }, { from: -2, to: 0, fold: 0 }] },
      { from: -2, to: 4, flaps: [{ from: 4, to: 10, fold: 4 }] },
    ];
  }
  const all: Stage[] = [];
  for (let to = 1; to < layers(folds); to *= 2) all.push({ from: 0, to, flaps: [{ from: to, to: to * 2, fold: to }] });
  return all;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Scraps that fall off the paper and stay on the table. */
interface Scrap {
  readonly path: Path2D;
  readonly colour: string;
  /** Its middle on the wedge, then how far it travels and turns. */
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly turn: number;
  age: number;
}
const FALL_SECONDS = 0.9;
const MOST_SCRAPS = 90;

/** The table top, with the paper that is being cut. */
export class Table {
  look: Look;
  /** How far the sheet is unfolded, from 0 to the number of stages. */
  open = 0;
  target = 0;
  /** A nudge when a cut is refused. */
  shake = 0;
  private scraps: Scrap[] = [];
  private wood?: HTMLCanvasElement;

  constructor(private sheet: Sheet) {
    this.look = new Look(sheet);
  }

  /** Take a changed or different sheet. */
  show(sheet: Sheet): void {
    this.sheet = sheet;
    this.look = new Look(sheet);
  }

  get last(): number {
    return stages(this.look.folds).length;
  }

  get moving(): boolean {
    return this.open !== this.target;
  }

  drop(pieces: readonly Piece[], random: () => number, still = false): void {
    const colour = PAPERS[this.sheet.colour]?.colour ?? '#fff';
    for (const piece of pieces) {
      const ring = piece[0]!;
      const x = ring.reduce((sum, point) => sum + point[0], 0) / ring.length;
      const y = ring.reduce((sum, point) => sum + point[1], 0) / ring.length;
      const path = new Path2D(pathData([piece.map((outline) => outline.map((point): Point => [point[0] - x, y - point[1]]))]));
      for (let i = 0; i < 3; i++) {
        const side = i === 2 ? (random() < 0.5 ? -1 : 1) : i ? 1 : -1;
        const clear = 150 + Math.abs(y) * Math.tan(halfAngle(this.look.folds)) + random() * 280;
        // Beside the paper, and above the writing under it.
        const drop = Math.min(130 + random() * 400, y - 40 - random() * 120);
        this.scraps.push({ path, colour, x, y, dx: side * clear - x, dy: drop, turn: (random() - 0.5) * 7, age: still ? FALL_SECONDS : -i * 0.05 });
      }
    }
    if (this.scraps.length > MOST_SCRAPS) this.scraps.splice(0, this.scraps.length - MOST_SCRAPS);
  }

  sweep(): void {
    this.scraps = [];
  }

  advance(seconds: number, calm: boolean): void {
    if (calm) this.open = this.target;
    const far = this.target - this.open;
    this.open = Math.abs(far) < seconds * 1.6 ? this.target : this.open + Math.sign(far) * seconds * 1.6;
    this.shake = calm ? 0 : Math.max(0, this.shake - seconds * 2.6);
    for (const scrap of this.scraps) scrap.age = Math.min(FALL_SECONDS, scrap.age + seconds);
  }

  /** Where the paper lies in `box`: tip down while folded, in the middle once open. */
  place(box: Box, open = this.open): Place {
    const half = halfAngle(this.look.folds);
    const share = smooth(open / this.last);
    const folded = Math.min((box.h - 16) / RIM, (box.w - 24) / (2 * RIM * Math.sin(half)));
    const flat = (Math.min(box.w, box.h) - 16) / (2 * RIM);
    return {
      x: box.x + box.w / 2 + Math.sin(this.shake * 26) * this.shake * 9,
      y: mix(box.y + box.h / 2 + (folded * RIM) / 2, box.y + box.h / 2, share),
      scale: mix(folded, flat, share),
      turn: mix(-half, 0, share),
    };
  }

  drawTop(pen: Pen, width: number, height: number, ratio: number): void {
    if (this.wood?.width !== Math.ceil(width * ratio) || this.wood.height !== Math.ceil(height * ratio)) {
      this.wood = paintWood(width, height, ratio);
    }
    pen.drawImage(this.wood, 0, 0, width, height);
  }

  /** `size` is the width of the table in pixels. */
  drawPaper(pen: Pen, box: Box, size: number): void {
    const at = this.place(box);
    const flat = this.place(box, 0);
    pen.save();
    pen.translate(flat.x, flat.y);
    pen.scale(flat.scale, flat.scale);
    // An open sheet needs the table to itself, so the scraps are brushed aside.
    const brushed = smooth(Math.min(1, this.open / this.last));
    for (const scrap of this.scraps) drawScrap(pen, scrap, brushed * (900 + size / flat.scale / 2));
    pen.restore();
    pen.save();
    pen.translate(at.x, at.y);
    pen.scale(at.scale, at.scale);
    pen.rotate(at.turn);
    drawFolded(pen, this.look, this.open);
    pen.restore();
  }
}

function drawScrap(pen: Pen, { path, colour, x, y, dx, dy, turn, age }: Scrap, aside: number): void {
  if (age < 0) return;
  const t = 1 - (1 - age / FALL_SECONDS) ** 3;
  const lift = Math.sin(Math.min(1, age / FALL_SECONDS) * Math.PI);
  pen.save();
  pen.translate(x + dx * t + Math.sign(x + dx) * aside, -y + dy * t - lift * 60);
  pen.rotate(turn * t);
  pen.save();
  pen.translate(4, 7 + lift * 30);
  pen.fillStyle = 'rgb(4 28 34 / 28%)';
  pen.fill(path);
  pen.restore();
  pen.fillStyle = colour;
  pen.fill(path);
  pen.restore();
}

/** The sheet part way through opening, round 0,0. */
function drawFolded(pen: Pen, look: Look, open: number): void {
  const all = stages(look.folds);
  const index = Math.min(all.length - 1, Math.floor(open));
  const stage = all[index]!;
  const t = smooth(open - index);
  const count = layers(look.folds);
  if (t >= 1) {
    drawShadow(pen, look.path(0, count), 12);
    look.paint(pen);
    return;
  }
  const base = look.path(stage.from, stage.to);
  // A folded sheet is thick: the layers below peep out, fewer at every stage.
  const thick = Math.min(5, count / (stage.to - stage.from) / 2) * (1 - t);
  drawShadow(pen, base, 12 + thick * 3);
  for (let i = Math.ceil(thick); i > 0; i--) {
    pen.save();
    pen.translate(i * 1.6, i * 3.2);
    pen.fillStyle = i % 2 ? '#b9c3cf' : '#eef1f3';
    pen.fill(base);
    pen.restore();
  }
  look.paint(pen, stage.from, stage.to);
  if (t === 0) return;
  const lift = Math.sin(t * Math.PI);
  for (const flap of stage.flaps) {
    const path = look.path(flap.from, flap.to);
    pen.save();
    const turn = (flap.fold * Math.PI) / look.folds;
    pen.rotate(turn);
    // Seen from above, a flap that swings over gets narrow and then wide again.
    const across = -Math.cos(t * Math.PI);
    pen.scale((Math.abs(across) < 0.012 ? 0.012 : across) * (1 + lift * 0.12), 1 + lift * 0.09);
    pen.rotate(-turn);
    pen.globalAlpha = Math.min(1, t * 14);
    drawShadow(pen, path, 10 + lift * 34);
    look.paint(pen, flap.from, flap.to);
    pen.fillStyle = `rgb(20 34 72 / ${lift * 30}%)`;
    pen.fill(path);
    pen.restore();
  }
}

function drawShadow(pen: Pen, path: Path2D, deep: number): void {
  pen.fillStyle = 'rgb(4 28 34 / 14%)';
  for (const share of [0.35, 0.7, 1]) {
    const matrix = pen.getTransform();
    // Straight down the screen, whichever way the paper is turned.
    const down = Math.hypot(matrix.c, matrix.d) * deep * share;
    pen.save();
    pen.setTransform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e + down * 0.25, matrix.f + down);
    pen.fill(path);
    pen.restore();
  }
}

/** Painted boards, worn pale along the edges. */
function paintWood(width: number, height: number, ratio: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  pen.scale(ratio, ratio);
  const noise = (n: number): number => {
    const s = Math.sin(n * 91.7 + 13.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const boards = Math.max(4, Math.round(height / 150));
  const tall = height / boards;
  for (let i = 0; i < boards; i++) {
    const y = i * tall;
    pen.fillStyle = ['#1f6168', '#236970', '#1c5b63', '#256c71'][i % 4]!;
    pen.fillRect(0, y, width, tall + 1);
    for (let j = 0; j < 16; j++) {
      const n = i * 40 + j;
      const line = y + 6 + noise(n) * (tall - 12);
      const from = noise(n + 0.3) * width;
      const long = 120 + noise(n + 0.6) * width * 0.4;
      pen.strokeStyle = j % 3 ? 'rgb(8 44 52 / 24%)' : 'rgb(158 214 208 / 11%)';
      pen.lineWidth = 1 + noise(n + 0.8) * 1.6;
      pen.beginPath();
      pen.moveTo(from, line);
      pen.bezierCurveTo(from + long * 0.3, line + (noise(n + 0.1) - 0.5) * 12, from + long * 0.7, line + (noise(n + 0.2) - 0.5) * 12, from + long, line);
      pen.stroke();
    }
    pen.fillStyle = 'rgb(4 30 38 / 55%)';
    pen.fillRect(0, y, width, 2.5);
    pen.fillStyle = 'rgb(176 226 218 / 20%)';
    pen.fillRect(0, y + 2.5, width, 1.5);
  }
  // Daylight from the window, which is past the top edge.
  const light = pen.createLinearGradient(0, 0, 0, height);
  light.addColorStop(0, 'rgb(214 240 240 / 26%)');
  light.addColorStop(0.55, 'rgb(214 240 240 / 0%)');
  light.addColorStop(1, 'rgb(3 26 34 / 34%)');
  pen.fillStyle = light;
  pen.fillRect(0, 0, width, height);
  return canvas;
}

/** A pair of scissors with its tip at 0,0, pointing up. `gape` is how far open it is, from 0 to 1. */
export function drawScissors(pen: Pen, size: number, gape: number): void {
  pen.save();
  pen.scale(size, size);
  pen.translate(0, 0.55);
  for (const side of [-1, 1]) {
    pen.save();
    pen.rotate(side * (0.05 + gape * 0.3));
    pen.fillStyle = side < 0 ? '#c9d5dd' : '#eef4f7';
    pen.beginPath();
    pen.moveTo(0, -0.58);
    pen.lineTo(side * 0.075, -0.05);
    pen.lineTo(side * -0.05, 0.12);
    pen.lineTo(side * -0.02, -0.3);
    pen.fill();
    pen.strokeStyle = side < 0 ? '#b9283b' : '#dc3b4e';
    pen.lineWidth = 0.075;
    pen.beginPath();
    pen.ellipse(side * -0.15, 0.36, 0.115, 0.2, side * 0.35, 0, Math.PI * 2);
    pen.stroke();
    pen.beginPath();
    pen.moveTo(0, 0.05);
    pen.lineTo(side * -0.08, 0.19);
    pen.stroke();
    pen.restore();
  }
  pen.fillStyle = '#6d7f8a';
  pen.beginPath();
  pen.arc(0, 0.02, 0.035, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
}
