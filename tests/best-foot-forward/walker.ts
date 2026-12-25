/** Somebody careful, who walks each street to show that it can be done. */
import { HEEL, heightAt, TOE, under, type Street, type Stretch } from '../../best-foot-forward/src/street';
import { behind, gustAt, letGo, lift, sheepAt, tick, TICK, type Walker } from '../../best-foot-forward/src/walk';

const flat = (street: Street, x: number): boolean => {
  const there: Stretch = under(street, x).stretch;
  return [x - HEEL - 3, x + TOE + 3].every((at) => at >= there.x0 && at < there.x1) || Math.abs(heightAt(street, x - HEEL - 3) - heightAt(street, x + TOE + 3)) < 9;
};
export function fine(walker: Walker, x: number): boolean {
  const { street } = walker;
  const ground = under(street, x);
  if (ground.kind === 'water' || !flat(street, x)) return false;
  return !street.things.some((thing) => {
    if (thing.kind === 'cat') return x + 25 > thing.x0 && x - 13 < thing.x1;
    return (thing.kind === 'gate' || thing.kind === 'snowman' || thing.kind === 'bin') && x + 25 > thing.x - 26 && x - 13 < thing.x + 26;
  });
}
const windy = (walker: Walker): boolean =>
  walker.street.things.some((thing) => thing.kind === 'gust' && walker.hip.x > thing.x0 - 60 && walker.hip.x < thing.x1 && (gustAt(walker.time) > 0.02 || gustAt(walker.time + 1) > 0.05));
const sheepish = (walker: Walker, x: number): boolean =>
  walker.street.things.some((thing) => {
    if (thing.kind !== 'sheep' || x < thing.x0 - 60 || x > thing.x1 + 60) return false;
    return [0, 0.5, 1, 1.5].some((later) => Math.abs(sheepAt(thing, walker.time + later).x - x) < 70);
  });

export interface Walked {
  readonly home: boolean;
  readonly time: number;
  readonly kept: number;
  readonly steps: number;
  readonly x: number;
  readonly state: string;
}
/** `stride` is how far past the front foot they like to go. */
export function walk(walker: Walker, { stride = 74, until = Infinity, limit = 240, swing = 0.62, pause = 0.3, careful = true } = {}): Walked {
  let steps = 0;
  let rest = 0;
  let goal: number | null = null;
  let start = { x: 0, y: 0 };
  let going = 0;
  const wait = (n: number): void => {
    for (let i = 0; i < n && walker.state === 'walking'; i++) tick(walker);
  };
  while (walker.state === 'walking' && walker.time < limit && walker.hip.x < until) {
    if (walker.held === null) {
      wait(Math.round(pause / TICK));
      if (walker.state !== 'walking') break;
      const which = behind(walker);
      const front = walker.feet[1 - which]!.x;
      const icy = under(walker.street, front).kind === 'ice' || under(walker.street, front + 50).kind === 'ice';
      const tall = Array.from({ length: 12 }, (_, i) => front + 20 + i * 12).some((x) => heightAt(walker.street, x) > walker.feet[1 - which]!.y + 36);
      const like = icy ? 44 : tall ? 92 : stride;
      const spots = Array.from({ length: 190 }, (_, i) => front - 34 + i).filter((x) => fine(walker, x) && x > walker.feet[which].x + 6);
      // Something tall wants its near side first, close up.
      goal = spots.sort((a, b) => Math.abs(a - front - like) - Math.abs(b - front - like))[0] ?? null;
      if (goal === null) return { home: false, time: walker.time, kept: 0, steps, x: walker.hip.x, state: `stuck at ${Math.round(front)}` };
      if (careful && (windy(walker) || sheepish(walker, goal) || Math.abs(walker.lean) > 0.12 || Math.abs(walker.hip.vx) > 24)) {
        if (++rest > 400) break;
        continue;
      }
      rest = 0;
      lift(walker, which);
      start = { x: walker.feet[which].x, y: walker.feet[which].y };
      going = 0;
      steps++;
    }
    const which = walker.held!;
    going += TICK / swing;
    const part = Math.min(1, going);
    const x = start.x + (goal! - start.x) * Math.max(0, Math.min(1, (part - 0.12) / 0.76));
    let top = Math.max(start.y, under(walker.street, goal!).y);
    for (let at = start.x; at <= goal! + TOE; at += 5) top = Math.max(top, heightAt(walker.street, at));
    const landing = under(walker.street, goal!).y;
    walker.want = { x, y: part < 0.85 ? top + 16 : landing + 3 };
    tick(walker);
    if (part >= 1 && Math.abs(walker.feet[which].x - goal!) < 8) letGo(walker);
    else if (going > 3) letGo(walker);
  }
  return { home: walker.state === 'home', time: walker.time, kept: walker.tray.filter(({ on }) => on).length, steps, x: walker.hip.x, state: walker.state };
}
