import { PICTURES } from './pictures';
import { SIDE } from './quad';
import { LAST, MONTHS, MOST } from './year';
import { WHOLES } from './words';

export const DIARY_AS = 'new-years-resolution:diary';
export const SOUND_AS = 'new-years-resolution:sound';
export type Cleared = readonly [depth: number, x: number, y: number];
export interface Diary {
  /** Years seen through to the end. */
  readonly years: number;
  /** Whose resolution it is each month, this year. Empty before it starts. */
  readonly plan: readonly string[];
  /** What each month so far was worth. */
  readonly got: readonly number[];
  /** The most ever got for each picture. None at all until it’s come up. */
  readonly best: Readonly<Record<string, number>>;
  /** The clearest year yet, in points, or -1. */
  readonly clearest: number;
  /** What last year came to, or -1. */
  readonly last: number;
  /** This month so far: the squares that have been split, and what it isn’t. */
  readonly cleared: readonly Cleared[];
  readonly said: readonly string[];
  /** The big pictures you’ve worked out. */
  readonly wholes: readonly string[];
}
export const BLANK: Diary = { years: 0, plan: [], got: [], best: {}, clearest: -1, last: -1, cleared: [], said: [], wholes: [] };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const within = (thing: unknown, most: number): thing is number => Number.isInteger(thing) && (thing as number) >= 0 && (thing as number) <= most;
const IDS = PICTURES.map(({ id }) => id);

export function readDiary(text: string | null): Diary {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const { years, plan, got, best, clearest, last, cleared, said, wholes } = saved;
  // Half a year’s only any use if all of it makes sense.
  const whole = Array.isArray(plan) && plan.length === MONTHS.length && new Set(plan).size === plan.length && plan.every((id) => IDS.includes(id as string)) && Array.isArray(got) && got.length <= MONTHS.length && got.every((each) => within(each, MOST));
  return {
    years: Number.isInteger(years) ? Math.max(0, Math.min(9999, years as number)) : 0,
    plan: whole ? (plan as string[]) : [],
    got: whole ? (got) : [],
    best: object(best) ? Object.fromEntries(IDS.filter((id) => within(best[id], MOST)).map((id) => [id, best[id] as number])) : {},
    clearest: within(clearest, MONTHS.length * MOST) ? clearest : -1,
    last: within(last, MONTHS.length * MOST) ? last : -1,
    cleared: whole && Array.isArray(cleared) ? (cleared as unknown[]).filter((each): each is Cleared => Array.isArray(each) && each.length === 3 && each.every((part) => within(part, SIDE))).slice(0, LAST) : [],
    said: whole && Array.isArray(said) ? (said as unknown[]).filter((each) => typeof each === 'string').slice(0, 1) : [],
    wholes: Array.isArray(wholes) ? WHOLES.map(({ id }) => id).filter((id) => wholes.includes(id)) : [],
  };
}
export const known = (diary: Diary): number => Object.values(diary.best).filter((each) => each > 0).length;
