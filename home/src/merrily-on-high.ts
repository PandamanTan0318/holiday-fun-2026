import { drawGloria, INK, PINK, print, ROSE, star, TANGERINE, WHITE } from '../../merrily-on-high/src/faces';
import { SIZE, type Pen, type Scene } from './scene';

const TAU = Math.PI * 2;
/** Seconds that the clapper takes to go up and come down again. */
const HOP = 1.15;

/** Gloria swinging over two flippers that keep her clapper in the air. */
export class MerrilyOnHigh implements Scene {
  private time = 0;
  private hop = 0;
  private hops = 0;
  private rung = 0;

  ground(): number {
    return 372;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 2.4 : 1);
    this.hop += (seconds * (lively ? 1.35 : 0.8)) / HOP;
    if (this.hop >= 1) {
      this.hop %= 1;
      this.hops++;
    }
    this.rung = Math.max(0, this.rung - seconds);
    if (lively) this.rung = Math.max(this.rung, 0.3);
  }

  jolt(): void {
    this.rung = 2.5;
  }

  draw(pen: Pen): void {
    pen.fillStyle = PINK;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = ROSE;
    for (let i = 0; i < 16; i++) {
      const turn = (i / 16) * TAU;
      pen.beginPath();
      pen.moveTo(210, 170);
      pen.arc(210, 170, 400, turn, turn + TAU / 32);
      pen.fill();
    }
    star(pen, 66, 130, 22, WHITE);
    star(pen, 356, 118, 26, WHITE);
    star(pen, 330, 236, 13, '#ffc21a');
    star(pen, 88, 236, 13, '#ffc21a');
    pen.save();
    pen.translate(210, 176);
    pen.scale(0.86, 0.86);
    const swing = Math.sin(this.time * 2.2) * (this.rung > 0 ? 0.2 : 0.06);
    drawGloria(pen, this.rung > 0 ? 'singing' : 'worried', swing, this.time % 6 < 0.2);
    pen.restore();
    print(pen, (p) => {
      p.moveTo(-10, 430);
      p.lineTo(-10, 366);
      p.quadraticCurveTo(210, 330, 430, 366);
      p.lineTo(430, 430);
      p.closePath();
    }, WHITE, 4, 0);
    const side = this.hops % 2 ? 1 : -1;
    const across = 210 + side * 36 * Math.cos(this.hop * Math.PI);
    const up = 4 * this.hop * (1 - this.hop) * 42;
    for (const way of [-1, 1]) {
      // The one that has just been landed on kicks.
      const kick = way === side && this.hop < 0.16 ? 1 : 0;
      pen.save();
      pen.translate(210 + way * 92, 338);
      pen.scale(-way, 1);
      pen.rotate(0.35 - kick * 0.6);
      print(pen, (p) => {
        p.arc(0, 0, 12, Math.PI / 2, -Math.PI / 2);
        p.arc(70, 0, 8, -Math.PI / 2, Math.PI / 2);
        p.closePath();
      }, WHITE, 4, 0);
      pen.beginPath();
      pen.moveTo(12, 0);
      pen.lineTo(62, 0);
      pen.lineWidth = 6;
      pen.strokeStyle = TANGERINE;
      pen.stroke();
      pen.restore();
    }
    pen.beginPath();
    pen.arc(across, 332 - up, 14, 0, TAU);
    pen.fillStyle = '#d7dbe8';
    pen.fill();
    pen.lineWidth = 3.5;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.beginPath();
    pen.arc(across - 4, 327 - up, 4, 0, TAU);
    pen.fillStyle = WHITE;
    pen.fill();
  }
}
