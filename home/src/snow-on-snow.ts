import { chance, line } from '../../snow-on-snow/src/ink';
import { SIGHTS } from '../../snow-on-snow/src/sights';
import { drawRobin } from '../../snow-on-snow/src/scene';
import { SIZE, type Pen, type Scene } from './scene';

const LOW = 338;
const HIGH = 176;
const PUT = [['nevis', 300, 150], ['church', 118, 232], ['oak', 340, 150], ['cottage', 246, 112], ['postbox', 168, 50]] as const;

/** A village that asked for a light dusting, and a robin going up in the world. */
export class SnowOnSnow implements Scene {
  private level = LOW;
  private time = 0;
  /** Seconds left of a thaw. */
  private thaw = 0;

  ground(x: number): number {
    return this.level + Math.sin(x / 38) * 3;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    if (this.thaw > 0) {
      this.thaw -= seconds;
      this.level += (LOW - this.level) * Math.min(1, seconds * 3.5);
    } else this.level -= seconds * (lively ? 24 : 7);
    if (this.level < HIGH) this.thaw = 1.6;
  }
  jolt(): void {
    this.thaw = 1.6;
  }
  draw(pen: Pen): void {
    ['#23507c', '#396f9c', '#5f97b9', '#94bfd0'].forEach((band, i) => {
      pen.fillStyle = band;
      pen.fillRect(0, i * 78, SIZE, SIZE);
    });
    for (const lit of [false, true]) {
      for (const [id, x, size] of PUT) {
        pen.save();
        pen.translate(x, 362);
        pen.scale(size, size);
        if (!lit) SIGHTS[id]!.draw(pen, this.time);
        SIGHTS[id]!.lit?.(pen, this.time);
        pen.restore();
      }
      if (lit) break;
      this.under(pen, 0);
      pen.fillStyle = '#eef6f9c8';
      pen.fill();
    }
    for (let y = LOW + 16; y > this.level + 8; y -= 26) {
      const points: number[] = [];
      for (let x = 0; x <= SIZE; x += 14) points.push(x, y + Math.sin(x / 44 + y) * 3.5 + chance(x + y) * 2);
      line(pen, '#2c5a8640', 2, ...points);
    }
    this.under(pen, 0);
    pen.strokeStyle = '#fff';
    pen.lineWidth = 6;
    pen.stroke();
    drawRobin(pen, 226, this.ground(226) + 1, 66, Math.max(0, Math.sin(this.time * 1.4) - 0.8) * 20);
  }
  private under(pen: Pen, down: number): void {
    pen.beginPath();
    pen.moveTo(-10, SIZE + 10);
    for (let x = -10; x <= SIZE + 10; x += 10) pen.lineTo(x, this.ground(x) + down);
    pen.lineTo(SIZE + 10, SIZE + 10);
    pen.closePath();
  }
}
