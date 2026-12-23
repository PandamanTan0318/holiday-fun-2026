import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { createGame, pause, step } from './game';
import { burstPoints, crushPoints } from './scoring';
import { courseOf, gameWith, gap, play, rock, shoot } from './testing';

const DT = CONFIG.stepSeconds;
const PRESS = { pressed: true };
const WAIT = { pressed: false };

describe('rocks', () => {
  it('wreck a snowball that is too small, and lose its snow', () => {
    const start = gameWith({ course: courseOf([rock(100, 60)]), snow: 20, score: 7 });
    const { state, events } = play(start, 2);
    expect(state.phase).toBe('wrecked');
    expect(state.snow).toBe(0);
    expect(state.score).toBe(7);
    expect(state.wreck).toMatchObject({ cause: 'rock', hazardId: 1 });
    expect(state.wreck?.lostSnow).toBeGreaterThan(20);
    expect(events.map((e) => e.type)).toEqual(['crash']);
  });

  it('are crushed once, for points and combo, by a big enough snowball', () => {
    const start = gameWith({ course: courseOf([rock(100, 40)]), snow: 50, combo: 2 });
    const { state, events } = play(start, 1);
    expect(state.phase).toBe('rolling');
    expect(state.snow).toBeGreaterThan(50);
    expect(state.score).toBe(3 * crushPoints(40));
    expect(state.stats.rocksCrushed).toBe(1);
    expect(state.combo).toBe(3);
    expect(state.course.hazards[0]).toMatchObject({ crushed: true });
    expect(events).toEqual([{ type: 'crush', hazardId: 1, points: 3 * crushPoints(40), combo: 3 }]);
  });

  it('wreck a panda that comes down on them', () => {
    const start = gameWith({
      phase: 'airborne',
      height: 70,
      verticalSpeed: -400,
      course: courseOf([rock(0, 60)]),
    });
    const { state } = play(start, 1);
    expect(state.wreck?.cause).toBe('rock');
    expect(state.height).toBe(0);
  });
});

describe('gaps', () => {
  it('wreck even the biggest snowball', () => {
    const start = gameWith({ course: courseOf([gap(100)]), snow: CONFIG.maxSnow });
    expect(play(start, 1).state.wreck?.cause).toBe('gap');
  });

  it('are cleared by a burst, even just past the lip', () => {
    const start = gameWith({ course: courseOf([gap(100)]), snow: 30, distance: 105 });
    const { state } = play({ ...step(start, PRESS, DT).state }, 1);
    expect(state.phase).toBe('rolling');
    expect(state.distance).toBeGreaterThan(190);
  });

  it('wreck a panda that lands in them', () => {
    const start = gameWith({
      phase: 'airborne',
      height: 5,
      verticalSpeed: -400,
      distance: 140,
      course: courseOf([gap(100)]),
    });
    expect(play(start, 0.1).events.map((e) => e.type)).toEqual(['crash']);
  });
});

describe('bamboo combo', () => {
  const airborne = { phase: 'airborne', height: 80, verticalSpeed: 100 } as const;

  it('goes up with a catch and survives the landing', () => {
    const start = gameWith({ ...airborne, course: courseOf([], [shoot(20, 110)]) });
    const { state, events } = play(start, 1);
    expect(events.map((e) => e.type)).toEqual(['catch', 'land']);
    expect(state.combo).toBe(2);
    expect(state.stats).toMatchObject({ bambooCaught: 1, bestCombo: 2 });
    expect(state.course.bamboo[0]?.caught).toBe(true);
  });

  it('is lost by landing without a catch', () => {
    const { state, events } = play(gameWith({ ...airborne, combo: 3 }), 1);
    expect(events).toEqual([{ type: 'land' }, { type: 'comboLost', combo: 3 }]);
    expect(state.combo).toBe(1);
  });

  it('multiplies the burst and stops at the limit', () => {
    const burst = step(gameWith({ snow: 50, combo: 3 }), PRESS, DT);
    expect(burst.state.score).toBe(3 * burstPoints(50));
    const start = gameWith({
      ...airborne,
      combo: CONFIG.maxCombo,
      course: courseOf([], [shoot(20, 110)]),
    });
    expect(play(start, 1).state.combo).toBe(CONFIG.maxCombo);
  });

  it('cannot be caught by a rolling snowball', () => {
    const start = gameWith({ course: courseOf([], [shoot(50, 60)]) });
    expect(play(start, 1).events).toEqual([]);
  });
});

