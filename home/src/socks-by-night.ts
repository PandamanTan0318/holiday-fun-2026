import { CREAM, drawDog, drawSheep, GOLD, INK, outline, star, ULTRAMARINE, VERMILION } from '../../socks-by-night/src/beasts';
import { yan } from '../../socks-by-night/src/count';
import { SIZE, type Pen, type Scene } from './scene';

const SNOW = '#8ba6cd';
/** Seconds from one sheep to the next. */
const EVERY = 1.5;
const STARS = [[92, 96, 7], [150, 62, 5], [214, 92, 6], [286, 58, 8], [338, 112, 6], [120, 158, 5], [308, 168, 5]] as const;

/** Sheep going over a fence, one after another, being counted by a dog. */
export class SocksByNight implements Scene {
  private time = 0;
  private startled = 0;

  ground(x: number): number {
    return 326 - Math.sin((x / SIZE) * Math.PI) * 14;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.8 : 1);
    this.startled = Math.max(0, this.startled - seconds);
  }

  jolt(): void {
    this.startled = 1.6;
  }

  draw(pen: Pen): void {
    const { time } = this;
    const scared = Math.min(1, this.startled);
    pen.fillStyle = ULTRAMARINE;
    pen.fillRect(0, 0, SIZE, SIZE);
    for (const [x, y, r] of STARS) star(pen, x, y, r + Math.sin(time * 2 + x) * 0.8, GOLD, 1);
    pen.beginPath();
    pen.moveTo(-10, SIZE + 10);
    for (let x = -10; x <= SIZE + 10; x += 10) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE + 10, SIZE + 10);
    pen.closePath();
    outline(pen, SNOW, 3);

    // The fence.
    pen.lineCap = 'round';
    for (const y of [286, 301]) {
      pen.beginPath();
      pen.moveTo(170, y);
      pen.lineTo(250, y);
      pen.lineWidth = 11;
      pen.strokeStyle = INK;
      pen.stroke();
      pen.lineWidth = 6;
      pen.strokeStyle = '#d79a55';
      pen.stroke();
    }
    for (const x of [176, 210, 244]) {
      pen.beginPath();
      pen.roundRect(x - 5, 270, 10, 50, 4);
      outline(pen, '#d79a55', 2.4);
    }

    const passed = time / EVERY;
    for (let i = 0; i < 4; i++) {
      const which = Math.floor(passed) - i;
      const x = -40 + (passed - which) * 142;
      const near = Math.max(0, 1 - ((x - 210) / 84) ** 2);
      pen.save();
      pen.translate(x, this.ground(x) + 14 - near * 92 - scared * Math.abs(Math.sin(time * 14 + i * 2)) * 26);
      pen.scale(1.75, 1.75);
      drawSheep(pen, { kind: ((which % 5) + 5) % 5 === 4 ? 'black' : 'ewe', mark: null, face: 1, walked: x * 0.9, fear: Math.max(scared, near * 0.7), moving: true, eating: false, time: time + i });
      pen.restore();
      if (near <= 0.05) continue;
      pen.save();
      pen.globalAlpha = Math.min(1, near * 2);
      pen.font = "38px 'Sansita Swashed', serif";
      pen.textAlign = 'center';
      pen.lineWidth = 7;
      pen.lineJoin = 'round';
      pen.strokeStyle = INK;
      const words = yan((((which % 10) + 10) % 10) + 1);
      pen.strokeText(words, 210, 142);
      pen.fillStyle = CREAM;
      pen.fillText(words, 210, 142);
      pen.restore();
    }

    pen.save();
    pen.translate(302, 372);
    pen.scale(1.75, 1.75);
    drawDog(pen, { face: -1, walked: 0, speed: 0, barking: scared > 0 || (passed % 1 > 0.7 && passed % 1 < 0.86), dizzy: false, time });
    pen.restore();
    // And an odd sock, which nobody has noticed.
    pen.save();
    pen.translate(150, 372);
    pen.rotate(0.5);
    pen.beginPath();
    pen.moveTo(-8, -28);
    pen.lineTo(8, -28);
    pen.lineTo(8, -6);
    pen.quadraticCurveTo(24, -5, 22, 5);
    pen.quadraticCurveTo(10, 11, -4, 7);
    pen.quadraticCurveTo(-11, 3, -8, -8);
    pen.closePath();
    outline(pen, VERMILION, 2.6);
    pen.restore();
  }
}
