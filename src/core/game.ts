import { CONFIG } from './config';
import { createCourse, extendCourse, hopSpeed, speedAt, zoneAt } from './course';
import { nextRandom } from './random';
import { burstPoints, canRollThrough, crushPoints } from './scoring';
import type { Course, GameEvent, GameInput, GameState, Hazard, StepResult } from './types';

export interface NewGame {
  /** The same seed gives the same slope. */
  readonly seed?: number;
  /** Best score so far. */
  readonly best?: number;
  /** Furthest distance so far. */
  readonly bestDistance?: number;
  /** Ids of the goals that are already done. */
  readonly goalsDone?: readonly string[];
  /** `ready` waits for a press. The default starts rolling at once. */
  readonly phase?: 'ready' | 'rolling';
}

export function createGame({
  seed = 1,
  best = 0,
  bestDistance = 0,
  goalsDone = [],
  phase = 'rolling',
}: NewGame = {}): GameState {
  return {
    phase,
    phaseSeconds: 0,
    paused: false,
    distance: 0,
    speed: CONFIG.speed,
    height: 0,
    verticalSpeed: 0,
    snow: 0,
    goldenSeconds: 0,
    roll: 0,
    score: 0,
    combo: 1,
    best,
    newBest: false,
    bestDistance,
    goals: [],
    goalsDone,
    course: extendCourse(createCourse(seed), 0),
    wreck: null,
    stats: { seconds: 0, biggestBurst: 0, bestCombo: 1, rocksCrushed: 0, bambooCaught: 0, closeCalls: 0 },
    caughtThisFlight: false,
    pressBuffer: 0,
  };
}

/** Freeze a run in progress. Does nothing on the title and game-over screens. */
export function pause(state: GameState): GameState {
  const playing = state.phase === 'rolling' || state.phase === 'airborne';
  return playing && !state.paused ? { ...state, paused: true } : state;
}

/** Advance the game by `dt` seconds. Pure: the given state is not changed. */
export function step(state: GameState, input: GameInput, dt: number): StepResult {
  if (state.paused) {
    return { state: input.pressed ? { ...state, paused: false } : state, events: [] };
  }
  switch (state.phase) {
    case 'ready':
      return stepReady(state, input, dt);
    case 'wrecked':
      return stepWrecked(state, input, dt);
    case 'rolling':
      return withPlaces(state, stepRolling(travel(state, dt), input, dt));
    case 'airborne':
      return withPlaces(state, stepAirborne(travel(state, dt), input, dt));
  }
}

/** Report the places passed in a step: a new zone, or an earlier run's record. */
function withPlaces(before: GameState, { state, events }: StepResult): StepResult {
  const passed: GameEvent[] = [];
  const zone = zoneAt(state.distance);
  if (zone !== zoneAt(before.distance)) passed.push({ type: 'zone', zone });
  const record = before.bestDistance;
  if (record > 0 && before.distance <= record && state.distance > record) {
    passed.push({ type: 'furthest' });
  }
  return { state, events: passed.length > 0 ? [...events, ...passed] : events };
}

function stepReady(state: GameState, input: GameInput, dt: number): StepResult {
  if (input.pressed) {
    return { state: { ...state, phase: 'rolling', phaseSeconds: 0 }, events: [{ type: 'start' }] };
  }
  return { state: { ...state, phaseSeconds: state.phaseSeconds + dt }, events: [] };
}

function stepWrecked(state: GameState, input: GameInput, dt: number): StepResult {
  if (input.pressed && state.phaseSeconds >= CONFIG.restartDelaySeconds) {
    // The generator's state differs for every slope, so it seeds the next one.
    const seed = Math.floor(nextRandom(state.course.random).value * 2 ** 32);
    const { best, bestDistance, goalsDone } = state;
    const next = createGame({ seed, best, bestDistance, goalsDone });
    return { state: next, events: [{ type: 'start' }] };
  }
  // A panda that hit a rock in the air drops to the snow.
  const verticalSpeed = state.height > 0 ? state.verticalSpeed - CONFIG.gravity * dt : 0;
  const height = Math.max(0, state.height + verticalSpeed * dt);
  const phaseSeconds = state.phaseSeconds + dt;
  return { state: { ...state, phaseSeconds, height, verticalSpeed }, events: [] };
}

/** Move down the slope. Shared by rolling and flying. */
function travel(state: GameState, dt: number): GameState {
  const moved = state.speed * dt;
  const distance = state.distance + moved;
  return {
    ...state,
    distance,
    speed: speedAt(distance),
    phaseSeconds: state.phaseSeconds + dt,
    roll: state.roll + moved / (CONFIG.pandaRadius + state.snow),
    course: extendCourse(state.course, distance),
    pressBuffer: Math.max(0, state.pressBuffer - dt),
    stats: { ...state.stats, seconds: state.stats.seconds + dt },
  };
}

function stepRolling(state: GameState, input: GameInput, dt: number): StepResult {
  // Bursting comes first, so a press on the very last step still saves the run.
  if (input.pressed || state.pressBuffer > 0) return burst(state);

  const growth = CONFIG.snowPerSecond * (state.goldenSeconds > 0 ? CONFIG.goldenGrowth : 1);
  const snow = Math.min(CONFIG.maxSnow, state.snow + growth * dt);
  const goldenSeconds = Math.max(0, state.goldenSeconds - dt);
  const rolled = { ...state, snow, goldenSeconds };
  const hazard = hazardAt(rolled);
  if (!hazard) return { state: rolled, events: [] };
  if (hazard.kind === 'gap' || !canRollThrough(snow, hazard)) return crash(rolled, hazard);

  const combo = Math.min(CONFIG.maxCombo, state.combo + 1);
  const points = crushPoints(hazard.height) * combo;
  return {
    state: {
      ...rolled,
      combo,
      score: state.score + points,
      course: markCrushed(state.course, hazard.id),
      stats: {
        ...state.stats,
        rocksCrushed: state.stats.rocksCrushed + 1,
        bestCombo: Math.max(state.stats.bestCombo, combo),
      },
    },
    events: [{ type: 'crush', hazardId: hazard.id, points, combo }],
  };
}

