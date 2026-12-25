import { WAYS, go, type Wall } from './wall';

export type Side = 'ivy' | 'holly';
export const SIDES: readonly Side[] = ['ivy', 'holly'];
export const other = (side: Side): Side => (side === 'ivy' ? 'holly' : 'ivy');
/** What a verse can do, once a wall. Each takes the place of a leaf, except more. */
export type Gift = 'far' | 'turn' | 'keep' | 'shut' | 'line' | 'more';
export type Leaf = Side | 'mistletoe' | null;
export interface Step {
  readonly at: number;
  readonly gift?: Gift;
  /** Which way a line goes. */
  readonly way?: number;
  /** Stopping there, for when there’s nowhere left to grow but there’s still a verse. */
  readonly rest?: boolean;
}
export interface Match {
  readonly wall: Wall;
  readonly leaves: readonly Leaf[];
  /** Leaves that can’t be turned, whatever touches them. */
  readonly kept: readonly number[];
  /** Places a side can’t grow until its next turn’s over. */
  readonly shut: Readonly<Record<Side, readonly number[]>>;
  /** How many times in a row somebody’s stopped there. */
  readonly rested: number;
  readonly turn: Side;
  /** How many leaves are left this turn. */
  readonly left: number;
  /** Whether the sun’s been used this turn. */
  readonly warmed: boolean;
  /** Rounds finished: one’s a turn each. */
  readonly round: number;
  readonly gifts: Readonly<Record<Side, readonly Gift[]>>;
  /** Points for what the choir sang. */
  readonly sung: Readonly<Record<Side, number>>;
  readonly over: boolean;
}
/** What happened, in order, for drawing it. */
export type News =
  | { readonly kind: 'grew'; readonly side: Side; readonly cells: readonly number[]; readonly gift?: Gift }
  | { readonly kind: 'turned'; readonly side: Side; readonly cells: readonly number[] }
  | { readonly kind: 'warmed'; readonly at: number }
  | { readonly kind: 'deer' | 'organ'; readonly cells: readonly number[] }
  | { readonly kind: 'sang'; readonly pane: number; readonly side: Side | null }
  | { readonly kind: 'mistletoe'; readonly at: number }
  | { readonly kind: 'settled'; readonly cells: readonly number[] };

/** A leaf turns when this many of the other plant’s touch it. */
export const CROWD = 3;
export const EACH_TURN = 2;
/** The deer come every so many rounds, and only so many times. So does the organ. */
export const EVERY = 3;
export const TIMES = 3;

export function start(wall: Wall, gifts: Match['gifts'], first: Side = 'ivy'): Match {
  const leaves = wall.wallAt.map((_, at): Leaf => (wall.starts.ivy.includes(at) ? 'ivy' : wall.starts.holly.includes(at) ? 'holly' : null));
  // Going first is worth something, so the first turn’s a short one.
  return { wall, leaves, kept: [], shut: { ivy: [], holly: [] }, rested: 0, turn: first, left: 1, warmed: false, round: 0, gifts, sung: { ivy: 0, holly: 0 }, over: false };
}

export const count = (match: Match, cells: readonly number[], side: Side): number => cells.reduce((sum, cell) => sum + (match.leaves[cell] === side ? 1 : 0), 0);
export function holder(match: Match, pane: number): Side | null {
  const { round } = match.wall.panes[pane]!;
  const more = count(match, round, 'ivy') - count(match, round, 'holly');
  return more > 0 ? 'ivy' : more < 0 ? 'holly' : null;
}
export function score(match: Match, side: Side): number {
  return match.sung[side] + match.wall.panes.reduce((sum, { worth }, i) => sum + (holder(match, i) === side ? worth : 0), 0);
}
/** Level on windows, it goes to whoever has more leaves. Level on those, it stays with the holly, who had it already. */
export function winner(match: Match): Side {
  const more = score(match, 'ivy') - score(match, 'holly') || match.leaves.filter((leaf) => leaf === 'ivy').length - match.leaves.filter((leaf) => leaf === 'holly').length;
  return more > 0 ? 'ivy' : 'holly';
}

const bare = (match: Match, at: number): boolean => match.wall.wallAt[at]! && match.leaves[at] === null;
const barred = (match: Match, at: number, side: Side): boolean => match.shut[side].includes(at);
export const touches = (match: Match, at: number, side: Side): boolean => match.wall.next[at]!.some((to) => match.leaves[to] === side);
/** The column the sun’s on, or -1. */
export const sunny = ({ wall, round }: Match): number => (wall.quirk === 'sun' ? round % wall.wide : -1);
export const inSun = (match: Match, at: number): boolean => at % match.wall.wide === sunny(match);
/** The window that’s singing, or -1. */
export const singing = ({ wall, round }: Match): number => (wall.quirk === 'choir' ? round % wall.panes.length : -1);
/** Rounds until the deer or the organ, counting this one, or 0 if they’ve finished or there aren’t any. */
export const dueIn = ({ wall, round }: Match): number => ((wall.quirk === 'deer' || wall.quirk === 'organ') && round < EVERY * TIMES ? EVERY - (round % EVERY) : 0);
export const lowest = (wall: Wall): number[] => {
  const all = wall.wallAt.flatMap((is, at) => (is ? [at] : []));
  const bottom = Math.max(...all.map((at) => Math.floor(at / wall.wide)));
  return all.filter((at) => Math.floor(at / wall.wide) === bottom);
};

