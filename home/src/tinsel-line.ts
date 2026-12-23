import { SIZE, type Pen, type Scene } from './scene';

/** The line round the foot of the tree. */
const LOOP = { x: 210, y: 322, wide: 148, tall: 40 } as const;
const FLOOR = 262;
const WAGONS = ['#e8a32c', '#c93a4b', '#4a8f4e'] as const;
const BULBS = ['#ffcf4d', '#ff6a5c', '#6fdcf0', '#ff9cc8'] as const;
const TIERS = 5;

/** A toy train that goes round the Christmas tree. */
export class TinselLine implements Scene {
  /** Tinsel, not snow. */
  readonly flakes = '#ffe08a';
  private time = 0;
  private way = 0;
  private speed = 0.55;
  /** How far the train still has to come down, after a shake. */
  private hop = 0;

  ground(): number {
    return 352;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.speed += ((lively ? 1.7 : 0.55) - this.speed) * (1 - Math.exp(-3 * seconds));
    this.way += this.speed * seconds;
    this.hop = Math.max(0, this.hop - seconds * 1.4);
  }

  jolt(): void {
    this.hop = 1;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#c8523d';
    pen.fillRect(0, 0, SIZE, FLOOR);
    pen.fillStyle = '#d4634b';
    for (let x = 0; x < SIZE; x += 84) pen.fillRect(x, 0, 42, FLOOR);
    this.drawWindow(pen);
    pen.fillStyle = '#fbeedb';
    pen.fillRect(0, FLOOR - 20, SIZE, 20);
    pen.fillStyle = '#c98a4e';
    pen.fillRect(0, FLOOR, SIZE, SIZE);
    for (let i = 0; i < 9; i++) line(pen, 210 + (i - 4) * 40, FLOOR, 210 + (i - 4) * 92, SIZE, 2, '#a9693a');
    pen.fillStyle = '#eef4f6';
    oval(pen, LOOP.x, LOOP.y, 190, 62);
    pen.strokeStyle = '#d8342f';
    pen.lineWidth = 3;
    pen.setLineDash([10, 9]);
    pen.beginPath();
    pen.ellipse(LOOP.x, LOOP.y, 182, 56, 0, 0, Math.PI * 2);
    pen.stroke();
    pen.setLineDash([]);
    drawTrack(pen);

    const cars = [0, 1, 2, 3].map((i) => ({ i, angle: this.way - i * 0.36 }));
    // What is behind the tree is drawn before it, and the rest from back to front.
    const height = (angle: number): number => Math.sin(angle);
    cars.sort((a, b) => height(a.angle) - height(b.angle));
    for (const car of cars) if (height(car.angle) < 0) this.drawCar(pen, car.i, car.angle);
    this.drawTree(pen);
    for (const car of cars) if (height(car.angle) >= 0) this.drawCar(pen, car.i, car.angle);
  }

  private drawWindow(pen: Pen): void {
    pen.fillStyle = '#fbeedb';
    pen.fillRect(292, 74, 104, 128);
    pen.fillStyle = '#2b3f86';
    pen.fillRect(301, 83, 86, 110);
    pen.fillStyle = '#fff3c9';
    oval(pen, 362, 112, 13, 13);
    pen.fillStyle = '#fff';
    for (let i = 0; i < 16; i++) {
      const y = (i * 37 + this.time * 14) % 106;
      oval(pen, 305 + ((i * 53) % 78) + Math.sin(this.time + i) * 3, 85 + y, 2, 2);
    }
    pen.fillStyle = '#fbeedb';
    pen.fillRect(341, 80, 6, 116);
    pen.fillRect(298, 134, 92, 6);
  }

