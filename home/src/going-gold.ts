import { Mosaic } from '../../going-gold/src/mosaic';
import { auctioneer, wallpaper } from '../../going-gold/src/scene';
import { SIZE, type Pen, type Scene } from './scene';

/** Tiles across, and across is all of it. */
const TILES = 60;
const FRAMES = 12;

/** Gabriel with his hammer up, in gold tiles. */
export class GoingGold implements Scene {
  readonly flakes = '#ffe9a3';
  private time = 0;
  private owed = 1;
  private knock = 0;
  private readonly wall = document.createElement('canvas');
  private readonly mosaic = new Mosaic(this.wall, TILES, TILES);

  constructor() {
    this.mosaic.fit(Math.ceil((SIZE * 1.4) / TILES));
  }
  ground(): number {
    return 366;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 2 : 1);
    this.owed += seconds;
    this.knock = Math.max(0, this.knock - seconds);
  }
  jolt(): void {
    this.knock = 1.2;
  }

  draw(pen: Pen): void {
    if (this.owed > 1 / FRAMES) {
      this.owed = 0;
      const small = this.mosaic.pen;
      small.save();
      small.translate(-3, 0);
      wallpaper(small);
      // Up goes the hammer, a bit at a time. Going, going, and round again.
      const called = Math.floor(this.time / 1.6) % 4;
      auctioneer(small, 32, this.time, called === 3 ? 0 : called, called === 3 || this.knock > 0.6 ? 1 : 0);
      small.restore();
      this.mosaic.lay(20);
    }
    pen.drawImage(this.wall, 0, 0, SIZE, SIZE);
  }
}
