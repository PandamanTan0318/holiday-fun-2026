import { SIZE, type Pen, type Scene } from './scene';

const TAU = Math.PI * 2;
const RED = '#cf3530';
const GOLD = '#f0b64a';
const HOUSES = [
  { x: 92, w: 78, tall: 62, wall: '#5f8a83' },
  { x: 196, w: 92, tall: 84, wall: '#b5524a' },
  { x: 306, w: 84, tall: 58, wall: '#d99a5b' },
] as const;

/** A learner over the rooftops, not altogether in a straight line. */
export class WatchOut implements Scene {
  private time = 2;
  private loop = 0;
  private lively = false;

  ground(x: number): number {
    return 346 + Math.sin(x / 60) * 5;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.5 : 1);
    this.lively = lively;
    this.loop = Math.max(0, this.loop - seconds / 1.3);
  }

  jolt(): void {
    if (!this.loop) this.loop = 1;
  }

  draw(pen: Pen): void {
    const sky = pen.createLinearGradient(0, 40, 0, 350);
    sky.addColorStop(0, '#37357e');
    sky.addColorStop(1, '#f7a78c');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#ffd9a6';
    pen.beginPath();
    pen.arc(118, 128, 26, 0, TAU);
    pen.fill();
    pen.fillStyle = '#7d6aa8';
    pen.beginPath();
    pen.moveTo(0, 300);
    for (const [x, y] of [[60, 214], [112, 262], [190, 186], [262, 256], [330, 200], [420, 286], [420, 420], [0, 420]] as const) pen.lineTo(x, y);
    pen.fill();
    pen.fillStyle = '#e9e4fa';
    for (const [x, y, w] of [[60, 214, 18], [190, 186, 22], [330, 200, 19]] as const) {
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + w, y + w * 0.98);
      pen.lineTo(x + w * 0.2, y + w * 0.72);
      pen.lineTo(x - w * 0.75, y + w * 1.08);
      pen.fill();
    }

    for (const { x, w, tall, wall } of HOUSES) {
      const top = 350 - tall;
      pen.fillStyle = '#8a5148';
      pen.fillRect(x + w * 0.14, top - 50, 16, 40);
      pen.fillStyle = '#fbf8ff';
      pen.fillRect(x + w * 0.14 - 3, top - 54, 22, 7);
      pen.fillStyle = wall;
      pen.fillRect(x - w / 2, top, w, tall + 20);
      pen.fillStyle = '#fbf8ff';
      pen.beginPath();
      pen.moveTo(x - w / 2 - 10, top + 5);
      pen.lineTo(x, top - 42);
      pen.lineTo(x + w / 2 + 10, top + 5);
      pen.fill();
      pen.fillStyle = '#ffe08a';
      for (const side of [-1, 1]) pen.fillRect(x + side * w * 0.22 - 8, top + 18, 16, 18);
    }

    // It leaves one side of the glass and comes in at the other.
    const across = ((this.time * 62) % 640) - 110;
    const wobble = Math.sin(this.time * 2.3) * 11 + Math.sin(this.time * 1.1) * 8;
    pen.save();
    pen.translate(across, 168 + wobble);
    pen.rotate(Math.cos(this.time * 2.3) * 0.13);
    if (this.loop) {
      const round = (1 - this.loop) * TAU;
      pen.translate(Math.sin(round) * 44, -(1 - Math.cos(round)) * 38);
      pen.rotate(-round);
    }
    this.sleigh(pen);
    pen.restore();

    pen.fillStyle = '#f4f2fb';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fill();
  }

  private sleigh(pen: Pen): void {
    pen.lineCap = pen.lineJoin = 'round';
    const beat = this.time * (this.lively ? 14 : 10);
    pen.strokeStyle = '#4a3028';
    pen.lineWidth = 2.5;
    pen.beginPath();
    pen.moveTo(24, -8);
    pen.lineTo(72, -14);
    pen.stroke();
    // The reindeer.
    pen.save();
    pen.translate(84, Math.sin(beat) * 3 - 4);
    pen.strokeStyle = '#7b543c';
    pen.lineWidth = 5;
    for (const [x, late] of [[-13, 0], [-9, 0.6], [11, 2.2], [15, 2.8]] as const) {
      const swing = Math.sin(beat + late) * 9;
      pen.beginPath();
      pen.moveTo(x, 4);
      pen.lineTo(x + swing * 0.5, 14);
      pen.lineTo(x + swing, 24);
      pen.stroke();
    }
    pen.fillStyle = '#8f6544';
    pen.beginPath();
    pen.ellipse(0, 0, 22, 11, -0.06, 0, TAU);
    pen.fill();
    pen.lineWidth = 9;
    pen.strokeStyle = '#8f6544';
    pen.beginPath();
    pen.moveTo(16, -3);
    pen.lineTo(26, -20);
    pen.stroke();
    pen.beginPath();
    pen.ellipse(31, -23, 10, 6.5, 0.25, 0, TAU);
    pen.fill();
    pen.strokeStyle = '#3d8b7d';
    pen.lineWidth = 6;
    pen.beginPath();
    pen.moveTo(17, -12);
    pen.lineTo(25, -8);
    pen.stroke();
    pen.strokeStyle = '#e4c79c';
    pen.lineWidth = 2.6;
    pen.beginPath();
    pen.moveTo(25, -28);
    pen.quadraticCurveTo(16, -36, 20, -47);
    pen.moveTo(19, -38);
    pen.lineTo(10, -42);
    pen.moveTo(28, -29);
    pen.quadraticCurveTo(25, -38, 31, -46);
    pen.stroke();
    pen.fillStyle = '#2c2438';
    pen.beginPath();
    pen.arc(40, -22, 3.2, 0, TAU);
    pen.arc(32, -25, 1.6, 0, TAU);
    pen.fill();
    pen.restore();

    // The sack, the driver, and somebody holding on.
    pen.fillStyle = '#8a6b45';
    pen.beginPath();
    pen.arc(-33, -20, 17, 0, TAU);
    pen.fill();
    pen.fillStyle = '#3d8b7d';
    pen.fillRect(-46, -45, 15, 14);
    pen.fillStyle = '#7a4a7d';
    pen.fillRect(-15, -26, 15, 24);
    pen.fillStyle = '#d8c4e8';
    pen.beginPath();
    pen.arc(-7, -33, 9.5, 0, TAU);
    pen.fill();
    pen.fillStyle = '#e8b795';
    pen.beginPath();
    pen.arc(-4, -32, 6.4, 0, TAU);
    pen.fill();
    pen.fillStyle = '#2f6f9f';
    pen.fillRect(4, -25, 14, 22);
    pen.fillStyle = '#c98d68';
    pen.beginPath();
    pen.arc(12, -32, 8, 0, TAU);
    pen.fill();
    pen.fillStyle = RED;
    pen.beginPath();
    pen.moveTo(3, -36);
    pen.quadraticCurveTo(10, -52, 21, -36);
    pen.fill();
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.arc(11, -46, 3.6, 0, TAU);
    pen.fill();
    pen.fillStyle = RED;
    pen.beginPath();
    pen.moveTo(-40, -22);
    pen.quadraticCurveTo(-30, -4, -10, -9);
    pen.lineTo(26, -14);
    pen.quadraticCurveTo(28, 12, 10, 13);
    pen.lineTo(-26, 13);
    pen.quadraticCurveTo(-42, 8, -40, -22);
    pen.fill();
    pen.strokeStyle = GOLD;
    pen.lineWidth = 3.5;
    pen.beginPath();
    pen.moveTo(-42, 23);
    pen.lineTo(26, 23);
    pen.quadraticCurveTo(42, 21, 37, 9);
    pen.moveTo(-22, 13);
    pen.lineTo(-24, 23);
    pen.moveTo(12, 13);
    pen.lineTo(14, 23);
    pen.stroke();
    pen.save();
    pen.translate(-46, 2);
    pen.rotate(0.08);
    pen.fillStyle = '#fffdf6';
    pen.fillRect(-13, -14, 27, 28);
    pen.fillStyle = '#d3222a';
    pen.fillRect(-6, -10, 5.5, 20);
    pen.fillRect(-6, 5, 14, 5.5);
    pen.restore();
  }
}
