import { AIR, GILT, Ground, HIGH, type Shape } from './ground';
import type { TitleId } from './titles';

/** Ticks to a second. */
export const RATE = 60;
export const LORDS = 10;
/** How tall a lord is, without the coronet. */
export const TALL = 14;
/** The furthest anybody can fall and keep their dignity. */
export const FALL = 62;
/** Either side of the middle of a woolsack that’s still woolsack. */
export const WOOL = 17;
const STEP = 6;
const STRIDE = 0.5;
const PULL = 0.1;
export const DOZEN = 13;
/** Longer than anybody needs. Then the House rises whether it likes it or not. */
export const LATE = RATE * 60 * 10;

export type Way = 1 | -1;
export interface Pool {
  readonly left: number;
  readonly right: number;
  /** The surface. */
  readonly top: number;
  readonly bottom: number;
}
/** Where things stand on a dish, and what there is to give. */
export interface Dish {
  readonly shapes: readonly Shape[];
  readonly tureen: { readonly x: number; readonly y: number; readonly way: Way };
  readonly door: { readonly x: number; readonly y: number };
  readonly pools?: readonly Pool[];
  readonly candles?: readonly { readonly x: number; readonly y: number }[];
  readonly titles: Partial<Readonly<Record<TitleId, number>>>;
}

export type State = 'waiting' | 'walking' | 'leaping' | 'bathing' | 'baking' | 'knocking' | 'mining' | 'sealed' | 'home' | 'gone';
export type Woe = 'fell' | 'wet' | 'singed' | 'over';
export interface Lord {
  readonly id: number;
  x: number;
  /** Where the feet are. */
  y: number;
  way: Way;
  state: State;
  vx: number;
  vy: number;
  /** The top of this leap. */
  peak: number;
  /** Ticks in this state. */
  since: number;
  /** Rolls laid so far. */
  rolls: number;
  robes: boolean;
  bath: boolean;
  rod: boolean;
  /** Given in mid-air, and put off until there’s a floor. */
  next: TitleId | null;
  woe: Woe | null;
}
export interface Thing {
  readonly x: number;
  /** Goes down if somebody digs underneath. */
  y: number;
}
export interface Candle extends Thing {
  lit: boolean;
}
/** `title` is null for sending a seal home. */
export interface Order {
  readonly tick: number;
  readonly lord: number;
  readonly title: TitleId | null;
}
/** Something taken away or put down, for whoever draws it. */
export type Mark =
  | { readonly kind: 'cut'; readonly left: number; readonly top: number; readonly right: number; readonly bottom: number; readonly circle: boolean }
  | { readonly kind: 'roll'; readonly x: number; readonly y: number };
export type Happening = { readonly what: 'out' | 'leap' | 'boing' | 'wool' | 'roll' | 'knock' | 'clang' | 'dig' | 'seal' | 'home' | 'snuff' | 'put' | 'splash' | 'bump' | Woe; readonly lord: number };

const LASTING: readonly TitleId[] = ['robes', 'bath', 'rod'];

/** One sitting. Nothing in it is left to chance, so the same orders always come to the same thing. */
export class House {
  readonly ground: Ground;
  readonly lords: Lord[] = [];
  readonly stools: Thing[] = [];
  readonly sacks: Thing[] = [];
  readonly candles: Candle[];
  readonly marks: Mark[] = [];
  readonly orders: Order[] = [];
  /** What’s happened since somebody last looked. */
  news: Happening[] = [];
  tick = 0;
  readonly left: Record<TitleId, number>;

  constructor(readonly dish: Dish) {
    this.ground = new Ground(dish.shapes);
    this.candles = (dish.candles ?? []).map((one) => ({ ...one, lit: true }));
    this.left = { seal: 0, rolls: 0, rod: 0, tin: 0, robes: 0, bath: 0, stool: 0, sack: 0, ...dish.titles };
    const { x, y, way } = dish.tureen;
    for (let id = 0; id < LORDS; id++) {
      this.lords.push({ id, x, y, way, state: 'waiting', vx: 0, vy: 0, peak: y, since: 0, rolls: 0, robes: false, bath: false, rod: false, next: null, woe: null });
    }
  }

  get home(): number {
    return this.lords.filter(({ state }) => state === 'home').length;
  }
  get gone(): number {
    return this.lords.filter(({ state }) => state === 'gone').length;
  }
  get over(): boolean {
    return this.home + this.gone === LORDS || this.tick >= LATE;
  }
  get given(): number {
    return this.orders.filter(({ title }) => title).length;
  }

