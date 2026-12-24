import { YOU, angel } from '../../herald-angels-swing/src/angels';
import { PAPER, cloud, frond, letters, star } from '../../herald-angels-swing/src/scissors';
import { SIZE, type Pen, type Scene } from './scene';

/** The new angel, practising. */
export class HeraldAngelsSwing implements Scene {
  private beat = 0;
  private dizzy = 0;

  ground(x: number): number {
    return 338 + Math.sin(x / 50) * 7;
  }
  advance(seconds: number, lively: boolean): void {
    this.beat += seconds * (lively ? 2.1 : 1.1);
    this.dizzy = Math.max(0, this.dizzy - seconds);
  }
  jolt(): void {
    this.dizzy = 1.6;
  }
  draw(pen: Pen): void {
    const blocks = [[0, 0, 150, 230, PAPER.blue], [150, 0, 150, 150, PAPER.sky], [300, 0, 120, 260, PAPER.magenta], [0, 230, 150, 190, PAPER.magenta], [150, 150, 150, 270, PAPER.violet], [300, 260, 120, 160, PAPER.orange]] as const;
    for (const [x, y, w, h, colour] of blocks) {
      pen.fillStyle = colour;
      pen.fillRect(x, y, w + 1, h + 1);
    }
    pen.lineCap = 'round';
    frond(pen, PAPER.lime, 352, 350, -1.75, 210, 6);
    frond(pen, PAPER.night, 74, 350, -1.45, 190, 6);
    star(pen, PAPER.yellow, 96, 106, 20, 0.2);
    star(pen, PAPER.yellow, 318, 84, 26, -0.1);
    // Clapping on two and four.
    const at = this.beat % 2;
    const near = Math.min(Math.abs(at - 1), 1);
    const shut = near < 0.12 ? 1 : Math.max(0, 1 - (near - 0.12) / 0.45);
    cloud(pen, PAPER.cream, 210, 352, 330, 70);
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fillStyle = PAPER.cream;
    pen.fill();
    angel(pen, YOU, {
      x: 210,
      y: 344,
      size: 1.02,
      dip: Math.abs(Math.sin(this.beat * Math.PI)) * 9,
      lean: Math.sin(this.beat * Math.PI * 0.5) * 0.05 + Math.sin(this.dizzy * 14) * this.dizzy * 0.12,
      left: [-66 + shut * 59, -128 + shut * 20],
      right: [66 - shut * 59, -128 + shut * 20],
      flap: shut,
      mouth: this.dizzy > 0 ? 0.7 : 0,
    });
    if (shut > 0.6) {
      letters(pen, '♪', 112, 190 - shut * 12, 46, PAPER.yellow, -0.2);
      letters(pen, '♫', 312, 178 - shut * 12, 46, PAPER.cream, 0.2);
    }
  }
}
