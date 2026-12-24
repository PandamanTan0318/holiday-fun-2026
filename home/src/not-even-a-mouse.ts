import { SIZE, type Pen, type Scene } from './scene';

const FLOOR = 250;
const FUR = '#a08f9e';
const PINK = '#f3a5b0';
const INK = '#2b2038';
const CAT = '#e58a3c';
/** How long the mouse walks, and then stands, in seconds. */
const WALK = 2.2;
const STAND = 1.3;

/** Somebody small, going past somebody asleep. */
export class NotEvenAMouse implements Scene {
  private time = 0;
  private lively = false;
  /** How far along its way the mouse is, and how long it has been walking or standing. */
  private way = 280;
  private spell = 0;
  /** How far open the cat's eyes are. */
  private awake = 0;
  private alarm = 0;

  ground(): number {
    return 356;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively = lively;
    this.alarm = Math.max(0, this.alarm - seconds * 0.45);
    this.spell = (this.spell + seconds) % (WALK + STAND);
    if (this.walking) this.way = (this.way + seconds * 34) % 460;
    const open = this.alarm > 0 ? 1 : lively ? 0.55 : 0;
    this.awake += (open - this.awake) * (1 - Math.exp(-7 * seconds));
  }

  /** It never walks while it is being looked at. */
  private get walking(): boolean {
    return this.alarm === 0 && !this.lively && this.spell < WALK;
  }

  jolt(): void {
    this.alarm = 1;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#4a3b86';
    pen.fillRect(0, 0, SIZE, FLOOR);
    pen.fillStyle = '#57479a';
    for (let x = 0; x < SIZE; x += 60) pen.fillRect(x, 0, 26, FLOOR);
    this.drawWindow(pen);
    this.drawHole(pen);
    pen.fillStyle = '#fff1dc';
    pen.fillRect(0, FLOOR - 14, 292, 16);
    pen.fillRect(366, FLOOR - 14, SIZE, 16);
    pen.fillStyle = '#a4654f';
    pen.fillRect(0, FLOOR, SIZE, SIZE - FLOOR);
    pen.fillStyle = '#7f4a45';
    for (let y = FLOOR + 26; y < SIZE; y += 34) pen.fillRect(0, y, SIZE, 3);
    pen.fillStyle = '#c23a55';
    oval(pen, 196, 350, 176, 50);
    pen.strokeStyle = '#fbe9c8';
    pen.lineWidth = 4;
    pen.beginPath();
    pen.ellipse(196, 350, 158, 40, 0, 0, Math.PI * 2);
    pen.stroke();
    this.drawCat(pen);
    this.drawMouse(pen, this.way - 20, 366);
  }

  private drawWindow(pen: Pen): void {
    pen.fillStyle = '#fff1dc';
    pen.fillRect(108, 56, 124, 134);
    pen.fillStyle = '#26356f';
    pen.fillRect(117, 65, 106, 116);
    pen.fillStyle = '#fff6d8';
    oval(pen, 188, 98, 18, 18);
    pen.fillStyle = '#eef3ff';
    pen.beginPath();
    pen.moveTo(117, 181);
    pen.lineTo(117, 164);
    pen.quadraticCurveTo(170, 140, 223, 168);
    pen.lineTo(223, 181);
    pen.fill();
    pen.fillStyle = '#fff1dc';
    pen.fillRect(167, 65, 6, 116);
    pen.fillRect(117, 120, 106, 6);
    pen.fillRect(100, 186, 140, 10);
  }

  private drawHole(pen: Pen): void {
    pen.fillStyle = '#eab64a';
    arch(pen, 329, FLOOR + 2, 42, 86);
    const glow = 0.75 + Math.sin(this.time * 3) * 0.08;
    pen.fillStyle = '#ffd27a';
    arch(pen, 329, FLOOR + 2, 32, 74);
    pen.globalAlpha = glow * 0.35;
    pen.beginPath();
    pen.moveTo(299, FLOOR + 2);
    pen.lineTo(359, FLOOR + 2);
    pen.lineTo(376, FLOOR + 44);
    pen.lineTo(268, FLOOR + 44);
    pen.fill();
    pen.globalAlpha = 1;
    // Somebody is waiting up.
    pen.fillStyle = '#7b6a7c';
    oval(pen, 318, 216, 9, 9);
    oval(pen, 341, 216, 9, 9);
    oval(pen, 329, 232, 14, 16);
  }

