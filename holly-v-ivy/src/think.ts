import { allowed, CROWD, count, other, play, steps, type Gift, type Match, type Side, type Step } from './rules';

/** How far each place is from a side’s nearest leaf, over bare wall. */
function reach(match: Match, side: Side): Int8Array {
  const far = new Int8Array(match.leaves.length).fill(99);
  let edge = match.leaves.flatMap((leaf, at) => (leaf === side ? [at] : []));
  for (const at of edge) far[at] = 0;
  for (let steps = 1; edge.length; steps += 1) {
    const next: number[] = [];
    for (const at of edge) {
      for (const to of match.wall.next[at]!) {
        if (match.leaves[to] !== null || far[to]! <= steps) continue;
        far[to] = steps;
        next.push(to);
      }
    }
    edge = next;
  }
  return far;
}
/** What a verse has to be worth before it’s used: more to begin with, while there’s a wall to come. */
const dear = (match: Match): number => 0.25 + 0.9 * (match.leaves.filter((leaf, at) => leaf === null && match.wall.wallAt[at]).length / match.wall.wallAt.filter(Boolean).length);
/** How it’s going for a side, in windows, more or less. */
export function weigh(match: Match, side: Side): number {
  const them = other(side);
  let sum = match.sung[side] - match.sung[them];
  if (match.over) {
    for (const pane of match.wall.panes) sum += pane.worth * Math.sign(count(match, pane.round, side) - count(match, pane.round, them));
    return sum * 10 + (count(match, match.leaves.map((_, at) => at), side) - count(match, match.leaves.map((_, at) => at), them)) * 0.05;
  }
  const mine = reach(match, side);
  const theirs = reach(match, them);
  const lean = new Float32Array(match.leaves.length);
  match.leaves.forEach((leaf, at) => {
    if (!match.wall.wallAt[at]) return;
    const near = match.wall.next[at]!;
    if (leaf === side || leaf === them) {
      const foe = leaf === side ? them : side;
      const crowding = near.filter((to) => match.leaves[to] === foe).length;
      const room = near.filter((to) => match.leaves[to] === null).length;
      // One more touch and it’s gone.
      const risk = match.kept.includes(at) ? 0 : crowding >= CROWD - 1 && room ? 0.55 : crowding && room > 1 ? 0.12 : 0;
      lean[at] = (leaf === side ? 1 : -1) * (1 - risk);
    } else if (leaf === null) {
      const gap = theirs[at]! - mine[at]!;
      lean[at] = Math.max(-0.7, Math.min(0.7, gap * 0.35));
    }
  });
  for (const pane of match.wall.panes) {
    const more = pane.round.reduce((all, at) => all + lean[at]!, 0);
    sum += pane.worth * Math.tanh(more * 0.75);
  }
  return sum + lean.reduce((all, each) => all + each, 0) * 0.03;
}

export interface Wits {
  /** How many of its own ideas it thinks through properly. 1 is just doing the obvious. */
  readonly ideas: number;
  /** Whether it thinks about what you’ll do next. */
  readonly ahead: boolean;
  /** How much it misjudges things by. */
  readonly muddle: number;
}
const best = (match: Match, side: Side, gifts: readonly Gift[], keep: number, muddle: number, dice: () => number): { step: Step; after: Match; worth: number }[] => {
  const cost = dear(match);
  return steps(match, gifts)
    .map((step) => {
      const { match: after } = play(match, step, () => 0);
      return { step, after, worth: weigh(after, side) - (step.gift ? cost : 0) + (dice() - 0.5) * muddle };
    })
    .sort((a, b) => b.worth - a.worth)
    .slice(0, keep);
};

/** Plays out the obvious for whoever’s turn it is, until it isn’t. */
function answer(match: Match): Match {
  const { turn } = match;
  let now = match;
  for (let tries = 0; tries < 6 && !now.over && now.turn === turn; tries += 1) {
    const [top] = best(now, turn, [], 1, 0, () => 0.5);
    if (!top) break;
    now = top.after;
  }
  return now;
}
/** The next leaf. */
export function think(match: Match, wits: Wits, dice: () => number = Math.random): Step | null {
  const side = match.turn;
  const gifts = match.gifts[side];
  const first = best(match, side, gifts, wits.ideas, wits.muddle, dice);
  const stop: Step = { at: 0, rest: true };
  // Nowhere to grow, so it’s a verse or nothing.
  if (allowed(match, stop)) return first.length && first[0]!.worth > weigh(match, side) ? first[0]!.step : stop;
  // Two more leaves are best kept for the thick of it.
  if (gifts.includes('more') && match.left > 1 && dear(match) < 0.85) return { at: match.wall.wallAt.indexOf(true), gift: 'more' };
  if (!first.length) return null;
  if (wits.ideas === 1) return first[0]!.step;
  let top = { step: first[0]!.step, worth: -Infinity };
  for (const { step, after } of first) {
    const seconds = !after.over && after.turn === side ? best(after, side, step.gift ? [] : after.gifts[side], 3, 0, () => 0.5) : [{ after }];
    for (const second of seconds.length ? seconds : [{ after }]) {
      let end = second.after;
      if (wits.ahead && !end.over && end.turn !== side) end = answer(end);
      const worth = weigh(end, side) + (dice() - 0.5) * wits.muddle - (step.gift ? dear(match) : 0);
      if (worth > top.worth) top = { step, worth };
    }
  }
  return top.step;
}
