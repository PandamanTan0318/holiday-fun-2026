import { EVERY, starsIn } from './night';

export const NIGHTS_AS = 'until-we-get-some:nights';
export const SOUND_AS = 'until-we-get-some:sound';
export interface Diary {
  /** What's been said for each night so far, all told. 0 is not done yet. */
  readonly nights: readonly number[];
  /** The most who've had something on a night that didn't end. */
  readonly most: number;
}
export const FRESH: Diary = { nights: Array.from({ length: EVERY }, () => 0), most: 0 };
const whole = (value: unknown, most: number): number => (Number.isInteger(value) && (value as number) > 0 && (value as number) <= most ? (value as number) : 0);
export function readDiary(text: string | null): Diary {
  try {
    const saved: unknown = JSON.parse(text ?? 'null');
    if (typeof saved !== 'object' || saved === null) return FRESH;
    const { nights, most } = saved as Record<string, unknown>;
    const list: readonly unknown[] = Array.isArray(nights) ? nights : [];
    // Nobody's tidy or quick about something they haven't done.
    return { nights: FRESH.nights.map((_, i) => whole(list[i], 7)).map((marks) => (marks & 1 ? marks : 0)), most: whole(most, 1e6) };
  } catch {
    return FRESH;
  }
}
export const wrote = (diary: Diary, night: number, marks: number): Diary => ({ ...diary, nights: diary.nights.map((old, i) => (i === night ? old | marks : old)) });
/** The first night that isn't done, or `EVERY`. */
export function tonight({ nights }: Diary): number {
  const next = nights.findIndex((marks) => !marks);
  return next < 0 ? EVERY : next;
}
/** The nights after Christmas Eve are for anybody who's got through it. */
export const goesOn = (diary: Diary): boolean => !!diary.nights[EVERY - 1];
/** For the home page. */
export function doorstepNote(text: string | null): string | null {
  const { nights, most } = readDiary(text);
  const done = nights.filter(Boolean).length;
  if (most > 0) return `${most} ${most === 1 ? 'singer' : 'singers'} fed in one night`;
  if (done === EVERY) return `${nights.reduce((sum, marks) => sum + starsIn(marks), 0)} of ${EVERY * 3} stars`;
  return done ? `${done} of ${EVERY} nights seen off` : null;
}
