import { date, daysOf, isLeap, starts } from './calendar';
import { type Job, JOBS } from './endings';
import { type Cause, HEADLINES } from './headlines';
import { LAST, type Moment, MOMENTS, type Trait, TRAITS } from './moments';

/** A month, in seconds, if nobody interrupts it. */
export const MONTH = 42;
const PACE = 365 / 12 / MONTH;
/** How long it’ll put up with something before the days start to go. */
export const PATIENCE = 8;
export const FLIGHT = 16;
const FEVER = 16;
export const SKIPS_TO_LEAP = 10;

export type Food = 'good' | 'proper' | 'gossip';
export type Talk = 'there' | 'told' | 'story';
export type Game = 'skip' | 'rates' | 'pans';
export type Need = 'ill' | 'tum' | 'pep' | 'fun' | 'naughty' | 'mondays';
export type Happening = 'monday' | 'ill' | 'naughty' | 'calmed' | 'woke' | 'flew' | 'moment' | 'job' | 'month' | 'calls' | 'over';

export interface Item {
  readonly day: number;
  readonly text: string;
}
export interface Life {
  readonly year: number;
  seed: number;
  day: number;
  tum: number;
  pep: number;
  fun: number;
  traits: Record<Trait, number>;
  asleep: boolean;
  /** Seconds it’s been ill for, or 0. */
  ill: number;
  mondays: number;
  toMonday: number;
  toNaughty: number;
  /** Seconds of naughtiness left. */
  naughty: number;
  /** Seconds something’s been at nothing. */
  empty: number;
  sweets: number;
  job: Job | null;
  leapt: boolean;
  /** The month of the next moment, and whether it’s being asked now. */
  next: number;
  asking: boolean;
  flights: number;
  ills: number;
  most: number;
  meals: number;
  games: number;
  swept: number;
  /** How content it’s been, added up a second at a time. */
  content: number;
  seconds: number;
  news: Item[];
  over: boolean;
}

