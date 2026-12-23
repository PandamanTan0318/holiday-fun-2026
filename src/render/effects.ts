import { Particles } from './particles';

export interface FloatingLabel {
  text: string;
  x: number;
  y: number;
  size: number;
  age: number;
  life: number;
  /** Good news is gold, bad news is pale. */
  good: boolean;
}

/**
 * Keep a label that is `width` wide clear of the left edge of the view, which
 * the slope would otherwise carry it past while it is being read.
 */
export function labelX(x: number, width: number, leftEdge: number): number {
  return Math.max(x, leftEdge + width / 2 + 12);
}

export interface EffectOptions {
  /** Checked on every effect, because the player can change it while playing. */
  readonly reducedMotion: () => boolean;
  readonly random?: () => number;
}

const UP = Math.PI / 2;

/**
 * Everything that reacts to what happened: particles, shake, flash, squash and
 * labels. It holds no canvas, so it can be tested without a browser.
 * Positions are along the slope, heights are above the snow.
 */
export class Effects {
  readonly particles: Particles;
  readonly labels: FloatingLabel[] = [];
  /** White flash over the whole view, 0 to 1. */
  flash = 0;
  private trauma = 0;
  private squashTime = Infinity;
  private squashSize = 0;
  private sprayDebt = 0;
  private time = 0;

  constructor(private readonly options: EffectOptions) {
    this.particles = new Particles(options.random);
  }

  /** `power` is 0 for a bare panda and 1 for the biggest snowball. */
  burst(x: number, radius: number, power: number, points: number, drift: number): void {
    const calm = this.options.reducedMotion();
    const amount = calm ? 0.3 : 1;
    this.particles.emit({
      kind: 'snow', count: Math.round((12 + power * 70) * amount), x, y: radius, radius,
      angle: UP, arc: Math.PI * 2, speed: 160 + power * 380, drift: drift * 0.5, size: 4 + power * 4, life: 0.8,
    });
    this.particles.emit({
      kind: 'chunk', count: Math.round((4 + power * 22) * amount), x, y: radius, radius,
      angle: UP, arc: Math.PI * 1.4, speed: 240 + power * 420, drift: drift * 0.6, size: 5 + power * 9, life: 1.3,
    });
    if (power > 0.75) {
      this.particles.emit({
        kind: 'star', count: Math.round(14 * amount), x, y: radius, radius: radius * 0.5,
        angle: UP, arc: Math.PI, speed: 460, drift: drift * 0.8, size: 9, life: 1.1,
      });
    }
    this.shake(0.15 + power * 0.6);
    this.flash = calm ? 0 : power * power * 0.45;
    if (points > 0) this.label(`+${points}`, x - 60, radius * 2 + 20, 24 + power * 34);
  }

  /** `power` is how hard the panda came down, 0 to 1. */
  land(x: number, power: number, drift: number): void {
    const amount = this.options.reducedMotion() ? 0.4 : 1;
    for (const side of [0.35, Math.PI - 0.35]) {
      this.particles.emit({
        kind: 'snow', count: Math.round((5 + power * 12) * amount), x, y: 2, radius: 14,
        angle: side, arc: 0.8, speed: 130 + power * 190, drift: drift * 0.6, size: 5, life: 0.55,
      });
    }
    this.squashTime = 0;
    this.squashSize = 0.18 + power * 0.22;
    this.shake(0.08 + power * 0.17);
  }

  crash(x: number, radius: number, power: number): void {
    const amount = this.options.reducedMotion() ? 0.3 : 1;
    this.particles.emit({
      kind: 'chunk', count: Math.round((16 + power * 24) * amount), x, y: radius, radius,
      angle: UP * 1.2, arc: Math.PI * 1.2, speed: 420, size: 7 + power * 9, life: 1.6,
    });
    this.particles.emit({
      kind: 'snow', count: Math.round((30 + power * 50) * amount), x, y: radius, radius,
      angle: UP, arc: Math.PI * 2, speed: 330, size: 7, life: 1.1,
    });
    this.squashTime = 0;
    this.squashSize = 0.35;
    this.shake(0.95);
    this.flash = this.options.reducedMotion() ? 0 : 0.5;
  }

