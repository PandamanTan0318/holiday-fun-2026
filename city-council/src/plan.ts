import { building, BUILDINGS, EYESORE, SORTS, type Building, type Sort } from './buildings';

/** A plot is empty, or built on, or was never yours to build on. */
export type Plot = string | null;
export const WIDE = 8;
export const DEEP = 8;
/** Which plan each plot comes free in. S is the shed. */
const OPENS = ['55444455', '54333345', '43211234', '32111123', '3211S112', '32111123', '43222234', '54433445'].join('');
export const SHED = OPENS.indexOf('S');
export const PLANS = 5;
/** Applications in each plan, and what they have to come to by the end of it. */
export const APPLICATIONS = [6, 7, 8, 9, 10] as const;
export const HAND = 3;

export type Move = { readonly do: 'build'; readonly card: number; readonly at: number } | { readonly do: 'refuse'; readonly card: number } | { readonly do: 'shed'; readonly keep: boolean };
export interface City {
  readonly plots: readonly Plot[];
  /** 0 to 4, and 5 once it’s all built. */
  readonly plan: number;
  readonly hand: readonly string[];
  /** Still to come, this plan. */
  readonly pile: readonly string[];
  readonly refused: boolean;
  /** Approval so far. */
  readonly score: number;
  /** What each thing was worth when it went up. */
  readonly worth: Readonly<Record<number, number>>;
  /** Waiting to hear what’s to be done about the shed. */
  readonly asking: boolean;
  /** Didn’t get there. */
  readonly lost: boolean;
}
/** Things that were there first. A tree’s green; a rock’s a rock. */
export const TREE = 'tree';
export const ROCK = 'rock';
export const COWSHED = 'shed';
export const NATURAL: readonly string[] = [TREE, ROCK];

