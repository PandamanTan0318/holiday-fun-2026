import { describe, expect, it } from 'vitest';
import { createGame, type GameState, type Hazard } from '../core';
import { screenFor } from './screens';
import { burstValue, causeText, hintFor, milestoneFor, nextRock, rankProgress } from './view';

function gameWith(changes: Partial<GameState>, hazards: Hazard[] = []): GameState {
  const game = createGame();
  return { ...game, course: { ...game.course, hazards }, ...changes };
}
const rock = (at: number, height: number, crushed = false): Hazard => ({
  kind: 'rock', id: 1, at, width: 40, height, crushed,
});
const gap = (at: number): Hazard => ({ kind: 'gap', id: 2, at, width: 80 });

describe('burstValue', () => {
  it('includes the combo, and is nothing in the air', () => {
    expect(burstValue(gameWith({ snow: 50, combo: 3 }))).toBe(750);
    expect(burstValue(gameWith({ phase: 'airborne', snow: 50 }))).toBe(0);
  });
});

describe('rankProgress', () => {
  it('counts towards the next rank, and keeps counting after the last', () => {
    expect(rankProgress(4)).toBe('4 / 7 goals');
    expect(rankProgress(60)).toBe('60 goals');
  });
});

describe('milestoneFor', () => {
  it('celebrates each medal once, as it is passed', () => {
    expect(milestoneFor(400, 600, 0)).toBe('Bronze medal!');
    expect(milestoneFor(600, 700, 0)).toBe('');
    expect(milestoneFor(400, 2100, 0)).toBe('Silver medal!');
  });

  it('celebrates passing an earlier best, but not on a first run', () => {
    expect(milestoneFor(90, 120, 100)).toBe('New best!');
    expect(milestoneFor(120, 150, 100)).toBe('');
    expect(milestoneFor(0, 50, 0)).toBe('');
  });
});

describe('nextRock', () => {
  it('skips crushed, passed and distant rocks', () => {
    const near = rock(1400, 30);
    const state = gameWith({ distance: 1000, speed: 280 }, [rock(900, 30), rock(1200, 30, true), near]);
    expect(nextRock(state)).toBe(near);
    expect(nextRock(gameWith({ distance: 0, speed: 280 }, [rock(5000, 30)]))).toBeUndefined();
  });
});

describe('hintFor', () => {
  it('warns about a gap, then calls the burst', () => {
    expect(hintFor(gameWith({ snow: 70 }, [gap(400)]))).toMatch(/get ready/i);
    expect(hintFor(gameWith({ snow: 70 }, [gap(100)]))).toMatch(/now/i);
  });

  it('says when a rock can be rolled over, counting the snow still to come', () => {
    expect(hintFor(gameWith({ snow: 28 }, [rock(280, 35)]))).toMatch(/roll right over/i);
    expect(hintFor(gameWith({ snow: 5 }, [rock(280, 35)]))).toMatch(/get ready/i);
  });

  it('is silent for a crushed rock and for returning players', () => {
    expect(hintFor(gameWith({ snow: 5, stats: { ...createGame().stats, biggestBurst: 9 } }, [rock(20, 30, true)]))).toBe('');
    expect(hintFor(gameWith({ best: 100 }, [gap(100)]))).toBe('');
  });
});

describe('causeText', () => {
  it('names the hazard and what was lost', () => {
    const wreck = { cause: 'gap', hazardId: 2, lostSnow: 50 } as const;
    expect(causeText(gameWith({ phase: 'wrecked', wreck, combo: 2 }))).toBe('Down a crevasse with 500 points unbanked');
    expect(causeText(gameWith({ wreck: { ...wreck, cause: 'rock', lostSnow: 0 } }))).toBe('Stopped by a rock');
  });
});

describe('screenFor', () => {
  it('follows the game', () => {
    expect(screenFor(gameWith({ phase: 'ready' }))).toBe('title');
    expect(screenFor(gameWith({}))).toBe('none');
    expect(screenFor(gameWith({ paused: true }))).toBe('paused');
    expect(screenFor(gameWith({ phase: 'wrecked', phaseSeconds: 0.1 }))).toBe('none');
    expect(screenFor(gameWith({ phase: 'wrecked', phaseSeconds: 1 }))).toBe('over');
  });
});
