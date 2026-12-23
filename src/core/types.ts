/**
 * Shared types: the contract between core and every other lane.
 * Owned by the core lane.
 */

export type Phase = 'rolling' | 'airborne';

/** Things that happened during a step. Render and UI react to these. */
export type GameEvent =
  | { readonly type: 'burst'; readonly snow: number; readonly points: number }
  | { readonly type: 'land' };

/**
 * A full snapshot of the game. Lengths are world units, which the renderer
 * draws as logical pixels. Times are in seconds.
 */
export interface GameState {
  readonly phase: Phase;
  /** Distance travelled down the slope. */
  readonly distance: number;
  /** Height of the panda above the snow. Zero while rolling. */
  readonly height: number;
  /** Upward speed. Zero while rolling. */
  readonly verticalSpeed: number;
  /** Thickness of the snow packed around the panda. */
  readonly snow: number;
  /** Accumulated roll angle in radians. */
  readonly roll: number;
  readonly score: number;
}

export interface GameInput {
  /** True on the step where the player pressed the one button. */
  readonly pressed: boolean;
}

export interface StepResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}
