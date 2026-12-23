import type { GameState } from '../core';

export interface Tumble {
  /** Offset along the slope and above the snow, and an extra turn. */
  readonly x: number;
  readonly y: number;
  readonly angle: number;
}

/** How deep the panda lands in a crevasse, still in sight. */
export const LEDGE_DEPTH = 74;

/** Where the panda ends up after a crash. It only looks wrecked: core is done. */
export function tumbleFor(state: GameState): Tumble {
  if (!state.wreck) return { x: 0, y: 0, angle: 0 };
  if (state.wreck.cause === 'gap') {
    const gap = state.course.hazards.find((hazard) => hazard.id === state.wreck?.hazardId);
    const centre = gap ? gap.at + gap.width / 2 - state.distance : 0;
    const t = Math.min(1, state.phaseSeconds / 0.4);
    return { x: centre * Math.min(1, t * 1.6), y: -LEDGE_DEPTH * t * t, angle: 0.3 * t };
  }
  const t = Math.min(1, state.phaseSeconds / 0.55);
  // Bounce back off the rock with one backwards somersault.
  return { x: -58 * t, y: 80 * 4 * t * (1 - t), angle: -Math.PI * 2 * t };
}
