import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { createGame, step } from './game';
import { currentGoals, GOAL_COUNT, goalProgress, trackGoals, withGoals } from './goals';
import { burstPoints } from './scoring';
import { courseOf, gameWith, gap, play, rock } from './testing';

describe('goals', () => {
  const start = withGoals(gameWith({ snow: 50, course: courseOf([rock(100, 20), gap(400)]) }));
  const crush = start.goals[0]!;

  it('are reached once during a run', () => {
    expect(start.goals).toHaveLength(3);
    expect(goalProgress(start, crush)).toBe(0);
    const crushed = play(start, 5, undefined, (s) => s.stats.rocksCrushed > 0);

    const { state, events } = trackGoals({ state: crushed.state, events: [] });
    expect(events).toEqual([{ type: 'goal', goalId: crush.id }]);
    expect(state.goals[0]).toEqual({ ...crush, done: true });
    expect(state.goalsDone).toEqual([crush.id]);
    expect(goalProgress(state, crush)).toBe(crush.target);
    expect(trackGoals({ state, events: [] }).events).toEqual([]);
  });

  it('are replaced in the next run', () => {
    const wrecked = play({ ...start, goalsDone: [crush.id] }, 5).state;
    const next = trackGoals(step(wrecked, { pressed: true }, CONFIG.stepSeconds)).state;
    expect(next.phase).toBe('rolling');
    expect(next.goalsDone).toEqual([crush.id]);
    expect(next.goals).toHaveLength(3);
    expect(next.goals.map((g) => g.id)).not.toContain(crush.id);
  });

  it('run out only when all are done, and each can be shown', () => {
    const done: string[] = [];
    for (let goals = currentGoals(done); goals.length > 0; goals = currentGoals(done)) {
      const { id, text, target } = goals[0]!;
      expect(text).not.toBe('');
      expect(target).toBeGreaterThan(0);
      done.push(id);
    }
    expect(new Set(done).size).toBe(GOAL_COUNT);
  });

  it('never ask for more than the rules allow', () => {
    const best = createGame().stats;
    const limits = {
      ...best,
      bestCombo: CONFIG.maxCombo,
      biggestBurst: burstPoints(CONFIG.maxSnow) * CONFIG.maxCombo,
      rocksCrushed: 1e9,
      bambooCaught: 1e9,
      closeCalls: 1e9,
    };
    const state = { stats: limits, distance: 1e9, score: 1e9 };
    const done: string[] = [];
    for (let goals = currentGoals(done); goals.length > 0; goals = currentGoals(done)) {
      const first = goals[0]!;
      expect(goalProgress(state, first), first.id).toBe(first.target);
      done.push(first.id);
    }
  });
});

describe('furthest distance', () => {
  it('is announced once when passed, and recorded when the run ends', () => {
    const start = gameWith({ bestDistance: 200, course: courseOf([gap(500)]) });
    const { state, events } = play(start, 4);
    expect(events.filter((e) => e.type === 'furthest')).toHaveLength(1);
    expect(state.bestDistance).toBe(state.distance);
  });

  it('is not announced on a first run, and never shrinks', () => {
    const run = (bestDistance: number) =>
      play(gameWith({ bestDistance, course: courseOf([gap(500)]) }), 4);
    expect(run(0).events.map((e) => e.type)).toEqual(['crash']);
    expect(run(9000).state.bestDistance).toBe(9000);
  });
});
