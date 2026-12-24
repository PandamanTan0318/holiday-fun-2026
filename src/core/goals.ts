import type { GameEvent, GameState, Goal, StepResult } from './types';

type GoalRule = Omit<Goal, 'done'>;

const goal = (measure: Goal['measure'], target: number, text: string): GoalRule => ({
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

/** How many goals are written by hand. More follow, without end. */
export const GOAL_COUNT = GOALS.length;
const GOALS_AT_ONCE = 3;

/**
 * Goals for level 1, 2, 3 and so on after the ones above. Each asks for more
 * than the last. Combo and burst goals are left out, because they have a limit.
 */
function levelGoals(level: number): readonly GoalRule[] {
  const score = 10000 + 2500 * level;
  const distance = 25000 + 4000 * level;
  const rocks = 12 + 4 * level;
  const bamboo = 12 + 3 * level;
  const closeCalls = 8 + 2 * level;
  return [
    goal('rocksCrushed', rocks, `Crush ${rocks} rocks in one run`),
    goal('score', score, `Score ${group(score)}`),
    goal('bambooCaught', bamboo, `Catch ${bamboo} bamboo in one run`),
    goal('distance', distance, `Roll ${group(distance)} downhill`),
    goal('closeCalls', closeCalls, `Get ${closeCalls} close calls in one run`),
  ];
}

/** 12500 as "12,500". */
function group(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+$)/g, ',');
}

/** Every goal in order. It never ends, so only ever take what is needed. */
function* allGoals(): Generator<GoalRule, never> {
  yield* GOALS;
  for (let level = 1; ; level++) yield* levelGoals(level);
}

/** The next goals for a player who has done `done`. */
export function currentGoals(done: readonly string[]): readonly Goal[] {
  const next: Goal[] = [];
  for (const rule of allGoals()) {
    if (!done.includes(rule.id)) next.push({ ...rule, done: false });
    if (next.length === GOALS_AT_ONCE) break;
  }
  return next;
}

/**
 * Drop ids that are unknown or repeated, as in damaged or outdated saves. Goals
 * are done roughly in order, so a real save never skips far ahead.
 */
export function knownGoals(ids: readonly string[]): readonly string[] {
  const left = new Set(ids);
  const known = new Set<string>();
  let missed = 0;
  for (const { id } of allGoals()) {
    if (left.delete(id)) known.add(id);
    else missed++;
    if (left.size === 0 || missed > GOAL_COUNT) break;
  }
  return [...known];
}

export interface Rank {
  readonly name: string;
  /** Goals needed for this rank. */
  readonly goals: number;
  /** Goals needed for the next rank, or null at the top. */
  readonly nextAt: number | null;
}

export const RANKS = [
  ['Sleepy Cub', 0],
  ['Snow Cub', 3],
  ['Slope Scout', 7],
  ['Rock Crusher', 12],
  ['Bamboo Baron', 17],
  ['Avalanche Ace', GOAL_COUNT],
  ['Mountain Legend', 30],
  ['Golden Panda', 45],
] as const;

/** The title a player has earned with `goalsDone.length` goals. */
export function rankFor(goalsDone: number): Rank {
  const next = RANKS.findIndex(([, goals]) => goals > goalsDone);
  const [name, goals] = RANKS.at(next === -1 ? -1 : Math.max(0, next - 1)) ?? RANKS[0];
  return { name, goals, nextAt: RANKS[next]?.[1] ?? null };
}

type Progress = Pick<GameState, 'stats' | 'distance' | 'score'>;

/** How far this run has got towards a goal, from 0 to `goal.target`. */
export function goalProgress(state: Progress, { measure, target }: Goal): number {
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