export function dice(seed: number): () => number {
  let at = seed >>> 0;
  return () => {
    at = (at + 0x6d2b79f5) >>> 0;
    let mix = Math.imul(at ^ (at >>> 15), 1 | at);
    mix = (mix + Math.imul(mix ^ (mix >>> 7), 61 | mix)) ^ mix;
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
}
export const opensIn = (at: number): number => (at === SHED ? 0 : Number(OPENS[at]) - 1);
export function near(at: number, far = 1): number[] {
  const x = at % WIDE;
  const y = Math.floor(at / WIDE);
  const all: number[] = [];
  for (let to = 0; to < WIDE * DEEP; to += 1) {
    const away = Math.max(Math.abs((to % WIDE) - x), Math.abs(Math.floor(to / WIDE) - y));
    if (away && away <= far) all.push(to);
  }
  return all;
}

/** Everything that’ll be applied for, plan by plan. No two alike in a row, and a bit of every sort in each. */
function applications(seed: number, plan: number): string[] {
  const roll = dice(seed * 31 + plan * 7919 + 1);
  const from = BUILDINGS.filter((each) => each.from <= plan + 1);
  const pick = (all: readonly Building[]): Building => all[Math.floor(roll() * all.length)]!;
  const picked: Building[] = SORTS.map((sort) => pick(from.filter((each) => each.sort === sort)));
  while (picked.length < APPLICATIONS[plan]!) {
    const next = pick(from);
    if (picked.filter((each) => each === next).length < 2 && picked.filter(({ sort }) => sort === next.sort).length < 3) picked.push(next);
  }
  for (let i = picked.length - 1; i > 0; i -= 1) {
    const j = Math.floor(roll() * (i + 1));
    [picked[i], picked[j]] = [picked[j]!, picked[i]!];
  }
  return picked.map(({ id }) => id);
}
export function begin(seed: number): City {
  const roll = dice(seed);
  const plots: Plot[] = Array.from({ length: WIDE * DEEP }, () => null);
  plots[SHED] = COWSHED;
  const wild = plots.map((_, at) => at).filter((at) => at !== SHED && opensIn(at) > 0);
  for (const what of [TREE, TREE, TREE, TREE, TREE, ROCK, ROCK, ROCK]) {
    const [at] = wild.splice(Math.floor(roll() * wild.length), 1);
    plots[at!] = what;
  }
  const pile = applications(seed, 0);
  return { plots, plan: 0, hand: pile.slice(0, HAND), pile: pile.slice(HAND), refused: false, score: 0, worth: {}, asking: false, lost: false };
}

export const sortOf = (plot: Plot): Sort | null => (plot === TREE ? 'green' : plot === null || plot === ROCK || plot === COWSHED ? null : building(plot).sort);
export const free = (city: City, at: number): boolean => city.plots[at] === null && opensIn(at) <= city.plan;
export interface Say {
  readonly at: number;
  readonly worth: number;
}
/** What everything round a plot is worth to something that’s thinking of moving in. */
export function says(city: Pick<City, 'plots'>, id: string, at: number): Say[] {
  const { likes, knack, sort } = building(id);
  const round = near(at);
  const all: Say[] = [];
  const seen = new Set<Sort>();
  for (const to of round) {
    const plot = city.plots[to]!;
    if (plot === COWSHED && sort !== 'green') all.push({ at: to, worth: EYESORE });
    const theirs = sortOf(plot);
    if (!theirs) continue;
    if (knack === 'any') all.push({ at: to, worth: 1 });
    else if (knack === 'mix') {
      if (!seen.has(theirs)) all.push({ at: to, worth: 2 });
      seen.add(theirs);
    } else if (likes[theirs]) all.push({ at: to, worth: likes[theirs] });
  }
  if (knack === 'count') for (const to of near(at, 2)) if (sortOf(city.plots[to]!) === 'homes') all.push({ at: to, worth: 2 });
  return all;
}
/** Everything’s worth one for being built at all. */
export const worthAt = (city: Pick<City, 'plots'>, id: string, at: number): number => says(city, id, at).reduce((sum, { worth }) => sum + worth, 1);

/** What the approval has to come to by the end of each plan. */
export const TARGETS = [10, 42, 90, 146, 205] as const;
/** What getting rid of the shed’s worth, each time you’re asked. */
export const BRIBES = [8, 11, 14, 17] as const;

function next(city: City, seed: number): City {
  const plan = city.plan + 1;
  if (plan >= PLANS) return { ...city, plan, hand: [], pile: [], asking: false };
  const pile = applications(seed, plan);
  return { ...city, plan, hand: pile.slice(0, HAND), pile: pile.slice(HAND), refused: false, asking: false };
}
export function can(city: City, move: Move): boolean {
  if (city.lost || city.plan >= PLANS) return false;
  if (move.do === 'shed') return city.asking;
  if (city.asking || city.hand[move.card] === undefined) return false;
  return move.do === 'refuse' ? !city.refused : free(city, move.at);
}
/** It must be allowed. */
export function make(city: City, move: Move, seed: number): City {
  if (move.do === 'shed') {
    const kept = move.keep ? city : { ...city, plots: city.plots.map((plot, at) => (at === SHED ? null : plot)), score: city.score + BRIBES[city.plan]! };
    return next(kept, seed);
  }
  const id = city.hand[move.card]!;
  const [drawn, ...pile] = city.pile;
  const hand = city.hand.flatMap((each, i) => (i === move.card ? (drawn ? [drawn] : []) : [each]));
  let made: City = { ...city, hand, pile };
  if (move.do === 'refuse') made = { ...made, refused: true };
  else {
    const worth = worthAt(city, id, move.at);
    made = { ...made, plots: city.plots.map((plot, at) => (at === move.at ? id : plot)), score: city.score + worth, worth: { ...city.worth, [move.at]: worth } };
  }
  if (made.hand.length) return made;
  if (made.score < TARGETS[made.plan]!) return { ...made, lost: true };
  // The last plan’s the last chance, so nobody asks after that.
  return made.plots[SHED] === COWSHED && made.plan < PLANS - 1 ? { ...made, asking: true } : next(made, seed);
}
/** Where they end up: the shed if it’s there, or whatever was least wanted. */
export function lowliest(city: City): number {
  if (city.plots[SHED] === COWSHED) return SHED;
  const all = Object.entries(city.worth).filter(([at]) => city.plots[Number(at)] !== 'inn');
  return Number(all.reduce((low, each) => (each[1] < low[1] ? each : low))[0]);
}
