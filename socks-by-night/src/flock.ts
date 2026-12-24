import type { Page, Point, Segment } from './pages';

/** The field is always this big. The page decides which way up to hang it. */
export const WIDE = 1200;
export const HIGH = 800;
export const STEP = 1 / 60;

export type Kind = 'ewe' | 'lamb' | 'black' | 'ram' | 'wolf';
export type Mark = 'cross' | 'ring';

export interface Sheep {
  readonly id: number;
  readonly kind: Kind;
  readonly mark: Mark | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** From 0, eating, to 1, running for it. */
  fear: number;
  /** Seconds until it would go back where there has been a wolf. */
  shy: number;
  /** Under the snow until somebody barks. */
  asleep: boolean;
  /** Which fold it is in, and where it stands there. */
  fold: number | null;
  slot: number;
  /** Where it is ambling to, and how long until it thinks of somewhere else. */
  amble: Point;
  bored: number;
  onIce: boolean;
  /** How far it has walked, for its legs. */
  walked: number;
  /** The ram: getting ready, going, or seeing stars, and for how long. */
  temper: 'calm' | 'pawing' | 'charging' | 'dizzy';
  spell: number;
  /** Where the ram goes back to. */
  home: Point;
  /** The wolf: how much of the disguise is left. */
  cover: number;
}

export interface Dog {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds left of having been knocked over. */
  dizzy: number;
  /** Seconds until there is breath for another bark. */
  hoarse: number;
  /** From 0 to 1 over a wall, and 0 on the ground. */
  leap: number;
  walked: number;
}

export type News =
  | { readonly what: 'woken' | 'caught' | 'charging' | 'spooked' | 'gone'; readonly sheep: Sheep }
  /** `count` is how many are in once this one is, or how many have come out again. */
  | { readonly what: 'folded' | 'spilled'; readonly sheep: Sheep; readonly count: number }
  | { readonly what: 'bark' | 'sock' | 'tumble' | 'broken' | 'butted' | 'done' }
  | { readonly what: 'cradle'; readonly held: Cradle['holds'] };

export interface Cradle extends Point {
  readonly holds: 'baby' | 'cat' | 'sheep';
}

/** Where the dog has been asked to go: to a place, or in a direction. */
export type Wish = { readonly to: Point } | { readonly along: Point } | null;

const DOG_SPEED = 330;
/** How near the dog can come before a sheep minds. */
const MINDS = 165;
const BARK_REACH = 200;
const SHEEP_SIZE = 15;
const WALL_SIZE = 8;
const RAM_SEES = 250;

export const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, low: number, high: number): number => Math.max(low, Math.min(high, n));

/** Numbers that look like chance but are the same every time. */
export function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The nearest place to `p` on a line from `a` to `b`. */
export function nearest(p: Point, [ax, ay, bx, by]: Segment): Point {
  const dx = bx - ax;
  const dy = by - ay;
  const long = dx * dx + dy * dy;
  const along = long === 0 ? 0 : clamp(((p.x - ax) * dx + (p.y - ay) * dy) / long, 0, 1);
  return { x: ax + dx * along, y: ay + dy * along };
}

/** Something a sheep can't walk through. */
interface Barrier {
  readonly line: Segment;
  readonly size: number;
  /** The gate of a fold lets some in and nobody out. */
  readonly gate?: number;
  readonly hurdle?: number;
}

/** A way through, and the direction it goes in. */
interface Gap extends Point {
  readonly out: Point;
  readonly mark?: Mark;
}

export class Flock {
  readonly sheep: Sheep[] = [];
  readonly dog: Dog;
  /** Hurdles that the ram has been through. */
  readonly broken = new Set<number>();
  /** Cradles that have been barked at. */
  readonly opened = new Set<number>();
  sock: Point | null;
  time = 0;
  done = false;
  private news: News[] = [];
  private readonly chance: () => number;
  private readonly barriers: Barrier[] = [];
  private readonly gaps: Gap[] = [];
  private filled: number[];

