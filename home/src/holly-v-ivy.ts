import { building, glass, plants, span, type Showing } from '../../holly-v-ivy/src/art';
import type { Side } from '../../holly-v-ivy/src/rules';
import { build } from '../../holly-v-ivy/src/wall';
import { SIZE, type Pen, type Scene } from './scene';

const WALL = build({ id: 'globe', quirk: 'none', rows: ['  .  ', ' ..  ', '..a..', '.... ', '.b.c.'] });
const TALL = 30;
const [ACROSS] = span(WALL);
const LAY = { size: TALL, left: (SIZE - ACROSS * TALL) / 2, top: 72 };
/** Which way each stone goes, a leaf from each side in turn. */
const ORDER = [20, 24, 15, 18, 10, 14, 16, 17, 6, 13, 11, 7, 2, 22].filter((at) => WALL.wallAt[at]);
const EACH = 0.55;

/** A small wall, and two plants who can’t leave it alone. */
export class HollyVIvy implements Scene {
  /** Already grown, for anybody who’d rather nothing moved. */
  private time = ORDER.length * EACH + 1;
  private jolted = 0;
  private wall: HTMLCanvasElement | null = null;

  ground(x: number): number {
    return 338 + Math.sin(x / 70) * 6;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.6 : 0.7);
    this.jolted = Math.max(0, this.jolted - seconds);
  }
  jolt(): void {
    // Everything that was grown falls off, and it starts again.
    this.time = 0;
    this.jolted = 0.6;
  }
  draw(pen: Pen, scale: number): void {
    pen.fillStyle = '#1b2a3d';
    pen.fillRect(0, 0, SIZE, SIZE);
    const wide = Math.round(SIZE * scale);
    if (this.wall?.width !== wide) {
      this.wall = document.createElement('canvas');
      this.wall.width = this.wall.height = wide;
      const still = this.wall.getContext('2d')!;
      still.scale(wide / SIZE, wide / SIZE);
      still.fillStyle = '#26394f';
      for (let i = 0; i < 40; i += 1) {
        still.beginPath();
        still.ellipse((i * 97) % SIZE, (i * 61) % SIZE, 17, 7, i * 1.3, 0, 7);
        still.fill();
      }
      building(still, WALL, LAY);
    }
    pen.save();
    pen.translate(Math.sin(this.jolted * 40) * this.jolted * 6, 0);
    pen.drawImage(this.wall, 0, 0, SIZE, SIZE);
    // It grows, waits, and has another go with the other one first.
    const lap = ORDER.length * EACH + 7;
    const now = this.time % lap;
    const swap = Math.floor(this.time / lap) % 2;
    const side = (i: number): Side => ((i + swap) % 2 ? 'holly' : 'ivy');
    const shown = (at: number): Showing => {
      const i = ORDER.indexOf(at);
      const grown = i < 0 ? 0 : Math.max(0, Math.min(1, (now - i * EACH) / 0.5, (lap - now) / 0.6));
      return { kind: grown > 0 ? side(i) : null, grown, flip: 1 };
    };
    WALL.panes.forEach((pane) => {
      const lead = pane.round.reduce((sum, at) => sum + ({ ivy: 1, holly: -1, mistletoe: 0 }[shown(at).kind ?? 'mistletoe'] ?? 0), 0);
      glass(pen, WALL, pane, LAY, lead > 0 ? 'ivy' : lead < 0 ? 'holly' : null, 0, false);
    });
    plants(pen, WALL, LAY, shown, []);
    pen.restore();
    pen.fillStyle = '#f4f1e6';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x) - 22);
    pen.lineTo(SIZE, SIZE);
    pen.fill();
  }
}