  /** Why not, or null if there’s no reason. */
  refuses(lord: Lord, title: TitleId): string | null {
    if (this.left[title] <= 0) return 'There are none of those left.';
    if (lord.state === 'waiting' || lord.state === 'home' || lord.state === 'gone') return 'Not here at present.';
    if (lord.state === 'sealed') return 'Busy with a seal. Tap it to send it home.';
    if (LASTING.includes(title)) return lord[title as 'robes' | 'bath' | 'rod'] || (title === 'rod' && lord.state === 'knocking') ? 'Has one already.' : null;
    if (lord.state === 'bathing') return 'In the bath.';
    if (lord.next) return 'Has one coming, on landing.';
    if (title === 'rolls' && lord.state !== 'leaping' && lord.state !== 'baking' && this.blocked(lord.x + lord.way * 4, lord.y - 2, 0)) return 'No room for stairs here.';
    return (title === 'rolls' && lord.state === 'baking') || (title === 'tin' && lord.state === 'mining') ? 'Already at it.' : null;
  }
  give(id: number, title: TitleId): boolean {
    const lord = this.lords[id];
    if (!lord || this.refuses(lord, title)) return false;
    this.orders.push({ tick: this.tick, lord: id, title });
    this.left[title]--;
    if (LASTING.includes(title)) lord[title as 'robes' | 'bath' | 'rod'] = true;
    else if (lord.state === 'leaping') lord.next = title;
    else this.take(lord, title);
    return true;
  }
  /** Sends a seal home, and the lord goes back the way everybody else went. */
  relieve(id: number): boolean {
    const lord = this.lords[id];
    if (lord?.state !== 'sealed') return false;
    this.orders.push({ tick: this.tick, lord: id, title: null });
    lord.way = -lord.way as Way;
    this.become(lord, 'walking');
    this.say('splash', lord);
    return true;
  }

  step(): void {
    if (this.over) return;
    this.tick++;
    for (const thing of [...this.stools, ...this.sacks]) if (thing.y < HIGH + 40 && !this.ground.floor(thing.x, thing.y)) thing.y++;
    for (const lord of this.lords) {
      lord.since++;
      switch (lord.state) {
        case 'waiting':
          if (this.tick >= 50 + lord.id * 42) {
            lord.vy = -1;
            this.become(lord, 'leaping');
            this.say('out', lord);
          }
          break;
        case 'walking':
          this.walk(lord);
          break;
        case 'leaping':
          this.fly(lord);
          break;
        case 'bathing':
          this.float(lord);
          break;
        case 'baking':
          this.bake(lord);
          break;
        case 'knocking':
          this.knock(lord);
          break;
        case 'mining':
          this.mine(lord);
          break;
        case 'sealed':
          if (!this.ground.floor(lord.x, lord.y)) this.drop(lord);
          break;
        case 'home':
        case 'gone':
          continue;
      }
      this.meet(lord);
    }
  }

  private say(what: Happening['what'], lord: Lord): void {
    this.news.push({ what, lord: lord.id });
  }
  private become(lord: Lord, state: State): void {
    lord.state = state;
    lord.since = 0;
  }
  private leave(lord: Lord, woe: Woe): void {
    lord.woe = woe;
    this.become(lord, 'gone');
    this.say(woe, lord);
  }
  private take(lord: Lord, title: TitleId): void {
    if (title === 'rolls') {
      lord.rolls = 0;
      this.become(lord, 'baking');
    } else if (title === 'tin') this.become(lord, 'mining');
    else if (title === 'seal') {
      this.become(lord, 'sealed');
      this.say('seal', lord);
    } else {
      (title === 'stool' ? this.stools : this.sacks).push({ x: lord.x, y: lord.y });
      this.say('put', lord);
      this.become(lord, 'walking');
      if (title === 'stool') this.bound(lord);
    }
  }

  private leap(lord: Lord, vx: number, vy: number): void {
    lord.vx = vx;
    lord.vy = vy;
    lord.peak = lord.y;
    this.become(lord, 'leaping');
  }
  private drop(lord: Lord): void {
    this.leap(lord, 0, 0);
  }
  private bound(lord: Lord): void {
    this.leap(lord, lord.way, -2.95);
    this.say('boing', lord);
  }
  private turn(lord: Lord): void {
    lord.way = -lord.way as Way;
  }
  /** Whether there’s anything a lord would bump into, above what can be stepped over. */
  private blocked(x: number, y: number, from = 4): boolean {
    for (let up = from + 1; up <= TALL; up++) if (this.ground.wall(x, y - up)) return true;
    return false;
  }

  /** Gold in the way. The rod’s kept for something it can do. */
  private gilded(x: number, y: number): boolean {
    for (let up = 1; up <= TALL; up++) if (this.ground.at(x, y - up) === GILT) return true;
    return false;
  }

