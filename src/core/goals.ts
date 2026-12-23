import type { GameEvent, GameState, Goal, RunStats, StepResult } from './types';

type Measure = keyof RunStats | 'distance' | 'score';
interface GoalRule extends Omit<Goal, 'done'> {
  readonly measure: Measure;
}

const goal = (measure: Measure, target: number, text: string): GoalRule => ({
  id: `${measure}-${target}`,
  measure,
  target,
  text,
});

/**
 * Things to do within a single run, from easy to hard. The first few that are
 * not done yet are the player's current goals. Ids are saved in the browser, so
 * changing a measure or a target makes a new goal.
 */
const GOALS: readonly GoalRule[] = [
  goal('rocksCrushed', 1, 'Crush a rock'),
  goal('bambooCaught', 1, 'Catch bamboo in the air'),
  goal('biggestBurst', 150, 'Burst a snowball for 150'),
  goal('closeCalls', 1, 'Burst just before a crash'),
  goal('distance', 6000, 'Roll 6,000 downhill'),
  goal('bestCombo', 3, 'Reach a x3 combo'),
  goal('rocksCrushed', 5, 'Crush 5 rocks in one run'),
  goal('score', 1000, 'Score 1,000'),
  goal('biggestBurst', 500, 'Burst a snowball for 500'),
  goal('bambooCaught', 5, 'Catch 5 bamboo in one run'),
  goal('distance', 12000, 'Roll 12,000 downhill'),
  goal('closeCalls', 3, 'Get 3 close calls in one run'),
  goal('bestCombo', 5, 'Reach a x5 combo'),
  goal('rocksCrushed', 12, 'Crush 12 rocks in one run'),
  goal('score', 4000, 'Score 4,000'),
  goal('biggestBurst', 1500, 'Burst a snowball for 1,500'),
  goal('distance', 25000, 'Roll 25,000 downhill'),
  goal('bambooCaught', 12, 'Catch 12 bamboo in one run'),
  goal('closeCalls', 8, 'Get 8 close calls in one run'),
  goal('biggestBurst', 2400, 'Burst a snowball for 2,400'),
  goal('score', 10000, 'Score 10,000'),
];

const RULES = new Map(GOALS.map((rule) => [rule.id, rule]));

export const GOAL_COUNT = GOALS.length;
const GOALS_AT_ONCE = 3;

/** The next goals for a player who has done `done`. */
export function currentGoals(done: readonly string[]): readonly Goal[] {
  return GOALS.filter(({ id }) => !done.includes(id))
    .slice(0, GOALS_AT_ONCE)
    .map(({ id, text, target }) => ({ id, text, target, done: false }));
}

/** Drop ids that are unknown or repeated, as in damaged or outdated saves. */
export function knownGoals(ids: readonly string[]): readonly string[] {
  return [...new Set(ids)].filter((id) => RULES.has(id));
}

type Progress = Pick<GameState, 'stats' | 'distance' | 'score'>;

/** How far this run has got towards a goal, from 0 to `goal.target`. */
export function goalProgress(state: Progress, { id, target }: Goal): number {
  const measure = RULES.get(id)?.measure;
  if (!measure) return 0;
  const value =
    measure === 'distance' || measure === 'score' ? state[measure] : state.stats[measure];
  return Math.min(target, Math.floor(value));
}

/** Give a new run its goals. */
export function withGoals(state: GameState): GameState {
  return { ...state, goals: currentGoals(state.goalsDone) };
}

/**
 * Check a step's result against the goals. The session does this, not `step`,
 * so that the rules of the game stay independent of what players are asked to do.
 */
export function trackGoals({ state, events }: StepResult): StepResult {
  if (events.some((event) => event.type === 'start' && state.goals.length === 0)) {
    return { state: withGoals(state), events };
  }
  const reached = state.goals.filter((g) => !g.done && goalProgress(state, g) >= g.target);
  if (reached.length === 0) return { state, events };
  return {
    state: {
      ...state,
      goals: state.goals.map((g) => (reached.includes(g) ? { ...g, done: true } : g)),
      goalsDone: [...state.goalsDone, ...reached.map((g) => g.id)],
    },
    events: [...events, ...reached.map((g): GameEvent => ({ type: 'goal', goalId: g.id }))],
  };
}
