import { play, allowed, start, type Gift, type Match, type News, type Side, type Step } from './rules';
import { build, PLANS } from './wall';
import { HEARINGS, HOLLYS, IVYS, offered, verse, VERDICTS, type Verdict } from './words';

export const RECORD_AS = 'holly-v-ivy:record';
export const SOUND_AS = 'holly-v-ivy:sound';
export type Level = 'gentle' | 'fair' | 'fierce';
export const LEVELS: readonly Level[] = ['gentle', 'fair', 'fierce'];
/** A wall being grown over. Playing the same steps again always comes to the same thing. */
export interface Sitting {
  readonly wall: string;
  readonly mistletoe: boolean;
  /** Which hearing it is, or -1 in open court. */
  readonly hearing: number;
  /** Which plant you are, or both of you. */
  readonly you: Side | 'both';
  readonly level: Level;
  readonly gifts: Match['gifts'];
  readonly seed: number;
  readonly steps: readonly Step[];
}
export interface Record_ {
  /** Hearings won, in order. */
  readonly won: number;
  readonly verses: readonly string[];
  readonly verdict: Verdict | null;
  readonly level: Level;
  /** Walls won in open court. */
  readonly appeals: number;
  /** The hearing that’s been left half way, and the same for open court. */
  readonly sitting: Sitting | null;
  readonly open: Sitting | null;
}
export const BLANK: Record_ = { won: 0, verses: [], verdict: null, level: 'fair', appeals: 0, sitting: null, open: null };

export function dice(seed: number): () => number {
  let at = seed >>> 0;
  return () => {
    at = (at + 0x6d2b79f5) >>> 0;
    let mix = Math.imul(at ^ (at >>> 15), 1 | at);
    mix = (mix + Math.imul(mix ^ (mix >>> 7), 61 | mix)) ^ mix;
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
}
/** Plays a sitting through, up to anything that isn’t allowed. */
export function replay(sitting: Sitting): { match: Match; steps: Step[]; news: News[]; roll: () => number } {
  const plan = PLANS.find(({ id }) => id === sitting.wall) ?? PLANS[0]!;
  const roll = dice(sitting.seed);
  let match = start(build(sitting.mistletoe ? { ...plan, quirk: 'mistletoe' } : plan), sitting.gifts);
  const steps: Step[] = [];
  let news: News[] = [];
  for (const step of sitting.steps) {
    if (!allowed(match, step)) break;
    ({ match, news } = play(match, step, roll));
    steps.push(step);
  }
  return { match, steps, news, roll };
}
/** What everybody’s got for a hearing: the holly’s verses so far, and the ivy’s. */
export const giftsFor = (hearing: number, verses: readonly string[]): Match['gifts'] => ({
  ivy: verses.slice(0, hearing).map((id) => verse(id).gift),
  holly: HOLLYS.slice(0, hearing).map(({ gift }) => gift),
});

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const whole = (thing: unknown, most: number): number => (Number.isInteger(thing) ? Math.max(0, Math.min(most, thing as number)) : 0);
const GIFTS: readonly Gift[] = ['far', 'turn', 'keep', 'shut', 'line', 'more'];
const giftList = (thing: unknown): Gift[] => (Array.isArray(thing) ? GIFTS.filter((gift) => thing.includes(gift)) : []);

function readSitting(saved: unknown): Sitting | null {
  if (!object(saved) || !PLANS.some(({ id }) => id === saved.wall) || !Array.isArray(saved.steps) || !object(saved.gifts)) return null;
  const { you, level, hearing, seed } = saved;
  if (you !== 'ivy' && you !== 'holly' && you !== 'both') return null;
  const steps = saved.steps.slice(0, 500).filter((step): step is Step => object(step) && Number.isInteger(step.at) && (step.gift === undefined || GIFTS.includes(step.gift as Gift)) && (step.way === undefined || (Number.isInteger(step.way) && (step.way as number) >= 0 && (step.way as number) < 6)) && (step.rest === undefined || typeof step.rest === 'boolean'));
  const sitting: Sitting = {
    wall: saved.wall as string,
    mistletoe: saved.mistletoe === true,
    hearing: Number.isInteger(hearing) && (hearing as number) >= 0 && (hearing as number) < HEARINGS.length ? (hearing as number) : -1,
    you,
    level: LEVELS.find((each) => each === level) ?? 'fair',
    gifts: { ivy: giftList(saved.gifts.ivy), holly: giftList(saved.gifts.holly) },
    seed: whole(seed, 0xffffffff),
    steps,
  };
  const { match, steps: made } = replay(sitting);
  return match.over ? null : { ...sitting, steps: made };
}
export function readRecord(text: string | null): Record_ {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const won = whole(saved.won, HEARINGS.length);
  const [sitting, open] = [readSitting(saved.sitting), readSitting(saved.open)];
  // A verse for each of the first four won, and only ones that were on offer.
  const verses: string[] = [];
  for (const id of Array.isArray(saved.verses) ? (saved.verses as unknown[]) : []) {
    if (verses.length < won && offered(verses).some((each) => each.id === id)) verses.push(id as string);
  }
  return {
    won,
    verses,
    verdict: won === HEARINGS.length && typeof saved.verdict === 'string' && Object.hasOwn(VERDICTS, saved.verdict) ? (saved.verdict as Verdict) : null,
    level: LEVELS.find((each) => each === saved.level) ?? 'fair',
    appeals: whole(saved.appeals, 9999),
    sitting: sitting && sitting.hearing === won ? sitting : null,
    open: open && open.hearing < 0 ? open : null,
  };
}
export const ALL_IVY: readonly Gift[] = IVYS.map(({ gift }) => gift);
/** Whether there’s a verse waiting to be written. */
export const owed = ({ won, verses }: Record_): boolean => verses.length < Math.min(won, 4);
