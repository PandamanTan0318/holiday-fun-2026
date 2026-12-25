import { fishOf, type Note } from '../../fishful/src/fish';
import { drawFish, drawLake, drawNote, wire } from '../../fishful/src/glass';
import { SIZE, type Pen, type Scene } from './scene';

/** Pixels to a metre, and where the ice is. */
const METRE = 34;
const ICE = 168;
const SHOAL = [
  { fish: fishOf('iris'), deep: 1.75, off: 0, way: 1 },
  { fish: fishOf('fairground'), deep: 3.15, off: 5, way: -1 },
  { fish: fishOf('carp'), deep: 4.75, off: 9, way: 1 },
] as const;

/** A hole in the ice, and three of the choir. */
export class Fishful implements Scene {
  private time = 0;
  private lively = false;
  /** Seconds left of what a shake sets off. */
  private fright = 0;
  private swum = 3;
  private water: { scale: number; canvas: HTMLCanvasElement } | null = null;

  ground(x: number): number {
    return ICE + Math.sin(x / 50) * 2;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively = lively;
    this.fright = Math.max(0, this.fright - seconds);
    this.swum += seconds * (this.fright ? 5 : lively ? 1.3 : 0.7);
  }
  jolt(): void {
    this.fright = 1.4;
  }
  draw(pen: Pen, scale: number): void {
    const { time, fright } = this;
    pen.drawImage(this.still(scale), 0, 0, SIZE, SIZE);
    pen.save();
    pen.translate(SIZE / 2, ICE);
    pen.scale(METRE, METRE);
    const dip = 2.3 + Math.sin(time * 0.9) * 0.12;
    wire(pen, [[0, -1.8], [0, dip], [0.02, dip + 0.22], [0.13, dip + 0.26], [0.17, dip + 0.12]], '#fff8df', 0.05);
    for (const { fish, deep, off, way } of SHOAL) {
      const x = way * (((this.swum + off) % 13) - 6.5);
      const beat = (time * 1.6 + off) % 4;
      const sings = this.lively && !fright && beat < fish.call.length;
      pen.save();
      pen.translate(x, deep);
      pen.save();
      pen.scale(way, 1);
      drawFish(pen, fish.look, { time: time + off, mouth: sings ? 1 - (beat % 1) : 0, flare: fright ? 1 : 0 });
      pen.restore();
      if (sings) {
        pen.translate(way * fish.look.long * 0.5, -0.45 - (beat % 1) * 0.5);
        drawNote(pen, fish.call[Math.floor(beat)] as Note, 0.32);
      }
      pen.restore();
    }
    pen.restore();
  }
  /** The glass, which only has to be cut once. */
  private still(scale: number): HTMLCanvasElement {
    if (this.water?.scale !== scale) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = Math.max(1, Math.round(SIZE * scale));
      const pen = canvas.getContext('2d')!;
      pen.scale(canvas.width / SIZE, canvas.width / SIZE);
      pen.translate(SIZE / 2, ICE);
      pen.scale(METRE, METRE);
      const high = SIZE / METRE / 2;
      drawLake(pen, { wide: high, high, at: (SIZE / 2 - ICE) / METRE, time: 0 });
      this.water = { scale, canvas };
    }
    return this.water.canvas;
  }
}
