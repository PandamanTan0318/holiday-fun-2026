import { weave, type Cloth } from '../../in-a-mangle/src/cloth';
import { lay } from '../../in-a-mangle/src/fold';
import { drawMangle } from '../../in-a-mangle/src/mangle';
import { stamp } from '../../in-a-mangle/src/motifs';
import { SIZE, type Pen, type Scene } from './scene';

/** What’s been hung out, and has frozen. */
const LINE = [['r', '#f6efdf', '#d43d2a'], ['p', '#f2a3ad', '#1f7f86'], ['*', '#26345a', '#eda81f'], ['h', '#f6efdf', '#8a9430']] as const;
const PRINT = { front: ['s*s*', '*s*s', 's*s*'] };
/** Beats it takes for something to go all the way through. */
const THROUGH = 14;

/** A mangle out in the snow, singing to itself. */
export class InAMangle implements Scene {
  private time = 0;
  private beat = 5;
  private rush = 0;
  private cloth: Cloth | null = null;

  ground(x: number): number {
    return 322 + Math.sin(x / 48) * 5;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.rush = Math.max(0, this.rush - seconds);
    this.beat += seconds * (0.5 + (lively ? 1.6 : 0) + this.rush * 4);
  }
  jolt(): void {
    this.rush = 1.6;
  }
  draw(pen: Pen): void {
    this.cloth ??= weave(PRINT, { front: '#a9d3d6', back: '#f6efdf', trim: '#26345a', ground: 'stripes' }, 48);
    pen.fillStyle = '#0f4a50';
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#1b6066';
    pen.beginPath();
    pen.moveTo(0, 262);
    pen.bezierCurveTo(90, 206, 150, 236, 220, 252);
    pen.bezierCurveTo(290, 206, 360, 214, SIZE, 246);
    pen.lineTo(SIZE, SIZE);
    pen.lineTo(0, SIZE);
    pen.fill();
    // The washing line, and what’s on it.
    const sag = (x: number): number => 74 + 26 * (1 - ((x - 210) / 170) ** 2);
    pen.strokeStyle = '#f6efdf';
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(30, sag(30));
    for (let x = 40; x <= 390; x += 10) pen.lineTo(x, sag(x));
    pen.stroke();
    LINE.forEach(([what, colour, trim], i) => {
      const x = 96 + i * 76;
      pen.save();
      pen.translate(x, sag(x));
      pen.rotate(Math.sin(this.time * 1.7 + i * 1.3) * (0.07 + this.rush * 0.2));
      pen.fillStyle = colour;
      pen.fillRect(-27, 0, 54, 54);
      pen.strokeStyle = trim;
      pen.lineWidth = 3;
      pen.strokeRect(-23.5, 3.5, 47, 47);
      pen.fillStyle = '#c98a4b';
      for (const side of [-19, 15]) pen.fillRect(side, -6, 4, 13);
      pen.translate(0, 27);
      pen.scale(0.4, 0.4);
      stamp(pen, what);
      pen.restore();
    });
    pen.save();
    pen.translate(52, 146);
    pen.scale(0.37, 0.37);
    drawMangle(pen, (this.beat / 3) * Math.PI * 2, { cloth: this.cloth, pile: lay(4, 3), round: 0, through: ((this.beat / THROUGH) % 1) * 1.05 });
    pen.restore();
    pen.fillStyle = '#fffaf0';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 12) pen.lineTo(x, this.ground(x) + 28);
    pen.lineTo(SIZE, SIZE);
    pen.fill();
  }
}
