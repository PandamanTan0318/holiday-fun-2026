import { carArt, ROUND } from '../../driving-home/src/car';
import { thingSign, UNIT } from '../../driving-home/src/signs';
import { JOBS } from '../../driving-home/src/street';
import { size } from '../../driving-home/src/boot';
import { SIZE, type Pen, type Scene } from './scene';

/** Bev and Sandra's, with Colin looking out of the back. */
const { boot, look, answer } = JOBS[3]!;
const [WIDE, HIGH] = [boot[0]!.length * UNIT, boot.length * UNIT];
const EDGE = { x: ROUND.left * UNIT, y: 80 };
const ZOOM = 0.72;

function image(art: string, x: number, y: number, wide: number, high: number): HTMLImageElement {
  const picture = new Image();
  picture.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${wide * 1.5}" height="${high * 1.5}" viewBox="${x} ${y} ${wide} ${high}" font-family="Arial,sans-serif">${art}</svg>`)}`;
  return picture;
}

/** Somebody's car on the way home, with everything in it. */
export class DrivingHome implements Scene {
  private time = 0;
  private lively = false;
  /** Seconds left of the last bump in the road. */
  private bump = 0;
  private readonly car = image(carArt(boot, look), -EDGE.x, -EDGE.y, WIDE + EDGE.x * 2, HIGH + EDGE.y * 2);
  private readonly things = answer.map(({ id, x, y, turn }) => {
    const [w, h] = size(id, turn);
    return { picture: image(thingSign(id, turn), 0, 0, w * UNIT, h * UNIT), x: x * UNIT, y: y * UNIT, w: w * UNIT, h: h * UNIT };
  });

  ground(x: number): number {
    return 268 + Math.sin(x / 70) * 5;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively = lively;
    this.bump = Math.max(0, this.bump - seconds);
  }
  jolt(): void {
    this.bump = 1;
  }
  draw(pen: Pen): void {
    const { time, bump } = this;
    fill(pen, '#a9d3e6', [0, 0, SIZE, 0, SIZE, SIZE, 0, SIZE]);
    fill(pen, '#dcecf3', [0, 190, 90, 150, 190, 196, 300, 140, SIZE, 186, SIZE, SIZE, 0, SIZE]);
    fill(pen, '#ffffff', [0, 214, 120, 200, 260, 212, SIZE, 198, SIZE, SIZE, 0, SIZE]);
    fill(pen, '#33383d', [206, 205, 214, 205, 390, SIZE, 30, SIZE]);
    // The road comes out from under the car.
    for (let i = 0; i < 5; i++) {
      const near = ((i + time * (this.lively ? 1.4 : 0.6)) % 5) / 5;
      const [top, tall] = [205 + near ** 2 * 215, 4 + near * 34];
      fill(pen, '#ffffff', [210 - 1 - near * 4, top, 210 + 1 + near * 4, top, 210 + 2 + near * 5, top + tall, 210 - 2 - near * 5, top + tall]);
    }
    const hop = Math.abs(Math.sin(bump * Math.PI * 3)) * bump * 34;
    pen.save();
    pen.translate(SIZE / 2, 306 + Math.sin(time * 9) * (this.lively ? 1.6 : 0.5) - hop * 0.6);
    pen.rotate(Math.sin(time * 2.3) * 0.008 + Math.sin(bump * 20) * bump * 0.06);
    pen.scale(ZOOM, ZOOM);
    pen.translate(-WIDE / 2, -HIGH);
    paint(pen, this.car, -EDGE.x, -EDGE.y, WIDE + EDGE.x * 2, HIGH + EDGE.y * 2);
    this.things.forEach(({ picture, x, y, w, h }, i) => paint(pen, picture, x, y - hop * (0.15 + (i % 3) * 0.12), w, h));
    pen.restore();
  }
}
function paint(pen: Pen, picture: HTMLImageElement, x: number, y: number, wide: number, high: number): void {
  // Until it has loaded, there is nothing to draw.
  if (picture.complete && picture.naturalWidth) pen.drawImage(picture, x, y, wide, high);
}
function fill(pen: Pen, colour: string, corners: readonly number[]): void {
  pen.fillStyle = colour;
  pen.beginPath();
  for (let i = 0; i < corners.length; i += 2) pen.lineTo(corners[i]!, corners[i + 1]!);
  pen.fill();
}