  private drawTree(pen: Pen): void {
    const { x } = LOOP;
    pen.fillStyle = '#6d4128';
    pen.fillRect(x - 9, 270, 18, 40);
    pen.fillStyle = '#c23a30';
    pen.beginPath();
    pen.moveTo(x - 36, 290);
    pen.lineTo(x + 36, 290);
    pen.lineTo(x + 28, 326);
    pen.quadraticCurveTo(x, 334, x - 28, 326);
    pen.fill();
    pen.fillStyle = '#e8b040';
    pen.beginPath();
    pen.roundRect(x - 39, 285, 78, 9, 4);
    pen.fill();
    const greens = ['#1c5a42', '#21664a', '#277253', '#2d7e5a', '#358a62'];
    for (let i = 0; i < TIERS; i++) {
      const foot = 276 - i * 40;
      const half = 98 - i * 16;
      const top = foot - 82 + i * 3;
      pen.fillStyle = greens[i]!;
      pen.beginPath();
      pen.moveTo(x, top);
      pen.quadraticCurveTo(x + half * 0.5, foot - 26, x + half, foot);
      const points = 6;
      for (let j = 0; j < points; j++) {
        const from = x + half - (j * 2 * half) / points;
        const to = from - (2 * half) / points;
        pen.quadraticCurveTo((from + to) / 2, foot + 20 - Math.abs(j - 2.5) * 3, to, foot + (j === points - 1 ? 0 : 4));
      }
      pen.quadraticCurveTo(x - half * 0.5, foot - 26, x, top);
      pen.fill();
      for (let j = 0; j <= 4; j++) {
        const along = j / 2 - 1;
        const glow = 0.5 + 0.5 * Math.sin(this.time * (2 + this.speed * 2) + j * 1.7 + i * 2.3);
        const at = { x: x + along * half * 0.74, y: foot - 6 - Math.abs(along) * 7 };
        pen.fillStyle = BULBS[(i + j) % BULBS.length]!;
        pen.globalAlpha = 0.3 * glow;
        oval(pen, at.x, at.y, 11, 11);
        pen.globalAlpha = 0.65 + 0.35 * glow;
        oval(pen, at.x, at.y, 4.6, 4.6);
        pen.globalAlpha = 1;
      }
    }
    pen.fillStyle = '#ffdf66';
    pen.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 8 : 19;
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      pen.lineTo(x + Math.cos(angle) * r, 38 + Math.sin(angle) * r);
    }
    pen.fill();
  }

  private drawCar(pen: Pen, i: number, angle: number): void {
    const near = 0.86 + Math.sin(angle) * 0.2;
    const x = LOOP.x + Math.cos(angle) * LOOP.wide;
    const bounce = Math.abs(Math.sin(this.hop * 7 + i)) * this.hop * 16;
    const y = LOOP.y + Math.sin(angle) * LOOP.tall - bounce;
    // It runs left along the front, and turns through the bends.
    const face = -Math.sin(angle);
    const squeeze = Math.sign(face || 1) * Math.max(0.5, Math.abs(face));
    pen.save();
    pen.translate(x, y);
    pen.scale(near * squeeze, near);
    pen.rotate(Math.cos(angle) * -0.16 * Math.sign(squeeze));
    if (i === 0) this.drawEngine(pen);
    else {
      pen.fillStyle = '#fff';
      oval(pen, 0, -33, 9, 10);
      pen.fillStyle = ['#a8683a', '#f7cf3d', '#26324a'][i - 1]!;
      oval(pen, 0, -31, 10, 11);
      pen.fillStyle = '#2a2230';
      oval(pen, 3, -33, 1.6, 1.8);
      pen.fillStyle = WAGONS[i - 1]!;
      pen.fillRect(-20, -27, 40, 17);
      pen.fillStyle = '#fff';
      pen.fillRect(-21, -29, 42, 4);
      wheel(pen, -11, -7, 7);
      wheel(pen, 11, -7, 7);
    }
    pen.restore();
  }

  private drawEngine(pen: Pen): void {
    for (let i = 0; i < 4; i++) {
      const age = (this.time * 0.9 + i / 4) % 1;
      pen.globalAlpha = (1 - age) * 0.85;
      pen.fillStyle = '#fff';
      oval(pen, 17 - age * 26, -52 - age * 34, 4 + age * 9, 4 + age * 9);
    }
    pen.globalAlpha = 1;
    // The panda, who always drives.
    pen.fillStyle = '#2a2230';
    oval(pen, -23, -55, 5, 5);
    oval(pen, -9, -56, 5, 5);
    pen.fillStyle = '#fff';
    oval(pen, -15, -46, 13, 12);
    pen.fillStyle = '#2a2230';
    oval(pen, -7, -47, 3, 4);
    oval(pen, -14, -47, 3, 4);
    oval(pen, -4, -42, 2, 1.6);
    pen.fillStyle = '#27506b';
    pen.fillRect(-24, -60, 18, 7);
    pen.fillRect(-10, -55, 11, 3);
    pen.fillStyle = '#157a86';
    pen.fillRect(-30, -36, 28, 24);
    pen.beginPath();
    pen.roundRect(-4, -34, 36, 22, 6);
    pen.fill();
    pen.fillStyle = '#e8b040';
    pen.fillRect(6, -34, 3.5, 22);
    pen.fillRect(-31, -38, 29, 4);
    pen.fillStyle = '#2a2230';
    pen.fillRect(16, -46, 8, 13);
    pen.fillStyle = '#d8342f';
    pen.fillRect(13, -50, 14, 5);
    pen.fillRect(-32, -13, 66, 5);
    pen.fillStyle = '#ffd873';
    oval(pen, 33, -27, 3.5, 4.5);
    wheel(pen, -18, -7, 8);
    wheel(pen, 2, -7, 8);
    wheel(pen, 22, -7, 8);
  }
}

function drawTrack(pen: Pen): void {
  for (let i = 0; i < 46; i++) {
    const angle = (i / 46) * Math.PI * 2;
    const at = (out: number): [number, number] => [LOOP.x + Math.cos(angle) * (LOOP.wide + out), LOOP.y + Math.sin(angle) * (LOOP.tall + out * 0.5)];
    line(pen, ...at(-12), ...at(12), 5, '#b8783f');
  }
  pen.strokeStyle = '#4c5a68';
  pen.lineWidth = 2.6;
  for (const out of [-7, 7]) {
    pen.beginPath();
    pen.ellipse(LOOP.x, LOOP.y, LOOP.wide + out, LOOP.tall + out * 0.5, 0, 0, Math.PI * 2);
    pen.stroke();
  }
}

function wheel(pen: Pen, x: number, y: number, r: number): void {
  pen.fillStyle = '#d8342f';
  oval(pen, x, y, r, r);
  pen.fillStyle = '#e8b040';
  oval(pen, x, y, r * 0.35, r * 0.35);
}

function oval(pen: Pen, x: number, y: number, rx: number, ry: number): void {
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  pen.fill();
}

function line(pen: Pen, x: number, y: number, tox: number, toy: number, wide: number, colour: string): void {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(tox, toy);
  pen.stroke();
}