  constructor(readonly page: Page, seed = 7) {
    this.chance = dice(seed);
    this.dog = { ...page.dog, vx: 0, vy: 0, dizzy: 0, hoarse: 0, leap: 0, walked: 0 };
    this.sock = page.sock ?? null;
    this.filled = page.folds.map(() => 0);
    for (const line of page.walls ?? []) this.barriers.push({ line, size: WALL_SIZE });
    (page.hurdles ?? []).forEach((line, hurdle) => this.barriers.push({ line, size: WALL_SIZE, hurdle }));
    for (const water of page.water ?? [])
      for (let i = 1; i < water.length; i++) this.barriers.push({ line: [water[i - 1]!.x, water[i - 1]!.y, water[i]!.x, water[i]!.y], size: 24 });
    for (const { x, y, r } of page.trees ?? []) this.barriers.push({ line: [x, y, x, y], size: r });
    for (const { x, y, w, h } of page.houses ?? []) {
      const middle = y + h / 2;
      this.barriers.push({ line: [x + h / 2, middle, x + w - h / 2, middle], size: h / 2 });
    }
    page.folds.forEach((fold, i) => {
      const { walls, gate, out, middle } = foldWalls(fold);
      for (const line of walls) this.barriers.push({ line, size: WALL_SIZE });
      this.barriers.push({ line: gate, size: WALL_SIZE, gate: i });
      this.gaps.push({ ...middle, out: { x: -out.x, y: -out.y }, mark: fold.mark });
    });
    for (const gap of page.gaps ?? []) this.gaps.push(gap);
    page.flock.forEach((one, id) => this.add(one, id));
  }

  private add(one: Page['flock'][number], id: number): Sheep {
    const { x, y } = one;
    const sheep: Sheep = {
      id, x, y, kind: one.kind ?? 'ewe', mark: one.mark ?? null, vx: 0, vy: 0, fear: 0, shy: 0, asleep: one.asleep ?? false,
      fold: null, slot: 0, amble: { x, y }, bored: this.chance() * 3, onIce: false, walked: this.chance() * 50, temper: 'calm', spell: 0, home: { x, y }, cover: 2,
    };
    this.sheep.push(sheep);
    return sheep;
  }

  /** How many there should be, the one in the cradle included. The wolf is nobody's. */
  get wanted(): number {
    return this.page.flock.filter(({ kind }) => kind !== 'wolf').length + (this.page.cradles ?? []).filter(({ holds }) => holds === 'sheep').length;
  }
  get counted(): number {
    return this.sheep.filter(({ fold }) => fold !== null).length;
  }
  /** What has happened since this was last asked. */
  heard(): News[] {
    const news = this.news;
    this.news = [];
    return news;
  }

  /** Whether a sheep standing here would be in something. */
  blocked(p: Point, mark: Mark | null = null): boolean {
    if (p.x < 30 || p.y < 30 || p.x > WIDE - 30 || p.y > HIGH - 30) return true;
    return this.barriers.some((barrier) => this.solid(barrier, mark) && dist(p, nearest(p, barrier.line)) < barrier.size + SHEEP_SIZE);
  }
  private solid(barrier: Barrier, mark: Mark | null): boolean {
    if (barrier.hurdle !== undefined) return !this.broken.has(barrier.hurdle);
    if (barrier.gate === undefined) return true;
    const wants = this.page.folds[barrier.gate]!.mark;
    return wants !== undefined && wants !== mark;
  }

