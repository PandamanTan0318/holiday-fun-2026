import { Scene as Room, Stage } from '../../fireside/src/scene';
import { SIZE, type Pen, type Scene } from './scene';

/** The part of the room in the globe, in the room's units. */
const VIEW = { left: -388, top: -396, side: 684 } as const;

/**
 * The room from the screensaver, painted by that page itself. Pointing at the
 * globe wakes the pets, and shaking it puts a log on the fire.
 */
export class Fireside implements Scene {
  /** Embers. Nobody wants snow on the rug. */
  readonly flakes = '#ffc261';
  private readonly room = new Room();
  private readonly stage = new Stage();
  private readonly picture = document.createElement('canvas');

  /** How many bulbs the player has lit on the mantel there. */
  set lit(bulbs: number) {
    this.room.lit = bulbs;
  }

  ground(): number {
    return 330;
  }

  advance(seconds: number, lively: boolean): void {
    if (lively) for (const pet of Object.values(this.room.pets)) pet.rouse(1);
    this.room.advance(seconds);
  }

  jolt(): void {
    this.room.fire.feed();
  }

  draw(pen: Pen, scale: number): void {
    const side = Math.ceil(SIZE * scale);
    if (this.picture.width !== side) this.picture.width = this.picture.height = side;
    const { left, top, side: units } = VIEW;
    const brush = this.picture.getContext('2d');
    if (brush) this.stage.draw(brush, this.room, left, top, units, units, side / units, new Date());
    pen.drawImage(this.picture, 0, 0, SIZE, SIZE);
  }
}