  /** A rock was rolled flat. */
  crush(x: number, text: string, drift: number): void {
    this.particles.emit({
      kind: 'rock', count: this.options.reducedMotion() ? 5 : 16, x, y: 12, radius: 18,
      angle: UP, arc: Math.PI * 0.9, speed: 420, drift: drift * 0.7, size: 7, life: 1,
    });
    this.shake(0.4);
    this.label(text, x, 70, 28);
  }

  /** Golden bamboo: a fountain of stars. */
  golden(x: number, y: number): void {
    this.particles.emit({
      kind: 'star', count: this.options.reducedMotion() ? 5 : 22, x, y, radius: 16,
      angle: UP, arc: Math.PI * 2, speed: 330, drift: 160, size: 8, life: 1.1,
    });
    this.label('Golden snow!', x, y + 62, 32);
  }

  catchBamboo(x: number, y: number, text: string): void {
    this.particles.emit({
      kind: 'leaf', count: this.options.reducedMotion() ? 4 : 12, x, y, radius: 10,
      angle: UP, arc: Math.PI * 2, speed: 240, drift: 120, size: 7, life: 0.8,
    });
    // Low and behind, clear of the panda and of the points from the burst.
    this.label(text, x - 50, y - 60, 26);
  }

  /** Snow thrown up behind the ball. Call once a frame while rolling. */
  spray(x: number, power: number, speed: number, dt: number): void {
    if (this.options.reducedMotion()) return;
    this.sprayDebt += dt * (14 + power * 46);
    const count = Math.floor(this.sprayDebt);
    this.sprayDebt -= count;
    this.particles.emit({
      kind: 'snow', count, x: x - 8, y: 2, radius: 10,
      angle: Math.PI * 0.72, arc: 0.7, speed: 90 + power * 150, drift: speed * 0.35, size: 3 + power * 4, life: 0.6,
    });
  }

  label(text: string, x: number, y: number, size: number, good = true): void {
    this.labels.push({ text, x, y, size, age: 0, life: 1.1, good });
  }

  update(dt: number): void {
    this.time += dt;
    this.particles.update(dt);
    for (const label of this.labels) label.age += dt;
    const alive = this.labels.filter((label) => label.age < label.life);
    this.labels.splice(0, this.labels.length, ...alive);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.flash = Math.max(0, this.flash - dt * 2.6);
    this.squashTime += dt;
  }

  /** Camera offset in logical pixels, plus a small turn in radians. */
  get camera(): { x: number; y: number; angle: number } {
    const strength = this.trauma * this.trauma;
    const t = this.time * 60;
    return {
      x: strength * 16 * Math.sin(t * 0.9),
      y: strength * 13 * Math.sin(t * 1.13 + 2),
      angle: strength * 0.02 * Math.sin(t * 0.71 + 4),
    };
  }

  /** Width and height multipliers that wobble back to 1 after an impact. */
  get squash(): { x: number; y: number } {
    if (this.squashTime > 0.6) return { x: 1, y: 1 };
    const wobble = this.squashSize * Math.exp(-this.squashTime * 8) * Math.cos(this.squashTime * 24);
    return { x: 1 + wobble, y: 1 - wobble };
  }

  /** Forget everything, for a new run. */
  reset(): void {
    this.particles.clear();
    this.labels.length = 0;
    this.trauma = 0;
    this.flash = 0;
    this.squashTime = Infinity;
    this.sprayDebt = 0;
  }

  private shake(amount: number): void {
    if (this.options.reducedMotion()) return;
    this.trauma = Math.min(1, Math.max(this.trauma, amount));
  }
}
