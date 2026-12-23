import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { createCourse, difficultyAt, extendCourse, flightSeconds, speedAt, zoneAt, ZONES } from './course';
import { createGame } from './game';
import { canRollThrough } from './scoring';
import { gameWith, play } from './testing';
import type { GameState } from './types';

const SEEDS = Array.from({ length: 20 }, (_, i) => i * 7919 + 1);

function slope(seed: number, length: number) {
  let course = createCourse(seed);
  const hazards = new Map(course.hazards.map((h) => [h.id, h]));
  for (let at = 0; at <= length; at += 500) {
    course = extendCourse(course, at);
    for (const h of course.hazards) hazards.set(h.id, h);
  }
  return [...hazards.values()];
}

describe('difficulty', () => {
  it('rises with distance towards a limit', () => {
    expect(difficultyAt(0)).toBe(0);
    expect(speedAt(0)).toBe(CONFIG.speed);
    expect(speedAt(20000)).toBeGreaterThan(speedAt(5000));
    expect(speedAt(1e9)).toBeCloseTo(CONFIG.topSpeed);
  });

  it('brings hazards closer together in time', () => {
    const rate = (from: number, to: number) => {
      const found = SEEDS.flatMap((seed) =>
        slope(seed, to).filter((h) => h.at >= from && h.at < to),
      );
      const seconds = (to - from) / speedAt((from + to) / 2);
      return found.length / SEEDS.length / seconds;
    };
    expect(rate(50000, 60000)).toBeGreaterThan(1.2 * rate(1000, 5000));
  });
});

describe('zones', () => {
  const length = CONFIG.course.zoneLength;

  it('follow each other and then repeat', () => {
    expect([0, 1, 2, 3, 4].map((i) => zoneAt((i + 0.5) * length))).toEqual([...ZONES, ZONES[0]]);
  });

  it('are announced on the way in', () => {
    const { events } = play(gameWith({ distance: length - 100 }), 1);
    expect(events).toEqual([{ type: 'zone', zone: ZONES[1] }]);
  });

  it('differ in how many gaps they have', () => {
    const gapShare = (zone: string) => {
      const found = SEEDS.flatMap((seed) => slope(seed, 40000)).filter((h) => zoneAt(h.at) === zone);
      return found.filter((h) => h.kind === 'gap').length / found.length;
    };
    expect(gapShare('boulders')).toBeLessThan(0.5 * gapShare('slopes'));
    expect(gapShare('crevasses')).toBeGreaterThan(2 * gapShare('slopes'));
  });
});

describe('extendCourse', () => {
  it('gives the same slope for the same seed only', () => {
    expect(slope(5, 5000)).toEqual(slope(5, 5000));
    expect(slope(5, 5000)).not.toEqual(slope(6, 5000));
  });

  it('keeps the slope filled ahead and forgets what is behind', () => {
    const course = extendCourse(extendCourse(createCourse(3), 0), 20000);
    expect(course.nextHazardAt).toBeGreaterThan(20000 + CONFIG.course.ahead);
    for (const h of course.hazards) {
      expect(h.at + h.width).toBeGreaterThan(20000 - CONFIG.course.behind);
    }
  });

  it('hides golden bamboo among the ordinary, but not at the start', () => {
    const bamboo = SEEDS.flatMap((seed) => [
      ...extendCourse(createCourse(seed), 0).bamboo,
      ...extendCourse(createCourse(seed), 20000).bamboo,
    ]);
    const golden = bamboo.filter((b) => b.golden);
    expect(golden.length).toBeGreaterThan(0);
    expect(golden.length).toBeLessThan(bamboo.length / 3);
    for (const b of golden) expect(b.at).toBeGreaterThanOrEqual(CONFIG.course.goldenFrom);
  });

  it('leaves room to land the longest flight and react before the next hazard', () => {
    for (const seed of SEEDS) {
      const hazards = slope(seed, 60000);
      hazards.slice(1).forEach((hazard, i) => {
        const previous = hazards[i]!;
        const seconds = (hazard.at - previous.at) / speedAt(hazard.at);
        expect(seconds).toBeGreaterThan(flightSeconds(CONFIG.maxSnow) + 0.4);
      });
    }
  });

  it('can always be survived by jumping every hazard', () => {
    // Jumps so that the middle of the flight is over the middle of the hazard.
    const jump = (state: GameState) => {
      const next = state.course.hazards.find((h) => h.at + h.width > state.distance);
      if (state.phase !== 'rolling' || !next) return false;
      const seconds = (next.at + next.width / 2 - state.distance) / state.speed;
      return seconds <= flightSeconds(state.snow) / 2;
    };
    for (const seed of SEEDS) {
      const { state } = play(createGame({ seed }), 120, jump, (s) => s.phase === 'wrecked');
      expect(state.wreck, `seed ${seed}`).toBeNull();
    }
  });
});

describe('waiting', () => {
  it('ends in a crash, however big the snowball is', () => {
    for (const seed of SEEDS) {
      const { state } = play(createGame({ seed }), 120, undefined, (s) => s.phase === 'wrecked');
      expect(state.wreck, `seed ${seed}`).not.toBeNull();
    }
  });
});

describe('canRollThrough', () => {
  it('needs snow at least as thick as the rock is tall, and never crosses a gap', () => {
    const rock = { kind: 'rock', id: 1, at: 0, width: 40, height: 30, crushed: false } as const;
    expect(canRollThrough(29, rock)).toBe(false);
    expect(canRollThrough(30, rock)).toBe(true);
    expect(canRollThrough(0, { ...rock, crushed: true })).toBe(true);
    expect(canRollThrough(CONFIG.maxSnow, { kind: 'gap', id: 1, at: 0, width: 90 })).toBe(false);
  });
});

describe('patience', () => {
  it('outscores hopping over everything', () => {
    // Both players jump well. One lets the snowball crush what it can.
    const total = (patient: boolean) =>
      SEEDS.reduce((sum, seed) => {
        const press = (state: GameState) => {
          const next = state.course.hazards.find(
            (h) => h.at + h.width + CONFIG.rockReach > state.distance && !(h.kind === 'rock' && h.crushed),
          );
          if (state.phase !== 'rolling' || !next) return false;
          const seconds = (next.at + next.width / 2 - state.distance) / state.speed;
          const jumpNow = seconds <= flightSeconds(state.snow) / 2;
          return jumpNow && !(patient && canRollThrough(state.snow, next));
        };
        return sum + play(createGame({ seed }), 60, press).state.score;
      }, 0);
    expect(total(true)).toBeGreaterThan(1.4 * total(false));
  });
});
