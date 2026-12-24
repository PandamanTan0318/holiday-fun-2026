import { SIZE, type Pen, type Scene } from './scene';

const TAU = Math.PI * 2;
const RED = '#d1382c';
const DARK = '#96231d';
const CREAM = '#f6ecd4';
const INK = '#241c2b';

/** A telephone box in the snow, ringing for anyone who'll answer. */
export class DoYouHear implements Scene {
  private time = 0;
  private ring = 0;

  ground(x: number): number {
    return 338 + Math.sin(x / 70) * 5;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.ring = Math.max(lively ? 0.4 : 0, this.ring - seconds);
    // It rings now and then by itself, twice, as they did.
    if (this.time % 7 < 1.4) this.ring = Math.max(this.ring, 0.05);
  }

  jolt(): void {
    this.ring = 2.5;
  }

  draw(pen: Pen): void {
    const beat = this.time % 1.4;
    const ringing = this.ring > 0 && (beat < 0.4 || (beat > 0.55 && beat < 0.95));
    const sky = pen.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, '#1d2b52');
    sky.addColorStop(1, '#4d619b');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#fff3c9';
    pen.beginPath();
    pen.arc(312, 104, 23, 0, TAU);
    pen.fill();

    pen.fillStyle = '#a9b9de';
    pen.beginPath();
    pen.moveTo(0, 300);
    pen.quadraticCurveTo(110, 232, 220, 288);
    pen.quadraticCurveTo(320, 246, 420, 296);
    pen.lineTo(420, 420);
    pen.lineTo(0, 420);
    pen.fill();
    for (const [x, y, lit] of [[66, 276, 0], [108, 262, 1], [328, 272, 1], [366, 280, 2]] as const) {
      pen.fillStyle = '#2a2338';
      pen.fillRect(x - 14, y - 12, 28, 26);
      pen.fillStyle = '#fff';
      pen.beginPath();
      pen.moveTo(x - 20, y - 11);
      pen.lineTo(x, y - 30);
      pen.lineTo(x + 20, y - 11);
      pen.fill();
      pen.fillStyle = Math.sin(this.time * 0.5 + lit * 2) > -0.4 ? '#ffd97a' : '#4a4160';
      pen.fillRect(x - 5, y - 5, 10, 10);
    }

    // The wire the news comes down.
    pen.strokeStyle = INK;
    pen.lineCap = 'round';
    pen.lineWidth = 7;
    pen.beginPath();
    pen.moveTo(92, 345);
    pen.lineTo(92, 128);
    pen.moveTo(70, 146);
    pen.lineTo(114, 146);
    pen.stroke();
    pen.lineWidth = 2.4;
    pen.beginPath();
    pen.moveTo(-20, 128);
    pen.quadraticCurveTo(40, 168, 92, 146);
    pen.quadraticCurveTo(150, 172, 206, 112);
    pen.stroke();
    if (this.ring > 0) {
      const t = (this.time * 1.3) % 1;
      const u = 1 - t;
      pen.fillStyle = '#ffdc6b';
      pen.beginPath();
      pen.arc(u * u * 92 + 2 * u * t * 150 + t * t * 206, u * u * 146 + 2 * u * t * 172 + t * t * 112, 6, 0, TAU);
      pen.fill();
    }

    pen.fillStyle = '#ffdc6b';
    for (const [size, faint] of [[120, 0.1], [88, 0.13]] as const) {
      pen.globalAlpha = ringing ? faint * 1.9 : faint;
      pen.beginPath();
      pen.arc(222, 226, size, 0, TAU);
      pen.fill();
    }
    pen.globalAlpha = 1;

    pen.save();
    pen.translate(222, 346);
    if (ringing) pen.rotate(Math.sin(this.time * 52) * 0.012);
    pen.fillStyle = DARK;
    pen.fillRect(-56, -14, 112, 22);
    pen.fillStyle = RED;
    pen.fillRect(-50, -206, 100, 198);
    pen.beginPath();
    pen.moveTo(-54, -204);
    pen.lineTo(-54, -222);
    pen.quadraticCurveTo(0, -252, 54, -222);
    pen.lineTo(54, -204);
    pen.fill();
    pen.fillStyle = CREAM;
    pen.fillRect(-38, -214, 76, 13);
    pen.fillStyle = INK;
    for (let i = 0; i < 9; i++) pen.fillRect(-31 + i * 7.2, -210, 4, 5);
    pen.fillStyle = ringing ? '#fff0b8' : '#ffdf8f';
    pen.fillRect(-38, -192, 76, 164);
    // The telephone, hung on the back wall.
    pen.fillStyle = INK;
    pen.fillRect(-17, -130, 34, 48);
    pen.save();
    pen.translate(0, -136 - (ringing ? 3 : 0));
    if (ringing) pen.rotate(Math.sin(this.time * 60) * 0.16);
    pen.lineWidth = 8;
    pen.beginPath();
    pen.moveTo(-18, 0);
    pen.quadraticCurveTo(0, -13, 18, 0);
    pen.stroke();
    pen.beginPath();
    pen.arc(-20, 3, 7, 0, TAU);
    pen.arc(20, 3, 7, 0, TAU);
    pen.fill();
    pen.restore();
    pen.fillStyle = CREAM;
    pen.beginPath();
    pen.arc(0, -108, 11, 0, TAU);
    pen.fill();
    pen.fillStyle = INK;
    for (let i = 0; i < 8; i++) {
      pen.beginPath();
      pen.arc(Math.cos((i / 8) * TAU) * 7.4, -108 + Math.sin((i / 8) * TAU) * 7.4, 1.8, 0, TAU);
      pen.fill();
    }
    pen.fillStyle = RED;
    for (const x of [-27, 23]) pen.fillRect(x, -192, 4, 164);
    for (let i = 1; i < 7; i++) pen.fillRect(-38, -192 + i * 23.4, 76, 4);
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.moveTo(-58, -217);
    pen.quadraticCurveTo(-34, -262, 6, -254);
    pen.quadraticCurveTo(44, -254, 58, -217);
    pen.quadraticCurveTo(30, -230, 0, -230);
    pen.quadraticCurveTo(-30, -230, -58, -217);
    pen.fill();
    pen.restore();

    if (ringing) {
      pen.strokeStyle = CREAM;
      pen.lineWidth = 5;
      for (const side of [-1, 1])
        for (const far of [0, 15]) {
          pen.beginPath();
          pen.arc(222 + side * (66 + far), 212, 16 + far, side > 0 ? -0.7 : Math.PI - 0.7, side > 0 ? 0.7 : Math.PI + 0.7);
          pen.stroke();
        }
    }
    pen.fillStyle = '#f3f6ff';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fill();
  }
}
