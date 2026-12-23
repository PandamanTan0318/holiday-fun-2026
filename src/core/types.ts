/**
 * Shared types: the contract between core and every other lane.
 * Owned by the core lane. Lengths are world units, which the renderer draws as
 * logical pixels. Times are in seconds. Positions (`at`) are measured on the
 * same axis as `GameState.distance`.
 */

/**
 * - `ready`: waiting for the first press (title screen).
 * - `rolling`: on the snow, growing.
 * - `airborne`: flying after a burst.
 * - `wrecked`: the run is over (game-over screen). A press starts the next.
 */
export type Phase = 'ready' | 'rolling' | 'airborne' | 'wrecked';

/**
 * Stretches of slope with their own character: a bit of everything, lots of
 * bamboo, mostly rocks (good for a crushing streak), and mostly gaps.
 */
export type Zone = 'slopes' | 'grove' | 'boulders' | 'crevasses';

export interface Rock {
  readonly kind: 'rock';
  readonly id: number;
  /** Uphill edge. The rock covers `at` to `at + width`. */
  readonly at: number;
  readonly width: number;
  readonly height: number;
  /** True once a big enough snowball has rolled over it. Now harmless. */
  readonly crushed: boolean;
}

export interface Gap {
  readonly kind: 'gap';
  readonly id: number;
  /** Uphill lip. The hole covers `at` to `at + width`. */
  readonly at: number;
  readonly width: number;
}

export type Hazard = Rock | Gap;
export type HazardKind = Hazard['kind'];

/** A bamboo shoot floating above the slope, caught by flying into it. */
export interface Bamboo {
  readonly id: number;
  /** Position of its centre along the slope and above the snow. */
  readonly at: number;
  readonly height: number;
  /** Rare. Catching it makes snow grow faster for a while. */
  readonly golden: boolean;
  readonly caught: boolean;
}

/** The slope around the panda. Draw `hazards` and `bamboo`. */
export interface Course {
  /** In order from uphill to downhill. */
  readonly hazards: readonly Hazard[];
  /** In order from uphill to downhill. */
  readonly bamboo: readonly Bamboo[];
  /** Generator bookkeeping, of no use outside core. */
  readonly random: number;
  readonly nextId: number;
  readonly nextHazardAt: number;
}

/** Why a run ended. */
export interface Wreck {
  readonly cause: HazardKind;
  readonly hazardId: number;
  /** Snow that was lost without being banked. */
  readonly lostSnow: number;
}

/** Totals for the game-over screen. */
export interface RunStats {
  readonly seconds: number;
  readonly biggestBurst: number;
  readonly bestCombo: number;
  readonly rocksCrushed: number;
  readonly bambooCaught: number;
  readonly closeCalls: number;
}

/** Something to do within a single run. */
export interface Goal {
  readonly id: string;
  /** Ready to show, such as "Crush 5 rocks in one run". */
  readonly text: string;
  /** What is counted. `goalProgress` reads it from a run. */
  readonly measure: keyof RunStats | 'distance' | 'score';
  readonly target: number;
  readonly done: boolean;
}

/** Things that happened during a step. Render and UI react to these. */
export type GameEvent =
  /** A run began, from the title or after a crash. */
  | { readonly type: 'start' }
  | { readonly type: 'burst'; readonly snow: number; readonly points: number }
  /**
   * The burst came just before a crash. `points` are extra, on top of those in
   * the `burst` event of the same step.
   */
  | { readonly type: 'closeCall'; readonly hazardId: number; readonly points: number }
  | { readonly type: 'land' }
  /** A rock was rolled over. `combo` is the new multiplier. */
  | {
      readonly type: 'crush';
      readonly hazardId: number;
      readonly points: number;
      readonly combo: number;
    }
  /** Bamboo was caught. `combo` is the new multiplier. */
  | { readonly type: 'catch'; readonly bambooId: number; readonly combo: number }
  /** Golden bamboo was caught, along with a `catch` event. */
  | { readonly type: 'golden'; readonly seconds: number }
  /** The panda landed without bamboo. `combo` is the multiplier it lost. */
  | { readonly type: 'comboLost'; readonly combo: number }
  /** One of `GameState.goals` was reached. */
  | { readonly type: 'goal'; readonly goalId: string }
  /** The panda rolled or flew into the next zone. */
  | { readonly type: 'zone'; readonly zone: Zone }
  /** The panda passed the furthest point of any earlier run. */
  | { readonly type: 'furthest' }
  | {
      readonly type: 'crash';
      readonly cause: HazardKind;
      readonly hazardId: number;
      readonly lostSnow: number;
      readonly newBest: boolean;
    };

/** A full snapshot of the game: all that render and ui need to draw it. */
export interface GameState {
  readonly phase: Phase;
  /** Seconds spent in this phase. Handy for timing animations. */
  readonly phaseSeconds: number;
  /** While true nothing moves. The next press resumes and does nothing else. */
  readonly paused: boolean;
  /** Distance travelled down the slope. */
  readonly distance: number;
  /** Current speed down the slope. */
  readonly speed: number;
  /** Height of the panda's feet above the snow. Zero while rolling. */
  readonly height: number;
  /** Upward speed. Zero while rolling. */
  readonly verticalSpeed: number;
  /** Thickness of the snow packed around the panda. */
  readonly snow: number;
  /** Rolling time left of golden bamboo's faster growth. Zero when off. */
  readonly goldenSeconds: number;
  /** Accumulated roll angle in radians. */
  readonly roll: number;
  readonly score: number;
  /**
   * Score multiplier, from 1 to `CONFIG.maxCombo`. Crushing a rock or catching
   * bamboo raises it. Landing a flight without bamboo resets it.
   */
  readonly combo: number;
  /** Best score of any run. Only changes when a run ends. */
  readonly best: number;
  /** True after a run that beat the previous best. */
  readonly newBest: boolean;
  /** Furthest distance of any earlier run, or 0. Changes when a run ends. */
  readonly bestDistance: number;
  /**
   * Up to three goals for this run. Done ones are replaced in the next run. The
   * session looks after these, so they stay empty when `step` is used alone.
   */
  readonly goals: readonly Goal[];
  /** Ids of every goal ever done. `rankFor` turns their number into a title. */
  readonly goalsDone: readonly string[];
  readonly course: Course;
  /** Set while `phase` is `wrecked`. */
  readonly wreck: Wreck | null;
  readonly stats: RunStats;
  /** Bamboo was caught in the current flight, so landing keeps the combo. */
  readonly caughtThisFlight: boolean;
  /** Seconds for which an early press is still remembered. */
  readonly pressBuffer: number;
}

export interface GameInput {
  /** True on the step where the player pressed the one button. */
  readonly pressed: boolean;
}

export interface StepResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}