/** The leaves that are only holding on to one of their own, or none, which the organ shakes off. */
export const loose = (match: Match): number[] =>
  match.leaves.flatMap((leaf, at) => ((leaf === 'ivy' || leaf === 'holly') && !match.kept.includes(at) && count(match, match.wall.next[at]!, leaf) < 2 ? [at] : []));

/** A line of three, starting next to your own, stopping at anything in the way. */
export function line(match: Match, at: number, way: number): number[] {
  const cells: number[] = [];
  for (let to = at; to >= 0 && cells.length < 3 && bare(match, to) && !barred(match, to, match.turn); to = go(to, way, match.wall.wide, match.wall.high)) cells.push(to);
  return cells;
}
/** Whether there’s anywhere to grow without a verse. */
const roomy = (match: Match): boolean => match.wall.wallAt.some((_, at) => allowed(match, { at }));
export function allowed(match: Match, { at, gift, way, rest }: Step): boolean {
  const { turn } = match;
  if (rest) return !match.over && match.left > 0 && !roomy(match);
  if (match.over || match.left < 1 || !match.wall.wallAt[at] || (gift && !match.gifts[turn].includes(gift))) return false;
  if (gift === 'more') return true;
  if (gift === 'turn') return match.leaves[at] === other(turn) && !match.kept.includes(at) && touches(match, at, turn);
  if (!bare(match, at) || barred(match, at, turn)) return false;
  if (gift === 'far') return true;
  return touches(match, at, turn) && (gift !== 'line' || (way !== undefined && line(match, at, way).length > 1));
}
export function steps(match: Match, gifts: readonly Gift[] = []): Step[] {
  const all: Step[] = [];
  match.wall.wallAt.forEach((is, at) => {
    if (!is) return;
    if (allowed(match, { at })) all.push({ at });
    for (const gift of gifts) {
      if (gift === 'more') continue;
      const tries: Step[] = gift === 'line' ? WAYS.map((way) => ({ at, gift, way })) : [{ at, gift }];
      all.push(...tries.filter((step) => allowed(match, step)));
    }
  });
  return all;
}

/** What some new leaves have crowded. It goes one leaf deep, or a single stem could bring down a whole wall. */
function crowded(match: Match, grown: readonly number[], side: Side): number[] {
  const near = [...new Set(grown.flatMap((at) => match.wall.next[at]!))];
  return near.filter((at) => match.leaves[at] === other(side) && !match.kept.includes(at) && count(match, match.wall.next[at]!, side) >= CROWD);
}

/** Everywhere that’s left can only be reached by one of them, so there’s nothing left to argue over. */
export function settled(match: Match): boolean {
  // Not while there’s a verse that could still change something.
  const could = (side: Side): boolean => match.leaves.some((leaf, at) => (match.gifts[side].includes('far') && bare(match, at)) || (match.gifts[side].includes('turn') && leaf === other(side) && !match.kept.includes(at) && touches(match, at, side)));
  if (SIDES.some(could)) return false;
  const seen = new Set<number>();
  return match.leaves.every((_, from) => {
    if (!bare(match, from) || seen.has(from)) return true;
    const met = new Set<Leaf>();
    const queue = [from];
    seen.add(from);
    for (let at = queue.pop(); at !== undefined; at = queue.pop()) {
      for (const to of match.wall.next[at]!) {
        if (bare(match, to)) {
          if (!seen.has(to)) queue.push(to);
          seen.add(to);
        } else met.add(match.leaves[to]!);
      }
    }
    return !(met.has('ivy') && met.has('holly'));
  });
}
function finish(match: Match, news: News[]): Match {
  const leaves = [...match.leaves];
  const filled: number[] = [];
  for (let grew = true; grew; ) {
    grew = false;
    for (let at = 0; at < leaves.length; at += 1) {
      if (!match.wall.wallAt[at] || leaves[at] !== null) continue;
      const side = match.wall.next[at]!.map((to) => leaves[to]).find((leaf) => leaf === 'ivy' || leaf === 'holly');
      if (!side) continue;
      leaves[at] = side;
      filled.push(at);
      grew = true;
    }
  }
  if (filled.length) news.push({ kind: 'settled', cells: filled });
  const done = { ...match, leaves };
  // Whatever’s being sung gets finished.
  const pane = singing(match);
  const side = pane >= 0 ? holder(done, pane) : null;
  if (pane >= 0) news.push({ kind: 'sang', pane, side });
  return { ...done, sung: side ? { ...match.sung, [side]: match.sung[side] + 1 } : match.sung, left: 0, over: true };
}