  bark(): boolean {
    const { dog } = this;
    if (this.done || dog.hoarse > 0 || dog.dizzy > 0) return false;
    dog.hoarse = 0.55;
    this.news.push({ what: 'bark' });
    for (const one of [...this.sheep]) {
      const far = dist(one, dog);
      if (one.fold !== null || far > BARK_REACH) continue;
      if (one.asleep) {
        if (far > 140) continue;
        one.asleep = false;
        one.fear = 0.8;
        this.news.push({ what: 'woken', sheep: one });
        continue;
      }
      if (one.kind === 'ram' || one.kind === 'black') continue;
      const near = 1 - far / BARK_REACH;
      one.fear = Math.max(one.fear, 0.45 + near * 0.55);
      // Nobody runs quite the same way from a noise, so barking at a flock spreads it out.
      const turn = Math.atan2(one.y - dog.y, one.x - dog.x) + (this.chance() - 0.5) * 1.6;
      one.vx += Math.cos(turn) * 95 * (0.4 + near);
      one.vy += Math.sin(turn) * 95 * (0.4 + near);
      if (one.kind === 'wolf' && one.cover > 0 && far < 125) {
        one.cover--;
        this.news.push({ what: one.cover > 0 ? 'spooked' : 'caught', sheep: one });
      }
    }
    (this.page.cradles ?? []).forEach((cradle, i) => {
      if (this.opened.has(i) || dist(cradle, dog) > 125) return;
      this.opened.add(i);
      this.news.push({ what: 'cradle', held: cradle.holds });
      if (cradle.holds !== 'sheep') return;
      const out = this.add({ x: cradle.x, y: cradle.y + 34, kind: 'lamb' }, 100 + i);
      out.fear = 0.7;
    });
    return true;
  }

  /** One sixtieth of a second. */
  step(wish: Wish): void {
    if (!this.done) this.time += STEP;
    this.moveDog(this.done ? null : wish);
    for (const one of this.sheep) {
      if (one.asleep) continue;
      one.shy = Math.max(0, one.shy - STEP);
      if (one.fold !== null) this.rest(one);
      else if (one.kind === 'ram') this.moveRam(one);
      else if (one.kind === 'wolf' && one.cover <= 0) this.runAway(one);
      else this.moveSheep(one);
    }
    this.enter();
    for (let i = this.sheep.length - 1; i >= 0; i--) {
      const one = this.sheep[i]!;
      if (one.kind !== 'wolf' || one.cover > 0 || (one.x > -50 && one.x < WIDE + 50)) continue;
      this.sheep.splice(i, 1);
      this.news.push({ what: 'gone', sheep: one });
    }
    if (this.sock && dist(this.sock, this.dog) < 38) {
      this.sock = null;
      this.news.push({ what: 'sock' });
    }
    if (!this.done && this.counted === this.wanted) {
      this.done = true;
      this.news.push({ what: 'done' });
    }
  }

  private icy(p: Point): boolean {
    return (this.page.ice ?? []).some(({ x, y, rx, ry }) => ((p.x - x) / rx) ** 2 + ((p.y - y) / ry) ** 2 < 1);
  }

  private moveDog(wish: Wish): void {
    const { dog } = this;
    dog.hoarse = Math.max(0, dog.hoarse - STEP);
    let wantX = 0;
    let wantY = 0;
    if (dog.dizzy > 0) dog.dizzy = Math.max(0, dog.dizzy - STEP);
    else if (wish && 'to' in wish) {
      const far = dist(wish.to, dog);
      // Slower the nearer it is, so that a hand can creep up on a sheep.
      const speed = far < 4 ? 0 : Math.min(DOG_SPEED, far * 4.5);
      wantX = ((wish.to.x - dog.x) / (far || 1)) * speed;
      wantY = ((wish.to.y - dog.y) / (far || 1)) * speed;
    } else if (wish) {
      const long = Math.max(1, Math.hypot(wish.along.x, wish.along.y));
      wantX = (wish.along.x / long) * DOG_SPEED * 0.85;
      wantY = (wish.along.y / long) * DOG_SPEED * 0.85;
    }
    const grip = dog.dizzy > 0 ? 3 : this.icy(dog) ? 2.6 : 11;
    dog.vx += (wantX - dog.vx) * Math.min(1, grip * STEP);
    dog.vy += (wantY - dog.vy) * Math.min(1, grip * STEP);
    dog.x = clamp(dog.x + dog.vx * STEP, 14, WIDE - 14);
    dog.y = clamp(dog.y + dog.vy * STEP, 14, HIGH - 14);
    const speed = Math.hypot(dog.vx, dog.vy);
    dog.walked += speed * STEP;
    // Walls are for sheep. The dog goes over.
    let over = 0;
    for (const barrier of this.barriers) {
      if (barrier.gate !== undefined || (barrier.hurdle !== undefined && this.broken.has(barrier.hurdle))) continue;
      const reach = barrier.size + 26;
      over = Math.max(over, 1 - dist(dog, nearest(dog, barrier.line)) / reach);
    }
    dog.leap += (clamp(over * 1.6, 0, 1) - dog.leap) * Math.min(1, 14 * STEP);
  }

