import { decode, Sheet } from '../../paper-snow/src/flake';
import { Look } from '../../paper-snow/src/papers';
import type { Hung } from '../../paper-snow/src/store';
import { drawHanging, drawVisitor, paintCountry } from '../../paper-snow/src/window';
import { RIM } from '../../paper-snow/src/shape';
import { SIZE, type Pen, type Scene } from './scene';

/** Where up to three snowflakes hang: across, down and radius. */
const PLACES = [
  { x: 236, y: 172, radius: 82 },
  { x: 104, y: 214, radius: 58 },
  { x: 338, y: 262, radius: 50 },
] as const;

/** What hangs here until the player has cut some. */
const SAMPLES = [
  'AQEACQqpBpwOpgJo6gI2uAStA-4BUwhmzgxctwFxqwFbuAEM7QG-BS4QqgF0AYoBhwJmRRMeLpgFIgkOCRgtAyEPHS0XIQIPCBcWCyACJBAcHBQSBAydA8IJUBiIAZQDCYQB1wHDAWUfDLACgAc7Er0BsgEALNwBb0ITCpUG7A2gAmaIB0Qc0wL0AVUiU7AKEgAgDQ4LEh8CIQ0hCw0dDyMDIQ4XGgUSASIMIhoYEgYIWooCEQYHjAJuGQ',
  'AQIBCQrdBMgO4AE66gM83AHPAr4BMSK5ApYLMAgoCR4ZEiUBJxEjHxcnBxMCIxQNDg8mACgIEgoSIhgMjQK2CDYM0AEZADjtAXI7Cwgq0g1SlQFXkQFTlgEiMPQKKAkeGRAjAhMJJwsPHxcTBScCIxINDg8mAigSJCIWEgYMPfYBDAIKpgIHfEFbGwcKkAG-BBsGhQFwugGaASoHCkyuAg8EQZABjAHiASIHGvcB0ggaBhQRHCEOJwInDSsJFREQGyQPJgAqDCw',
  'AQECCQrRBdgMhgJcngVyoAIanAJjDIgDgAlNGJkDGgE6xAM-VhkK8wPCC2Ae0gGaApUCFXEhCNwD-AqJBKoB_AOaAXAhCqQB4AMfCmWWA8wBFzgPGJEClAcaCBYPICUUJwQtE0knJBkmBxYDLAowCrsCpAc-El7yAosBywFHFSIDtggSAR4NDAsOHQIRBR8VGR0NDwEhBhkWDR4AIg4eDAweDgjDAcAEJgqCAeAB4wE5',
] as const;

interface Flake {
  readonly picture: HTMLCanvasElement;
  readonly top: number;
}

/**
 * The view from the window in Paper Snow, with the last snowflakes that the
 * player hung there. The panda comes to look when someone points at the globe.
 */
export class PaperSnow implements Scene {
  private time = 0;
  private visitor = 0;
  private flurry = 0;
  private codes = '';
  private hanging: Flake[] = [];
  private country?: HTMLCanvasElement;

  constructor() {
    this.hung = [];
  }

  set hung(hung: readonly Hung[]) {
    const codes = [...hung.map(({ code }) => code).reverse(), ...SAMPLES].slice(0, PLACES.length);
    if (codes.join() === this.codes) return;
    this.codes = codes.join();
    this.hanging = codes.flatMap((code) => {
      const recipe = decode(code);
      if (!recipe) return [];
      const look = new Look(Sheet.from(recipe));
      return [{ picture: look.picture(360), top: look.top / RIM }];
    });
  }

  ground(): number {
    return 388;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (1 + this.flurry * 5);
    this.flurry = Math.max(0, this.flurry - seconds * 0.8);
    this.visitor = Math.max(0, Math.min(1, this.visitor + (lively ? seconds : -seconds) * 1.2));
  }

  /** A good shake sets the snowflakes spinning. */
  jolt(): void {
    this.flurry = 1;
  }

  draw(pen: Pen, scale: number): void {
    const side = Math.ceil(SIZE * scale);
    if (this.country?.width !== side) this.country = paintCountry(SIZE, SIZE, side / SIZE);
    pen.drawImage(this.country, 0, 0, SIZE, SIZE);
    drawVisitor(pen, SIZE * 0.86, SIZE * 0.95, this.time, this.visitor, this.visitor);
    this.hanging.forEach((flake, i) => drawHanging(pen, -10, { ...PLACES[i]!, ...flake, seed: 0.3 + i * 0.27, chosen: false }, this.time));
  }
}
