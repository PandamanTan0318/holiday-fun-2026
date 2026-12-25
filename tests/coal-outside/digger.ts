import { kitFrom, crackerCosts, GRADES, NEW, nextOrder, OPEN_ORDERS, TOOLS, weigh, type Levels, type Order, type Tool } from '../../coal-outside/src/shop';
import { lay, Pit, place, SHAFT, TREE, WIDE, type News, type Way } from '../../coal-outside/src/pit';
import { COAL, COINS, CRACKER, DEEP, FIND, GAS, OPEN, PUDDING, STONE, STRATA, TOPS, WASSAIL } from '../../coal-outside/src/strata';

export interface Trip {
  readonly deepest: number;
  readonly money: number;
  readonly seconds: number;
  readonly ended: string;
}
export interface Career {
  readonly trips: Trip[];
  readonly finds: string[];
  readonly reachedTree: boolean;
  readonly seconds: number;
  readonly hurts: Record<string, number>;
}

const WAYS: readonly Way[] = [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 }];

/** Which way to go for the nearest thing worth having, going only by what’s been seen. */
function choose(pit: Pit, bottom: number, mind: { goal: number }): Way | null {
  const start = place(pit.x, pit.y);
  const cost = new Map<number, number>([[start, 0]]);
  const first = new Map<number, Way>();
  // Sorted into tenths, so the nearest’s always next.
  const todo: number[][] = [[start]];
  let best: { way: Way; score: number; spot: number } | null = null;
  for (let tenth = 0; tenth <= 160; tenth += 1) for (const spot of todo[tenth] ?? []) {
    if (Math.round(cost.get(spot)! * 10) < tenth) continue;
    const [x, y] = [spot % WIDE, Math.floor(spot / WIDE)];
    const so = cost.get(spot)!;
    if (spot !== start) {
      const seen = pit.seen[spot] === 1;
      const piece = pit.pieces[spot]!;
      if (spot === mind.goal && piece !== OPEN && (piece !== COAL || pit.load < pit.kit.sack)) return first.get(spot)!;
      let worth = 0;
      if (seen && piece === FIND) worth = 40;
      else if (seen && piece === COAL && pit.load < pit.kit.sack) worth = 14;
      else if (seen && piece === COINS) worth = 14;
      else if (seen && piece === WASSAIL && pit.tea < pit.kit.flask * 0.7) worth = 14;
      else if (piece !== OPEN && y <= bottom) worth = 5 + (y - pit.y) * 1.1;
      if (Math.abs(x - TREE.x) <= 1 && Math.abs(y - TREE.y) <= 1) worth = 60;
      if (worth > 0 && (!best || worth - so > best.score)) best = { way: first.get(spot)!, score: worth - so, spot };
    }
    for (const way of WAYS) {
      const [nx, ny] = [x + way.x, y + way.y];
      if (nx < 0 || nx >= WIDE || ny < 1 || ny >= DEEP) continue;
      const next = place(nx, ny);
      const seen = pit.seen[next] === 1;
      const piece = pit.pieces[next]!;
      if (seen && (piece === STONE || piece === GAS || piece === CRACKER || piece === PUDDING)) continue;
      if (seen && pit.at(nx, ny - 1) === PUDDING && way.y !== 0) continue;
      const price = so + (piece === OPEN ? 0.3 : 1) + (seen && pit.at(nx, ny - 1) === PUDDING ? 3 : 0);
      if (price >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, price);
      first.set(next, spot === start ? way : first.get(spot)!);
      (todo[Math.round(price * 10)] ??= []).push(next);
    }
  }
  mind.goal = best?.spot ?? -1;
  return best?.way ?? null;
}