describe('golden bamboo', () => {
  it('makes snow grow faster until its time runs out', () => {
    const start = gameWith({
      phase: 'airborne',
      height: 80,
      verticalSpeed: 100,
      course: courseOf([], [shoot(20, 110, true)]),
    });
    const landed = play(start, 2, undefined, (s) => s.phase === 'rolling');
    expect(landed.events.map((e) => e.type)).toEqual(['catch', 'golden', 'land']);
    expect(landed.state.goldenSeconds).toBe(CONFIG.goldenSeconds);
    const { snow } = play(landed.state, 1).state;
    expect(snow).toBeCloseTo(CONFIG.goldenGrowth * CONFIG.snowPerSecond, 0);
    expect(play(landed.state, CONFIG.goldenSeconds + 0.1).state.goldenSeconds).toBe(0);
  });

  it('is lost in a crash', () => {
    const start = gameWith({ goldenSeconds: 5, course: courseOf([gap(50)]) });
    expect(play(start, 1).state).toMatchObject({ phase: 'wrecked', goldenSeconds: 0 });
  });
});

describe('close calls', () => {
  const burstAt = (distance: number, height: number) =>
    step(gameWith({ distance, snow: 40, combo: 2, course: courseOf([rock(100, height)]) }), PRESS, DT);

  it('pay extra for bursting at the last moment', () => {
    const { state, events } = burstAt(70, 60);
    const points = 2 * burstPoints(40);
    expect(events).toEqual([
      { type: 'burst', snow: 40, points },
      { type: 'closeCall', hazardId: 1, points: points / 2 },
    ]);
    expect(state.score).toBe(points * 1.5);
    expect(state.stats.closeCalls).toBe(1);
    expect(play(state, 1).state.phase).toBe('rolling');
  });

  it('need real danger: not an early burst, a small rock or an empty snowball', () => {
    expect(burstAt(20, 60).events).toHaveLength(1);
    expect(burstAt(70, 30).events).toHaveLength(1);
    const empty = gameWith({ distance: 70, course: courseOf([rock(100, 60)]) });
    expect(step(empty, PRESS, DT).events).toHaveLength(1);
  });
});

describe('input', () => {
  it('remembers a press made just before landing', () => {
    const start = gameWith({ phase: 'airborne', height: 5, verticalSpeed: -300 });
    const { events } = play(step(start, PRESS, DT).state, 0.1);
    expect(events.map((e) => e.type)).toEqual(['land', 'burst']);
  });

  it('forgets a press made long before landing', () => {
    const start = gameWith({ phase: 'airborne', height: 150, verticalSpeed: 0 });
    const { events } = play(step(start, PRESS, DT).state, 1);
    expect(events.map((e) => e.type)).toEqual(['land']);
  });
});

describe('phases', () => {
  it('waits on the title until a press', () => {
    const ready = createGame({ phase: 'ready' });
    const waited = play(ready, 5).state;
    expect(waited).toMatchObject({ phase: 'ready', distance: 0, snow: 0 });
    const started = step(waited, PRESS, DT);
    expect(started.state).toMatchObject({ phase: 'rolling', score: 0 });
    expect(started.events).toEqual([{ type: 'start' }]);
  });

  it('restarts on a new slope, but not straight after the crash', () => {
    const wrecked = play(createGame({ best: 9999 }), 60, undefined, (s) => s.phase === 'wrecked').state;
    expect(step(wrecked, PRESS, DT).state.phase).toBe('wrecked');
    const later = play(wrecked, CONFIG.restartDelaySeconds + 0.1).state;
    const { state, events } = step(later, PRESS, DT);
    expect(events).toEqual([{ type: 'start' }]);
    expect(state).toMatchObject({ phase: 'rolling', distance: 0, wreck: null, best: 9999 });
    expect(state.course.hazards).not.toEqual(createGame().course.hazards);
  });

  it('records a new best only when it is beaten', () => {
    const run = (score: number) =>
      play(gameWith({ best: 100, score, course: courseOf([gap(50)]) }), 1);
    expect(run(100).state).toMatchObject({ best: 100, newBest: false });
    expect(run(101).state).toMatchObject({ best: 101, newBest: true });
    expect(run(101).events).toMatchObject([{ type: 'crash', newBest: true }]);
  });
});

describe('pause', () => {
  it('freezes a run until a press, which does not burst', () => {
    const paused = pause(gameWith({ snow: 30 }));
    expect(step(paused, WAIT, DT).state).toBe(paused);
    const resumed = step(paused, PRESS, DT);
    expect(resumed.state).toMatchObject({ paused: false, phase: 'rolling', snow: 30 });
    expect(resumed.events).toEqual([]);
  });

  it('does nothing outside a run', () => {
    const ready = createGame({ phase: 'ready' });
    expect(pause(ready)).toBe(ready);
  });
});
