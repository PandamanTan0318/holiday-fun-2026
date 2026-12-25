import type { Task } from '../task';
import { balloon, button, leap, midnight, pigeons, verse, wireless, year } from './clocks';
import { cake, cork, grapes, pour, trays } from './drinks';
import { dance, firstFoot, grandad, kiss, oldYear, uncle, zip } from './guests';
import { dog, fuse, gramophone, keys, picture } from './house';

/** Everything that can want doing, except midnight itself, which always comes last. */
export const TASKS: readonly Task[] = [cork, grandad, trays, fuse, year, dog, kiss, picture, pour, oldYear, balloon, keys, zip, button, grapes, gramophone, cake, firstFoot, wireless, uncle, pigeons, verse, dance];
export const MIDNIGHT: Task = midnight;
export const LEAP: Task = leap;
export const EVERY: readonly Task[] = [...TASKS, MIDNIGHT];
