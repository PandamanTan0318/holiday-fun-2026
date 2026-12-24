import { SIZE, type Pen, type Scene } from './scene';

const INK = '#1a1c4b';
const TILE = 74;
/** Where the last letter hangs, and where it lands. */
const HUNG = 128;
const LANDED = 268;

/** NOEL on a string, with an L that will not stay on it. */
export class FirstNoL implements Scene {
  private time = 0;
  private y = HUNG;
  private speed = 0;
  /** Seconds it has been lying in the snow. */
  private lain = 0;
  private falling = false;

  ground(x: number): number {
    return 326 + Math.sin(x / 60) * 7;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    if (lively && !this.falling && this.y <= HUNG + 1) this.jolt();
    if (!this.falling) {
      // Somebody puts it back.
      this.y += (HUNG - this.y) * Math.min(1, seconds * 5);
      return;
    }
    this.speed += 900 * seconds;
    this.y += this.speed * seconds;
    if (this.y < LANDED) return;
    this.y = LANDED;
    this.speed = this.speed > 120 ? this.speed * -0.38 : 0;
    this.lain += seconds;
    if (this.lain > 1.4) this.falling = false;
  }

  jolt(): void {
    this.falling = true;
    this.lain = 0;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#2a3180';
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#fff7ea';
    for (let i = 0; i < 26; i++) {
      pen.globalAlpha = 0.45 + 0.4 * Math.sin(this.time * 1.3 + i * 2);
      pen.beginPath();
      pen.arc((i * 97) % SIZE, (i * 53) % 280, 1.6 + (i % 3), 0, Math.PI * 2);
      pen.fill();
    }
    pen.globalAlpha = 1;
    pen.fillStyle = '#1c6b69';
    for (const [x, size] of [[42, 1], [118, 0.75], [300, 0.8], [376, 1.05]] as const) {
      pen.beginPath();
      for (const [dx, dy] of [[0, -150], [38, -84], [20, -84], [56, 0], [-56, 0], [-20, -84], [-38, -84]] as const) pen.lineTo(x + dx * size, 340 + dy * size);
      pen.fill();
    }
    pen.fillStyle = '#e9ecff';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 12) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fill();
    pen.strokeStyle = '#f9b934';
    pen.lineWidth = 6;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(10, 84);
    pen.quadraticCurveTo(210, 116, 410, 84);
    pen.stroke();
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `900 56px Rockwell, Georgia, serif`;
    [...'NOEL'].forEach((letter, i) => {
      const last = i === 3;
      const down = last ? (this.y - HUNG) / (LANDED - HUNG) : 0;
      pen.save();
      pen.translate(87 + i * 82, last ? this.y : HUNG);
      pen.rotate(Math.sin(this.time * 1.6 + i) * 0.05 * (1 - down) + down * 0.42);
      if (down < 0.02) {
        pen.beginPath();
        pen.moveTo(0, -36);
        pen.lineTo(0, -20);
        pen.stroke();
      }
      pen.fillStyle = last ? '#f9b934' : '#fff7ea';
      pen.fillRect(-TILE / 2, -22, TILE, TILE + 12);
      pen.fillStyle = last ? '#c93a1c' : INK;
      pen.fillText(letter, 0, 23);
      pen.restore();
    });
  }
}
