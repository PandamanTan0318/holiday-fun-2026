import { COMPLAINTS, type Complaint, type Effect } from './complaints';
import { HELPERS, KNACKS, PERKS, TEACH_AT, type Trick } from './helpers';
import { covered, LANDMARKS } from './landmarks';

/** One game: this winter, and what’s been kept from the ones before. Nothing in here knows about the screen. */
export interface Winter {
  /** To spend. */
  flakes: number;
  /** Everything that’s fallen since the last thaw. It’s what makes it deep. */
  total: number;
  owned: number[];
  tricks: string[];
  /** Ever picked up. Each one makes more snow, spent or not. */
  carrots: number;
  perks: string[];
  /** The most landmarks ever covered in one winter. */
  highest: number;
  /** Complaints answered, by which of the two answers. */
  answers: Record<string, 0 | 1>;
  /** Which winter it is, from 1. */
  number: number;
  /** Seconds played, not counting time away. */
  time: number;
  taps: number;
  pairs: number;
  /** From 0 to 1. At 1 there’s enough wind for a gust. */
  wind: number;
  /** Seconds of gust left. */
  gust: number;
  /** Seconds left of what a matching pair set off. */
  flurry: number;
  /** How it stood when the glass was first reached, once it has been. */
  ended: { readonly time: number; readonly number: number; readonly taps: number } | null;
  /** The quickest it’s ever been done, in seconds. Kept when starting all over. */
  best: number | null;
  /** Whether the standing order is on. */
  order: boolean;
}

export const GROWTH = 1.15;
/** How many of a helper double it again, for every fifty from here. */
const CROWD = 100;
export const GUST = { every: 75, long: 12, times: 4 } as const;
export const FLURRY = { long: 20, times: 5 } as const;
/** How long it goes on snowing when nobody’s looking, in seconds, and how hard. */
const AWAY = { long: 8 * 3600, share: 0.5, night: 24 * 3600 } as const;

export const fresh = (): Winter => ({
  flakes: 0, total: 0, owned: HELPERS.map(() => 0), tricks: [], carrots: 0, perks: [], highest: 0, answers: {}, number: 1, time: 0,
  taps: 0, pairs: 0, wind: 0, gust: 0, flurry: 0, ended: null, best: null, order: true,
});

const effects = (winter: Winter): Effect[] => COMPLAINTS.flatMap((complaint) => {
  const answer = winter.answers[complaint.id];
  return answer === undefined ? [] : [complaint.answers[answer].effect];
});
const times = (winter: Winter, pick: (effect: Effect) => number | undefined): number =>
  effects(winter).reduce((all, effect) => all * (pick(effect) ?? 1), 1);

export const has = (winter: Winter, perk: string): boolean => winter.perks.includes(perk);

/** What a carrot adds, as a share of everything. */
export const carrotWorth = (winter: Winter): number => (has(winter, 'compost') ? 0.3 : 0.2);
/** What each landmark ever covered adds. */
export const LANDMARK_WORTH = 0.1;

/** What’s true of every helper alike, leaving out gusts and flurries. */
export function everything(winter: Winter): number {
  return (1 + winter.carrots * carrotWorth(winter)) * (1 + winter.highest * LANDMARK_WORTH) * times(winter, (effect) => ('all' in effect ? effect.all : undefined));
}

/** Flakes a second from one helper of a kind. */
export function rateOf(winter: Winter, kind: number): number {
  const helper = HELPERS[kind]!;
  const count = winter.owned[kind]!;
  const taught = TEACH_AT.filter((_, step) => winter.tricks.includes(`${helper.id}${step}`)).length;
  const crowds = count < CROWD ? 0 : Math.floor((count - CROWD) / 50) + 1;
  const thanked = times(winter, (effect) => ('helper' in effect && effect.helper === kind ? 2 : undefined));
  return helper.rate * 3 ** taught * 2 ** crowds * thanked * everything(winter);
}
/** Flakes a second from everybody, on an ordinary sort of day. */
export const steady = (winter: Winter): number => winter.owned.reduce((sum, count, kind) => sum + (count ? count * rateOf(winter, kind) : 0), 0);
const weather = (winter: Winter): number => (winter.gust > 0 ? GUST.times : 1) * (winter.flurry > 0 ? FLURRY.times : 1);
/** Flakes a second right now. */
export const perSecond = (winter: Winter): number => steady(winter) * weather(winter);