  private moveSheep(one: Sheep): void {
    const { dog } = this;
    const ox = one.x - dog.x;
    const oy = one.y - dog.y;
    const far = Math.hypot(ox, oy) || 1;
    const rush = Math.min(1, Math.hypot(dog.vx, dog.vy) / DOG_SPEED);
    const minds = MINDS * (0.72 + 0.28 * rush);
    let goX = 0;
    let goY = 0;
    let push = 0;

    if (one.kind === 'black') {
      // Does the opposite of what a dog is for.
      const hears = dog.hoarse > 0 ? 620 : 270;
      if (far < hears && far > 46) {
        push = dog.hoarse > 0 || one.fear > 0.5 ? 0.75 : 0.45;
        goX -= (ox / far) * push * 1.6;
        goY -= (oy / far) * push * 1.6;
      }
      one.fear += (push - one.fear) * Math.min(1, (push > one.fear ? 8 : 0.6) * STEP);
    } else {
      if (far < minds) {
        push = (1 - far / minds) * (0.55 + 0.45 * rush);
        goX += (ox / far) * (0.35 + push) * 1.9;
        goY += (oy / far) * (0.35 + push) * 1.9;
      }
      const wants = push > 0 ? clamp(0.25 + push * 1.25, 0, 1) : 0;
      one.fear += (wants - one.fear) * Math.min(1, (wants > one.fear ? 9 : 0.75) * STEP);
    }

    // The others.
    let near = 0;
    let midX = 0;
    let midY = 0;
    let withX = 0;
    let withY = 0;
    for (const other of this.sheep) {
      if (other === one || other.asleep || other.fold !== null) continue;
      const dx = one.x - other.x;
      const dy = one.y - other.y;
      const gap = Math.hypot(dx, dy) || 0.01;
      if (gap < 36) {
        const shove = (1 - gap / 36) * 1.7;
        goX += (dx / gap) * shove;
        goY += (dy / gap) * shove;
      }
      if (other.kind === 'ram' && other.temper === 'charging' && gap < 90) one.fear = Math.max(one.fear, 0.7);
      if (gap > 230 || other.kind === 'ram' || other.kind === 'black' || other.mark !== one.mark) continue;
      near++;
      midX += other.x;
      midY += other.y;
      withX += other.vx;
      withY += other.vy;
    }
    if (near > 0 && one.kind !== 'black') {
      const mx = midX / near - one.x;
      const my = midY / near - one.y;
      const long = Math.hypot(mx, my) || 1;
      const together = (one.kind === 'lamb' ? 0.75 : 0.2 + one.fear * 0.45) * Math.min(1, long / 60);
      goX += (mx / long) * together;
      goY += (my / long) * together;
      goX += (withX / near / 150) * one.fear * 0.5;
      goY += (withY / near / 150) * one.fear * 0.5;
    }

    // A frightened sheep will take a way out if it's more or less the way it was going.
    if (one.fear > 0.12 && one.shy === 0)
      for (const gap of this.gaps) {
        if (gap.mark && gap.mark !== one.mark) continue;
        const dx = gap.x - one.x;
        const dy = gap.y - one.y;
        const away = Math.hypot(dx, dy);
        if (away > 105 || away < 1) continue;
        const pull = (goX * dx + goY * dy) / away;
        const through = goX * gap.out.x + goY * gap.out.y;
        // Folds only pull inwards. A gap in a wall works from both sides.
        if (pull <= 0 && through <= 0) continue;
        const side = gap.mark || gap.out.x !== 0 || gap.out.y !== 0 ? 1 : 0;
        goX += (dx / away) * 0.7 + gap.out.x * side * 0.35;
        goY += (dy / away) * 0.7 + gap.out.y * side * 0.35;
      }

    // Nothing to worry about, so amble.
    if (one.fear < 0.12) {
      one.bored -= STEP;
      if (one.bored <= 0) {
        one.bored = 2 + this.chance() * 5;
        const turn = this.chance() * Math.PI * 2;
        const long = this.chance() * 55;
        one.amble = { x: one.x + Math.cos(turn) * long, y: one.y + Math.sin(turn) * long };
        if (one.kind === 'wolf') {
          const prey = this.sheep.filter(({ kind, fold, asleep }) => kind !== 'wolf' && fold === null && !asleep).sort((a, b) => dist(a, one) - dist(b, one))[0];
          if (prey) one.amble = { x: prey.x, y: prey.y };
        }
      }
      const dx = one.amble.x - one.x;
      const dy = one.amble.y - one.y;
      const long = Math.hypot(dx, dy);
      if (long > 8) {
        goX += (dx / long) * 0.5;
        goY += (dy / long) * 0.5;
      }
    }

    const long = Math.hypot(goX, goY);
    const top = (one.kind === 'lamb' ? 26 : 22) + 128 * one.fear;
    const speed = Math.min(1, long) * top;
    const wantX = long > 0.05 ? (goX / long) * speed : 0;
    const wantY = long > 0.05 ? (goY / long) * speed : 0;
    this.travel(one, wantX, wantY, 7);
  }