  private walk(lord: Lord): void {
    if (!this.ground.floor(lord.x, lord.y)) {
      // Somebody has had the floor away.
      let down = 1;
      while (down <= STEP && !this.ground.floor(lord.x, lord.y + down)) down++;
      if (down > STEP) return this.drop(lord);
      lord.y += down;
    }
    const x = lord.x + lord.way * STRIDE;
    for (const other of this.lords) {
      if (other.state === 'sealed' && Math.abs(other.y - lord.y) < TALL && Math.abs(other.x - x) < 9 && (other.x - lord.x) * lord.way > 0) return this.turn(lord);
    }
    let y = lord.y;
    while (this.ground.floor(x, y - 1) && lord.y - y <= STEP) y--;
    if (lord.y - y > STEP || this.blocked(x, y, 0)) {
      if (lord.rod && !this.gilded(x, lord.y)) {
        lord.rod = false;
        return this.become(lord, 'knocking');
      }
      return this.turn(lord);
    }
    if (y === lord.y) while (!this.ground.floor(x, y) && y - lord.y <= STEP) y++;
    if (y - lord.y > STEP) {
      lord.x = x;
      // Nobody leaps at a wall. They step off, and hope.
      for (let far = 1; far <= 16; far++) {
        if (!this.blocked(x + lord.way * far, y - 1 - STEP, 0)) continue;
        lord.x += lord.way * Math.min(3, far - 1);
        return this.drop(lord);
      }
      this.leap(lord, lord.way * 0.8, -1.5);
      return this.say('leap', lord);
    }
    const before = lord.x;
    lord.x = x;
    lord.y = y;
    for (const stool of this.stools) {
      if (Math.abs(stool.y - y) <= 4 && (before - stool.x) * lord.way < 0 && (x - stool.x) * lord.way >= 0) return this.bound(lord);
    }
  }

  private fly(lord: Lord): void {
    lord.vy = Math.min(lord.vy + PULL, lord.robes && lord.vy > 0 ? 0.5 : 3);
    const x = lord.x + lord.vx;
    if (lord.vx !== 0 && this.blocked(x, lord.y)) {
      lord.vx = -lord.vx;
      this.turn(lord);
    } else lord.x = x;
    // A toe on the edge is as good as a landing.
    if (lord.vy >= 0) while (this.ground.floor(lord.x, lord.y - 1) && lord.y > -40) lord.y = Math.ceil(lord.y) - 1;
    let far = lord.vy;
    while (far < 0) {
      const by = Math.max(far, -1);
      if (this.ground.wall(lord.x, lord.y + by - TALL)) {
        lord.vy = 0;
        break;
      }
      lord.y += by;
      far -= by;
    }
    lord.peak = Math.min(lord.peak, lord.y);
    while (far > 0) {
      const by = Math.min(far, 1);
      if (this.ground.floor(lord.x, lord.y + by)) {
        lord.y = Math.floor(lord.y + by);
        while (this.ground.floor(lord.x, lord.y - 1)) lord.y--;
        return this.land(lord);
      }
      lord.y += by;
      far -= by;
    }
  }
  private land(lord: Lord): void {
    const fell = lord.y - lord.peak;
    if (!lord.robes && fell > 24 && this.sacks.some((sack) => Math.abs(sack.x - lord.x) <= WOOL && Math.abs(sack.y - lord.y) <= 8)) {
      this.say('wool', lord);
      return this.leap(lord, 0, -1.3);
    }
    if (!lord.robes && fell > FALL) return this.leave(lord, 'fell');
    this.arrive(lord);
  }
  /** On dry land, and ready for whatever was promised on the way. */
  private arrive(lord: Lord): void {
    this.become(lord, 'walking');
    const { next } = lord;
    lord.next = null;
    if (next) this.take(lord, next);
  }

  private float(lord: Lord): void {
    const pool = this.pool(lord.x, lord.y + 1);
    if (!pool) return this.drop(lord);
    const x = lord.x + lord.way * 0.4;
    let y = lord.y;
    while (this.ground.floor(x, y - 1) && lord.y - y <= 9) y--;
    if (lord.y - y > 9 || this.blocked(x, y, 0)) return this.turn(lord);
    lord.x = x;
    if (y < lord.y) {
      lord.y = y;
      this.arrive(lord);
    }
  }
  private pool(x: number, y: number): Pool | undefined {
    return this.dish.pools?.find((pool) => x >= pool.left && x < pool.right && y > pool.top && y <= pool.bottom + 1);
  }

