import { dist, Flock, foldWalls, HIGH, WIDE, type Sheep, type Wish } from '../../socks-by-night/src/flock';
import type { Point } from '../../socks-by-night/src/pages';

const CELL = 20;
const COLS = WIDE / CELL;
const ROWS = HIGH / CELL;

/** How far every place is from a fold, going round things as a sheep has to. */
class Map_ {
  readonly far: Float64Array;
  constructor(flock: Flock, fold: number) {
    const { x, y, w, h, mark } = flock.page.folds[fold]!;
    this.far = new Float64Array(COLS * ROWS).fill(Infinity);
    const queue: number[] = [];
    const centre = (i: number): Point => ({ x: ((i % COLS) + 0.5) * CELL, y: (Math.floor(i / COLS) + 0.5) * CELL });
    const open = Array.from({ length: COLS * ROWS }, (_, i) => !flock.blocked(centre(i), mark ?? null));
    for (let i = 0; i < COLS * ROWS; i++) {
      const p = centre(i);
      if (!open[i] || p.x < x + 24 || p.x > x + w - 24 || p.y < y + 24 || p.y > y + h - 24) continue;
      this.far[i] = 0;
      queue.push(i);
    }
    // Near enough to the shortest way: straight and slanting steps, corrected as they come.
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head]!;
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const c = col + dx;
          const r = row + dy;
          if ((!dx && !dy) || c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
          const j = r * COLS + c;
          const next = this.far[i]! + Math.hypot(dx, dy) * CELL;
          if (!open[j] || next >= this.far[j]! - 0.01) continue;
          this.far[j] = next;
          queue.push(j);
        }
    }
  }
  private at(col: number, row: number): number {
    return col < 0 || row < 0 || col >= COLS || row >= ROWS ? Infinity : this.far[row * COLS + col]!;
  }
  from(p: Point): number {
    return this.at(Math.floor(p.x / CELL), Math.floor(p.y / CELL));
  }
  /** A place a little further along the way in. */
  ahead(p: Point, steps: number): Point {
    let col = Math.floor(p.x / CELL);
    let row = Math.floor(p.y / CELL);
    for (let step = 0; step < steps; step++) {
      let best = this.at(col, row);
      let [bc, br] = [col, row];
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          if (this.at(col + dx, row + dy) < best) {
            best = this.at(col + dx, row + dy);
            [bc, br] = [col + dx, row + dy];
          }
      if (bc === col && br === row) break;
      [col, row] = [bc, br];
    }
    return { x: (col + 0.5) * CELL, y: (row + 0.5) * CELL };
  }
}

/** A sheepdog that isn't clever, but doesn't give up. */
export class Collie {
  private readonly maps: Map_[];
  private hurdles = 0;
  constructor(readonly flock: Flock) {
    this.maps = flock.page.folds.map((_, i) => new Map_(flock, i));
  }
  /** Whether everything that has to get home can. */
  reach(p: Point, fold: number): number {
    return this.maps[fold]!.from(p);
  }

  private to(p: Point): Wish {
    return { to: { x: Math.max(16, Math.min(WIDE - 16, p.x)), y: Math.max(16, Math.min(HIGH - 16, p.y)) } };
  }

  wish(): Wish {
    const { flock } = this;
    const { dog, page } = flock;
    if (flock.broken.size !== this.hurdles) {
      this.hurdles = flock.broken.size;
      this.maps.splice(0, this.maps.length, ...page.folds.map((_, i) => new Map_(flock, i)));
    }
    const loose = flock.sheep.filter(({ fold }) => fold === null);
    const byNear = (a: Sheep, b: Sheep): number => dist(a, dog) - dist(b, dog);

    const wolf = loose.find(({ kind, cover }) => kind === 'wolf' && cover > 0);
    if (wolf) {
      if (dist(wolf, dog) < 110) flock.bark();
      return this.to(wolf);
    }
    const shut = (page.cradles ?? []).findIndex((_, i) => !flock.opened.has(i));
    if (shut >= 0) {
      const cradle = page.cradles![shut]!;
      if (dist(cradle, dog) < 100) flock.bark();
      return this.to(cradle);
    }
    const ram = loose.find(({ kind }) => kind === 'ram');
    const hurdle = page.hurdles?.find((_, i) => !flock.broken.has(i));
    if (ram && (hurdle || !loose.some(({ kind }) => kind !== 'ram'))) return this.tease(ram, hurdle ? { x: (hurdle[0] + hurdle[2]) / 2, y: (hurdle[1] + hurdle[3]) / 2 } : null);

    const asleep = loose.filter((one) => one.asleep).sort(byNear)[0];
    if (asleep) {
      if (dist(asleep, dog) < 90) flock.bark();
      return this.to(asleep);
    }
    const ordinary = loose.filter(({ kind }) => kind === 'ewe' || kind === 'lamb');
    if (ordinary.length === 0) return this.lead(loose.find(({ kind }) => kind === 'black'));
    return this.drive(ordinary);
  }

