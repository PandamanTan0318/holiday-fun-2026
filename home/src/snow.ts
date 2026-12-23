/** The loose snow in a globe. The glass is a circle of radius 1, y goes down. */

export interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly size: number;
  /** Lying on the ground until the next shake. */
  resting: boolean;
}

const GLASS = 0.97;
const FALL = 0.2;
/** How quickly water slows a flake to its falling speed, per second. */
const DRAG = 1.5;
const TOP_SPEED = 3.2;

export class Snow {
  readonly flakes: Flake[];
  /** Turning of the water, in radians a second. Carries flakes round the glass. */
  private swirl = 0;

  constructor(
    count: number,
    /** Height of the ground at `x`. */
    private readonly ground: (x: number) => number,
    private readonly random: () => number = Math.random,
  ) {
    this.flakes = Array.from({ length: count }, () => ({
      x: 0, y: 0, vx: 0, vy: 0, size: 0.35 + random() * 0.65, resting: false,
    }));
    for (const flake of this.flakes) this.drop(flake, random());
  }

  /** How much of the snow is in the air, from 0 to 1. */
  get flying(): number {
    return this.flakes.filter((flake) => !flake.resting).length / this.flakes.length;
  }

  /** Jolt the globe. `x` and `y` are how far it moved, in glass radii. */
  shake(x: number, y: number): void {
    const force = Math.min(1, Math.hypot(x, y) * 4);
    if (force < 0.02) return;
    this.swirl = Math.max(-4, Math.min(4, this.swirl + x * 6));
    for (const flake of this.flakes) {
      if (flake.resting && this.random() > force * 1.5) continue;
      flake.resting = false;
      flake.vx += (x * 4 * this.random() + (this.random() - 0.5) * 2.6 * force) * flake.size;
      flake.vy += y * 3 - this.random() * 1.1 * force;
      const speed = Math.hypot(flake.vx, flake.vy);
      if (speed > TOP_SPEED) {
        flake.vx *= TOP_SPEED / speed;
        flake.vy *= TOP_SPEED / speed;
      }
    }
  }

  advance(seconds: number): void {
    const dt = Math.min(seconds, 0.05);
    this.swirl *= Math.exp(-0.9 * dt);
    const drag = 1 - Math.exp(-DRAG * dt);
    this.flakes.forEach((flake, i) => {
      if (flake.resting) {
        // A few always start again from the top, so that it never stops snowing.
        if (i % 3 === 0 && this.random() < dt * 0.4) this.drop(flake, 0);
        return;
      }
      const fall = FALL * (0.55 + flake.size * 0.45);
      flake.vx += (-flake.y * this.swirl - flake.vx) * drag;
      flake.vy += (flake.x * this.swirl + fall - flake.vy) * drag;
      // Turning water presses inwards, or the snow would all end up on the glass.
      const press = this.swirl * this.swirl * dt;
      flake.vx -= flake.x * press;
      flake.vy -= flake.y * press;
      flake.x += flake.vx * dt;
      flake.y += flake.vy * dt;

      const far = Math.hypot(flake.x, flake.y);
      if (far > GLASS) {
        flake.x *= GLASS / far;
        flake.y *= GLASS / far;
        const out = (flake.vx * flake.x + flake.vy * flake.y) / (GLASS * GLASS);
        if (out > 0) {
          const bounce = 1.3 + this.random() * 0.7;
          flake.vx -= flake.x * out * bounce;
          flake.vy -= flake.y * out * bounce;
        }
      }
      const floor = this.ground(flake.x);
      if (flake.y >= floor) {
        flake.y = floor;
        if (flake.vy > -0.1 && Math.abs(this.swirl) < 1.2) {
          flake.resting = true;
          flake.vx = flake.vy = 0;
        } else flake.vy = -Math.abs(flake.vy) * 0.4;
      }
    });
  }

  /** Start a flake falling, `share` of the way from the top of the glass to the ground. */
  private drop(flake: Flake, share: number): void {
    flake.x = (this.random() * 2 - 1) * 0.9;
    const top = -Math.sqrt(0.93 - flake.x * flake.x);
    flake.y = top + (this.ground(flake.x) - top) * share;
    flake.vx = flake.vy = 0;
    flake.resting = false;
  }
}
