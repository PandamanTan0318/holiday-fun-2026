import { PALETTE } from './palette';
import { ellipse, star } from './shapes';

export type ParticleKind = 'snow' | 'chunk' | 'star' | 'leaf' | 'rock';

/** x is measured along the slope in world units, y is the height above the snow. */
export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  spin: number;
}

/** More than this and the oldest go first, so slow devices keep up. */
export const MAX_PARTICLES = 260;

const GRAVITY: Record<ParticleKind, number> = { snow: 420, chunk: 1100, star: 500, leaf: 260, rock: 1100 };

export interface Emission {
  readonly kind: ParticleKind;
  readonly count: number;
  readonly x: number;
  readonly y: number;
  /** Particles start within this distance of x, y. */
  readonly radius: number;
  /** Direction in radians, where 0 is downhill and a quarter turn is up. */
  readonly angle: number;
  /** Full width of the fan of directions. */
  readonly arc: number;
  readonly speed: number;
  /** Added to every particle, so a spray can keep up with the panda. */
  readonly drift?: number;
  readonly size: number;
  readonly life: number;
}

export class Particles {
  readonly items: Particle[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  emit(e: Emission): void {
    for (let i = 0; i < e.count; i++) {
      const angle = e.angle + (this.random() - 0.5) * e.arc;
      const speed = e.speed * (0.35 + this.random() * 0.65);
      const offset = this.random() * e.radius;
      this.items.push({
        kind: e.kind,
        x: e.x + Math.cos(angle) * offset,
        y: Math.max(0, e.y + Math.sin(angle) * offset),
        vx: Math.cos(angle) * speed + (e.drift ?? 0),
        vy: Math.sin(angle) * speed,
        size: e.size * (0.5 + this.random() * 0.8),
        age: 0,
        life: e.life * (0.6 + this.random() * 0.4),
        spin: (this.random() - 0.5) * 14,
      });
    }
    if (this.items.length > MAX_PARTICLES) this.items.splice(0, this.items.length - MAX_PARTICLES);
  }

  update(dt: number): void {
    let kept = 0;
    for (const p of this.items) {
      p.age += dt;
      if (p.age >= p.life) continue;
      p.vy -= GRAVITY[p.kind] * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < 0) {
        // Heavy pieces bounce, the rest settle on the snow.
        p.y = 0;
        const bounces = p.kind === 'chunk' || p.kind === 'rock';
        p.vy = bounces ? -p.vy * 0.35 : 0;
        p.vx *= bounces ? 0.7 : 0.2;
      }
      this.items[kept++] = p;
    }
    this.items.length = kept;
  }

  clear(): void {
    this.items.length = 0;
  }

  /** Draw in slope space, with the panda at `distance` standing on x = 0. */
  draw(ctx: CanvasRenderingContext2D, distance: number): void {
    for (const p of this.items) {
      const fade = 1 - p.age / p.life;
      const x = p.x - distance;
      const y = -p.y;
      const angle = p.spin * p.age;
      ctx.globalAlpha = Math.min(1, fade * 2);
      if (p.kind === 'star') star(ctx, PALETTE.gold, x, y, p.size, angle);
      else if (p.kind === 'leaf') ellipse(ctx, PALETTE.bambooLight, x, y, p.size, p.size * 0.4, angle);
      else if (p.kind === 'rock') ellipse(ctx, PALETTE.rockLight, x, y, p.size, p.size * 0.7, angle);
      else if (p.kind === 'chunk') {
        ellipse(ctx, PALETTE.snowShade, x, y, p.size, p.size * 0.8, angle);
        ellipse(ctx, PALETTE.snow, x - p.size * 0.12, y - p.size * 0.15, p.size * 0.8, p.size * 0.6, angle);
      } else ellipse(ctx, PALETTE.snow, x, y, p.size * fade, p.size * fade);
    }
    ctx.globalAlpha = 1;
  }
}
