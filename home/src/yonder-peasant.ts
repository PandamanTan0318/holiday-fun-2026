import { HIGH, WIDE, paint } from '../../yonder-peasant/src/easel';
import { cover } from '../../yonder-peasant/src/pictures';
import { SIZE, type Pen, type Scene } from './scene';

const TYPED = ['look out', 'who is he', 'bring me wine', 'thank cook'];

/** A television out in the snow, with a king on it, waiting for somebody to type something. */
export class YonderPeasant implements Scene {
  private time = 0;
  private letters = TYPED[0]!.length;
  private line = 0;
  private fuzz = 0;
  private readonly easel = cover();
  private readonly picture = document.createElement('canvas');
  private image: ImageData | null = null;

  constructor() {
    this.picture.width = WIDE;
    this.picture.height = HIGH;
    this.easel.work(Infinity);
  }

  ground(x: number): number {
    return 330 + Math.sin(x / 60 + 1) * 6;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.fuzz = Math.max(0, this.fuzz - seconds);
    this.letters += seconds * (lively ? 9 : 3);
    // Leave each line up for a while.
    if (this.letters > TYPED[this.line]!.length + (lively ? 9 : 14)) {
      this.letters = 0;
      this.line = (this.line + 1) % TYPED.length;
    }
  }

  jolt(): void {
    this.fuzz = 1.2;
  }

  draw(pen: Pen): void {
    const sky = pen.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, '#120f26');
    sky.addColorStop(1, '#3b3263');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    const glow = pen.createRadialGradient(210, 220, 40, 210, 220, 210);
    glow.addColorStop(0, '#7f9fe077');
    glow.addColorStop(1, '#7f9fe000');
    pen.fillStyle = glow;
    pen.fillRect(0, 0, SIZE, SIZE);

    // The aerial.
    pen.strokeStyle = '#c9c2b4';
    pen.lineWidth = 4;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(150, 62);
    pen.lineTo(208, 116);
    pen.lineTo(282, 50);
    pen.stroke();
    pen.fillStyle = '#c9c2b4';
    for (const [x, y] of [[150, 62], [282, 50]] as const) {
      pen.beginPath();
      pen.arc(x, y, 5, 0, Math.PI * 2);
      pen.fill();
    }

    pen.fillStyle = '#171415';
    pen.beginPath();
    pen.roundRect(56, 110, 308, 240, 26);
    pen.fill();
    pen.fillStyle = '#3a3536';
    pen.beginPath();
    pen.roundRect(56, 110, 308, 232, 26);
    pen.fill();
    pen.save();
    pen.beginPath();
    pen.roundRect(74, 127, 272, 180, 20);
    pen.fillStyle = '#0d0b1e';
    pen.fill();
    pen.clip();
    const brush = this.picture.getContext('2d');
    if (brush) {
      this.image ??= brush.createImageData(WIDE, HIGH);
      paint(this.easel, this.image, Math.floor(this.time * 5));
      brush.putImageData(this.image, 0, 0);
      pen.imageSmoothingEnabled = false;
      const slip = this.fuzz > 0 ? Math.sin(this.time * 40) * 14 * this.fuzz : 0;
      pen.drawImage(this.picture, 0, 0, 292, HIGH, 74 + slip, 127, 272, 130);
    }
    pen.fillStyle = '#ffd264';
    pen.font = '700 25px ui-monospace, Menlo, Consolas, monospace';
    pen.textBaseline = 'middle';
    const said = `>${TYPED[this.line]!.slice(0, Math.floor(this.letters))}`;
    pen.fillText(said, 90, 282);
    if (this.time % 1 < 0.6) pen.fillRect(94 + pen.measureText(said).width, 270, 13, 23);
    pen.fillStyle = '#0000002e';
    for (let y = 127; y < 307; y += 5) pen.fillRect(74, y, 272, 2);
    pen.restore();

    pen.fillStyle = '#ea7f38';
    pen.fillRect(300, 319, 26, 7);
    // Snow on the set.
    pen.fillStyle = '#f3f6ff';
    pen.beginPath();
    pen.moveTo(60, 124);
    pen.quadraticCurveTo(70, 100, 130, 102);
    pen.quadraticCurveTo(210, 92, 290, 102);
    pen.quadraticCurveTo(350, 98, 360, 124);
    pen.quadraticCurveTo(330, 114, 280, 118);
    pen.quadraticCurveTo(200, 110, 140, 119);
    pen.quadraticCurveTo(90, 113, 60, 124);
    pen.fill();
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fill();
  }
}
