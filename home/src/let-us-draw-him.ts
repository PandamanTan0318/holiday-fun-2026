import { canvas } from '../../let-us-draw-him/src/crayon';
import { cone, GREYS, lamppost, town } from '../../let-us-draw-him/src/film';
import { NIBS } from '../../let-us-draw-him/src/nibs';
import { castOf, drawMan, type Cast } from '../../let-us-draw-him/src/puppet';
import { readFiles, SAVED_AS, type Drawings } from '../../let-us-draw-him/src/store';
import { SIZE, type Pen, type Scene } from './scene';

const MAN = ['face', 'hand', 'coat', 'boot'] as const;
const GROUND = 320;
/** Seconds to go across. */
const TRIP = 15;

/** The last whole man you drew, or null if there isn’t one. */
export function latestMan(read: (key: string) => string | null): Drawings | null {
  const { open, closed } = readFiles(read(SAVED_AS));
  return [open, ...[...closed].reverse()].find((each) => each?.drawings.boot)?.drawings ?? null;
}

/** An old black and white street, and somebody going along it in crayon. */
export class LetUsDrawHim implements Scene {
  private time = 5.500;
  private startled = 0;
  private lively = false;
  private cast: Cast | null = null;
  private who: Drawings = NIBS;
  private back: HTMLCanvasElement | null = null;

  set drawings(drawn: Drawings | null) {
    this.who = drawn ?? NIBS;
    this.cast = null;
  }
  ground(): number {
    return GROUND;
  }
  advance(seconds: number, lively: boolean): void {
    this.lively = lively;
    this.startled = Math.max(0, this.startled - seconds * 0.6);
    this.time += seconds * (lively ? 1.25 : 0.7);
  }
  jolt(): void {
    this.startled = 1;
  }
  draw(pen: Pen, scale: number): void {
    const side = Math.ceil(SIZE * scale);
    if (this.back?.width !== side) {
      const [made, brush] = canvas(side, side);
      brush.scale(scale, scale);
      brush.translate(SIZE / 2, 190);
      town(brush, { l: -210, r: 210, t: -190, b: 230 }, GREYS, 80);
      cone(brush, 76, -72, 128, 210, 0.45, 11);
      lamppost(brush, 76, 126, 192);
      this.back = made;
    }
    pen.drawImage(this.back, 0, 0, SIZE, SIZE);
    this.cast ??= castOf(this.who, 300, 3, MAN);
    pen.save();
    const hop = Math.sin(this.startled * Math.PI);
    pen.translate(-50 + ((this.time / TRIP) % 1) * (SIZE + 100), GROUND + 12 - hop * 46);
    pen.rotate(hop * 0.3);
    drawMan(pen, this.cast, 215, { time: this.time, walk: 1, wave: this.lively ? 1 : 0, sideways: true });
    pen.restore();
  }
}