  private drawCat(pen: Pen): void {
    const breath = Math.sin(this.time * 1.5) * 2.5 * (1 - this.awake);
    pen.fillStyle = CAT;
    oval(pen, 176, 300 - breath / 2, 92, 48 + breath);
    pen.strokeStyle = '#b95f22';
    pen.lineWidth = 9;
    pen.lineCap = 'round';
    for (const x of [176, 204, 232]) line(pen, x, 262 - breath + Math.abs(x - 176) * 0.14, x + 5, 290);
    // The tail goes all the way round.
    pen.strokeStyle = CAT;
    pen.lineWidth = 24;
    pen.beginPath();
    pen.moveTo(262, 312);
    pen.quadraticCurveTo(252, 350, 184, 342 + Math.sin(this.time * 2) * 3);
    pen.stroke();

    const up = this.awake * 12;
    pen.fillStyle = CAT;
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.moveTo(116 + side * 40, 292 - up);
      pen.lineTo(116 + side * 38, 238 - up);
      pen.lineTo(116 + side * 6, 262 - up);
      pen.fill();
    }
    oval(pen, 116, 296 - up, 48, 40);
    pen.fillStyle = '#fff1dc';
    oval(pen, 116, 312 - up, 26, 18);
    pen.fillStyle = PINK;
    oval(pen, 116, 303 - up, 6, 4);
    for (const side of [-1, 1]) {
      const x = 116 + side * 21;
      if (this.awake > 0.12) {
        pen.fillStyle = '#c9f56b';
        oval(pen, x, 288 - up, 11, 12 * this.awake);
        pen.fillStyle = INK;
        oval(pen, x + Math.max(-4, Math.min(4, (this.way - 130) / 30)), 288 - up, 4, 10 * this.awake);
      } else {
        pen.strokeStyle = INK;
        pen.lineWidth = 3.5;
        pen.beginPath();
        pen.arc(x, 285, 9, 0.3, Math.PI - 0.3);
        pen.stroke();
      }
    }
    if (this.awake > 0.12) return;
    pen.fillStyle = '#d9dcff';
    for (const i of [0, 1, 2]) {
      const rise = (this.time * 0.4 + i / 3) % 1;
      pen.globalAlpha = 1 - rise;
      pen.font = `700 ${18 + rise * 16}px Sansita, serif`;
      pen.fillText('z', 66 - rise * 26 + Math.sin(rise * 6) * 6, 250 - rise * 70);
    }
    pen.globalAlpha = 1;
  }

  private drawMouse(pen: Pen, x: number, floor: number): void {
    const stride = this.walking ? Math.sin(this.time * 9) : 0;
    const shake = this.alarm > 0 ? Math.sin(this.time * 55) * 1.6 : 0;
    pen.save();
    pen.translate(x + shake, floor - Math.abs(stride) * 5);
    pen.strokeStyle = PINK;
    pen.lineWidth = 4;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(-22, -10);
    pen.quadraticCurveTo(-54, -2, -58, -26 + Math.sin(this.time * 3) * 5);
    pen.stroke();
    pen.fillStyle = PINK;
    oval(pen, -9 + stride * 7, -2 + Math.abs(stride) * 4, 10, 5);
    oval(pen, 11 - stride * 7, -2 + Math.abs(stride) * 4, 10, 5);
    pen.fillStyle = '#eab64a';
    oval(pen, -24, -36, 20, 22);
    pen.fillStyle = '#d23a4c';
    oval(pen, -27, -56, 7, 4);
    pen.fillStyle = FUR;
    oval(pen, 0, -26, 23, 26);
    oval(pen, -2, -80, 17, 18);
    pen.fillStyle = PINK;
    oval(pen, -2, -80, 11, 12);
    pen.fillStyle = FUR;
    oval(pen, 12, -60, 25, 21);
    oval(pen, 32, -54, 14, 10);
    pen.fillStyle = PINK;
    oval(pen, 46, -56, 5, 5);
    pen.fillStyle = INK;
    oval(pen, 23, -64, 4, this.alarm > 0 ? 6 : 4.5);
    // A finger to its lips.
    pen.strokeStyle = FUR;
    pen.lineWidth = 7;
    line(pen, 12, -30, this.walking ? 26 : 34, this.walking ? -30 : -44);
    pen.fillStyle = '#d23a4c';
    pen.beginPath();
    pen.moveTo(0, -78);
    pen.quadraticCurveTo(8, -112, -16, -108);
    pen.quadraticCurveTo(22, -124, 30, -78);
    pen.fill();
    pen.fillStyle = '#fffaf2';
    oval(pen, 15, -78, 18, 6);
    oval(pen, -17, -106, 7, 7);
    pen.restore();
  }
}

function oval(pen: Pen, x: number, y: number, wide: number, tall: number): void {
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
  pen.fill();
}

function line(pen: Pen, x: number, y: number, toX: number, toY: number): void {
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(toX, toY);
  pen.stroke();
}

function arch(pen: Pen, x: number, floor: number, half: number, tall: number): void {
  pen.beginPath();
  pen.moveTo(x - half, floor);
  pen.lineTo(x - half, floor - tall + half);
  pen.arc(x, floor - tall + half, half, Math.PI, 0);
  pen.lineTo(x + half, floor);
  pen.fill();
}