function burst(state: GameState): StepResult {
  const points = burstPoints(state.snow) * state.combo;
  const events: GameEvent[] = [{ type: 'burst', snow: state.snow, points }];
  const bonus = Math.round(points * CONFIG.closeCallBonus);
  const threat = bonus > 0 ? threatTo(state) : undefined;
  if (threat) events.push({ type: 'closeCall', hazardId: threat.id, points: bonus });

  const { stats } = state;
  return {
    state: {
      ...state,
      phase: 'airborne',
      phaseSeconds: 0,
      // The panda sits at the ball's centre, so its feet start above the snow.
      height: state.snow,
      verticalSpeed: hopSpeed(state.snow),
      snow: 0,
      score: state.score + points + (threat ? bonus : 0),
      caughtThisFlight: false,
      pressBuffer: 0,
      stats: {
        ...stats,
        biggestBurst: Math.max(stats.biggestBurst, points),
        closeCalls: stats.closeCalls + (threat ? 1 : 0),
      },
    },
    events,
  };
}

/** The hazard that would have wrecked the snowball a moment later, if any. */
function threatTo({ course, distance, snow, speed }: GameState): Hazard | undefined {
  return course.hazards.find((hazard) => {
    if (canRollThrough(snow, hazard)) return false;
    const edge = hazard.kind === 'gap' ? CONFIG.gapGrace : -CONFIG.rockReach;
    const left = hazard.at + edge - distance;
    return left >= 0 && left <= CONFIG.closeCallSeconds * speed;
  });
}

function stepAirborne(state: GameState, input: GameInput, dt: number): StepResult {
  const verticalSpeed = state.verticalSpeed - CONFIG.gravity * dt;
  const height = Math.max(0, state.height + verticalSpeed * dt);
  const pressBuffer = input.pressed ? CONFIG.pressBufferSeconds : state.pressBuffer;
  const events: GameEvent[] = [];
  const flown = catchBamboo({ ...state, height, verticalSpeed, pressBuffer }, events);

  const hazard = hazardAt(flown);
  if (hazard) {
    const result = crash(flown, hazard);
    return { state: result.state, events: [...events, ...result.events] };
  }
  if (height > 0) return { state: flown, events };

  events.push({ type: 'land' });
  if (!flown.caughtThisFlight && flown.combo > 1) {
    events.push({ type: 'comboLost', combo: flown.combo });
  }
  return {
    state: {
      ...flown,
      phase: 'rolling',
      phaseSeconds: 0,
      verticalSpeed: 0,
      combo: flown.caughtThisFlight ? flown.combo : 1,
      caughtThisFlight: false,
    },
    events,
  };
}

function catchBamboo(state: GameState, events: GameEvent[]): GameState {
  const centre = state.height + CONFIG.pandaRadius;
  const found = state.course.bamboo.find(
    (b) => !b.caught && Math.hypot(b.at - state.distance, b.height - centre) <= CONFIG.bambooReach,
  );
  if (!found) return state;

  const combo = Math.min(CONFIG.maxCombo, state.combo + 1);
  events.push({ type: 'catch', bambooId: found.id, combo });
  if (found.golden) events.push({ type: 'golden', seconds: CONFIG.goldenSeconds });
  return {
    ...state,
    combo,
    goldenSeconds: found.golden ? CONFIG.goldenSeconds : state.goldenSeconds,
    caughtThisFlight: true,
    course: {
      ...state.course,
      bamboo: state.course.bamboo.map((b) => (b === found ? { ...b, caught: true } : b)),
    },
    stats: {
      ...state.stats,
      bambooCaught: state.stats.bambooCaught + 1,
      bestCombo: Math.max(state.stats.bestCombo, combo),
    },
  };
}

/** The live hazard that the panda is touching, if any. */
function hazardAt({ course, distance, height }: GameState): Hazard | undefined {
  return course.hazards.find((hazard) => {
    const end = hazard.at + hazard.width;
    if (hazard.kind === 'gap') {
      return height <= 0 && distance > hazard.at + CONFIG.gapGrace && distance < end - CONFIG.gapGrace;
    }
    const near = distance > hazard.at - CONFIG.rockReach && distance < end + CONFIG.rockReach;
    return near && !hazard.crushed && height < hazard.height;
  });
}

function markCrushed(course: Course, id: number): Course {
  const hazards = course.hazards.map((hazard) =>
    hazard.kind === 'rock' && hazard.id === id ? { ...hazard, crushed: true } : hazard,
  );
  return { ...course, hazards };
}

function crash(state: GameState, hazard: Hazard): StepResult {
  const wreck = { cause: hazard.kind, hazardId: hazard.id, lostSnow: state.snow };
  const newBest = state.score > state.best;
  return {
    state: {
      ...state,
      phase: 'wrecked',
      phaseSeconds: 0,
      verticalSpeed: 0,
      snow: 0,
      goldenSeconds: 0,
      wreck,
      newBest,
      best: Math.max(state.best, state.score),
      bestDistance: Math.max(state.bestDistance, state.distance),
    },
    events: [{ type: 'crash', ...wreck, newBest }],
  };
}