/** What letters have done for your own snowflakes. */
export const handiness = (winter: Winter): number => times(winter, (effect) => ('tap' in effect ? effect.tap : undefined));
export function perTap(winter: Winter): number {
  const more = handiness(winter);
  let one = more * everything(winter);
  let share = 0;
  for (const knack of KNACKS) {
    if (!winter.tricks.includes(knack.id)) continue;
    if (knack.double) one *= 2;
    share += knack.share ?? 0;
  }
  return (one + steady(winter) * share * more) * weather(winter);
}

export function costOf(winter: Winter, kind: number, many = 1): number {
  const cheap = (has(winter, 'hat') ? 0.9 : 1) * times(winter, (effect) => ('cheap' in effect ? effect.cheap : undefined));
  const first = HELPERS[kind]!.cost * cheap * GROWTH ** winter.owned[kind]!;
  return Math.ceil((first * (GROWTH ** many - 1)) / (GROWTH - 1));
}
/** How many of them all your flakes would buy. */
export function affordable(winter: Winter, kind: number): number {
  let many = Math.max(0, Math.floor(Math.log1p((winter.flakes * (GROWTH - 1)) / costOf(winter, kind)) / Math.log(GROWTH)) + 1);
  while (many > 0 && costOf(winter, kind, many) > winter.flakes) many--;
  return many;
}
export function hire(winter: Winter, kind: number, many = 1): boolean {
  const cost = costOf(winter, kind, many);
  if (many < 1 || cost > winter.flakes) return false;
  winter.flakes -= cost;
  winter.owned[kind]! += many;
  return true;
}
/** Whether they’ve been heard of yet. The next one along can always be seen. */
export function known(winter: Winter, kind: number): boolean {
  return kind === 0 || winter.owned[kind]! > 0 || winter.owned[kind - 1]! > 0;
}

/** Tricks somebody could learn now, cheapest first. */
export function lessons(winter: Winter): Trick[] {
  const open: Trick[] = KNACKS.filter((knack) => !winter.tricks.includes(knack.id) && winter.total >= knack.cost / 3);
  HELPERS.forEach((helper, kind) => {
    TEACH_AT.forEach((count, step) => {
      const id = `${helper.id}${step}`;
      if (winter.owned[kind]! < count || winter.tricks.includes(id)) return;
      const [name, about] = helper.tricks[step]!;
      open.push({ id, name, about, cost: trickCost(kind, step) });
    });
  });
  return open.sort((a, b) => a.cost - b.cost);
}
const trickCost = (kind: number, step: number): number => {
  const cost = HELPERS[kind]!.cost * GROWTH ** TEACH_AT[step]! * 5;
  const round = 10 ** Math.floor(Math.log10(cost) - 1);
  return Math.round(cost / round) * round;
};
export function learn(winter: Winter, id: string): boolean {
  const trick = lessons(winter).find((lesson) => lesson.id === id);
  if (!trick || trick.cost > winter.flakes) return false;
  winter.flakes -= trick.cost;
  winter.tricks.push(id);
  return true;
}

/** Complaints that have come in and not been answered, oldest first. */
export function waiting(winter: Winter): Complaint[] {
  const under = new Set(LANDMARKS.slice(0, winter.highest).map((landmark) => landmark.id));
  return COMPLAINTS.filter((complaint) => under.has(complaint.after) && winter.answers[complaint.id] === undefined);
}
export function answer(winter: Winter, id: string, which: 0 | 1): boolean {
  if (!waiting(winter).some((complaint) => complaint.id === id)) return false;
  winter.answers[id] = which;
  return true;
}

function fall(winter: Winter, flakes: number): void {
  winter.flakes += flakes;
  winter.total += flakes;
  winter.highest = Math.max(winter.highest, covered(winter.total));
}
export function tap(winter: Winter): number {
  const flakes = perTap(winter);
  winter.taps++;
  fall(winter, flakes);
  return flakes;
}
export const windy = (winter: Winter): boolean => winter.highest >= 4;
export const gustLong = (winter: Winter): number =>
  GUST.long * (has(winter, 'scarf') ? 2 : 1) * times(winter, (effect) => ('gust' in effect ? effect.gust : undefined));
export function blow(winter: Winter): boolean {
  if (!windy(winter) || winter.wind < 1 || winter.gust > 0) return false;
  winter.wind = 0;
  winter.gust = gustLong(winter);
  return true;
}

