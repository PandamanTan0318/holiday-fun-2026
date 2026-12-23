import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { step } from './game';
import { currentGoals, GOAL_COUNT, goalProgress, knownGoals, rankFor, trackGoals, withGoals } from './goals';
import { burstPoints } from './scoring';
import type { Goal } from './types';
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

  /** The first `count` goals, in the order a player meets them. */
  function firstGoals(count: number): Goal[] {
    const goals: Goal[] = [];
    while (goals.length < count) goals.push(currentGoals(goals.map((g) => g.id))[0]!);
    return goals;
  }

  it('never run out and never repeat', () => {
    const goals = firstGoals(GOAL_COUNT + 50);
    expect(new Set(goals.map((g) => g.id)).size).toBe(goals.length);
    expect(goals[GOAL_COUNT + 1]?.text).toBe('Score 12,500');
  });

  it('never ask for more than the rules allow', () => {
    for (const { id, measure, target } of firstGoals(GOAL_COUNT + 50)) {
      if (measure === 'bestCombo') expect(target, id).toBeLessThanOrEqual(CONFIG.maxCombo);
      if (measure === 'biggestBurst') {
        expect(target, id).toBeLessThanOrEqual(burstPoints(CONFIG.maxSnow) * CONFIG.maxCombo);
      }
    }
  });

  it('are recognised in a save, however many are done', () => {
    const ids = firstGoals(GOAL_COUNT + 50).map((g) => g.id);
    expect(knownGoals(ids)).toEqual(ids);
    expect(knownGoals([...ids, 'score-1', 'nonsense', ids[0]!])).toEqual(ids);
  });
});

describe('rankFor', () => {
  it('rises with the number of goals done', () => {
    expect(rankFor(0)).toMatchObject({ goals: 0, nextAt: 3 });
    expect(rankFor(2)).toEqual(rankFor(0));
    expect(rankFor(3)).toMatchObject({ goals: 3, nextAt: 7 });
    expect(rankFor(1000)).toMatchObject({ name: 'Golden Panda', nextAt: null });
    const names = Array.from({ length: 50 }, (_, i) => rankFor(i).name);
    expect(new Set(names).size).toBe(8);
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
