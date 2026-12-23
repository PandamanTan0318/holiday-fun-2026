/** Things that move by themselves: the yarn, and biscuits on their way to a mouth. */

interface Point {
  readonly x: number;
  readonly y: number;
}

export class Yarn {
  static readonly RADIUS = 21;
  static readonly HOME = -35;
  x = Yarn.HOME;
  turn = 0;
  private speed = 0;

  /** `edges` are how far it can roll before something stops it. */
  constructor(private readonly edges: { readonly left: number; readonly right: number }) {}

  get rolling(): boolean {
    return Math.abs(this.speed) > 6;
  }

  push(speed: number): void {
    this.speed = speed;
  }

  advance(seconds: number): void {
    if (!this.speed) return;
    const { left, right } = this.edges;
    const x = this.x + this.speed * seconds;
    this.x = Math.min(right, Math.max(left, x));
    if (this.x !== x) this.speed *= -0.6;
    this.turn += (this.speed * seconds) / Yarn.RADIUS;
    this.speed *= Math.exp(-1.1 * seconds);
    if (Math.abs(this.speed) < 3) this.speed = 0;
  }
}

/** A biscuit in the air. It lands exactly on `to`, wherever that is by then. */
export class Toss {
  static readonly SECONDS = 0.85;
  private spent = 0;

  constructor(
    private readonly from: Point,
    private readonly to: Point,
  ) {}

  get landed(): boolean {
    return this.spent >= Toss.SECONDS;
  }

  get place(): Point & { turn: number } {
    const t = Math.min(1, this.spent / Toss.SECONDS);
    return {
      x: this.from.x + (this.to.x - this.from.x) * t,
      y: this.from.y + (this.to.y - this.from.y) * t - Math.sin(Math.PI * t) * 130,
      turn: t * 9,
    };
  }

  advance(seconds: number): void {
    this.spent += seconds;
  }
}

/** How many times a clock strikes. It counts to twelve and starts again. */
export const strikes = (hour: number): number => hour % 12 || 12;