/** Plays the whole game, badly but doggedly. */
export function digFor(seed: number, most = 120): Career {
  const ground = lay(seed);
  let levels: Levels = NEW;
  const pit = new Pit(ground, kitFrom(levels));
  let money = 0;
  let orders: Order[] = [];
  let count = 0;
  let crackers = 0;
  const finds: string[] = [];
  const trips: Trip[] = [];
  const hurts: Record<string, number> = {};
  let reachedTree = false;
  let seconds = 0;
  /** How far past what its drill’s for it’ll go. More, once the pickings are poor. */
  let nerve = 1.6;
  while (trips.length < most && !reachedTree) {
    while (orders.length < OPEN_ORDERS) orders.push(nextOrder(seed, (count += 1), pit.deepest, orders));
    pit.kit = kitFrom(levels);
    // Newest gallery its drill can cope with.
    let stop = pit.deepest;
    while (stop > 0 && STRATA[stop]!.hard > pit.kit.drill * nerve) stop -= 1;
    pit.lower(stop, crackers);
    const mind = { goal: -1 };
    // Deep enough to open the next gallery, if the drill’s nearly up to it.
    const next = STRATA[pit.deepest + 1];
    const bottom = next && next.hard <= pit.kit.drill * nerve ? TOPS[pit.deepest + 1]! : next ? TOPS[stop + 1]! - 1 : DEEP;
    let clock = 0;
    let stuck = 0;
    let said: News[] = [];
    while (!pit.over && clock < 240) {
      const margin = pit.home + 4;
      if (pit.tea <= margin || (pit.load >= pit.kit.sack && pit.finds.size === 0)) break;
      if (pit.load >= pit.kit.sack && pit.tea < pit.home + 12) break;
      let way: Way | null = pit.going ? null : choose(pit, bottom, mind);
      // A pudding overhead: get out from under it.
      if (!pit.going && pit.falling.some(({ x, y }) => x === pit.x && y < pit.y && pit.y - y < 6)) way = WAYS.slice(1, 3).find(({ x }) => pit.at(pit.x + x, pit.y) !== STONE) ?? way;
      if (!pit.going && pit.fuses.some(({ x, y }) => Math.abs(x - pit.x) + Math.abs(y - pit.y) < 3)) way = WAYS.find((w) => pit.at(pit.x + w.x, pit.y + w.y) === OPEN && !pit.fuses.some((f) => Math.abs(f.x - pit.x - w.x) + Math.abs(f.y - pit.y - w.y) < Math.abs(f.x - pit.x) + Math.abs(f.y - pit.y))) ?? way;
      if (!pit.going && !way) {
        stuck += 1;
        if (stuck > 200) break;
      } else if (way) stuck = 0;
      pit.advance(1 / 30, way);
      clock += 1 / 30;
      said = pit.heard();
      for (const news of said) {
        if (news.is === 'find') finds.push(news.id);
        if (news.is === 'ouch') hurts[news.by] = (hurts[news.by] ?? 0) + 1;
        if (news.is === 'tree') reachedTree = true;
      }
    }
    const ended = pit.over ?? (stuck > 200 ? 'stuck' : pit.ring());
    if (ended === 'asleep' || ended === 'hurt') pit.spill();
    const { sold, paid, orders: after } = weigh(pit.sack, orders);
    orders = [...after];
    money += sold + paid + pit.coins;
    crackers = pit.crackers;
    seconds += clock;
    trips.push({ deepest: pit.deepest, money: sold + paid + pit.coins, seconds: clock, ended });
    const want = (tool: Tool): number => GRADES[tool][levels[tool] + 1]?.costs ?? Infinity;
    nerve = ended === 'stuck' || trips.at(-1)!.money < 40 * STRATA[stop]!.hard ? nerve + 0.4 : 1.6;
    for (;;) {
      const [tool] = [...TOOLS].sort((a, b) => want(a) - want(b));
      if (want(tool!) > money) break;
      money -= want(tool!);
      levels = { ...levels, [tool!]: levels[tool!] + 1 };
    }
    if (crackers < 1 && money > crackerCosts(pit.deepest) * 3) {
      money -= crackerCosts(pit.deepest);
      crackers += 1;
    }
    if (process.env.DIG) console.log(trips.length, trips.at(-1), JSON.stringify(levels), money);
  }
  return { trips, finds, reachedTree, seconds, hurts };
}
export { SHAFT, TOPS };
