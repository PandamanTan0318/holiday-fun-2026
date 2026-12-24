import { drawCat } from '../../wreck-the-halls/src/cat';
import { chance, disc, flat, PAPER } from '../../wreck-the-halls/src/ink';
import { PICTURES } from '../../wreck-the-halls/src/pictures';
import { SIZE, type Pen, type Scene } from './scene';

const TOP = 268;
const EDGE = 322;
const START = 238;

/** A cat, a table, and a vase that was nowhere near the edge a minute ago. */
export class WreckTheHalls implements Scene {
  private time = 0;
  private x = START;
  private y = TOP;
  private fall = 0;
  private turn = 0;
  private which = 0;
  /** Seconds since it hit the floor. */
  private broken = -1;
  private puffed = 0;

  ground(x: number): number {
    return 346 + Math.sin(x / 50) * 4;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.puffed = Math.max(0, this.puffed - seconds);
    if (this.broken >= 0) {
      this.broken += seconds;
      if (this.broken > 1.5) {
        this.broken = -1;
        this.x = START;
        this.y = TOP;
        this.fall = this.turn = 0;
        this.which++;
      }
    } else if (this.x < EDGE) this.x += seconds * (this.time % 1.3 < 0.4 ? 1 : 0) * (lively ? 150 : 60);
    else {
      this.fall += 900 * seconds;
      this.y += this.fall * seconds;
      this.turn += seconds * 3;
      this.x += seconds * 30;
      if (this.y > 372) this.broken = 0;
    }
  }
  jolt(): void {
    this.puffed = 0.8;
    if (this.broken < 0) this.x = Math.max(this.x, EDGE);
  }
  draw(pen: Pen): void {
    for (let x = 0; x < SIZE; x += 60) {
      flat(pen, '#f4a58a', x, 0, x + 30, 0, x + 30, SIZE, x, SIZE);
      flat(pen, '#ee9478', x + 30, 0, x + 60, 0, x + 60, SIZE, x + 30, SIZE);
    }
    this.put(pen, 'frame', 250, 118, 1.15, 1);
    this.put(pen, 'tree', 78, 226, 0.95);
    this.put(pen, 'console', 214, TOP + 61, 1.12);
    if (this.broken < 0) {
      pen.save();
      pen.translate(this.x, this.y - 44);
      pen.rotate(this.turn);
      pen.scale(1.35, 1.35);
      PICTURES[this.which % 3 === 2 ? 'ming' : 'vase'](pen, 0, false);
      pen.restore();
    } else {
      for (let i = 0; i < 12; i++) {
        const out = 1 - (1 - Math.min(1, this.broken * 2.6)) ** 2;
        const x = 340 + (chance(i) - 0.55) * 130 * out;
        const y = 348 - Math.sin(out * Math.PI) * 70 * chance(i + 20);
        flat(pen, i % 2 ? '#c9708f' : PAPER, x - 9, y - 6, x + 8, y - 3, x, y + 9);
      }
    }
    pen.save();
    pen.translate(170, TOP - 33);
    pen.scale(1.55, 1.55);
    drawCat(pen, { pose: this.puffed > 0 ? 'puff' : this.broken >= 0 ? 'innocent' : 'sit', way: 1, time: this.time });
    pen.restore();
    // The paw does it all by itself.
    if (this.puffed === 0 && this.broken < 0 && this.x < EDGE && this.time % 1.3 < 0.55) disc(pen, '#1d161c', this.x - 26, TOP - 34, 13, 9, 0);
  }
  private put(pen: Pen, id: 'frame' | 'tree' | 'console', x: number, y: number, size: number, n = 0): void {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    PICTURES[id](pen, n, false);
    pen.restore();
  }
}
