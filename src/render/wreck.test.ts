import { describe, expect, it } from 'vitest';
import { createGame, type GameState, type HazardKind } from '../core';
import { LEDGE_DEPTH, tumbleFor } from './wreck';

function wrecked(cause: HazardKind, phaseSeconds: number): GameState {
  const game = createGame();
  return {
    ...game,
    phase: 'wrecked',
    phaseSeconds,
    distance: 520,
    wreck: { cause, hazardId: 9, lostSnow: 10 },
    course: { ...game.course, hazards: [{ kind: 'gap', id: 9, at: 500, width: 80 }] },
  };
}

describe('tumbleFor', () => {
  it('leaves a running panda alone', () => {
    expect(tumbleFor(createGame())).toEqual({ x: 0, y: 0, angle: 0 });
  });

  it('drops the panda onto the ledge in the middle of a gap', () => {
    const { x, y } = tumbleFor(wrecked('gap', 5));
    expect(520 + x).toBe(540);
    expect(y).toBe(-LEDGE_DEPTH);
  });

  it('bounces the panda back from a rock and onto its feet', () => {
    expect(tumbleFor(wrecked('rock', 0.2)).y).toBeGreaterThan(0);
    const end = tumbleFor(wrecked('rock', 5));
    expect(end.x).toBeLessThan(0);
    expect(end.y).toBeCloseTo(0);
    expect(Math.cos(end.angle)).toBeCloseTo(1);
  });
});
