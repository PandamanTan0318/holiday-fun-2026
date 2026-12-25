import { height, onChart, route, sails, SIZE, type Berth, type Goods, type Point } from './chart';
import { berthsOf, RIGS, type Kind, type Watch } from './watches';

/** What a ship’s carrying, or that it’s going home, or that it’s none of your business. */
export type Flag = Goods | 'home' | 'none';

export interface Ship {
  readonly id: number;
  readonly kind: Kind;
  flag: Flag;
  x: number;
  y: number;
  /** Which way it’s going, in radians. */
  way: number;
  line: Point[];
  /** The jetty its line goes to, or -1. `Infinity` for off the edge. */
  bound: number;
  /** Where it’s been, for whatever it’s towing. */
  readonly wake: Point[];
  /** Seconds left of nobody bumping into it. */
  grace: number;
  /** Whether it’s got all the way on to the chart yet. */
  arrived: boolean;
  readonly name: number;
}
/** Somebody just off the edge. */
export interface Coming {
  readonly kind: Kind;
  readonly flag: Flag;
  readonly x: number;
  readonly y: number;
  readonly way: number;
  /** Seconds until they’re here. */
  wait: number;
}
export type News =
  | { readonly what: 'in'; readonly ship: Ship; readonly berth: number }
  | { readonly what: 'gone' | 'passing' | 'out' | 'asking'; readonly ship: Ship }
  | { readonly what: 'near' | 'bump'; readonly ship: Ship; readonly other: Ship; readonly at: Point };

export const BUMPS = 3;
/** How close is a near miss, on top of not touching. */
export const NEAR = 15;
/** How near the end of a jetty a line has to stop. */
export const REACH = 46;
const NOTICE = 3;
/** How many names there are to go round. */
export const NAMES = 40;

/** Whether it’s yours to tell where to go. */
export const listens = ({ flag }: { readonly flag: Flag }): boolean => flag !== 'none';

export class Harbour {
  readonly berths: readonly Berth[];
  readonly ships: Ship[] = [];
  readonly coming: Coming[] = [];
  bumps = 0;
  nears = 0;
  /** How many are in. */
  landed = 0;
  sent = 0;
  time = 0;
  over: 'won' | 'lost' | null = null;
  private news: News[] = [];
  private gap = 1;
  private nextId = 1;
  /** Ferries in at a jetty, about to come out again. */
  readonly ashore: { wait: number; berth: number; name: number }[] = [];
  private readonly passed = new Set<number>();
  /** So that nobody’s called the same as anybody else, until they’ve all been. */
  private names: number[] = [];
  private readonly close = new Map<string, { least: number; at: Point }>();
  private swans = 0;
  /** Whether the three ships have been sent for, at the very end. */
  private asked = false;

  constructor(
    readonly watch: Watch,
    private readonly random: () => number,
  ) {
    this.berths = berthsOf(watch);
  }

  get sea(): number {
    return this.watch.sea;
  }

  /** Everything that’s happened since the last time you asked. */
  tell(): readonly News[] {
    const news = this.news;
    this.news = [];
    return news;
  }

  step(seconds: number): void {
    if (this.over) return;
    this.time += seconds;
    this.send(seconds);
    for (const ship of [...this.ships]) this.sail(ship, seconds);
    this.look();
    const { ships } = this.watch;
    if (this.bumps >= BUMPS) this.over = 'lost';
    else if (this.sent >= ships && !this.ships.some(listens) && !this.ashore.length && !this.coming.some(listens)) {
      if (this.watch.id === 'eleven' && !this.asked) {
        this.asked = true;
        this.arrive('three', 'star');
      } else this.over = 'won';
    }
  }

  /* Coming and going. */

