import { COLOURS, halo } from '../../knot-before-christmas/src/glow';
import { paintHouse } from '../../knot-before-christmas/src/house';
import { SIZE, type Pen, type Scene } from './scene';

const GROUND = 344;
/** Where the house's own picture is put in the glass. */
const HOUSE = { scale: 0.54, x: -22, y: -4 } as const;

/** A house strung with lights, with a last knot of them lying in the snow. */
export class KnotBeforeChristmas implements Scene {
  readonly nicks = 14;
  /** Strings the player has put up, set by the page. */
  hung = 0;
  private time = 0;
  private shown = 3;
  private flicker = 0;
  private lively = false;

  ground(): number {
    return GROUND + 6;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively = lively;
    this.flicker = Math.max(0, this.flicker - seconds);
    // A look runs the rest of the lights on, one string after another.
    const floor = Math.max(3, this.hung);
    this.shown = lively ? Math.min(12, this.shown + seconds * 9) : Math.max(floor, this.shown - seconds * 9);
  }

  jolt(): void {
    this.flicker = 0.9;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#0d1033';
    pen.fillRect(0, 0, SIZE, SIZE);
    const out = this.flicker > 0 && Math.sin(this.flicker * 40) > 0;
    const shown = this.lively ? this.shown : Math.max(3, this.hung, this.shown);
    pen.save();
    pen.translate(HOUSE.x, HOUSE.y);
    pen.scale(HOUSE.scale, HOUSE.scale);
    paintHouse(pen, { hung: out ? 0 : Math.floor(shown), shed: 0, time: this.time });
    pen.restore();
    pen.fillStyle = '#dfe7fb';
    pen.fillRect(0, GROUND + 26, SIZE, SIZE);

    // The knot.
    pen.strokeStyle = '#24503a';
    pen.lineWidth = 4;
    const at = (i: number): [number, number] => [
      210 + Math.sin(i * 2.4) * 62 + Math.sin(i * 0.9) * 18,
      GROUND + 24 + Math.cos(i * 1.7) * 24,
    ];
    pen.beginPath();
    for (let i = 0; i <= 16; i++) pen.lineTo(...at(i));
    pen.stroke();
    for (let i = 0; i <= 16; i++) {
      const [x, y] = at(i);
      const colour = COLOURS[i % COLOURS.length]!;
      if (!out) pen.drawImage(halo(colour), x - 15, y - 15, 30, 30);
      pen.fillStyle = colour;
      pen.beginPath();
      pen.arc(x, y, 6, 0, Math.PI * 2);
      pen.fill();
    }
  }
}