  /** Go as fast as the ground allows, and no further than what is in the way. */
  private travel(one: Sheep, wantX: number, wantY: number, grip: number): void {
    one.onIce = this.icy(one);
    const hold = Math.min(1, (one.onIce ? 0.95 : grip) * STEP);
    one.vx += (wantX - one.vx) * hold;
    one.vy += (wantY - one.vy) * hold;
    one.x += one.vx * STEP;
    one.y += one.vy * STEP;
    one.walked += Math.hypot(one.vx, one.vy) * STEP;
    this.keepOut(one, true);
  }

  /** Push it back out of walls and water. Says what it ran into. */
  private keepOut(one: Sheep, slide = false): Barrier | 'edge' | null {
    let hit: Barrier | 'edge' | null = null;
    for (const barrier of this.barriers) {
      if (!this.solid(barrier, one.mark) && !(one.shy > 0 && barrier.gate !== undefined)) continue;
      const at = nearest(one, barrier.line);
      const dx = one.x - at.x;
      const dy = one.y - at.y;
      const gap = Math.hypot(dx, dy);
      const least = barrier.size + SHEEP_SIZE;
      if (gap >= least) continue;
      hit = barrier;
      const nx = gap > 0.001 ? dx / gap : 0;
      const ny = gap > 0.001 ? dy / gap : 1;
      one.x = at.x + nx * least;
      one.y = at.y + ny * least;
      const into = one.vx * nx + one.vy * ny;
      if (into < 0) {
        const bounce = one.onIce ? 1.5 : 1;
        one.vx -= nx * into * bounce;
        one.vy -= ny * into * bounce;
        if (slide && !one.onIce) {
          // Pushed at a wall, it goes along it instead of standing there.
          const along = one.vx * -ny + one.vy * nx;
          const way = Math.sign(along) || 1;
          one.vx += -ny * way * -into * 0.8;
          one.vy += nx * way * -into * 0.8;
        }
      }
    }
    // Room is left along the edge for the dog to get behind.
    const x = clamp(one.x, 44, WIDE - 44);
    const y = clamp(one.y, 44, HIGH - 44);
    if (x !== one.x) one.vx = 0;
    if (y !== one.y) one.vy = 0;
    if (x !== one.x || y !== one.y) hit ??= 'edge';
    one.x = x;
    one.y = y;
    return hit;
  }

  /** In the fold: walk to an empty place and stand there. */
  private rest(one: Sheep): void {
    const place = slotIn(this.page.folds[one.fold!]!, one.slot);
    const dx = place.x - one.x;
    const dy = place.y - one.y;
    const far = Math.hypot(dx, dy);
    one.fear = Math.max(0, one.fear - STEP);
    one.temper = 'calm';
    const speed = far < 3 ? 0 : Math.min(95, far * 3);
    one.vx += ((far ? dx / far : 0) * speed - one.vx) * 0.15;
    one.vy += ((far ? dy / far : 0) * speed - one.vy) * 0.15;
    one.x += one.vx * STEP;
    one.y += one.vy * STEP;
    one.onIce = false;
    one.walked += Math.hypot(one.vx, one.vy) * STEP;
  }