/** Seconds until another lot of matching snowflakes. `luck` is from 0 to 1. */
export const pairWait = (winter: Winter, luck: number): number =>
  (55 + luck * 45) / ((has(winter, 'glasses') ? 2 : 1) * times(winter, (effect) => ('pairs' in effect ? effect.pairs : undefined)));
/** Two the same. Either a heap of snow or a flurry, and it says which. */
export function match(winter: Winter, luck: number): { flakes: number } | 'flurry' {
  winter.pairs++;
  if (luck < 0.5 && steady(winter) > 0) {
    winter.flurry = FLURRY.long;
    return 'flurry';
  }
  const flakes = Math.max(perTap(winter) * 25, steady(winter) * 75);
  fall(winter, flakes);
  return { flakes };
}

/** Lets time go by. */
export function pass(winter: Winter, seconds: number): void {
  let left = seconds;
  while (left > 1e-9) {
    // Up to the next time that something runs out.
    const step = Math.min(left, winter.gust > 0 ? winter.gust : left, winter.flurry > 0 ? winter.flurry : left);
    fall(winter, perSecond(winter) * step);
    if (winter.gust > 0) winter.gust = Math.max(0, winter.gust - step);
    else if (windy(winter)) winter.wind = Math.min(1, winter.wind + step / GUST.every);
    winter.flurry = Math.max(0, winter.flurry - step);
    winter.time += step;
    left -= step;
  }
  if (has(winter, 'list') && winter.order) standingOrder(winter);
}
/** Hires whoever costs less than a twentieth of what there is to spend. */
function standingOrder(winter: Winter): void {
  for (let kind = 0; kind < HELPERS.length; kind++) {
    for (let i = 0; i < 25 && known(winter, kind) && costOf(winter, kind) * 20 <= winter.flakes; i++) hire(winter, kind);
  }
}
/** What fell while the page was shut. */
export function away(winter: Winter, seconds: number): number {
  const night = has(winter, 'nights');
  const flakes = steady(winter) * Math.max(0, Math.min(seconds, night ? AWAY.night : AWAY.long)) * (night ? 1 : AWAY.share);
  fall(winter, flakes);
  return flakes;
}

/** Carrots left behind by a winter’s worth of snowmen. */
export function harvest(total: number): number {
  const power = Math.log10(Math.max(1, total)) - 7.5;
  return power <= 0 ? 0 : Math.floor(3 * power ** 1.4 + 2);
}
/** How many more carrots a thaw would leave now. */
export const gain = (winter: Winter): number => Math.max(0, harvest(winter.total) - winter.carrots);
export const spare = (winter: Winter): number => winter.carrots - PERKS.reduce((sum, perk) => sum + (has(winter, perk.id) ? perk.cost : 0), 0);
export function plant(winter: Winter, id: string): boolean {
  const perk = PERKS.find((one) => one.id === id);
  if (!perk || has(winter, id) || spare(winter) < perk.cost) return false;
  winter.perks.push(id);
  if (id === 'drawer') drawer(winter);
  return true;
}
function drawer(winter: Winter): void {
  winter.owned[0] = Math.max(winter.owned[0]!, 25);
  winter.owned[1] = Math.max(winter.owned[1]!, 15);
}
/** It all melts, and everybody goes home. Carrots, answers and landmarks stay. */
export function thaw(winter: Winter): boolean {
  const more = gain(winter);
  if (more < 1) return false;
  winter.carrots += more;
  winter.number++;
  winter.flakes = winter.total = winter.wind = winter.gust = winter.flurry = 0;
  winter.owned = HELPERS.map(() => 0);
  const kept = has(winter, 'notes') ? HELPERS.slice(0, 5).flatMap((helper) => TEACH_AT.map((_, step) => `${helper.id}${step}`)) : [];
  winter.tricks = winter.tricks.filter((trick) => kept.includes(trick));
  if (has(winter, 'drawer')) drawer(winter);
  return true;
}
/** Whether the snow has reached the glass. */
export const atGlass = (winter: Winter): boolean => covered(winter.total) === LANDMARKS.length;
/** The glass has been reached and looked at. */
export function finish(winter: Winter): void {
  if (winter.ended !== null) return;
  winter.ended = { time: Math.max(1, winter.time), number: winter.number, taps: winter.taps };
  winter.best = Math.min(winter.best ?? Infinity, winter.ended.time);
}
/** From the first flake again, with nothing but the record. */
export const startOver = (winter: Winter): Winter => ({ ...fresh(), best: winter.best });
