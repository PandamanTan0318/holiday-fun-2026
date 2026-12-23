import { describe, expect, it } from 'vitest';
import { Effects, labelX } from './effects';
import { MAX_PARTICLES, Particles } from './particles';

const make = (reduced = false) => new Effects({ reducedMotion: () => reduced, random: () => 0.5 });

function settle(effects: Effects, seconds: number): void {
  for (let t = 0; t < seconds; t += 1 / 60) effects.update(1 / 60);
}

describe('Effects', () => {
  it('scales a burst with the size of the snowball', () => {
    const small = make();
    const big = make();
    small.burst(0, 24, 0.1, 5, 280);
    big.burst(0, 94, 1, 490, 280);
    expect(big.particles.items.length).toBeGreaterThan(small.particles.items.length * 2);
    expect(big.flash).toBeGreaterThan(small.flash);
    expect(big.labels[0]!.size).toBeGreaterThan(small.labels[0]!.size);
    expect(big.labels[0]!.text).toBe('+490');
  });

  it('shows no label for a burst worth nothing', () => {
    const effects = make();
    effects.burst(0, 24, 0, 0, 280);
    expect(effects.labels).toHaveLength(0);
  });

  it('comes fully to rest', () => {
    const effects = make();
    effects.burst(0, 94, 1, 490, 280);
    effects.land(0, 1, 280);
    effects.crash(0, 94, 1);
    effects.update(1 / 60);
    expect(effects.camera.x).not.toBe(0);
    expect(effects.squash.x).toBeGreaterThan(1);
    settle(effects, 3);
    expect(effects.particles.items).toHaveLength(0);
    expect(effects.labels).toHaveLength(0);
    expect(effects.camera.x).toBeCloseTo(0);
    expect(effects.camera.angle).toBeCloseTo(0);
    expect(effects.flash).toBe(0);
    expect(effects.squash).toEqual({ x: 1, y: 1 });
  });

  it('never shakes or flashes with reduced motion, but still shows the points', () => {
    const effects = make(true);
    effects.burst(0, 94, 1, 490, 280);
    effects.crash(0, 94, 1);
    effects.update(1 / 60);
    expect(effects.camera.x).toBeCloseTo(0);
    expect(effects.flash).toBe(0);
    expect(effects.labels).toHaveLength(1);
  });

  it('forgets everything on reset', () => {
    const effects = make();
    effects.crash(0, 94, 1);
    effects.catchBamboo(0, 100, 'x2');
    effects.reset();
    expect(effects.particles.items).toHaveLength(0);
    expect(effects.labels).toHaveLength(0);
    expect(effects.squash).toEqual({ x: 1, y: 1 });
  });
});

describe('labelX', () => {
  it('holds a label at the edge, and leaves others alone', () => {
    expect(labelX(-500, 100, -150)).toBe(-88);
    expect(labelX(40, 100, -150)).toBe(40);
  });
});

describe('Particles', () => {
  const emission = {
    kind: 'snow', x: 0, y: 50, radius: 0, angle: 0, arc: 0, speed: 10, size: 4, life: 5,
  } as const;

  it('caps how many are alive', () => {
    const particles = new Particles();
    particles.emit({ ...emission, count: MAX_PARTICLES * 3 });
    expect(particles.items).toHaveLength(MAX_PARTICLES);
  });

  it('keeps them on or above the snow', () => {
    const particles = new Particles();
    particles.emit({ ...emission, kind: 'chunk', count: 30 });
    for (let i = 0; i < 120; i++) {
      particles.update(1 / 60);
      for (const p of particles.items) expect(p.y).toBeGreaterThanOrEqual(0);
    }
  });
});