  private moveRam(ram: Sheep): void {
    const { dog } = this;
    const far = dist(ram, dog);
    ram.spell = Math.max(0, ram.spell - STEP);
    if (ram.temper === 'calm') {
      // Left alone, it comes back out of corners.
      const back = far > RAM_SEES ? dist(ram, ram.home) : 0;
      this.travel(ram, back > 12 ? ((ram.home.x - ram.x) / back) * 70 : 0, back > 12 ? ((ram.home.y - ram.y) / back) * 70 : 0, 5);
      if (far < RAM_SEES && ram.spell === 0 && dog.dizzy === 0 && !this.done) {
        ram.temper = 'pawing';
        ram.spell = 0.85;
      }
      return;
    }
    if (ram.temper === 'pawing') {
      this.travel(ram, 0, 0, 6);
      ram.amble = { x: dog.x, y: dog.y };
      if (ram.spell > 0) return;
      const { way, far: goes } = this.ramWay(ram);
      ram.vx = Math.cos(way) * 400;
      ram.vy = Math.sin(way) * 400;
      ram.temper = 'charging';
      ram.spell = Math.min(1.05, goes / 400);
      this.news.push({ what: 'charging', sheep: ram });
      return;
    }
    if (ram.temper === 'dizzy') {
      this.travel(ram, 0, 0, 5);
      if (ram.spell === 0) {
        ram.temper = 'calm';
        ram.spell = 0.6;
      }
      return;
    }
    const { vx, vy } = ram;
    ram.x += vx * STEP;
    ram.y += vy * STEP;
    ram.walked += Math.hypot(vx, vy) * STEP;
    const hit = this.keepOut(ram);
    if (far < 34 && dog.dizzy === 0) {
      dog.dizzy = 1.1;
      dog.vx = vx * 1.1;
      dog.vy = vy * 1.1;
      this.news.push({ what: 'tumble' });
      ram.temper = 'dizzy';
      ram.spell = 1.6;
    } else if (hit) {
      if (hit !== 'edge' && hit.hurdle !== undefined) {
        this.broken.add(hit.hurdle);
        this.news.push({ what: 'broken' });
      } else this.news.push({ what: 'butted' });
      ram.temper = 'dizzy';
      ram.spell = 1.8;
      ram.vx = -vx * 0.2;
      ram.vy = -vy * 0.2;
    } else if (ram.spell === 0) {
      ram.temper = 'calm';
      ram.spell = 0.7;
    }
    // It settles for wherever it ends up, as long as that isn't a corner.
    if (ram.temper !== 'charging') ram.home = { x: clamp(ram.x, 130, WIDE - 130), y: clamp(ram.y, 130, HIGH - 130) };
  }

  /** At the dog, or at a gate or a fence if one is more or less behind the dog. Rams can't leave them alone. */
  private ramWay(ram: Sheep): { way: number; far: number } {
    const at = Math.atan2(ram.amble.y - ram.y, ram.amble.x - ram.x);
    const tempting: Point[] = (this.page.hurdles ?? []).filter((_, i) => !this.broken.has(i)).map(([ax, ay, bx, by]) => ({ x: (ax + bx) / 2, y: (ay + by) / 2 }));
    for (const fold of this.page.folds) {
      const { out, middle } = foldWalls(fold);
      if ((ram.x - middle.x) * out.x + (ram.y - middle.y) * out.y > 20) tempting.push({ x: middle.x - out.x * 40, y: middle.y - out.y * 40 });
    }
    let way = at;
    let far = dist(ram.amble, ram) + 110;
    let least = 0.45;
    for (const thing of tempting) {
      if (dist(thing, ram) > 420) continue;
      const to = Math.atan2(thing.y - ram.y, thing.x - ram.x);
      const off = Math.abs(Math.atan2(Math.sin(to - at), Math.cos(to - at)));
      if (off >= least) continue;
      least = off;
      way = to;
      far = 420;
    }
    return { way, far };
  }

