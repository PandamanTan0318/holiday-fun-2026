import { SIZE, type Pen, type Scene } from './scene';

const BENCH = 252;
const INK = '#2a2424';
const HUB = { x: 210, y: 306 };

/** A robin in a pudding, and the cam that sends it up. */
export class SomeAssemblyRequired implements Scene {
  private time = 0;
  private turns = 0;
  /** How much faster the handle goes after a shake. */
  private rush = 0;

  ground(): number {
    return 366;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.rush = Math.max(0, this.rush - seconds * 0.5);
    this.turns = (this.turns + seconds * (lively ? 0.4 : 0.17) * (1 + this.rush * 5)) % 1;
  }

  jolt(): void {
    this.rush = 1;
  }

  /** How far out the rim is, at a part of a turn: two bumps and two dips. */
  private rim(at: number): number {
    return 0.5 + 0.5 * Math.cos(at * Math.PI * 4);
  }

  draw(pen: Pen): void {
    const up = this.rim(this.turns);
    pen.fillStyle = '#86b3ae';
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#2f6a5a';
    pen.beginPath();
    pen.moveTo(64, BENCH);
    pen.lineTo(64, 150);
    pen.quadraticCurveTo(64, 44, 210, 44);
    pen.quadraticCurveTo(356, 44, 356, 150);
    pen.lineTo(356, BENCH);
    pen.fill();
    pen.fillStyle = '#fffaf0';
    for (const [x, y] of [[104, 124], [132, 84], [300, 88], [322, 134], [98, 188], [326, 196]] as const) oval(pen, x, y, 4, 4);

    this.drawPudding(pen, up);

    pen.fillStyle = '#4b3122';
    pen.fillRect(64, BENCH, 292, 120);
    this.drawWorks(pen, up);
    pen.fillStyle = '#c9402e';
    pen.fillRect(48, BENCH - 4, 324, 20);
    pen.fillRect(56, BENCH, 16, 130);
    pen.fillRect(348, BENCH, 16, 130);
    pen.fillStyle = '#fbf1dc';
    for (let x = 60; x < 366; x += 16) oval(pen, x, BENCH + 6, 2.4, 2.4);
  }

  private drawPudding(pen: Pen, up: number): void {
    pen.fillStyle = '#4a2e25';
    oval(pen, 210, 174, 66, 14);
    const y = 206 - up * 74;
    pen.fillStyle = '#d9ab6c';
    pen.fillRect(206, y, 8, 80);
    pen.fillStyle = '#7b4b32';
    oval(pen, 210, y, 28, 28);
    pen.fillStyle = '#c9402e';
    oval(pen, 210, y + 4, 21, 22);
    pen.fillStyle = '#4a2e25';
    const flap = Math.max(0, up - 0.6) * (1 + Math.sin(this.time * 24) * 0.5);
    for (const side of [-1, 1]) {
      pen.save();
      pen.translate(210 + side * 22, y - 8);
      pen.rotate(-side * flap * 2.4);
      oval(pen, side * 3, 12, 7, 16);
      pen.restore();
    }
    pen.fillStyle = INK;
    oval(pen, 200, y - 11, 3.4, 3.4);
    oval(pen, 220, y - 11, 3.4, 3.4);
    pen.fillStyle = '#e8ac3a';
    pen.beginPath();
    pen.moveTo(204, y - 7);
    pen.lineTo(216, y - 7);
    pen.lineTo(210, y + 4);
    pen.fill();

    pen.fillStyle = '#7b4b32';
    pen.beginPath();
    pen.moveTo(141, 174);
    pen.quadraticCurveTo(210, 196, 279, 174);
    pen.quadraticCurveTo(288, 240, 236, 244);
    pen.lineTo(184, 244);
    pen.quadraticCurveTo(132, 240, 141, 174);
    pen.fill();
    pen.fillStyle = '#4a2e25';
    for (const [x, at] of [[166, 202], [192, 218], [224, 206], [252, 214], [178, 232], [240, 232]] as const) oval(pen, x, at, 5, 3.6);
    pen.fillStyle = '#fffaf0';
    oval(pen, 210, 246, 92, 8);

    pen.save();
    pen.translate(210 + up * 44, 176 - up * 66);
    pen.rotate(up * 0.62);
    pen.fillStyle = '#fbf1dc';
    pen.beginPath();
    pen.moveTo(-69, 0);
    pen.quadraticCurveTo(-66, -52, 0, -54);
    pen.quadraticCurveTo(66, -52, 69, 0);
    for (const [x, low] of [[38, 18], [10, 22], [-22, 20], [-69, 18]] as const) pen.quadraticCurveTo(x + 18, low + 6, x, 4);
    pen.fill();
    pen.fillStyle = '#3f7d58';
    for (const side of [-1, 1]) {
      pen.save();
      pen.translate(side * 17, -62);
      pen.rotate(side * 0.5);
      oval(pen, 0, 0, 18, 9);
      pen.restore();
    }
    pen.fillStyle = '#c9402e';
    oval(pen, -5, -56, 7, 7);
    oval(pen, 6, -58, 7, 7);
    pen.restore();
  }

  private drawWorks(pen: Pen, up: number): void {
    const radius = (v: number) => 20 + v * 26;
    pen.save();
    pen.translate(HUB.x, HUB.y + 12);
    pen.rotate(-this.turns * Math.PI * 2);
    pen.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r = radius(this.rim(i / 60));
      pen.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    }
    pen.closePath();
    pen.fillStyle = '#d9ab6c';
    pen.strokeStyle = '#8a5a35';
    pen.lineWidth = 3;
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#5c4a3c';
    oval(pen, 0, 0, 7, 7);
    pen.restore();
    const top = HUB.y + 12 - radius(up) - 7;
    pen.fillStyle = '#d9ab6c';
    pen.fillRect(206, BENCH, 8, top - BENCH);
    pen.fillStyle = '#c9402e';
    oval(pen, 210, top, 7, 7);
    // The handle.
    pen.save();
    pen.translate(306, HUB.y + 12);
    pen.fillStyle = '#fffaf0';
    oval(pen, 0, 0, 29, 29);
    pen.rotate(this.turns * Math.PI * 2);
    pen.fillStyle = '#5c4a3c';
    pen.fillRect(-4, -20, 8, 22);
    pen.fillStyle = '#c9402e';
    oval(pen, 0, -20, 9, 9);
    pen.restore();
  }
}

function oval(pen: Pen, x: number, y: number, wide: number, tall: number): void {
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
  pen.fill();
}
