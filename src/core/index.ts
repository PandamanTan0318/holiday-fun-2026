/** Public surface of the core lane. Other lanes import from here only. */
export { CONFIG } from './config';
export { burstPoints, createGame, step } from './game';
export { createSession } from './session';
export type { Session } from './session';
export type { GameEvent, GameInput, GameState, Phase, StepResult } from './types';
