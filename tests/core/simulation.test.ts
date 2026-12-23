import { describe, expect, it } from 'vitest';
import {
  CONFIG,
  createGame,
  flightSeconds,
  speedAt,
  step,
  type GameEvent,
  type GameState,
  type Hazard,
} from '../../src/core';
import { hasty, jumper, patient, play, type Bot } from '../helpers/play';
import { seededRandom } from '../helpers/random';

const DT = CONFIG.stepSeconds;
const seeds = (count: number) => Array.from({ length: count }, (_, i) => i * 104729 + 17);

/** Presses at random, about `perSecond` times a second. */
function randomBot(seed: number, perSecond: number): Bot {
  const random = seededRandom(seed);
  return () => random() < perSecond * DT;
}

/** What is wrong with this state, or null. Cheap enough to run every step. */
function problemWith(state: GameState, before: GameState): string | null {
  for (const [key, value] of Object.entries(state)) {
    if (typeof value === 'number' && !Number.isFinite(value)) return `${key} is ${value}`;
  }
  if (state.snow < 0 || state.snow > CONFIG.maxSnow) return 'snow is out of range';
  if (state.combo < 1 || state.combo > CONFIG.maxCombo) return 'combo is out of range';
  if (state.speed < CONFIG.speed || state.speed > CONFIG.topSpeed) return 'speed is out of range';
  if (state.height < 0) return 'the panda is under the snow';
  if (state.phase === 'rolling' && state.height !== 0) return 'the panda rolls in the air';
  if (!Number.isInteger(state.score)) return 'the score is not whole';
  for (const key of ['distance', 'roll', 'score', 'best'] as const) {
    if (state[key] < before[key]) return `${key} went down`;
  }
  if (state.course.nextHazardAt < state.distance + CONFIG.course.ahead) return 'the slope ran out';
  if (state.course.hazards.length > 30) return 'old hazards pile up';
  return null;
}

describe('any run', () => {
  it.each([0.5, 1, 2, 5])('keeps the state valid at %f random presses a second', (rate) => {
    for (const seed of seeds(50)) {
      play(randomBot(seed, rate), 60, seed, (state, _events, before) => {
        const problem = problemWith(state, before);
        if (problem) expect.fail(`seed ${seed}, distance ${state.distance}: ${problem}`);
      });
    }
  });

  it('keeps the state valid in long, skilled runs', () => {
    for (const seed of seeds(10)) {
      play(patient, 180, seed, (state, _events, before) => {
        const problem = problemWith(state, before);
        if (problem) expect.fail(`seed ${seed}, distance ${state.distance}: ${problem}`);
      });
    }
  });

  it('scores exactly the points of its bursts and crushed rocks', () => {
    for (const seed of seeds(30)) {
      let points = 0;
      const final = play(patient, 60, seed, (_state, events) => {
        for (const event of events) if ('points' in event) points += event.points;
      });
      expect(final.score, `seed ${seed}`).toBe(points);
      expect(points).toBeGreaterThan(0);
    }
  });

  it('reports combo changes in its events', () => {
    for (const seed of seeds(30)) {
      play(patient, 60, seed, (state, events, before) => {
        if (state.combo === before.combo) return;
        const change = events.find((event) => event.type !== 'burst' && 'combo' in event);
        expect(change, `seed ${seed}`).toBeDefined();
      });
    }
  });

  it('replays identically from the same seed and presses', () => {
    const run = () => {
      const events: GameEvent[] = [];
      const final = play(randomBot(3, 1), 60, 3, (_state, now) => events.push(...now));
      return { final, events };
    };
    expect(run()).toEqual(run());
  });
});

describe('fairness', () => {
  /** Hazards met in the first `length` units of a slope. */
  function hazardsOf(seed: number, length: number): Hazard[] {
    const found = new Map<number, Hazard>();
    play(jumper, length / CONFIG.speed, seed, (state) => {
      for (const hazard of state.course.hazards) found.set(hazard.id, hazard);
    });
    return [...found.values()];
  }

  /** Does a burst at `distance` with `snow` fly over the hazard and land? */
  function clears(hazard: Hazard, distance: number, snow: number): boolean {
    let state: GameState = {
      ...createGame(),
      distance,
      snow,
      speed: speedAt(distance),
      course: { hazards: [hazard], bamboo: [], random: 1, nextId: 1000, nextHazardAt: Infinity },
    };
    state = step(state, { pressed: true }, DT).state;
    while (state.phase === 'airborne') state = step(state, { pressed: false }, DT).state;
    return state.phase !== 'wrecked' && state.distance > hazard.at + hazard.width / 2;
  }

  // Skilled players hit a 0.15 s window reliably. The tightest now is about 0.2 s.
  it('gives time to react: every hazard has a wide window to jump it', () => {
    const windows = seeds(4).flatMap((seed) =>
      hazardsOf(seed, 40000).flatMap((hazard) =>
        [0, 15, 40, CONFIG.maxSnow].map((snow) => {
          const speed = speedAt(hazard.at);
          let good = 0;
          for (let early = 0; early < flightSeconds(snow) + 0.1; early += 0.02) {
            if (clears(hazard, hazard.at - early * speed, snow)) good++;
          }
          return { seed, hazard, snow, seconds: good * 0.02 };
        }),
      ),
    );
    expect(windows.length).toBeGreaterThan(500);
    const tightest = windows.reduce((a, b) => (b.seconds < a.seconds ? b : a));
    expect(tightest.seconds, JSON.stringify(tightest)).toBeGreaterThan(0.15);
  });

  it('never forces a crash, even five minutes in', () => {
    for (const seed of seeds(20)) {
      expect(play(jumper, 300, seed).wreck, `jumper, seed ${seed}`).toBeNull();
      expect(play(patient, 300, seed).wreck, `patient, seed ${seed}`).toBeNull();
    }
  });
});

describe('push your luck', () => {
  const average = (bot: Bot) =>
    seeds(100).reduce((sum, seed) => sum + play(bot, 60, seed).score, 0) / 100;

  it('makes patience outscore hopping, and hopping outscore button mashing', () => {
    const mashing = average(() => true);
    const early = average(hasty(15));
    const jumping = average(jumper);
    const waiting = average(patient);
    expect(early).toBeGreaterThan(mashing);
    expect(jumping).toBeGreaterThan(early);
    expect(waiting).toBeGreaterThan(jumping);
  });

  it('ends a run that never presses, or only mashes', () => {
    for (const seed of seeds(100)) {
      expect(play(() => false, 120, seed).wreck, `seed ${seed}`).not.toBeNull();
      expect(play(() => true, 120, seed).wreck, `mashing, seed ${seed}`).not.toBeNull();
    }
  });
});
