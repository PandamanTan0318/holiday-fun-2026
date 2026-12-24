import { fill, INK, line, oval, SPRITES, wing, type Name } from '../../stop-sending-birds/src/sprites';
import { SIZE, type Pen, type Scene } from './scene';

const GROUND = 350;
/** Who looks out of which window. */
const WINDOWS = [
  { x: 140, y: 214, name: 'goose' },
  { x: 212, y: 214, name: 'swan' },
  { x: 284, y: 214, name: 'maid' },
  { x: 142, y: 290, name: 'cow' },
] as const satisfies readonly { x: number; y: number; name: Name }[];
const SIDE = 54;
/** Along the top of the roof, from the left. */
const PERCHED = [
  { x: 118, y: 160, name: 'hen', look: 0 },
  { x: 150, y: 132, name: 'dove', look: 0 },
  { x: 176, y: 109, name: 'caller', look: 1 },
  { x: 206, y: 86, name: 'hen', look: 1 },
  { x: 238, y: 109, name: 'caller', look: 0 },
  { x: 318, y: 176, name: 'dove', look: 0 },
] as const satisfies readonly { x: number; y: number; name: Name; look: number }[];
const CHIMNEY = { x: 278, y: 98 } as const;
const FLOCK = ['goose', 'dove', 'hen', 'swan', 'caller'] as const satisfies readonly Name[];

/** A small house with more birds in it than it was built for. */
export class StopSendingBirds implements Scene {
  private time = 0;
  private lively = 0;
  private fright = 0;

  ground(): number {
    return GROUND + 6;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively += ((lively ? 1 : 0) - this.lively) * (1 - Math.exp(-4 * seconds));
    this.fright = Math.max(0, this.fright - seconds);
  }

  jolt(): void {
    this.fright = 1.2;
  }

  draw(pen: Pen): void {
    pen.fillStyle = INK.blue;
    pen.fillRect(0, 0, SIZE, SIZE);
    oval(pen, '#4f73ec', 330, 96, 50);
    oval(pen, INK.white, 330, 96, 31);
    fill(pen, '#dfe6ff', 'M0 316q110-34 210-14t210-8v126H0z');
    fill(pen, INK.white, `M0 ${GROUND - 8}q110-20 220-2t200-6v90H0z`);

    // Up out of the chimney and away, more of them when somebody is looking.
    FLOCK.forEach((name, i) => {
      const part = (this.time * (0.16 + 0.2 * this.lively) + i / FLOCK.length) % 1;
      const x = CHIMNEY.x + Math.sin(part * 5 + i) * 60 * part - part * 120;
      const size = 0.35 + part * 0.45;
      pen.save();
      pen.translate(x, CHIMNEY.y - part * 150 + 14);
      pen.scale(-size, size);
      const step = 2 + (Math.floor(this.time * 7 + i) % 2);
      SPRITES[name].paint(pen, i, step);
      wing(pen, SPRITES[name].up, step);
      pen.restore();
    });

    pen.fillStyle = INK.rust;
    pen.fillRect(CHIMNEY.x - 15, CHIMNEY.y, 30, 70);
    pen.fillStyle = INK.white;
    pen.fillRect(CHIMNEY.x - 20, CHIMNEY.y - 6, 40, 11);
    pen.fillStyle = INK.red;
    pen.fillRect(108, 180, 204, GROUND - 180);
    fill(pen, INK.red, 'M108 184 210 92l102 92z');
    fill(pen, INK.white, 'M84 190 210 76l126 114q-8 14-22 2-10 12-22-8-12 6-20-14-12 6-20-16-12 4-20-18-12 2-22-10-10 12-22 10-8 22-20 18-8 22-20 16-8 20-20 14-12 20-22 8-14 12-22-2z');

    WINDOWS.forEach(({ x, y, name }, i) => {
      pen.fillStyle = INK.white;
      pen.fillRect(x - SIDE / 2 - 5, y - 5, SIDE + 10, SIDE + 10);
      pen.fillStyle = INK.yellow;
      pen.fillRect(x - SIDE / 2, y, SIDE, SIDE);
      pen.save();
      pen.beginPath();
      pen.rect(x - SIDE / 2, y - 30, SIDE + 20, SIDE + 30);
      pen.clip();
      pen.translate(x - 8 + Math.sin(this.time * 0.8 + i * 2) * 3, y + SIDE + 6 - this.hop(i));
      SPRITES[name].paint(pen, i, Math.floor(this.time * (1 + this.lively * 4) + i * 0.7) % 3 === 0 ? 1 : 0);
      pen.restore();
      pen.fillStyle = INK.white;
      pen.fillRect(x - SIDE / 2 - 9, y + SIDE, SIDE + 18, 8);
    });
    // The door, which will not shut.
    pen.fillStyle = INK.yellow;
    pen.fillRect(204, GROUND - 78, 44, 78);
    fill(pen, INK.green, `M204 ${GROUND - 78}l-18 7v78l18-7z`);
    this.stand(pen, 'partridge', 228, GROUND + 2, 0, 0.72);
    this.stand(pen, 'panda', 292, GROUND + 12, 4, 0.92, true);
    fill(pen, INK.white, `M0 ${GROUND + 12}q120-8 220 2t200-4v90H0z`);
    PERCHED.forEach(({ x, y, name, look }, i) => this.stand(pen, name, x, y, look, 0.85, i % 2 === 1, i));
    line(pen, INK.navy, 1.500, 'M0 214q50 6 88-26');
  }

  private hop(i: number): number {
    const bounce = Math.abs(Math.sin(this.time * 9 + i * 1.3));
    return bounce * (this.fright * 16 + this.lively * 4);
  }

  private stand(pen: Pen, name: Name, x: number, y: number, look: number, size: number, left = false, i = 6): void {
    pen.save();
    pen.translate(x, y - this.hop(i));
    pen.scale(left ? -size : size, size);
    SPRITES[name].paint(pen, look, (this.time * (0.5 + this.lively) + i * 0.37) % 1.6 < 0.3 ? 1 : 0);
    pen.restore();
  }
}
