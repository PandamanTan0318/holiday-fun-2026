import { COURSE, type LessonId, SIGHTS, type SightId } from './syllabus';

export const SAVED_AS = 'watch-out:record';
export const SOUND_AS = 'watch-out:sound';
export const STICK_AS = 'watch-out:stick';

export interface Result {
  readonly minors: number;
  readonly seconds: number;
}
export interface Record_ {
  readonly passed: Readonly<Partial<Record<LessonId, Result>>>;
  readonly seen: readonly SightId[];
  /** The most chimneys on one drive. */
  readonly drops: number;
}
export const NEW: Record_ = { passed: {}, seen: [], drops: 0 };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const count = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 1e6;

export function readRecord(text: string | null): Record_ {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return NEW;
  }
  if (!object(saved)) return NEW;
  const passed: Partial<Record<LessonId, Result>> = {};
  if (object(saved.passed))
    for (const { id } of COURSE) {
      const result = saved.passed[id];
      if (object(result) && count(result.minors) && count(result.seconds)) passed[id] = { minors: result.minors, seconds: result.seconds };
    }
  const seen = Array.isArray(saved.seen) ? saved.seen : [];
  return { passed, seen: SIGHTS.map(({ id }) => id).filter((id) => seen.includes(id)), drops: count(saved.drops) ? saved.drops : 0 };
}
/** Fewer minors first, then less time. */
export const better = (a: Result, b: Result | undefined): boolean => !b || a.minors < b.minors || (a.minors === b.minors && a.seconds < b.seconds);
export const lessonsPassed = ({ passed }: Record_): number => COURSE.filter(({ id }) => passed[id]).length;
export const licensed = ({ passed }: Record_): boolean => passed.test !== undefined;