  private send(seconds: number): void {
    for (const one of [...this.coming]) {
      one.wait -= seconds;
      if (one.wait > 0) continue;
      this.coming.splice(this.coming.indexOf(one), 1);
      const ship = this.launch(one.kind, one.flag, one.x, one.y, one.way);
      if (one.flag === 'none') this.news.push({ what: 'passing', ship });
      else if (one.kind === 'three') this.news.push({ what: 'asking', ship });
    }
    for (const ferry of [...this.ashore]) {
      ferry.wait -= seconds;
      const { end, foot } = this.berths[ferry.berth]!;
      if (ferry.wait > 0 || this.ships.some((ship) => bodies(ship).some(([x, y]) => Math.hypot(x - end[0], y - end[1]) < (ship.bound === ferry.berth ? 190 : 130)))) continue;
      this.ashore.splice(this.ashore.indexOf(ferry), 1);
      const ship = this.launch('ferry', 'home', end[0], end[1], Math.atan2(end[1] - foot[1], end[0] - foot[0]), ferry.name);
      ship.arrived = true;
      ship.grace = 2;
      this.news.push({ what: 'out', ship });
    }
    this.gap -= seconds;
    const out = this.ships.filter(listens).length + this.coming.length;
    if (this.gap > 0 || this.sent >= this.watch.ships) return;
    if (this.watch.passes.includes(this.sent) && !this.passed.has(this.sent)) {
      this.gap = 1;
      if (!this.cross('three')) return;
      this.passed.add(this.sent);
      this.gap = 3;
      return;
    }
    if (out >= this.watch.most) return;
    const { mix, gaps, ships } = this.watch;
    if (this.swans < (this.watch.swans ?? 0) && !this.ships.some(({ kind }) => kind === 'swan') && this.sent >= 2 + this.swans * 6) {
      if (this.cross('swan')) this.swans++;
    }
    const goods = this.berths[Math.floor(this.random() * this.berths.length)]!.goods;
    if (!this.arrive(mix[this.sent % mix.length]!, goods)) {
      this.gap = 1;
      return;
    }
    this.sent++;
    const along = Math.min(1, this.sent / (ships === Infinity ? 60 : ships));
    this.gap = gaps[0] + (gaps[1] - gaps[0]) * along;
  }

