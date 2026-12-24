import { SIZE, type Pen, type Scene } from './scene';

const INK = '#15191d';

/** A front door, and Marley's face where the knocker should be. */
export class MoreOfGravy implements Scene {
  private time = 0;
  /** How far the jaw has dropped, from 0 to 1. */
  private jaw = 0;
  private fright = 0;

  ground(): number {
    return 360;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.fright = Math.max(0, this.fright - seconds * 0.5);
    const wanted = lively || this.fright > 0 ? 1 : 0;
    this.jaw += (wanted - this.jaw) * Math.min(1, seconds * 6);
  }

  jolt(): void {
    this.fright = 1;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#5b6d72';
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.strokeStyle = '#4a5a60';
    pen.lineWidth = 4;
    for (let row = 0; row < 14; row++) {
      pen.beginPath();
      pen.moveTo(0, row * 32);
      pen.lineTo(SIZE, row * 32);
      for (let x = row % 2 ? 0 : 34; x < SIZE; x += 68) {
        pen.moveTo(x, row * 32);
        pen.lineTo(x, row * 32 + 32);
      }
      pen.stroke();
    }
    pen.lineJoin = 'round';
    pen.lineCap = 'round';
    pen.strokeStyle = INK;
    pen.lineWidth = 6;
    pen.fillStyle = '#1f4149';
    pen.beginPath();
    pen.moveTo(94, 390);
    pen.lineTo(94, 130);
    pen.quadraticCurveTo(98, 30, 210, 28);
    pen.quadraticCurveTo(322, 30, 326, 130);
    pen.lineTo(326, 390);
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#18333a';
    pen.lineWidth = 4;
    for (const x of [116, 220]) {
      pen.fillRect(x, 286, 84, 90);
      pen.strokeRect(x, 286, 84, 90);
    }
    const glow = pen.createRadialGradient(210, 160, 20, 210, 160, 150);
    glow.addColorStop(0, `rgba(190, 255, 224, ${0.6 + 0.16 * Math.sin(this.time * 1.7)})`);
    glow.addColorStop(1, 'rgba(120, 224, 184, 0)');
    pen.fillStyle = glow;
    pen.fillRect(60, 10, 300, 300);
    this.drawFace(pen);
  }

  private drawFace(pen: Pen): void {
    const drop = this.jaw * 26;
    // The ring hangs from the ears.
    for (const [colour, wide] of [[INK, 25], ['#c9973f', 15]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = wide;
      pen.beginPath();
      pen.moveTo(154, 178);
      pen.bezierCurveTo(130, 296 + drop * 0.6, 290, 296 + drop * 0.6, 266, 178);
      pen.stroke();
    }
    pen.strokeStyle = INK;
    pen.lineWidth = 5;
    pen.fillStyle = '#eefaf2';
    pen.beginPath();
    pen.ellipse(210, 156 + drop / 2, 66, 88 + drop / 2, 0, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.moveTo(210, 72);
      pen.quadraticCurveTo(210 + side * 22, 30, 210 + side * 40, 52);
      pen.quadraticCurveTo(210 + side * 40, 74, 210, 72);
      pen.fill();
      pen.stroke();
    }
    pen.fillStyle = '#c5e6d6';
    pen.beginPath();
    pen.ellipse(210, 158 + drop / 2, 49, 70 + drop / 2, 0, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    const look = Math.sin(this.time * 0.8) * 5;
    for (const side of [-1, 1]) {
      pen.fillStyle = '#fffdf4';
      pen.beginPath();
      pen.ellipse(210 + side * 21, 144, 12 + this.jaw * 3, 11 + this.jaw * 6, 0, 0, Math.PI * 2);
      pen.fill();
      pen.stroke();
      pen.fillStyle = INK;
      pen.beginPath();
      pen.arc(210 + side * 21 + look, 145, 4, 0, Math.PI * 2);
      pen.fill();
      pen.beginPath();
      pen.moveTo(210 + side * 9, 125 - this.jaw * 9);
      pen.lineTo(210 + side * 34, 122 - this.jaw * 3);
      pen.stroke();
    }
    pen.beginPath();
    pen.moveTo(206, 146);
    pen.quadraticCurveTo(198, 168, 200, 172);
    pen.quadraticCurveTo(210, 180, 220, 171);
    pen.stroke();
    pen.fillStyle = '#3a1a1c';
    pen.beginPath();
    pen.ellipse(210, 196 + drop * 0.6, 14 + this.jaw * 3, 2 + drop * 0.7, 0, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
  }
}
