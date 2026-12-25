import { SIZE, type Pen, type Scene } from './scene';

const LINE = '#40362f';
interface Pie {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}
const PIES: readonly Pie[] = [{ x: 128, y: 296, size: 0.9 }, { x: 292, y: 312, size: 1.05 }, { x: 212, y: 344, size: 1.2 }];
/** How long each takes to go up, come down and be buried again. */
const LONG = 1.5;

/** A field that somebody ought to have fenced off. */
export class MinceField implements Scene {
  private time = 0;
  /** When each last went off. The first one’s just gone, for anybody who’d rather nothing moved. */
  private readonly off = [-0.42, -99, -99];
  private next = 2.4;
  private turn = 1;

  ground(x: number): number {
    return 330 + Math.sin(x / 80) * 8;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.next -= seconds * (lively ? 1.8 : 0.7);
    if (this.next > 0) return;
    this.off[this.turn] = this.time;
    this.turn = (this.turn + 1) % PIES.length;
    this.next = 2.4;
  }
  jolt(): void {
    // All of them, and that’s why nobody’s been up.
    for (const i of PIES.keys()) this.off[i] = this.time + i * 0.12;
    this.next = 3;
  }
  draw(pen: Pen): void {
    const sky = pen.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, '#8ea6b2');
    sky.addColorStop(0.75, '#efe0bf');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    pen.fillStyle = '#e9ae5c';
    pen.strokeStyle = '#e9ae5c';
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(104, 128, 24, 0, Math.PI * 2);
    pen.fill();
    pen.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const [x, y] = [Math.cos(i / 2.546), Math.sin(i / 2.546)];
      pen.moveTo(104 + x * 33, 128 + y * 33);
      pen.lineTo(104 + x * 48, 128 + y * 48);
    }
    pen.stroke();
    this.hill(pen, '#bccac8', '#98aeb0', (x) => 214 + Math.sin(x / 70 + 1) * 18);
    this.hill(pen, '#dfe3da', '#b5c2bf', (x) => 252 - Math.sin(x / 95) * 14);
    this.hill(pen, '#f8f4e8', '#cfc8b4', (x) => 284 + Math.sin(x / 120 + 2) * 8);
    this.sign(pen);
    PIES.forEach((pie, i) => this.pie(pen, pie, this.time - this.off[i]!));
  }

  private hill(pen: Pen, fill: string, dabs: string, top: (x: number) => number): void {
    pen.fillStyle = fill;
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, top(x));
    pen.lineTo(SIZE, SIZE);
    pen.fill();
    pen.strokeStyle = dabs;
    pen.lineWidth = 2;
    pen.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 97.3) % SIZE;
      const y = top(x) + 8 + ((i * 53.7) % 130);
      pen.moveTo(x, y);
      pen.lineTo(x + 12 + (i % 4) * 4, y - 5 - (i % 3) * 2);
    }
    pen.stroke();
  }

  private sign(pen: Pen): void {
    pen.save();
    pen.translate(SIZE / 2 + 6, 176);
    pen.rotate(-0.05);
    pen.strokeStyle = LINE;
    pen.lineWidth = 4;
    pen.fillStyle = '#8a6a4e';
    pen.beginPath();
    pen.rect(-7, 20, 14, 108);
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#fbf5e4';
    pen.beginPath();
    pen.roundRect(-84, -38, 168, 70, 5);
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#a4412c';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = '800 27px Rockwell, "Roboto Slab", Georgia, serif';
    pen.fillText('DANGER', 0, -17);
    pen.fillText('PIES', 0, 13);
    // It’s all right for some.
    const since = Math.min(...this.off.map((at) => (this.time >= at ? this.time - at : 99)));
    const hop = since < 0.35 ? Math.sin((since / 0.35) * Math.PI) * 14 : 0;
    pen.translate(50, -60 - hop);
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(-5, 14);
    pen.lineTo(-5, 22);
    pen.moveTo(5, 14);
    pen.lineTo(5, 22);
    pen.stroke();
    pen.fillStyle = '#7b5f47';
    pen.beginPath();
    pen.arc(0, 0, 18, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#d2502f';
    pen.beginPath();
    pen.arc(0, 4, 12, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = LINE;
    for (const x of [-6, 6]) {
      pen.beginPath();
      pen.arc(x, -5, 2.4, 0, Math.PI * 2);
      pen.fill();
    }
    pen.fillStyle = '#e9ae5c';
    pen.beginPath();
    pen.moveTo(-4, -2);
    pen.lineTo(4, -2);
    pen.lineTo(0, 5);
    pen.fill();
    pen.restore();
  }

  private pie(pen: Pen, { x, y, size }: Pie, since: number): void {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    const going = since >= 0 && since < LONG;
    const along = since / LONG;
    if (going) {
      pen.fillStyle = `rgba(255, 255, 255, ${(1 - along) * 0.95})`;
      for (let i = 0; i < 9; i += 1) {
        const turn = Math.PI + (i / 8) * Math.PI;
        const far = 22 + Math.sqrt(along) * 46;
        pen.beginPath();
        pen.arc(Math.cos(turn) * far, Math.sin(turn) * far * 0.6 - 4, 13 - along * 6, 0, Math.PI * 2);
        pen.fill();
      }
    }
    // A hole, and then a bump, and then you’d never know.
    pen.fillStyle = '#c9c3b0';
    pen.beginPath();
    pen.ellipse(0, 6, 34, 9, 0, 0, Math.PI * 2);
    pen.fill();
    const up = going ? Math.sin(along * Math.PI) * 92 : 0;
    pen.translate(0, -up);
    pen.rotate(going ? Math.sin(along * Math.PI * 2) * 0.5 : 0);
    pen.strokeStyle = LINE;
    pen.lineWidth = 3;
    pen.fillStyle = '#c98a3e';
    pen.beginPath();
    pen.moveTo(-27, -4);
    pen.lineTo(-19, 14);
    pen.lineTo(19, 14);
    pen.lineTo(27, -4);
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#e6b264';
    pen.beginPath();
    pen.ellipse(0, -5, 29, 11, 0, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#fbf0d0';
    pen.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const [turn, far] = [-Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? 5 : 11];
      pen.lineTo(Math.cos(turn) * far, -6 + Math.sin(turn) * far * 0.55);
    }
    pen.fill();
    pen.restore();
    pen.fillStyle = '#f8f4e8';
    pen.beginPath();
    pen.ellipse(x, y + 17 * size, 38 * size, 11 * size, 0, 0, Math.PI * 2);
    pen.fill();
  }
}
