import { drawDoor, drawLord, drawTureen } from '../../lords-a-leaping/src/figures';
import { at, COBALT, GLAZE, oval, PALE, path, WASH } from '../../lords-a-leaping/src/ink';
import { SIZE, type Pen, type Scene } from './scene';

const LEFT = 92;
const DOOR = 338;
/** Seconds from the tureen to the door. */
const TRIP = 6;
const PARTY = [1, 8, 4, 6, 5, 9] as const;

/** A dish with lords on it. They come out of the soup and leap for the door. */
export class LordsALeaping implements Scene {
  private time = 3;
  private startled = 0;

  ground(x: number): number {
    return 306 + Math.sin(x / 70) * 6;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.7 : 0.8);
    this.startled = Math.max(0, this.startled - seconds);
  }
  jolt(): void {
    this.startled = 1;
  }
  draw(pen: Pen): void {
    const wash = pen.createLinearGradient(0, 40, 0, 320);
    wash.addColorStop(0, WASH);
    wash.addColorStop(1, GLAZE);
    pen.fillStyle = wash;
    pen.fillRect(0, 0, SIZE, SIZE);
    // A tree with a bird in it, from the first day.
    at(pen, 214, 306, 3.4, 0, () => {
      path(pen, 'M-3 0 Q-1 -14 -2 -30 h4 Q2 -14 4 0z', WASH, COBALT);
      for (const [x, y, r] of [[-15, -34, 12], [15, -35, 12], [0, -46, 15]] as const) oval(pen, x, y, r, r * 0.8, PALE, COBALT);
      for (let i = 0; i < 16; i++) oval(pen, Math.cos(i * 2.4) * (4 + i), -41 + Math.sin(i * 2.4) * (3 + i * 0.6), 1.6, 0.9, WASH);
    });
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 6) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fillStyle = COBALT;
    pen.fill();
    pen.lineWidth = 9;
    pen.strokeStyle = GLAZE;
    pen.beginPath();
    for (let x = 0; x <= SIZE; x += 6) pen.lineTo(x, this.ground(x) + 3);
    pen.stroke();
    for (let i = 0; i < 9; i++) for (let petal = 0; petal < 5; petal++) oval(pen, 60 + i * 40 + Math.cos(petal * 1.257) * 6, 344 + (i % 2) * 22 + Math.sin(petal * 1.257) * 6, 4, 4, '#6f92d8');
    at(pen, DOOR, this.ground(DOOR), 2.9, 0, () => drawDoor(pen, 0, 0, this.time, false));
    const every = TRIP / PARTY.length;
    PARTY.forEach((id, i) => {
      const along = ((this.time + i * every) % TRIP) / TRIP;
      const x = LEFT + (DOOR - LEFT) * along;
      // Three leaps and they’re there.
      const leap = (along * 3) % 1;
      const high = Math.sin(leap * Math.PI) * (62 + this.startled * 70);
      const small = Math.min(1, along * 12, (1 - along) * 14);
      at(pen, x, this.ground(x) - high, 3.3 * small, (leap - 0.5) * 0.3, () => drawLord(pen, id, 0, 0, { state: high > 8 ? 'leaping' : 'walking', way: 1, time: this.time }));
    });
    const lid = Math.max(this.startled, 1 - ((this.time % every) / every) * 3, 0);
    at(pen, LEFT, this.ground(LEFT) - 8, 2.9, 0, () => drawTureen(pen, 0, 0, lid));
  }
}