export function born(year: number, seed: number): Life {
  return {
    year, seed: seed >>> 0, day: 0, tum: 55, pep: 90, fun: 60, traits: { merry: 0, wise: 0, wild: 0, kind: 0, proper: 0 }, asleep: false, ill: 0, mondays: 0,
    toMonday: 20, toNaughty: 55, naughty: 0, empty: 0, sweets: 0, job: null, leapt: false, next: 0, asking: false, flights: 0, ills: 0, most: 0, meals: 0,
    games: 0, swept: 0, content: 0, seconds: 0, news: [{ day: 0, text: 'It’s here! Small, loud, seven pounds' }], over: false,
  };
}
function chance(life: Life): number {
  life.seed = (life.seed + 0x6d2b79f5) >>> 0;
  let t = life.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** The same for a year every time, so that a saved one asks the same things. */
const settled = (life: Life, month: number, of: number): number => (Math.imul(life.year * 31 + month * 7 + 5, 2654435761) >>> 9) % of;

export const leap = (life: Life): boolean => life.leapt || isLeap(life.year);
export const lastDay = (life: Life): number => daysOf(leap(life)) - 1;
export const month = (life: Life): number => date(life.day, leap(life)).month;
export const momentOf = (life: Life, at = life.next): Moment => (at >= 11 ? LAST : MOMENTS[at]![settled(life, at, 2)]!);
const momentDay = (life: Life, at: number): number => starts(at, leap(life)) + (at >= 11 ? 28 : 8 + settled(life, at + 20, 10));

export function report(life: Life, text: string): void {
  life.news.push({ day: Math.floor(life.day), text });
}
export function happened(life: Life, cause: Cause): void {
  const told = new Set(life.news.map((item) => item.text));
  const all: readonly string[] = HEADLINES[cause];
  const fresh = all.filter((text) => !told.has(text));
  const from = fresh.length ? fresh : HEADLINES.ordinary.filter((text) => !told.has(text));
  if (from.length) report(life, from[Math.floor(chance(life) * from.length)]!);
}
const lean = (life: Life, trait: Trait, by: number): void => {
  life.traits[trait] += by;
};
const full = (amount: number): number => Math.max(0, Math.min(100, amount));

/** What it wants, the most urgent first. */
export function needs(life: Life): Need[] {
  if (life.over) return [];
  const wants: Need[] = [];
  if (life.ill > 0) wants.push('ill');
  const low = life.asleep ? 8 : 28;
  if (life.tum < low) wants.push('tum');
  if (life.pep < 28 && !life.asleep) wants.push('pep');
  if (life.fun < low) wants.push('fun');
  if (life.naughty > 0) wants.push('naughty');
  if (life.mondays >= 3) wants.push('mondays');
  return wants;
}

/** A little time goes by. Stops for good when the year does. */
export function step(life: Life, seconds: number): Happening[] {
  const heard: Happening[] = [];
  if (life.over || life.asking) return heard;
  const before = needs(life).length;
  const was = month(life);
  life.day = Math.min(lastDay(life), life.day + seconds * PACE);
  const sleepy = life.asleep ? 0.45 : 1;
  life.tum = full(life.tum - (100 / 60) * seconds * sleepy);
  life.fun = full(life.fun - (100 / 66) * seconds * sleepy * (life.mondays >= 3 ? 1.35 : 1));
  life.pep = full(life.pep + (life.asleep ? 100 / 9 : -100 / 92) * seconds);
  life.seconds += seconds;
  life.content += Math.min(life.tum, life.pep, life.fun) * seconds;
  if (life.asleep && life.pep >= 100) {
    life.asleep = false;
    heard.push('woke');
  }
  if (!life.asleep) {
    life.toMonday -= seconds;
    if (life.toMonday <= 0) {
      life.toMonday = 19 + chance(life) * 9;
      life.mondays = Math.min(6, life.mondays + 1);
      life.most = Math.max(life.most, life.mondays);
      happened(life, life.mondays === 3 ? 'mondays' : 'monday');
      heard.push('monday');
    }
    if (life.naughty > 0) {
      life.naughty -= seconds;
      if (life.naughty <= 0) {
        life.naughty = 0;
        lean(life, 'wild', 1);
        happened(life, 'naughty');
        heard.push('calmed');
      }
    } else if (!needs(life).length) {
      life.toNaughty -= seconds;
      if (life.toNaughty <= 0) {
        life.toNaughty = 45 + chance(life) * 25;
        life.naughty = 11;
        heard.push('naughty');
      }
    }
  }
  if (life.ill > 0) life.ill += seconds;
  else if (life.mondays >= 3 && chance(life) < 0.035 * seconds) {
    sicken(life);
    heard.push('ill');
  }
  if (Math.min(life.tum, life.pep, life.fun) <= 0) {
    if (life.empty === 0) happened(life, 'cry');
    life.empty += seconds;
  } else life.empty = 0;
  if ((life.empty > PATIENCE || life.ill > FEVER) && life.day < lastDay(life) - 3) {
    fly(life);
    heard.push('flew');
  }
  if (!life.job && month(life) >= 7) {
    life.job = calling(life);
    report(life, JOBS[life.job]);
    heard.push('job');
  }
  if (month(life) !== was) heard.push('month');
  // A flight goes past some of them, and they’re gone for good. The last one always waits.
  while (life.next < 11 && momentDay(life, life.next) < life.day - 1.5) life.next++;
  if (life.next <= 11 && life.day >= momentDay(life, life.next)) {
    life.asking = true;
    life.asleep = false;
    life.naughty = 0;
    heard.push('moment');
  }
  if (needs(life).length > before) heard.push('calls');
  return heard;
}
function sicken(life: Life): void {
  life.ill = 0.01;
  life.ills++;
  life.asleep = false;
  life.naughty = 0;
  happened(life, 'ill');
}
/** Take your eye off it, and look. */
function fly(life: Life): void {
  life.day = Math.min(momentDay(life, 11) - 1, Math.max(life.day, life.day + FLIGHT));
  life.flights++;
  life.tum = Math.max(life.tum, 50);
  life.pep = Math.max(life.pep, 50);
  life.fun = Math.max(life.fun, 50);
  life.ill = life.empty = life.naughty = 0;
  life.asleep = false;
  happened(life, 'flew');
}
function calling(life: Life): Job {
  const [first, second] = [...TRAITS].sort((a, b) => life.traits[b] - life.traits[a]) as [Trait, Trait];
  return life.traits[first] - life.traits[second] < 2 ? 'ordinary' : first;
}

/** Why it won’t, or null if it will. */
export function refuses(life: Life, what: 'feed' | 'play' | 'talk' | 'sweep' | 'dose' | 'lights'): string | null {
  if (life.over || life.asking) return 'It’s busy.';
  if (life.asleep && what !== 'lights' && what !== 'sweep') return 'It’s asleep. Shh.';
  if (what === 'sweep') return life.mondays ? null : 'No Mondays anywhere. Lovely.';
  if (what === 'dose') return life.ill ? null : 'It isn’t poorly.';
  if (life.ill && (what === 'feed' || what === 'play')) return 'It’s poorly. It needs a dose of something.';
  if (life.naughty && (what === 'feed' || what === 'play')) return 'It doesn’t want that. It’s only trying it on.';
  if (what === 'feed' && life.tum > 88) return 'It’s full up.';
  if (what === 'play' && life.pep < 8) return 'It’s too tired to play.';
  if (what === 'lights' && life.ill) return 'It’s too poorly to sleep.';
  return null;
}
export function feed(life: Life, food: Food): void {
  life.meals++;
  life.tum = full(life.tum + { good: 32, proper: 52, gossip: 40 }[food]);
  life.fun = full(life.fun + { good: 14, proper: 0, gossip: 7 }[food]);
  lean(life, ({ good: 'merry', proper: 'wise', gossip: 'wild' } as const)[food], 0.8);
  life.sweets = food === 'good' ? life.sweets + 1 : 0;
  if (life.sweets >= 4) {
    life.sweets = 0;
    sicken(life);
    life.news.pop();
    happened(life, 'sugar');
  } else happened(life, food);
}
/** How a game went, from 0 to 1. */
export function played(life: Life, game: Game, went: number, skips = 0): void {
  life.games++;
  life.fun = full(life.fun + 28 + 40 * went);
  life.pep = full(life.pep - 7);
  lean(life, ({ skip: 'merry', rates: 'wise', pans: 'wild' } as const)[game], 0.6 + went);
  if (game === 'skip' && skips >= SKIPS_TO_LEAP && month(life) === 1 && !leap(life)) {
    life.leapt = true;
    report(life, 'Extra day found at end of February. Finders keepers');
  } else if (game === 'skip' && skips >= SKIPS_TO_LEAP && month(life) === 1 && !life.leapt) {
    life.leapt = true;
    report(life, 'Twenty-ninth of February jumps over twenty-eighth');
  } else happened(life, went >= 0.4 ? game : 'flop');
}
export function talk(life: Life, how: Talk): void {
  const acting = life.naughty > 0;
  life.naughty = 0;
  if (how === 'there') {
    lean(life, 'kind', 1);
    life.fun = full(life.fun + 12);
    if (acting) life.toNaughty *= 0.6;
    happened(life, 'there');
  } else if (how === 'story') {
    lean(life, 'wise', 0.9);
    lean(life, 'kind', 0.5);
    life.fun = full(life.fun + 10);
    life.pep = full(life.pep - 5);
    happened(life, 'story');
  } else if (acting) {
    lean(life, 'proper', 2.6);
    life.toNaughty += 12;
    happened(life, 'told');
  } else {
    lean(life, 'proper', 1);
    life.fun = full(life.fun - 14);
    happened(life, 'unfair');
  }
}
export function sweep(life: Life): void {
  life.swept += life.mondays;
  if (life.mondays >= 2) happened(life, 'swept');
  life.mondays = 0;
  lean(life, 'proper', 0.4);
}
export function dose(life: Life): void {
  life.ill = 0;
  life.fun = full(life.fun - 6);
  lean(life, 'kind', 0.4);
  happened(life, 'dosed');
}
export function lights(life: Life): void {
  if (life.asleep) life.asleep = false;
  else if (life.pep > 70) {
    life.fun = full(life.fun - 8);
    happened(life, 'awake');
  } else {
    life.asleep = true;
    life.naughty = 0;
    lean(life, 'proper', 0.3);
    happened(life, 'asleep');
  }
}
export function choose(life: Life, which: 0 | 1 | 2): void {
  if (!life.asking) return;
  const { trait, news } = momentOf(life).options[which];
  lean(life, trait, 2);
  report(life, news);
  life.asking = false;
  if (life.next >= 11) {
    life.over = true;
    life.day = lastDay(life);
  }
  life.next++;
}

export const contentment = (life: Life): number => (life.seconds ? life.content / life.seconds : 0);
export function verdict(life: Life): string {
  if (life.flights >= 5) return 'flew';
  if (life.most >= 6) return 'mondays';
  if (life.leapt) return 'leap';
  if (!life.flights && !life.ills && contentment(life) >= 60) return 'vintage';
  return `${life.job ?? calling(life)}-${life.flights <= 1 && contentment(life) >= 33 ? 'good' : 'poor'}`;
}
/** A handful for the front page, spread over the year, with the best ones first in line. */
export function highlights(life: Life, many = 5): Item[] {
  const dull = new Set<string>([...HEADLINES.monday, ...HEADLINES.ordinary, ...Object.values(JOBS)]);
  const good = life.news.slice(1).filter((item) => !dull.has(item.text));
  return Array.from({ length: Math.min(many, good.length) }, (_, i) => good[Math.floor(((i + 0.5) * good.length) / Math.min(many, good.length))]!);
}