  /** Find some open sea at the edge for somebody to come in by. */
  private arrive(kind: Kind, flag: Flag): boolean {
    for (let tries = 0; tries < 60; tries++) {
      const along = 60 + this.random() * (SIZE - 120);
      const side = Math.floor(this.random() * 4);
      const [x, y] = side === 0 ? [along, 0] : side === 1 ? [SIZE, along] : side === 2 ? [along, SIZE] : [0, along];
      const across = this.random() * 0.8 - 0.4;
      const way = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side]! + across;
      const [dx, dy] = [Math.cos(way), Math.sin(way)];
      let open = true;
      for (let far = 0; far < 130 && open; far += 12) open = sails(this.sea, x + dx * far, y + dy * far, 18);
      if (!open || !this.roomAt(x, y, way)) continue;
      if (this.berths.some(({ end }) => Math.hypot(end[0] - x, end[1] - y) < 90)) continue;
      // A bay with no way through to the jetty’s no good.
      if (!this.berths.some(({ goods, end }) => goods === flag && route(this.sea, [x + dx * 60, y + dy * 60], end))) continue;
      this.coming.push({ kind, flag, x, y, way, wait: NOTICE });
      return true;
    }
    return false;
  }

  /** Nobody already there, or about to be. */
  private roomAt(x: number, y: number, way: number): boolean {
    const [ax, ay] = [x + Math.cos(way) * 40, y + Math.sin(way) * 40];
    const near = (px: number, py: number, room: number): boolean => Math.hypot(px - ax, py - ay) < room;
    if (this.ships.some((ship) => bodies(ship).some(([sx, sy]) => near(sx, sy, 130))) || this.coming.some((one) => near(one.x, one.y, 150))) return false;
    // It’ll be a few seconds, and whoever won’t be told will have gone on a bit by then.
    return ![...this.ships, ...this.coming].some((one) => {
      if (one.flag !== 'none') return false;
      const { speed, tail } = RIGS[one.kind];
      for (let far = -(tail[tail.length - 1] ?? 0) - 20; far < speed * 9; far += 20) if (near(one.x + Math.cos(one.way) * far, one.y + Math.sin(one.way) * far, 80)) return true;
      return false;
    });
  }

  /** Somebody going straight through, who won’t be told. */
  private cross(kind: Kind): boolean {
    // One at a time. They wouldn’t get out of each other’s way either.
    if ([...this.ships, ...this.coming].some(({ flag }) => flag === 'none')) return false;
    const free = this.crossings().filter(({ x, y, way }) => this.roomAt(x, y, way));
    const one = free[Math.floor(this.random() * free.length)];
    if (one) this.coming.push({ kind, flag: 'none', ...one, wait: NOTICE });
    return one !== undefined;
  }

  /** Every way across for them. It takes a while the first time, so ask before there’s anything going on. */
  crossings(): readonly Crossing[] {
    const key = `${this.watch.id} ${this.sea}`;
    let ways = known.get(key);
    if (!ways) known.set(key, (ways = crossingsOf(this.sea, this.berths)));
    return ways;
  }

  private nextName(): number {
    if (!this.names.length) {
      this.names = Array.from({ length: NAMES }, (_, i) => i);
      for (let i = NAMES - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.names[i], this.names[j]] = [this.names[j]!, this.names[i]!];
      }
    }
    return this.names.pop()!;
  }

  private launch(kind: Kind, flag: Flag, x: number, y: number, way: number, name = this.nextName()): Ship {
    const ship: Ship = { id: this.nextId++, kind, flag, x, y, way, line: [], bound: -1, wake: [[x, y]], grace: 0, arrived: false, name };
    this.ships.push(ship);
    return ship;
  }

  private sail(ship: Ship, seconds: number): void {
    const { speed, tail, room } = RIGS[ship.kind];
    ship.grace = Math.max(0, ship.grace - seconds);
    let left = speed * seconds;
    if (ship.line.length) {
      while (left > 0 && ship.line.length) {
        const [nx, ny] = ship.line[0]!;
        const far = Math.hypot(nx - ship.x, ny - ship.y);
        if (far > 0.01) ship.way = Math.atan2(ny - ship.y, nx - ship.x);
        if (far > left) {
          ship.x += Math.cos(ship.way) * left;
          ship.y += Math.sin(ship.way) * left;
          left = 0;
        } else {
          [ship.x, ship.y] = [nx, ny];
          left -= far;
          ship.line.shift();
        }
      }
      if (!ship.line.length && ship.bound !== -1) {
        this.finish(ship);
        return;
      }
    } else {
      // Knocked right off the edge, it comes back.
      if (listens(ship) && ship.flag !== 'home' && ship.arrived && !onChart(ship.x, ship.y, 8)) ship.way = Math.atan2(SIZE / 2 - ship.y, SIZE / 2 - ship.x);
      else if (listens(ship) && ship.arrived) this.wander(ship, seconds);
      ship.x += Math.cos(ship.way) * left;
      ship.y += Math.sin(ship.way) * left;
    }
    if (onChart(ship.x, ship.y, 30)) ship.arrived = true;
    const [lx, ly] = ship.wake[0]!;
    if (Math.hypot(ship.x - lx, ship.y - ly) >= 3) ship.wake.unshift([ship.x, ship.y]);
    const longest = (tail[tail.length - 1] ?? 26) / 3 + 6;
    if (ship.wake.length > longest) ship.wake.length = Math.floor(longest);
    if (!listens(ship) && !onChart(ship.x, ship.y, -(tail[tail.length - 1] ?? 0) - room - 20)) this.remove(ship);
    else if (ship.flag === 'home' && ship.arrived && !onChart(ship.x, ship.y, 2)) this.finish(ship);
  }

  /** With nothing to follow, keep off the land and on the chart. */
  private wander(ship: Ship, seconds: number): void {
    const { speed } = RIGS[ship.kind];
    const look = 34 + speed * 0.5;
    const free = (off: number, far = look): boolean => {
      const [x, y] = [ship.x + Math.cos(ship.way + off) * far, ship.y + Math.sin(ship.way + off) * far];
      return onChart(x, y, 26) && sails(this.sea, x, y, 14);
    };
    if (free(0) && free(0, look / 2)) return;
    let side = 1;
    for (let off = 0.35; off < Math.PI; off += 0.35) {
      if (free(off)) break;
      if (free(-off)) {
        side = -1;
        break;
      }
    }
    ship.way += side * seconds * (speed / 13);
  }

  private remove(ship: Ship): void {
    this.ships.splice(this.ships.indexOf(ship), 1);
  }

  private finish(ship: Ship): void {
    this.remove(ship);
    if (ship.flag === 'home') {
      this.landed++;
      this.news.push({ what: 'gone', ship });
      return;
    }
    this.news.push({ what: 'in', ship, berth: ship.bound });
    if (ship.kind === 'ferry') this.ashore.push({ wait: 6, berth: ship.bound, name: ship.name });
    else this.landed++;
  }

  /** Who’s too close to whom. */
  private look(): void {
    for (let i = 0; i < this.ships.length; i++) for (let j = i + 1; j < this.ships.length; j++) {
      const [one, two] = [this.ships[i]!, this.ships[j]!];
      if (!listens(one) && !listens(two)) continue;
      const key = `${one.id}-${two.id}`;
      const { gap, at } = between(one, two);
      if (gap < 0 && !one.grace && !two.grace) {
        this.bump(one, two, at);
        this.close.delete(key);
        continue;
      }
      if (one.grace || two.grace) continue;
      const had = this.close.get(key);
      if (gap < NEAR && (!had || gap < had.least)) this.close.set(key, { least: gap, at });
      else if (had && gap > NEAR + 18) this.missed(key, one, two, had.at);
    }
    // One of them may have got home first.
    for (const [key, { at }] of this.close) {
      const [a, b] = key.split('-').map(Number);
      const [one, two] = [a, b].map((id) => this.ships.find((ship) => ship.id === id));
      if (!one || !two) {
        this.close.delete(key);
        const still = one ?? two;
        if (still) this.miss(still, still, at);
      }
    }
  }
  private missed(key: string, ship: Ship, other: Ship, at: Point): void {
    this.close.delete(key);
    this.miss(ship, other, at);
  }
  private miss(ship: Ship, other: Ship, at: Point): void {
    this.nears++;
    this.news.push({ what: 'near', ship, other, at });
  }

  private bump(ship: Ship, other: Ship, at: Point): void {
    this.bumps++;
    this.news.push({ what: 'bump', ship, other, at });
    for (const [one, two] of [[ship, other], [other, ship]] as const) {
      one.grace = 4;
      if (!listens(one)) continue;
      one.way = Math.atan2(one.y - two.y, one.x - two.x);
      one.line = [];
      one.bound = -1;
      one.arrived = true;
    }
  }

  /* Telling them where to go. */

  /** Whoever’s nearest, if they’re near enough to be meant. */
  hail(x: number, y: number, reach: number): Ship | null {
    let best: Ship | null = null;
    let least = reach;
    for (const ship of this.ships) {
      if (!listens(ship)) continue;
      const far = Math.hypot(ship.x - x, ship.y - y);
      if (far < least) [best, least] = [ship, far];
    }
    return best;
  }

  /** Start a new line from where it is. */
  begin(ship: Ship): void {
    ship.line = [];
    ship.bound = -1;
  }

  /** Carry a line on to here. It stops at the shore, and it’s finished when it gets where it’s going. */
  draw(ship: Ship, x: number, y: number): 'on' | 'shore' | 'done' {
    if (ship.bound !== -1) return 'done';
    let [lx, ly] = ship.line[ship.line.length - 1] ?? [ship.x, ship.y];
    const steps = Math.floor(Math.hypot(x - lx, y - ly) / 6);
    const [dx, dy] = steps ? [(x - lx) / steps, (y - ly) / steps] : [0, 0];
    for (let i = 0; i < steps; i++) {
      const [px, py] = [lx + dx, ly + dy];
      const berth = this.berths.findIndex(({ goods, end }) => goods === ship.flag && Math.hypot(end[0] - px, end[1] - py) < REACH);
      if (berth >= 0) {
        ship.line.push([px, py], this.berths[berth]!.end);
        ship.bound = berth;
        return 'done';
      }
      if (ship.flag === 'home' && !onChart(px, py, 6)) {
        ship.line.push([px, py], [px + Math.sign(px - SIZE / 2) * 12 * Number(Math.abs(px - SIZE / 2) > SIZE / 2 - 8), py + Math.sign(py - SIZE / 2) * 12 * Number(Math.abs(py - SIZE / 2) > SIZE / 2 - 8)]);
        ship.bound = Infinity;
        return 'done';
      }
      if (ship.flag !== 'home' && !onChart(px, py, 8) && Math.hypot(px - SIZE / 2, py - SIZE / 2) > Math.hypot(lx - SIZE / 2, ly - SIZE / 2)) return 'shore';
      if (!sails(this.sea, px, py, 9) && height(px, py) > height(lx, ly)) return 'shore';
      ship.line.push([px, py]);
      [lx, ly] = [px, py];
    }
    return 'on';
  }

  /** The jetty that somebody means by pressing here, whether that’s the end of it, the planks or the flag. */
  meant(ship: Ship, x: number, y: number): Berth | null {
    return this.berths.find(({ goods, end, foot }) => goods === ship.flag && (Math.hypot(end[0] - x, end[1] - y) < REACH || (Math.abs(foot[0] + 16 - x) < 42 && y > foot[1] - 62 && y < foot[1] + 22))) ?? null;
  }

  /** Send it straight there, round the land but not round each other. */
  plot(ship: Ship, to: Point): boolean {
    const way = route(this.sea, [ship.x, ship.y], to);
    if (!way) return false;
    this.begin(ship);
    for (const [x, y] of way) if (this.draw(ship, x, y) !== 'on') break;
    return ship.line.length > 0;
  }
  /** Where it wants to go: its nearest jetty, or the nearest bit of edge. */
  home(ship: Ship): Point | null {
    if (ship.flag === 'home') {
      const edges: Point[] = [];
      for (let along = 40; along < SIZE; along += 40) edges.push([along, 0], [along, SIZE], [0, along], [SIZE, along]);
      return nearest(ship, edges.filter(([x, y]) => sails(this.sea, x, y, 14)));
    }
    return nearest(ship, this.berths.filter(({ goods }) => goods === ship.flag).map(({ end }) => end));
  }
}

