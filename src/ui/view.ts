import { burstPoints, canRollThrough, CONFIG, medalFor, rankFor, type GameState, type Medal, type Rock, type Zone } from '../core';

/** What the player reads. Pure, so the wording rules can be tested. */

export const MEDAL_NAMES: Record<Medal, string> = {
  bronze: 'Bronze medal',
  silver: 'Silver medal',
  gold: 'Gold medal',
  panda: 'Panda medal',
};

/** How far the player has got towards their next rank. */
export function rankProgress(goalsDone: number): string {
  const { nextAt } = rankFor(goalsDone);
  return nextAt === null ? `${goalsDone} goals` : `${goalsDone} / ${nextAt} goals`;
}

export const ZONE_NAMES: Record<Zone, string> = {
  slopes: 'Open Slopes',
  grove: 'Bamboo Grove',
  boulders: 'Boulder Field',
  crevasses: 'The Crevasses',
};

/** What to celebrate when the score passes a goal in the middle of a run. */
export function milestoneFor(before: number, after: number, best: number): string {
  const medal = medalFor(after);
  if (medal && medal !== medalFor(before)) return `${MEDAL_NAMES[medal]}!`;
  return best > 0 && before <= best && after > best ? 'New best!' : '';
}

/** Points that bursting right now would bank. */
export function burstValue(state: GameState): number {
  return state.phase === 'rolling' ? burstPoints(state.snow) * state.combo : 0;
}

function secondsTo(state: GameState, at: number): number {
  return (at - state.distance) / state.speed;
}

/** The next rock that can still wreck the panda or be crushed, if in sight. */
export function nextRock(state: GameState): Rock | undefined {
  return state.course.hazards.find(
    (hazard): hazard is Rock =>
      hazard.kind === 'rock' && !hazard.crushed && hazard.at > state.distance && secondsTo(state, hazard.at) < 3,
  );
}

/** Coaching for a player who has no best score yet. Empty means no hint. */
export function hintFor(state: GameState): string {
  if (state.best > 0 || state.phase !== 'rolling') return '';
  const next = state.course.hazards.find(
    (hazard) => hazard.at + hazard.width > state.distance && !(hazard.kind === 'rock' && hazard.crushed),
  );
  const seconds = next ? secondsTo(state, next.at) : Infinity;
  if (next && seconds < 1.6) {
    const snowThere = Math.min(CONFIG.maxSnow, state.snow + CONFIG.snowPerSecond * Math.max(0, seconds));
    if (canRollThrough(snowThere, next)) return 'Big enough! Roll right over it';
    return seconds < 0.55 ? 'Burst now!' : 'Get ready to burst and jump';
  }
  return state.stats.biggestBurst === 0 ? 'Bigger snowballs are worth far more' : '';
}

export function causeText(state: GameState): string {
  if (!state.wreck) return '';
  const lost = burstPoints(state.wreck.lostSnow) * state.combo;
  const what = state.wreck.cause === 'gap' ? 'Down a crevasse' : 'Stopped by a rock';
  return lost > 0 ? `${what} with ${lost} points unbanked` : what;
}
