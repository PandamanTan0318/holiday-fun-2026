import { drawBackdrop } from '../../holiday/src/backdrop';
import { drawFacade, drawShop, EAVES, isArched, PANE, panePath, ROOF, SHOP, trimOf } from '../../holiday/src/houses';
import { MOODS } from '../../holiday/src/moods';
import { drawResident, residentAt } from '../../holiday/src/residents';
import { ROWS } from '../../holiday/src/song';
import { drawSleigh } from '../../holiday/src/travellers';
import { SIZE, type Pen, type Scene } from './scene';

const FLOORS = 4;
const FOOT = 346;

interface House {
  readonly style: number;
  readonly left: number;
  readonly width: number;
  readonly unit: number;
  readonly chord: number;
  /** Lit windows as column and floor, with floor 0 at the top. */
  readonly lit: readonly (readonly [number, number])[];
}

/** From the back of the street to the front. */
const HOUSES: readonly House[] = [
  { style: 5, left: 13, width: 5, unit: 25, chord: 3, lit: [[1, 2], [3, 0], [2, 3]] },
  { style: 3, left: 282, width: 5, unit: 25, chord: 4, lit: [[1, 0], [3, 1], [2, 3]] },
  { style: 0, left: 135, width: 5, unit: 30, chord: 0, lit: [[0, 1], [1, 3], [2, 0], [3, 2], [4, 1], [4, 3]] },
];

/**
 * A corner of the Singing Street, painted with that page's own drawing code.
 * The houses are its houses with fewer floors. A window sings as the sleigh
 * goes over it, as it does on the street itself.
 */
export class Street implements Scene {
  private time = 0;
  private sleigh = 250;
  private surprise = 0;
  private houses?: { readonly key: string; readonly image: HTMLCanvasElement };

  /** `mood` picks the weather, which follows the carol the player left there. */
  constructor(public mood = 0) {}

  ground(x: number): number {
    return FOOT - 4 + Math.sin(x / 34) * 3;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.surprise = Math.max(0, this.surprise - seconds);
    this.sleigh += seconds * (lively ? 95 : 42);
    if (this.sleigh > SIZE + 90) this.sleigh = -110;
  }

  jolt(): void {
    this.surprise = 1.6;
  }

  draw(pen: Pen, scale: number): void {
    const mood = MOODS[this.mood] ?? MOODS[0]!;
    drawBackdrop(pen, mood, { width: SIZE, height: SIZE, eaves: 210, scroll: 90, time: this.time, progress: 0.5 });
    pen.drawImage(this.paintHouses(scale), 0, 0, SIZE, SIZE);
    for (const house of HOUSES) this.drawResidents(pen, house);

    pen.fillStyle = mood.snow;
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fill();

    const y = 52 + Math.sin(this.time * 1.7) * 4;
    pen.save();
    pen.translate(this.sleigh, y);
    pen.scale(24, 24);
    drawSleigh(pen, this.time * 5, 0.5 + 0.5 * Math.sin(this.time * 6), true);
    pen.restore();
  }

  /** Dark houses never change, so they are painted once for each size and mood. */
  private paintHouses(scale: number): HTMLCanvasElement {
    const key = `${scale} ${this.mood}`;
    if (this.houses?.key === key) return this.houses.image;
    const mood = MOODS[this.mood] ?? MOODS[0]!;
    const image = document.createElement('canvas');
    image.width = image.height = Math.ceil(SIZE * scale);
    const pen = image.getContext('2d');
    if (pen) {
      pen.scale(image.width / SIZE, image.height / SIZE);
      for (const house of HOUSES) {
        pen.save();
        this.enter(pen, house);
        const ground = EAVES + FLOORS;
        pen.save();
        pen.beginPath();
        pen.rect(-1, -ROOF - 1, house.width + 2, ROOF + 1 + ground);
        pen.clip();
        drawFacade(pen, house.style, house.width, mood.snow, mood.shade);
        pen.restore();
        // The wall behind the shop, brought up past the floors left out.
        pen.save();
        pen.beginPath();
        pen.rect(0, ground, house.width, SHOP);
        pen.clip();
        pen.translate(0, FLOORS - ROWS);
        drawFacade(pen, house.style, house.width, mood.snow, mood.shade);
        pen.restore();
        pen.translate(0, ground);
        drawShop(pen, house.chord, '', house.width, house.style, 0.3);
        pen.restore();
      }
    }
    this.houses = { key, image };
    return image;
  }

  private enter(pen: Pen, house: House): void {
    pen.translate(house.left, FOOT - (EAVES + FLOORS + SHOP) * house.unit);
    pen.scale(house.unit, house.unit);
  }

  private drawResidents(pen: Pen, house: House): void {
    pen.save();
    this.enter(pen, house);
    for (const [column, floor] of house.lit) {
      const y = EAVES + floor;
      const away = Math.abs(house.left + (column + 0.5) * house.unit - this.sleigh);
      const mouth = this.surprise > 0 ? 1 : Math.max(0, 1 - away / 40);

      const glow = pen.createRadialGradient(column + 0.5, y + 0.5, 0.2, column + 0.5, y + 0.5, 1.4);
      glow.addColorStop(0, `rgb(255 205 110 / ${40 + mouth * 35}%)`);
      glow.addColorStop(1, 'rgb(255 205 110 / 0%)');
      pen.fillStyle = glow;
      pen.fillRect(column - 0.9, y - 0.9, 2.8, 2.8);

      panePath(pen, column, y, isArched(house.style));
      pen.strokeStyle = trimOf(house.style);
      pen.lineWidth = 0.12;
      pen.stroke();
      pen.fillStyle = mouth > 0 ? '#ffeab0' : '#f8d27c';
      pen.fill();
      pen.save();
      pen.clip();
      pen.translate(column + 0.07, y + PANE.y + PANE.h - 0.83);
      pen.scale(0.86, 0.86);
      drawResident(pen, residentAt(column + house.style * 11, floor, false), mouth, (this.time + column) % 5 < 0.13, false);
      pen.restore();
    }
    pen.restore();
  }
}