const nearest = ({ x, y }: Ship, points: readonly Point[]): Point | null =>
  points.reduce<Point | null>((best, point) => (!best || Math.hypot(point[0] - x, point[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? point : best), null);

type Crossing = Pick<Coming, 'x' | 'y' | 'way'>;
const known = new Map<string, readonly Crossing[]>();
/** Every way straight across, from one edge to another. Clear of the jetties if there are any like that. */
export function crossingsOf(sea: number, berths: readonly Berth[]): readonly Crossing[] {
  const all: (Crossing & { readonly well: number })[] = [];
  for (const room of [24, 19, 15]) {
    for (let side = 0; side < 4; side++) for (let along = 40; along < SIZE - 39; along += 20) for (let turn = -10; turn <= 10; turn++) {
      const [x, y] = side === 0 ? [along, 0] : side === 1 ? [SIZE, along] : side === 2 ? [along, SIZE] : [0, along];
      const way = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side]! + turn * 0.09;
      let far = 0;
      const at = (): Point => [x + Math.cos(way) * far, y + Math.sin(way) * far];
      while ((far < 60 || onChart(...at())) && sails(sea, ...at(), room)) far += 12;
      if (far < 420 || onChart(...at())) continue;
      // Cutting off a corner doesn’t count, and creeping along the edge is only for when there’s nothing better.
      let well = 0;
      const long = far;
      for (far = 0; far < long; far += 12) if (onChart(...at(), 45)) well += 12;
      all.push({ x, y, way, well: well / long });
    }
    if (all.length > 3) break;
  }
  let some: readonly Crossing[] = all;
  for (const least of [0.4, 0.7]) {
    const good = all.filter(({ well }) => well > least);
    if (good.length > 3) some = good;
  }
  const clear = some.filter(({ x, y, way }) => berths.every(({ end }) => Math.abs((end[0] - x) * Math.sin(way) - (end[1] - y) * Math.cos(way)) > 50));
  if (clear.length > 3) some = clear;
  return some;
}

/** A ship, and anything it’s towing. */
export function bodies(ship: Ship): readonly Point[] {
  const { tail } = RIGS[ship.kind];
  return [[ship.x, ship.y], ...tail.map((far) => behind(ship, far))];
}
/** Where it was, this far back along its wake. */
export function behind(ship: Ship, far: number): Point {
  let [x, y] = [ship.x, ship.y];
  let left = far;
  for (const [wx, wy] of ship.wake) {
    const step = Math.hypot(wx - x, wy - y);
    if (step >= left && step > 0) return [x + ((wx - x) * left) / step, y + ((wy - y) * left) / step];
    left -= step;
    [x, y] = [wx, wy];
  }
  // Not been that far yet, so it’s still off the edge, straight back.
  const [px, py] = ship.wake[Math.min(3, ship.wake.length - 1)]!;
  const way = ship.wake.length > 3 ? Math.atan2(y - py, x - px) || ship.way + Math.PI : ship.way + Math.PI;
  return [x + Math.cos(way) * left, y + Math.sin(way) * left];
}
/** How far apart they are, edge to edge, and where the middle of that is. */
export function between(one: Ship, two: Ship): { readonly gap: number; readonly at: Point } {
  const room = RIGS[one.kind].room + RIGS[two.kind].room;
  let gap = Infinity;
  let at: Point = [one.x, one.y];
  for (const [ax, ay] of bodies(one)) for (const [bx, by] of bodies(two)) {
    const far = Math.hypot(ax - bx, ay - by) - room;
    if (far < gap) [gap, at] = [far, [(ax + bx) / 2, (ay + by) / 2]];
  }
  return { gap, at };
}