  /** Found out, and off over the nearest side. */
  private runAway(wolf: Sheep): void {
    const way = wolf.x < WIDE / 2 ? -1 : 1;
    wolf.fear = 1;
    wolf.vx += (way * 330 - wolf.vx) * 0.08;
    wolf.vy *= 0.96;
    wolf.x += wolf.vx * STEP;
    wolf.y += wolf.vy * STEP;
    wolf.walked += Math.abs(wolf.vx) * STEP;
  }

  /** Whoever has walked into a fold belongs there. Nearly always. */
  private enter(): void {
    for (const one of this.sheep) {
      if (one.fold !== null || one.asleep || one.shy > 0 || (one.kind === 'wolf' && one.cover <= 0)) continue;
      const at = this.page.folds.findIndex(({ x, y, w, h }) => one.x > x + 6 && one.x < x + w - 6 && one.y > y + 6 && one.y < y + h - 6);
      if (at < 0) continue;
      const fold = this.page.folds[at]!;
      if (fold.mark && fold.mark !== one.mark) continue;
      if (one.kind === 'wolf') {
        // Too late.
        if (this.done) continue;
        this.spill(at, one);
        return;
      }
      one.fold = at;
      one.slot = this.filled[at]!++;
      this.news.push({ what: 'folded', sheep: one, count: this.counted });
    }
  }

  /** There's a wolf in here! Everybody out. */
  private spill(at: number, wolf: Sheep): void {
    const { out, middle } = foldWalls(this.page.folds[at]!);
    let i = 0;
    for (const one of this.sheep) {
      if (one.fold !== at) continue;
      one.fold = null;
      const aside = ((i % 5) - 2) * 32;
      const away = 60 + Math.floor(i / 5) * 32;
      one.x = middle.x + out.x * away + out.y * aside;
      one.y = middle.y + out.y * away + out.x * aside;
      one.vx = out.x * 260 + (this.chance() - 0.5) * 240;
      one.vy = out.y * 260 + (this.chance() - 0.5) * 240;
      one.fear = 1;
      one.shy = 5;
      this.keepOut(one);
      i++;
    }
    this.filled[at] = 0;
    wolf.cover = 0;
    this.news.push({ what: 'spilled', sheep: wolf, count: i });
  }
}

type Fold = Page['folds'][number];

/** The walls of a fold, with a gate in the middle of one side. */
export function foldWalls({ x, y, w, h, gate, wide = 110 }: Fold): { walls: Segment[]; gate: Segment; out: Point; middle: Point } {
  const r = x + w;
  const b = y + h;
  const sides: Record<Fold['gate'], Segment> = { top: [x, y, r, y], bottom: [x, b, r, b], left: [x, y, x, b], right: [r, y, r, b] };
  const walls = (Object.keys(sides) as Fold['gate'][]).filter((side) => side !== gate).map((side) => sides[side]);
  const [ax, ay, bx, by] = sides[gate];
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const half = wide / 2;
  const across = ax === bx ? { x: 0, y: half } : { x: half, y: 0 };
  walls.push([ax, ay, mx - across.x, my - across.y], [mx + across.x, my + across.y, bx, by]);
  const out = { top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[gate];
  return { walls, gate: [mx - across.x, my - across.y, mx + across.x, my + across.y], out, middle: { x: mx, y: my } };
}

/** Places to stand, the ones furthest from the gate first. */
export function slotIn({ x, y, w, h, gate, stable }: Fold, slot: number): Point {
  // Somebody is already at the back of the stable.
  const kept = stable ? 126 : 0;
  const across = gate === 'left' || gate === 'right';
  const wide = across ? h : w;
  const deep = across ? w : h;
  const row = Math.max(1, Math.floor((wide - 44) / 36) + 1);
  const rows = Math.max(1, Math.floor((deep - kept - 60) / 30) + 1);
  const place = slot % (row * rows);
  const gap = row > 1 ? (wide - 52) / (row - 1) : 0;
  const along = 26 + (place % row) * gap;
  const back = 28 + kept + Math.floor(place / row) * 30;
  if (gate === 'left') return { x: x + w - back, y: y + along };
  if (gate === 'right') return { x: x + back, y: y + along };
  return { x: x + along, y: gate === 'top' ? y + h - back : y + back };
}
