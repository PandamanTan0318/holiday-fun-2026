import { stand, TH, TW } from '../../city-council/src/art';
import { SIZE, type Pen, type Scene } from './scene';

/** What’s going up round the shed, from the back to the front, in threes. */
const PLOTS = ['tower', 'library', 'terrace', 'olives', 'shed', 'inn', 'terrace', 'roundabout', 'market'] as const;
const SHED = 4;
/** The order it all goes up in. */
const ORDER = [0, 5, 7, 1, 3, 8, 2, 6];
const BIG = 1.34;
const EACH = 0.8;

/** A new town going up round a shed that hasn’t got permission. */
export class CityCouncil implements Scene {
  /** Already built, for anybody who’d rather nothing moved. */
  private time = ORDER.length * EACH + 1;
  private jolted = 0;

  ground(x: number): number {
    return 336 + Math.sin(x / 80) * 5;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.7 : 0.8);
    this.jolted = Math.max(0, this.jolted - seconds);
  }
  jolt(): void {
    // Everything comes down except the shed.
    this.time = 0;
    this.jolted = 0.6;
  }
  draw(pen: Pen): void {
    const sky = pen.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, '#d95a1f');
    sky.addColorStop(0.55, '#f2b233');
    sky.addColorStop(1, '#f6e8c9');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#fff4dc';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x) - 24);
    pen.lineTo(SIZE, SIZE);
    pen.fill();
    pen.save();
    pen.translate(SIZE / 2 + Math.sin(this.jolted * 40) * this.jolted * 6, 192);
    pen.scale(BIG, BIG);
    for (const [colour, down] of [['#5b3420', 12], ['#ead3a2', 0]] as const) {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.moveTo(0, -5);
      pen.lineTo(TW * 3 + 8, TH * 3);
      pen.lineTo(TW * 3 + 8, TH * 3 + down);
      pen.lineTo(0, TH * 6 + 5 + down);
      pen.lineTo(-TW * 3 - 8, TH * 3 + down);
      pen.lineTo(-TW * 3 - 8, TH * 3);
      pen.fill();
    }
    const lap = ORDER.length * EACH + 8;
    const now = this.time % lap;
    PLOTS.forEach((id, at) => {
      const part = at === SHED ? 1 : Math.max(0, Math.min(1, (now - ORDER.indexOf(at) * EACH) / 0.5, (lap - now) / 0.5));
      if (part <= 0) return;
      const [x, y] = [at % 3, Math.floor(at / 3)];
      stand(pen, id, (x - y) * TW, (x + y + 1) * TH, 1, 0, part < 1 ? part * (2.1 - 1.1 * part) : 1);
    });
    pen.restore();
  }
}