  private bake(lord: Lord): void {
    if (!this.ground.floor(lord.x, lord.y)) return this.drop(lord);
    if (lord.since % 14 !== 0) return;
    const x = lord.x + lord.way * 4;
    if (this.blocked(x, lord.y - 2, 0)) {
      this.say('bump', lord);
      this.turn(lord);
      return this.become(lord, 'walking');
    }
    const left = Math.floor(lord.way > 0 ? lord.x : lord.x - 8);
    this.ground.bake(left, lord.y - 2, left + 9, lord.y);
    this.marks.push({ kind: 'roll', x: left + 4.5, y: lord.y });
    lord.x = x;
    // Baking on the way up a hill.
    lord.y -= 2;
    while (this.ground.floor(lord.x, lord.y - 1)) lord.y--;
    this.say('roll', lord);
    if (++lord.rolls >= DOZEN) this.become(lord, 'walking');
  }

  private cut(left: number, top: number, right: number, bottom: number, circle = false): void {
    this.ground.clear(left, top, right, bottom, circle);
    this.marks.push({ kind: 'cut', left, top, right, bottom, circle });
  }
  private knock(lord: Lord): void {
    if (!this.ground.floor(lord.x, lord.y)) return this.drop(lord);
    if (lord.since % 4 !== 0) return;
    let ahead: number = AIR;
    for (let far = 1; far <= 10 && ahead !== GILT; far++) {
      for (let up = 1; up <= TALL; up++) {
        const what = this.ground.at(lord.x + lord.way * far, lord.y - up);
        if (what === GILT && far <= 6) ahead = GILT;
        else if (what !== AIR && ahead === AIR) ahead = what;
      }
    }
    if (ahead === GILT) {
      this.say('clang', lord);
      this.turn(lord);
      return this.become(lord, 'walking');
    }
    if (ahead === AIR) return this.become(lord, 'walking');
    const near = Math.floor(lord.x);
    if (lord.way > 0) this.cut(near, lord.y - TALL - 4, near + 7, lord.y);
    else this.cut(near - 6, lord.y - TALL - 4, near + 1, lord.y);
    lord.x += lord.way;
    if (lord.since % 16 === 0) this.say('knock', lord);
  }
  private mine(lord: Lord): void {
    if (lord.since % 5 !== 0) return;
    const [x, y] = [lord.x + lord.way * 1.5, lord.y + 1];
    if (this.ground.at(x, y) === GILT || this.ground.at(x + lord.way * 5, y - 6) === GILT) {
      this.say('clang', lord);
      this.turn(lord);
      return this.become(lord, 'walking');
    }
    this.cut(x - 10, y - 22, x + 10, y - 2, true);
    this.cut(x - 3, y - 6, x + 3, y);
    lord.x = x;
    lord.y = y;
    if (lord.since % 15 === 0) this.say('dig', lord);
    if (![0, 1, 2, 3].some((down) => this.ground.floor(x, y + down))) {
      // A hole the next one can’t miss.
      if (lord.way > 0) this.cut(x - 2, y - 8, x + 10, y + 4);
      else this.cut(x - 10, y - 8, x + 2, y + 4);
      this.drop(lord);
    }
  }

  /** Water, candles, and the way out. */
  private meet(lord: Lord): void {
    if (lord.state === 'gone' || lord.state === 'waiting') return;
    const { door } = this.dish;
    if ((lord.state === 'walking' || lord.state === 'leaping') && Math.abs(lord.x - door.x) <= 3 && Math.abs(lord.y - door.y) <= 8) {
      this.become(lord, 'home');
      return this.say('home', lord);
    }
    const pool = lord.state === 'bathing' ? undefined : this.pool(lord.x, lord.y - 2);
    if (pool) {
      if (!lord.bath) return this.leave(lord, 'wet');
      lord.y = pool.top;
      this.become(lord, 'bathing');
      this.say('splash', lord);
    }
    for (const candle of this.candles) {
      if (!candle.lit || Math.abs(candle.x - lord.x) > 3 || lord.y < candle.y - 13 || lord.y > candle.y + 2) continue;
      if (!lord.bath) return this.leave(lord, 'singed');
      candle.lit = false;
      this.say('snuff', lord);
    }
    if (lord.y > HIGH + 20) this.leave(lord, 'over');
  }
}

/** The same sitting again, up to a moment in it. */
export function replay(dish: Dish, orders: readonly Order[], until: number): House {
  const house = new House(dish);
  let at = 0;
  for (;;) {
    for (; at < orders.length && orders[at]!.tick === house.tick; at++) {
      const { lord, title } = orders[at]!;
      if (title) house.give(lord, title);
      else house.relieve(lord);
    }
    if (house.tick >= until || house.over) return house;
    house.step();
  }
}