function endRound(match: Match, news: News[], dice: () => number): Match {
  let next = match;
  const sings = singing(match);
  if (sings >= 0) {
    const side = holder(match, sings);
    news.push({ kind: 'sang', pane: sings, side });
    if (side) next = { ...next, sung: { ...next.sung, [side]: next.sung[side] + 1 } };
  }
  if (dueIn(match) === 1) {
    const { quirk } = match.wall;
    const due = quirk === 'organ' ? loose(next) : lowest(match.wall).filter((at) => next.leaves[at] !== null && !next.kept.includes(at));
    // Nobody’s ever left with nothing to grow from.
    const safe = SIDES.filter((side) => next.leaves.every((leaf, at) => leaf !== side || due.includes(at)));
    const lost = due.filter((at) => !safe.includes(next.leaves[at] as Side));
    news.push({ kind: quirk === 'organ' ? 'organ' : 'deer', cells: lost });
    next = { ...next, leaves: next.leaves.map((leaf, at) => (lost.includes(at) ? null : leaf)) };
  }
  if (match.wall.quirk === 'mistletoe') {
    const free = next.leaves.flatMap((_, at) => (bare(next, at) ? [at] : []));
    const at = free[Math.floor(dice() * free.length)];
    if (at !== undefined) {
      news.push({ kind: 'mistletoe', at });
      next = { ...next, leaves: next.leaves.map((leaf, i) => (i === at ? 'mistletoe' : leaf)) };
    }
  }
  return { ...next, round: match.round + 1 };
}
/** Hands over, missing out anyone who can’t do anything. */
export function hand(match: Match, news: News[] = [], dice: () => number = Math.random, first: Side = 'ivy'): Match {
  let next = match;
  for (let tries = 0; tries < 3; tries += 1) {
    if (next.turn !== first) next = endRound(next, news, dice);
    next = { ...next, turn: other(next.turn), shut: { ...next.shut, [next.turn]: [] }, left: EACH_TURN, warmed: false };
    if (settled(next)) return finish(next, news);
    if (steps(next, next.gifts[next.turn]).length) return next;
  }
  return finish(next, news);
}
/** Grows a leaf, or uses a gift. It must be allowed. Hands over when the turn’s done. */
export function play(match: Match, step: Step, dice: () => number = Math.random, first: Side = 'ivy'): { match: Match; news: News[] } {
  const { turn } = match;
  const news: News[] = [];
  if (step.rest) {
    const rested = { ...match, rested: match.rested + 1, left: 0 };
    const them = other(turn);
    const stuck = !steps({ ...match, turn: them, left: EACH_TURN, shut: { ...match.shut, [turn]: [] } }, match.gifts[them]).length;
    return { match: stuck || rested.rested > 1 ? finish(rested, news) : hand(rested, news, dice, first), news };
  }
  const gifts = step.gift ? { ...match.gifts, [turn]: match.gifts[turn].filter((gift) => gift !== step.gift) } : match.gifts;
  if (step.gift === 'more') return { match: { ...match, gifts, left: match.left + 2 }, news };
  const grown = step.gift === 'line' ? line(match, step.at, step.way!) : [step.at];
  let next: Match = { ...match, gifts, rested: 0, leaves: match.leaves.map((leaf, at) => (grown.includes(at) ? turn : leaf)) };
  news.push(step.gift === 'turn' ? { kind: 'turned', side: turn, cells: grown } : { kind: 'grew', side: turn, cells: grown, ...(step.gift && { gift: step.gift }) });
  if (step.gift === 'keep') next = { ...next, kept: [...next.kept, step.at] };
  if (step.gift === 'shut') next = { ...next, shut: { ...next.shut, [other(turn)]: match.wall.next[step.at]! } };
  const free = !match.warmed && step.gift !== 'turn' && grown.some((at) => inSun(match, at));
  if (free) news.push({ kind: 'warmed', at: grown.find((at) => inSun(match, at))! });
  const turned = crowded(next, grown, turn);
  if (turned.length) news.push({ kind: 'turned', side: turn, cells: turned });
  next = { ...next, leaves: next.leaves.map((leaf, at) => (turned.includes(at) ? turn : leaf)), warmed: match.warmed || free, left: match.left - (free ? 0 : 1) };
  if (next.left > 0 && !steps(next, next.gifts[turn]).length) next = { ...next, left: 0 };
  if (settled(next)) return { match: finish(next, news), news };
  return { match: next.left > 0 ? next : hand(next, news, dice, first), news };
}
