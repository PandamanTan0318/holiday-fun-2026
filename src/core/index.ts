/** Public surface of the core lane. Other lanes import from here only. */
export { CONFIG } from './config';
export { difficultyAt, flightSeconds, speedAt, zoneAt, ZONES } from './course';
export { createGame, pause, step } from './game';
export type { NewGame } from './game';
export { GOAL_COUNT, goalProgress, rankFor } from './goals';
export type { Rank } from './goals';
export { chooseOutfit, OUTFITS, outfitWorn } from './outfits';
export type { Outfit, OutfitId } from './outfits';
export { burstPoints, canRollThrough, crushPoints, medalFor, MEDALS, nextMedal } from './scoring';
export type { Medal } from './scoring';
export { createSession } from './session';
export type { Session, SessionOptions } from './session';
export { createStore } from './storage';
export type { StorageLike, Store } from './storage';
export type {
  Bamboo,
  Course,
  GameEvent,
  GameInput,
  GameState,
  Gap,
  Goal,
  Hazard,
  HazardKind,
  Phase,
  Rock,
  RunStats,
  StepResult,
  Wreck,
  Zone,
} from './types';
