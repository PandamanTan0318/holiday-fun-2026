import { layer, layers, pathData, RIM, type Folds, type Piece } from './shape';
import type { Sheet } from './flake';

export type Pen = CanvasRenderingContext2D;

interface Paper {
  readonly name: string;
  readonly colour: string;
  /** How a swatch of it looks in CSS. */
  readonly swatch: string;
  /** What is printed on the sheet, drawn within RIM of 0,0. */
  readonly print?: (pen: Pen) => void;
}

export const PAPERS: readonly Paper[] = [
  { name: 'White', colour: '#fdfcf7', swatch: '#fdfcf7' },
  { name: 'Red', colour: '#d9364a', swatch: '#d9364a' },
  { name: 'Yellow', colour: '#f7bb3d', swatch: '#f7bb3d' },
  { name: 'Pink', colour: '#f6a5ba', swatch: '#f6a5ba' },
  { name: 'Candy stripe', colour: '#fdf6ee', swatch: 'repeating-linear-gradient(45deg, #fdf6ee 0 7px, #dc4152 7px 12px)', print: stripes },
  { name: 'Starry night', colour: '#2d3c82', swatch: 'radial-gradient(circle at 30% 34%, #ffd873 0 3px, transparent 4px), radial-gradient(circle at 70% 66%, #ffd873 0 4px, transparent 5px), #2d3c82', print: stars },
  { name: 'Gingham', colour: '#e9f4e6', swatch: 'repeating-linear-gradient(0deg, #4a9c7680 0 7px, transparent 7px 14px), repeating-linear-gradient(90deg, #4a9c7680 0 7px, transparent 7px 14px), #e9f4e6', print: gingham },
  { name: 'Sheet music', colour: '#f6ead0', swatch: 'repeating-linear-gradient(0deg, transparent 0 4px, #6b4c3a 4px 5px), #f6ead0', print: music },
];

function stripes(pen: Pen): void {
  pen.fillStyle = '#dc4152';
  pen.rotate(Math.PI / 4);
  for (let x = -RIM; x < RIM; x += 96) pen.fillRect(x, -RIM, 40, RIM * 2);
}

function gingham(pen: Pen): void {
  pen.fillStyle = 'rgb(74 156 118 / 48%)';
  for (let x = -RIM; x < RIM; x += 104) {
    pen.fillRect(x, -RIM, 52, RIM * 2);
    pen.fillRect(-RIM, x, RIM * 2, 52);
  }
}

function stars(pen: Pen): void {
  pen.fillStyle = '#ffd873';
  for (let row = -9; row <= 9; row++) {
    for (let column = -9; column <= 9; column++) {
      const x = column * 116 + (row % 2 ? 58 : 0);
      const large = (row * 7 + column * 3) % 4 === 0;
      pen.beginPath();
      if (large) {
        for (let i = 0; i < 10; i++) {
          const far = i % 2 ? 12 : 30;
          pen.lineTo(x + Math.sin((i * Math.PI) / 5) * far, row * 108 - Math.cos((i * Math.PI) / 5) * far);
        }
      } else pen.arc(x, row * 108, 8, 0, Math.PI * 2);
      pen.fill();
    }
  }
}

function music(pen: Pen): void {
  pen.strokeStyle = 'rgb(107 76 58 / 62%)';
  pen.fillStyle = '#5a3f33';
  pen.lineWidth = 4;
  const tune = [4, 4, 5, 4, 2, 4, 4, 5, 4, 2, 8, 8, 6, 7, 7, 4]; // Silent Night, more or less.
  for (let line = -4; line <= 4; line++) {
    const top = line * 220 - 55;
    for (let i = 0; i < 5; i++) {
      pen.beginPath();
      pen.moveTo(-RIM, top + i * 26);
      pen.lineTo(RIM, top + i * 26);
      pen.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const x = -930 + i * 122;
      const y = top + 130 - tune[(i + (line + 4) * 5) % tune.length]! * 13;
      pen.beginPath();
      pen.ellipse(x, y, 18, 13, -0.35, 0, Math.PI * 2);
      pen.fill();
      pen.fillRect(x + 13, y - 78, 5, 78);
    }
  }
}

/** Sector lines that show where the paper was folded. */
function creases(pen: Pen, folds: Folds, from: number, to: number): void {
  const step = Math.PI / folds;
  for (let i = from; i < to; i++) {
    // Every other layer leans away from the light a little.
    if (Math.abs(i % 2) === 1) {
      pen.fillStyle = 'rgb(28 44 92 / 7%)';
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.arc(0, 0, RIM * 1.02, i * step - Math.PI / 2, (i + 1) * step - Math.PI / 2);
      pen.fill();
    }
    if (i === from && to - from < layers(folds)) continue;
    pen.lineWidth = 3;
    const [x, y] = [Math.sin(i * step) * RIM, -Math.cos(i * step) * RIM];
    pen.strokeStyle = i % 2 ? 'rgb(255 255 255 / 34%)' : 'rgb(28 44 92 / 16%)';
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(x, y);
    pen.stroke();
  }
}

/** A sheet as it can be drawn: any run of its layers, laid flat round 0,0 at RIM. */
export class Look {
  private readonly paper: Piece;
  private readonly paths = new Map<string, Path2D>();
  readonly folds: Folds;
  readonly colour: number;

  constructor(sheet: Sheet) {
    this.paper = sheet.paper;
    this.folds = sheet.folds;
    this.colour = sheet.colour;
  }

  path(from: number, to: number): Path2D {
    const key = `${from} ${to}`;
    let path = this.paths.get(key);
    if (!path) {
      path = new Path2D(pathData(Array.from({ length: to - from }, (_, i) => layer(this.paper, this.folds, from + i))));
      this.paths.set(key, path);
    }
    return path;
  }

  paint(pen: Pen, from = 0, to = layers(this.folds)): void {
    const paper = PAPERS[this.colour] ?? PAPERS[0]!;
    const path = this.path(from, to);
    pen.fillStyle = paper.colour;
    pen.fill(path);
    pen.save();
    pen.clip(path);
    if (paper.print) {
      pen.save();
      paper.print(pen);
      pen.restore();
    }
    creases(pen, this.folds, from, to);
    pen.restore();
  }

  /** How far the paper reaches up from the middle, where the thread is tied. */
  get top(): number {
    const half = Math.PI / (2 * this.folds);
    return this.paper[0]!.reduce((far, [x, y]) => {
      const reach = Math.hypot(x, y);
      return Math.abs(Math.atan2(x, y) + half) * reach < 1 ? Math.max(far, reach) : far;
    }, 0);
  }

  /** The unfolded snowflake as a picture, `size` pixels across with a little room for its shadow. */
  picture(size: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.ceil(size);
    const pen = canvas.getContext('2d');
    if (!pen) return canvas;
    pen.translate(size / 2, size / 2);
    const scale = size / 2 / (RIM * Look.ROOM);
    pen.scale(scale, scale);
    pen.shadowColor = 'rgb(24 40 84 / 38%)';
    pen.shadowBlur = size * 0.022;
    pen.shadowOffsetY = size * 0.012;
    pen.fillStyle = '#fff';
    pen.fill(this.path(0, layers(this.folds)));
    pen.shadowColor = 'transparent';
    this.paint(pen);
    return canvas;
  }

  /** Half the width of a picture, in units of the snowflake's radius. */
  static readonly ROOM = 1.06;
}
