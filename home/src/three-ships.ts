import { drawRig } from '../../three-ships/src/ink';
import { INK } from '../../three-ships/src/paper';
import { SIZE, type Pen, type Scene } from './scene';

const SEA = 292;
/** Seconds for the three of them to go across. */
const TRIP = 17;

/** Three ships going past Bethlehem, which has never had a sea before. */
export class ThreeShips implements Scene {
  private time = 5;
  private swell = 0;

  ground(x: number): number {
    return SEA + 16 + this.wave(x, 0);
  }
  private wave(x: number, row: number): number {
    return Math.sin(x / 34 + this.time * (1.3 + row * 0.2) + row * 2) * (4 + this.swell * 15) + Math.sin(x / 17 - this.time * 0.9 + row) * 1.8;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.8 : 0.8);
    this.swell = Math.max(0, this.swell - seconds * 0.45);
  }
  jolt(): void {
    this.swell = 1;
  }

  private water(pen: Pen, row: number, colour: string): void {
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 7) pen.lineTo(x, SEA + row * 30 + this.wave(x, row));
    pen.lineTo(SIZE, SIZE);
    pen.closePath();
    pen.fillStyle = colour;
    pen.fill();
    pen.strokeStyle = INK;
    pen.lineWidth = row ? 1.4 : 2.6;
    pen.globalAlpha = row ? 0.4 : 1;
    pen.stroke();
    pen.globalAlpha = 1;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#f6ecd2';
    pen.fillRect(0, 0, SIZE, SIZE);
    // The lines of the chart go on up into the sky.
    pen.strokeStyle = INK;
    pen.lineWidth = 1;
    pen.globalAlpha = 0.16;
    pen.beginPath();
    for (let i = 0; i < 24; i++) {
      pen.moveTo(292, 92);
      pen.lineTo(292 + Math.cos((i * Math.PI) / 12) * 600, 92 + Math.sin((i * Math.PI) / 12) * 600);
    }
    pen.stroke();
    pen.globalAlpha = 1;
    // The star it’s all under.
    pen.fillStyle = '#f0ab1d';
    pen.lineWidth = 2;
    pen.beginPath();
    const twinkle = 1 + Math.sin(this.time * 2.3) * 0.07;
    for (let i = 0; i < 16; i++) {
      const far = (i % 2 ? 8 : i % 4 ? 20 : 38) * twinkle;
      pen.lineTo(292 + Math.sin((i * Math.PI) / 8) * far, 92 - Math.cos((i * Math.PI) / 8) * far);
    }
    pen.closePath();
    pen.fill();
    pen.stroke();
    this.hill(pen);
    this.water(pen, 0, '#8bc0c7');
    [0, 1, 2].forEach((i) => {
      const x = ((this.time / TRIP) % 1) * 620 - 40 - i * 82;
      const y = SEA + 22 + this.wave(x, 0);
      pen.save();
      pen.translate(x, y);
      pen.rotate((this.wave(x + 12, 0) - this.wave(x - 12, 0)) / 34);
      pen.scale(2.15, 2.15);
      drawRig(pen, 'three', 'none', this.time + i);
      pen.restore();
    });
    this.water(pen, 1, '#acd3d2');
    this.water(pen, 2, '#cbe1d6');
  }

  private hill(pen: Pen): void {
    pen.strokeStyle = INK;
    pen.lineWidth = 2.6;
    for (const [colour, top, middle, wide] of [['#e9cb86', 196, 300, 210], ['#f0d89a', 236, 120, 190]] as const) {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.moveTo(middle - wide, 340);
      pen.quadraticCurveTo(middle - wide * 0.45, top, middle, top);
      pen.quadraticCurveTo(middle + wide * 0.45, top, middle + wide, 340);
      pen.fill();
      pen.stroke();
      if (top > 200) continue;
      for (const [x, y, w, h, roof] of [[232, 214, 24, 22, 1], [258, 206, 20, 32, 0], [280, 206, 28, 24, 1], [310, 204, 19, 38, 0], [331, 210, 26, 24, 1], [246, 236, 26, 22, 0], [276, 236, 24, 26, 1], [303, 236, 28, 22, 0], [334, 238, 22, 24, 1]] as const) {
        pen.fillStyle = '#fbf3dc';
        pen.fillRect(x, y - h, w, h);
        pen.strokeRect(x, y - h, w, h);
        pen.beginPath();
        if (roof) {
          pen.moveTo(x - 3, y - h);
          pen.lineTo(x + w / 2, y - h - 14);
          pen.lineTo(x + w + 3, y - h);
        } else pen.arc(x + w / 2, y - h, w / 2.5, Math.PI, 0);
        pen.closePath();
        pen.fillStyle = roof ? '#c4654a' : '#f0ab1d';
        pen.fill();
        pen.stroke();
        pen.fillStyle = INK;
        pen.fillRect(x + w / 2 - 3, y - 12, 6, 9);
      }
    }
  }
}