  private drive(loose: Sheep[]): Wish {
    const { dog, page } = this.flock;
    // Whoever is furthest from home, and whoever is with them.
    const homeOf = (one: Sheep): number => Math.max(0, page.folds.findIndex(({ mark }) => !mark || mark === one.mark));
    const far = (one: Sheep): number => this.maps[homeOf(one)]!.from(one);
    const last = [...loose].sort((a, b) => (far(b) === far(a) ? 0 : far(b) - far(a)))[0]!;
    const map = this.maps[homeOf(last)]!;
    const next = map.ahead(last, 3);
    const long = dist(next, last) || 1;
    const behind = { x: last.x - ((next.x - last.x) / long) * 85, y: last.y - ((next.y - last.y) / long) * 85 };
    // Round, not through.
    const side = (dog.x - last.x) * (next.x - last.x) + (dog.y - last.y) * (next.y - last.y);
    if (side > 0 && dist(dog, last) < 230) {
      const cross = (dog.x - last.x) * (next.y - last.y) - (dog.y - last.y) * (next.x - last.x) > 0 ? 1 : -1;
      return this.to({ x: last.x + ((next.y - last.y) / long) * 190 * cross - ((next.x - last.x) / long) * 60, y: last.y - ((next.x - last.x) / long) * 190 * cross - ((next.y - last.y) / long) * 60 });
    }
    return this.to(behind);
  }

  private lead(black: Sheep | undefined): Wish {
    if (!black) return null;
    const { dog } = this.flock;
    const map = this.maps[0]!;
    if (dist(black, dog) > 240) {
      this.flock.bark();
      return this.to(black);
    }
    if (map.from(black) < 60) {
      const { x, y, w, h } = this.flock.page.folds[0]!;
      return this.to({ x: x + w / 2, y: y + h / 2 });
    }
    return this.to(map.ahead(black, 3));
  }

  /** Stand on the far side of where the ram should go, and get out of the way. */
  private tease(ram: Sheep, hurdle: Point | null): Wish {
    const { dog, page } = this.flock;
    if (ram.temper === 'charging' || (ram.temper === 'pawing' && ram.spell < 0.03)) {
      const long = Math.hypot(ram.vx, ram.vy) || 1;
      return this.to({ x: dog.x - (ram.vy / long) * 200, y: dog.y + (ram.vx / long) * 200 });
    }
    const { out, middle } = foldWalls(page.folds[0]!);
    const goal = hurdle ?? middle;
    // Which side of the hurdle to run at it from: the one the ram is on.
    const back = hurdle ? { x: Math.sign(ram.x - hurdle.x), y: 0 } : out;
    const straight = back.x !== 0 ? Math.abs(ram.y - goal.y) < 45 && (ram.x - goal.x) * back.x > 0 : Math.abs(ram.x - goal.x) < 45 && (ram.y - goal.y) * back.y > 0;
    const start = { x: goal.x + back.x * 170, y: goal.y + back.y * 170 };
    const aim = straight ? { x: goal.x - back.x * 60, y: goal.y - back.y * 60 } : !hurdle && this.maps[0]!.from(ram) > 420 ? this.maps[0]!.ahead(ram, 5) : start;
    const long = dist(aim, ram) || 1;
    return this.to({ x: ram.x + ((aim.x - ram.x) / long) * 200, y: ram.y + ((aim.y - ram.y) / long) * 200 });
  }
}

/** Run a page until it's finished, or until nobody would still be playing. `clumsy` is how late and how far off the dog is. */
export function work(flock: Flock, chance: () => number, clumsy = false, limit = 400): number {
  const collie = new Collie(flock);
  const off = clumsy ? 110 : 30;
  while (!flock.done && flock.time < limit) {
    const wish = collie.wish();
    const to = wish && 'to' in wish ? { to: { x: wish.to.x + (chance() - 0.5) * off, y: wish.to.y + (chance() - 0.5) * off } } : wish;
    for (let i = 0; i < (clumsy ? 24 : 6); i++) flock.step(to);
  }
  return flock.done ? flock.time : Infinity;
}
