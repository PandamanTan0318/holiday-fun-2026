import { FINDS, LAST } from './finds';
import { COAL, COINS, CRACKER, DEEP, EARTH, FIND, GAS, ICE, LIGHTS, OPEN, PIECES, PUDDING, STONE, STRATA, stratumAt, TOPS, WASSAIL, type Piece } from './strata';

export const WIDE = 19;
/** The column the cage goes up and down. */
export const SHAFT = 9;
/** Where the last find is, on its own in the bottom gallery. */
export const TREE = { x: SHAFT, y: DEEP - 3 } as const;
const HALL = { left: SHAFT - 4, right: SHAFT + 4, top: DEEP - 8, bottom: DEEP - 3 } as const;

export function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The ground, as it lies before anybody’s dug it. */
export interface Ground {
  readonly pieces: Piece[];
  /** Which find is where, by its place in `pieces`. */
  readonly finds: ReadonlyMap<number, string>;
  readonly boars: readonly { readonly x: number; readonly y: number }[];
  /** The ways in to the villas. */
  readonly doors: readonly number[];
}
export const place = (x: number, y: number): number => y * WIDE + x;

/** Lays down a whole pit. The same seed is always the same pit, and everything in it can be got to. */
export function lay(seed: number): Ground {
  for (let go = 0; ; go += 1) {
    const ground = tip(seed + go * 1_000_003);
    if (go > 50 || reachable(ground)) return ground;
  }
}
function tip(seed: number): Ground {
  const roll = dice(seed);
  const upTo = (n: number): number => Math.floor(roll() * n);
  const pieces: Piece[] = new Array<Piece>(DEEP * WIDE).fill(EARTH);
  const finds = new Map<number, string>();
  const boars: { x: number; y: number }[] = [];
  const doors: number[] = [];
  const at = (x: number, y: number): Piece => pieces[place(x, y)]!;
  const put = (x: number, y: number, piece: Piece): void => {
    pieces[place(x, y)] = piece;
  };
  for (let x = 0; x < WIDE; x += 1) put(x, 0, STONE);
  STRATA.forEach(({ rows, mix, id }, s) => {
    const top = TOPS[s]!;
    const free = (x: number, y: number): boolean => x >= 0 && x < WIDE && y >= top && y < top + rows && at(x, y) === EARTH && !(Math.abs(x - SHAFT) < 2 && y < top + 2);
    const area = rows * WIDE;
    const scatter = (piece: Piece, inHundred: number, clump: number): void => {
      let left = Math.round((area * inHundred) / 100);
      for (let tries = 0; left > 0 && tries < 4000; tries += 1) {
        let x = upTo(WIDE);
        let y = top + upTo(rows);
        for (let more = 1 + upTo(clump); more > 0 && left > 0; more -= 1) {
          if (free(x, y)) {
            put(x, y, piece);
            left -= 1;
          }
          if (roll() < 0.65) x += roll() < 0.5 ? -1 : 1;
          else y += roll() < 0.5 ? -1 : 1;
        }
      }
    };
    if (id === 'saturnalia') {
      // Villas: a room with stone round it, one door, and something nice inside.
      for (const [left, down] of [[1, 2], [12, 1], [2, 8], [11, 7]] as const) {
        const [wide, high] = [6, 4];
        const door = 1 + upTo(wide - 2);
        const under = roll() < 0.5;
        doors.push(place(left + door, top + down + (under ? high - 1 : 0)));
        for (let x = 0; x < wide; x += 1) {
          for (let y = 0; y < high; y += 1) {
            const wall = x === 0 || y === 0 || x === wide - 1 || y === high - 1;
            const isDoor = x === door && y === (under ? high - 1 : 0);
            put(left + x, top + down + y, wall && !isDoor ? STONE : isDoor ? EARTH : roll() < 0.34 ? COINS : roll() < 0.4 ? COAL : EARTH);
          }
        }
      }
    }
    if (id === 'misrule') {
      for (const row of [3, 6, 10]) {
        const x = 1 + upTo(WIDE - 6);
        const y = top + row;
        for (let i = 0; i < 4; i += 1) put(x + i, y, OPEN);
        boars.push({ x: x + 1, y });
      }
    }
    if (id === 'first') {
      for (let y = HALL.top; y <= HALL.bottom; y += 1) {
        const pull = y === HALL.top ? 2 : y === HALL.top + 1 ? 1 : 0;
        for (let x = HALL.left + pull; x <= HALL.right - pull; x += 1) put(x, y, OPEN);
      }
      for (let x = 0; x < WIDE; x += 1) for (const y of [DEEP - 2, DEEP - 1]) put(x, y, STONE);
    }
    // Finds go in early, spread out, so there’s always room for them.
    const spots: { x: number; y: number }[] = [];
    for (const find of FINDS) {
      if (find.in !== s || find.id === LAST) continue;
      let best = { x: 0, y: 0, far: -1 };
      for (let tries = 0; tries < 24; tries += 1) {
        const x = 1 + upTo(WIDE - 2);
        const y = top + 1 + upTo(rows - 2);
        if (!free(x, y) || Math.abs(x - SHAFT) < 2) continue;
        const far = Math.min(9, ...spots.map((spot) => Math.hypot(spot.x - x, spot.y - y)));
        if (far > best.far) best = { x, y, far };
      }
      if (best.far < 0) {
        for (let y = top + 1; best.far < 0 && y < top + rows - 1; y += 1) for (let x = 1; best.far < 0 && x < WIDE; x += 1) if (free(x, y)) best = { x, y, far: 0 };
      }
      put(best.x, best.y, FIND);
      finds.set(place(best.x, best.y), find.id);
      spots.push(best);
    }
    // Nothing gets in the way of a door, on either side.
    const clear = doors.flatMap((spot) => [spot, spot - WIDE, spot + WIDE]).filter((spot) => pieces[spot] === EARTH);
    for (const spot of clear) pieces[spot] = COAL;
    scatter(COAL, mix.coal ?? 0, 5);
    scatter(STONE, mix.stone ?? 0, 3);
    scatter(ICE, mix.ice ?? 0, 7);
    scatter(PUDDING, mix.pudding ?? 0, 2);
    scatter(GAS, mix.gas ?? 0, 1);
    scatter(CRACKER, mix.cracker ?? 0, 1);
    scatter(LIGHTS, mix.lights ?? 0, 1);
    scatter(WASSAIL, mix.wassail ?? 0, 1);
    scatter(COINS, mix.coins ?? 0, 2);
    for (const spot of clear) pieces[spot] = EARTH;
  });
  // Nothing’s walled in by loose stone, and nothing starts off falling.
  for (const spot of finds.keys()) {
    const y = Math.floor(spot / WIDE);
    if (STRATA[stratumAt(y)]!.id === 'saturnalia') continue;
    for (const next of [spot - 1, spot + 1, spot - WIDE, spot + WIDE]) if (pieces[next] === STONE && next >= WIDE && next < (DEEP - 2) * WIDE) pieces[next] = EARTH;
  }
  for (let spot = WIDE; spot < pieces.length - WIDE; spot += 1) if (pieces[spot] === PUDDING && pieces[spot + WIDE] === OPEN) pieces[spot] = EARTH;
  return { pieces, finds, boars, doors };
}

/** Whether every place that matters can be dug to without a cracker. */
export function reachable(ground: Ground): boolean {
  const seen = new Set<number>([place(SHAFT, 1)]);
  for (const spot of seen) {
    const x = spot % WIDE;
    for (const next of [x > 0 ? spot - 1 : -1, x < WIDE - 1 ? spot + 1 : -1, spot - WIDE, spot + WIDE]) {
      if (next >= WIDE && next < ground.pieces.length && ground.pieces[next] !== STONE) seen.add(next);
    }
  }
  return [...ground.finds.keys(), ...ground.doors, place(TREE.x, TREE.y)].every((spot) => seen.has(spot));
}

/** What she’s got with her. All of it can be made better at the top. */
export interface Kit {
  readonly drill: number;
  readonly flask: number;
  readonly sack: number;
  /** How far the lamp reaches, in pieces of ground. */
  readonly lamp: number;
}
export interface Way {
  readonly x: -1 | 0 | 1;
  readonly y: -1 | 0 | 1;
}
export interface Falling {
  readonly x: number;
  y: number;
  /** Seconds before it goes. */
  wait: number;
}
export interface Boar {
  x: number;
  readonly y: number;
  way: -1 | 1;
  mood: 'dozing' | 'pawing' | 'charging' | 'resting';
  time: number;
}
export interface Puff {
  readonly x: number;
  readonly y: number;
  left: number;
}
export interface Fuse {
  readonly x: number;
  readonly y: number;
  left: number;
}

export type News =
  | { readonly is: 'dug'; readonly x: number; readonly y: number; readonly piece: Piece }
  | { readonly is: 'full' | 'thud' | 'step' | 'smell' | 'hot' | 'coins' | 'lights' | 'stop' | 'out' | 'tired' | 'up' | 'tree'; readonly x: number; readonly y: number }
  | { readonly is: 'coal'; readonly kind: number; readonly x: number; readonly y: number }
  | { readonly is: 'find'; readonly id: string; readonly x: number; readonly y: number }
  | { readonly is: 'fizz' | 'bang' | 'wobble' | 'land' | 'puff' | 'charge' | 'crack'; readonly x: number; readonly y: number }
  | { readonly is: 'ouch'; readonly by: 'pudding' | 'gas' | 'cracker' | 'boar'; readonly x: number; readonly y: number }
  | { readonly is: 'fined'; readonly lumps: number; readonly x: number; readonly y: number };

export const PIES = 3;
/** Seconds to climb from one place to the next. */
const STEP = 0.135;
/** Seconds to dig a piece of ground that suits the drill. */
const DIG = 0.25;
const WOBBLE = 0.75;
const FALL = 7.5;
const FUSE = 1.5;
const PUFF = 2.4;

const NONE: readonly number[] = [0, 0, 0, 0, 0];

/** One pit, and everything going on in it. Nothing here knows about the screen. */
export class Pit {
  readonly finds: Map<number, string>;
  readonly seen: Uint8Array;
  readonly pieces: Piece[];
  x = SHAFT;
  y = 1;
  /** Where she’s going, and how far through it she is. */
  going: { readonly x: number; readonly y: number; readonly digs: boolean; readonly long: number; time: number } | null = null;
  facing: Way = { x: 1, y: 0 };
  tea: number;
  pies = PIES;
  /** Lumps in the sack, by kind of coal. */
  sack: number[] = [...NONE];
  coins = 0;
  crackers = 0;
  /** Seconds she can’t be hurt for. */
  safe = 0;
  falling: Falling[] = [];
  puffs: Puff[] = [];
  fuses: Fuse[] = [];
  boars: Boar[];
  /** The Puritan, while there’s one about. */
  warden: { x: number; y: number; away: number } | null = null;
  /** Set when the trip’s over. */
  over: 'asleep' | 'hurt' | 'climbed' | null = null;
  deepest = 0;
  private smelt = -1;
  private news: News[] = [];

  constructor(ground: Ground, public kit: Kit, saved?: { readonly pieces: readonly Piece[]; readonly seen: Uint8Array; readonly deepest: number }) {
    this.pieces = saved ? [...saved.pieces] : [...ground.pieces];
    this.finds = new Map([...ground.finds].filter(([spot]) => this.pieces[spot] === FIND));
    this.seen = saved ? saved.seen.slice() : new Uint8Array(this.pieces.length);
    this.boars = ground.boars.map(({ x, y }) => ({ x, y, way: 1, mood: 'dozing', time: 0 }));
    this.tea = kit.flask;
    this.deepest = saved?.deepest ?? 0;
    // Dug-out ground can’t have left a pudding in mid-air.
    for (let spot = WIDE; spot < this.pieces.length - WIDE; spot += 1) this.loosen(spot % WIDE, Math.floor(spot / WIDE), true);
    this.gallery(0);
    for (let s = 1; s <= this.deepest; s += 1) this.gallery(s);
  }

  at(x: number, y: number): Piece {
    return x < 0 || x >= WIDE || y < 0 || y >= DEEP ? STONE : this.pieces[place(x, y)]!;
  }
  get load(): number {
    return this.sack.reduce((sum, lumps) => sum + lumps, 0);
  }
  /** How far the lamp reaches here. */
  get reach(): number {
    return STRATA[stratumAt(this.y)]!.id === 'make-do' ? Math.max(1.6, this.kit.lamp * 0.62) : this.kit.lamp;
  }
  /** What the cage wants, in tea, to bring her up from here. */
  get home(): number {
    return homeFrom(this.y);
  }
  /** Where she is between places. */
  get spot(): { x: number; y: number } {
    if (!this.going) return { x: this.x, y: this.y };
    const { digs, time, long } = this.going;
    const through = Math.min(1, time / long);
    const along = digs ? Math.max(0, (through - 0.55) / 0.45) * 0.999 : through;
    return { x: this.x + (this.going.x - this.x) * along, y: this.y + (this.going.y - this.y) * along };
  }

  /** Starts a trip, at one of the galleries. */
  lower(stop: number, crackers: number): void {
    this.x = SHAFT;
    this.y = TOPS[Math.min(stop, this.deepest)]!;
    this.pieces[place(this.x, this.y)] = OPEN;
    this.going = null;
    this.tea = this.kit.flask;
    this.pies = PIES;
    this.sack = [...NONE];
    this.coins = 0;
    this.crackers = crackers;
    this.safe = 0.6;
    this.over = null;
    // Nothing’s left hanging over the cage.
    for (const { x, y, wait } of this.falling) if (x === SHAFT && wait > 0) this.pieces[place(x, y)] = OPEN;
    this.falling = this.falling.filter(({ x }) => x !== SHAFT);
    this.puffs = [];
    this.fuses = [];
    this.warden = null;
    this.smelt = -1;
    this.look();
  }
  /** Rings for the cage. Too little tea, and half the sack’s gone by the top. */
  ring(): 'home' | 'asleep' {
    this.going = null;
    const awake = this.tea >= this.home;
    this.tea = Math.max(0, this.tea - this.home);
    return awake ? 'home' : 'asleep';
  }
  /** What’s left of the sack after a bad end. */
  spill(): number {
    const before = this.load;
    this.sack = this.sack.map((lumps) => Math.ceil(lumps / 2));
    return before - this.load;
  }
  /** Lights one of her own crackers. */
  light(): boolean {
    if (this.over || this.crackers < 1 || this.fuses.some(({ x, y }) => x === this.x && y === this.y)) return false;
    this.crackers -= 1;
    this.fuses.push({ x: this.x, y: this.y, left: FUSE });
    this.tell({ is: 'fizz', x: this.x, y: this.y });
    return true;
  }
  heard(): News[] {
    const news = this.news;
    this.news = [];
    return news;
  }

  advance(seconds: number, way: Way | null): void {
    // Small steps, so nothing falls past anybody on a slow machine.
    for (let left = Math.min(seconds, 0.25); left > 1e-6 && !this.over; left -= 0.02) this.step(Math.min(left, 0.02), way);
  }

  private tell(news: News): void {
    this.news.push(news);
  }
  private step(seconds: number, way: Way | null): void {
    this.safe = Math.max(0, this.safe - seconds);
    if (!this.going && way && (way.x || way.y)) this.set(way);
    if (this.going) {
      this.going.time += seconds;
      if (this.going.time >= this.going.long) this.arrive();
    }
    if (this.over) return;
    this.dropPuddings(seconds);
    this.burnFuses(seconds);
    for (const puff of this.puffs) {
      puff.left -= seconds;
      if (Math.abs(puff.x - this.x) + Math.abs(puff.y - this.y) <= 1) this.hurt('gas');
    }
    this.puffs = this.puffs.filter(({ left }) => left > 0);
    this.runBoars(seconds);
    this.walkWarden(seconds);
    if (!this.over && this.tea <= 0) {
      this.tea = 0;
      this.over = 'asleep';
      this.tell({ is: 'tired', x: this.x, y: this.y });
    }
  }
  private set(way: Way): void {
    const x = this.x + way.x;
    const y = way.x ? this.y : this.y + way.y;
    this.facing = way.x ? { x: way.x, y: 0 } : { x: 0, y: way.y };
    if (y === 0 && x === SHAFT) {
      this.over = 'climbed';
      this.tell({ is: 'up', x, y });
      return;
    }
    const piece = this.at(x, y);
    if (piece === STONE) {
      this.going = { x: this.x, y: this.y, digs: true, long: 0.3, time: 0 };
      this.tell({ is: 'thud', x, y });
      return;
    }
    const hard = this.effort(piece, y);
    this.going = piece === OPEN ? { x, y, digs: false, long: STEP, time: 0 } : { x, y, digs: true, long: DIG * hard, time: 0 };
  }
  /** How much harder than it should be this is, with this drill. */
  private effort(piece: Piece, y: number): number {
    if (piece === ICE) return 0.7;
    const hard = STRATA[stratumAt(y)]!.hard / this.kit.drill;
    return Math.max(0.62, hard ** 1.9) * (piece === PUDDING ? 1.5 : 1);
  }
  private arrive(): void {
    const { x, y, digs } = this.going!;
    const way = { x: Math.sign(x - this.x), y: Math.sign(y - this.y) };
    this.going = null;
    if (x === this.x && y === this.y) return;
    if (digs) {
      const piece = this.at(x, y);
      this.tea -= Math.max(0.7, this.effort(piece, y));
      this.dig(x, y, way);
    } else {
      // Something’s fallen into the way.
      if (this.at(x, y) !== OPEN) return;
      // A bit more than the cage wants, so climbing home’s never the cheap way.
      this.tea -= way.y < 0 ? 0.25 : 0.12;
      this.tell({ is: 'step', x, y });
    }
    this.x = x;
    this.y = y;
    this.look();
    const stratum = stratumAt(y);
    if (stratum > this.deepest) {
      for (let s = this.deepest + 1; s <= stratum; s += 1) this.gallery(s);
      this.deepest = stratum;
      this.tell({ is: 'stop', x, y });
    }
    if (Math.abs(x - TREE.x) <= 1 && Math.abs(y - TREE.y) <= 1) this.tell({ is: 'tree', x, y });
    this.sniff();
  }
  private dig(x: number, y: number, way: { x: number; y: number }): void {
    const piece = this.at(x, y);
    const coal = STRATA[stratumAt(y)]!.coal;
    this.open(x, y);
    this.tell({ is: 'dug', x, y, piece });
    if (piece === COAL) {
      if (this.load < this.kit.sack) {
        this.sack[coal]! += 1;
        this.tell({ is: 'coal', kind: coal, x, y });
      } else if (this.sack.findIndex((lumps) => lumps > 0) < coal) {
        // Out with the cheapest, in with this.
        this.sack[this.sack.findIndex((lumps) => lumps > 0)]! -= 1;
        this.sack[coal]! += 1;
        this.tell({ is: 'coal', kind: coal, x, y });
      } else this.tell({ is: 'full', x, y });
    } else if (piece === COINS) {
      this.coins += Math.round(4 * STRATA[stratumAt(y)]!.hard ** 1.6);
      this.tell({ is: 'coins', x, y });
    } else if (piece === WASSAIL) {
      this.tea = Math.min(this.kit.flask, this.tea + this.kit.flask * 0.3);
      this.tell({ is: 'hot', x, y });
    } else if (piece === PUDDING) {
      this.tea = Math.min(this.kit.flask, this.tea + 2);
    } else if (piece === LIGHTS) {
      this.show(x, y, 5.5);
      this.tell({ is: 'lights', x, y });
    } else if (piece === GAS) {
      this.puffs.push({ x, y, left: PUFF });
      this.tell({ is: 'puff', x, y });
    } else if (piece === CRACKER) {
      this.fuses.push({ x, y, left: FUSE });
      this.tell({ is: 'fizz', x, y });
    } else if (piece === FIND) {
      const id = this.finds.get(place(x, y));
      this.finds.delete(place(x, y));
      if (id) this.tell({ is: 'find', id, x, y });
    } else if (piece === ICE) {
      let far = 0;
      while (far < 4 && this.at(x + way.x * (far + 1), y + way.y * (far + 1)) === ICE) {
        far += 1;
        this.open(x + way.x * far, y + way.y * far);
      }
      if (far > 0) this.tell({ is: 'crack', x: x + way.x * far, y: y + way.y * far });
    }
  }
  private open(x: number, y: number): void {
    this.pieces[place(x, y)] = OPEN;
    this.loosen(x, y - 1);
  }
  /** If that’s a pudding with nothing under it, it’s on its way. */
  private loosen(x: number, y: number, now = false): void {
    if (this.at(x, y) !== PUDDING || this.at(x, y + 1) !== OPEN) return;
    if (this.falling.some((other) => other.x === x && Math.abs(other.y - y) < 0.5)) return;
    this.falling.push({ x, y, wait: WOBBLE });
    if (!now) this.tell({ is: 'wobble', x, y });
  }
  private gallery(stratum: number): void {
    const top = TOPS[stratum]!;
    for (let x = SHAFT - 1; x <= SHAFT + 1; x += 1) {
      const piece = this.at(x, top);
      if (piece !== OPEN && piece !== FIND) this.open(x, top);
    }
    for (let y = 1; y <= top; y += 1) if (this.at(SHAFT, y) !== OPEN) this.open(SHAFT, y);
    for (let y = Math.max(1, top - 1); y <= top + 1; y += 1) this.show(SHAFT, y, 1.5);
  }
  private show(x: number, y: number, reach: number): void {
    const by = Math.ceil(reach);
    for (let dy = -by; dy <= by; dy += 1) {
      for (let dx = -by; dx <= by; dx += 1) {
        if (dx * dx + dy * dy > reach * reach || x + dx < 0 || x + dx >= WIDE || y + dy < 0 || y + dy >= DEEP) continue;
        this.seen[place(x + dx, y + dy)] = 1;
      }
    }
  }
  private look(): void {
    this.show(this.x, this.y, this.reach + 0.75);
  }
  /** Dilys can smell sprouts two pieces off. */
  private sniff(): void {
    let near = -1;
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) if (this.at(this.x + dx, this.y + dy) === GAS && Math.abs(dx) + Math.abs(dy) < 4) near = place(this.x + dx, this.y + dy);
    if (near >= 0 && near !== this.smelt) this.tell({ is: 'smell', x: near % WIDE, y: Math.floor(near / WIDE) });
    this.smelt = near;
  }
  get smells(): boolean {
    return this.smelt >= 0;
  }
  private hurt(by: 'pudding' | 'gas' | 'cracker' | 'boar'): void {
    if (this.safe > 0 || this.over) return;
    this.pies -= 1;
    this.safe = 1.6;
    this.tell({ is: 'ouch', by, x: this.x, y: this.y });
    if (this.pies > 0) return;
    this.over = 'hurt';
    this.tell({ is: 'out', x: this.x, y: this.y });
  }
  private dropPuddings(seconds: number): void {
    const down: Falling[] = [];
    const landed: { x: number; y: number }[] = [];
    for (const pudding of this.falling) {
      const { x } = pudding;
      if (pudding.wait > 0) {
        const y = pudding.y;
        // Somebody’s dug it out, blown it up, or pushed something under it.
        if (this.at(x, y) !== PUDDING || this.at(x, y + 1) !== OPEN) continue;
        pudding.wait -= seconds;
        if (pudding.wait <= 0) this.open(x, y);
        down.push(pudding);
        continue;
      }
      const from = Math.floor(pudding.y);
      pudding.y += FALL * seconds;
      const spot = this.spot;
      if (Math.abs(spot.x - x) < 0.6 && spot.y - pudding.y < 0.7 && spot.y - pudding.y > -0.5) {
        this.hurt('pudding');
        this.tell({ is: 'land', x, y: pudding.y });
        continue;
      }
      if (this.at(x, from + 1) !== OPEN) {
        landed.push({ x, y: from });
        continue;
      }
      down.push(pudding);
    }
    this.falling = down;
    for (const { x, y } of landed) {
      // Two can land at once. The second goes on top.
      let row = y;
      while (row > 0 && this.at(x, row) !== OPEN) row -= 1;
      if (row > 0) this.pieces[place(x, row)] = PUDDING;
      this.tell({ is: 'land', x, y: row });
    }
  }
  private burnFuses(seconds: number): void {
    const gone = this.fuses.filter((fuse) => (fuse.left -= seconds) <= 0);
    if (gone.length === 0) return;
    this.fuses = this.fuses.filter(({ left }) => left > 0);
    for (const { x, y } of gone) this.bang(x, y);
  }
  private bang(x: number, y: number): void {
    this.tell({ is: 'bang', x, y });
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        const far = Math.abs(dx) + Math.abs(dy);
        const [cx, cy] = [x + dx, y + dy];
        if (far > 2 || cx < 0 || cx >= WIDE || cy < 1 || cy >= DEEP - 2) continue;
        const piece = this.at(cx, cy);
        if (piece === CRACKER) {
          this.open(cx, cy);
          this.fuses.push({ x: cx, y: cy, left: 0.25 });
        } else if (piece === EARTH || piece === STONE || piece === PUDDING || piece === ICE || piece === GAS) this.open(cx, cy);
      }
    }
    this.show(x, y, 2.9);
    this.falling = this.falling.filter((pudding) => pudding.wait > 0 || Math.abs(pudding.x - x) + Math.abs(pudding.y - y) > 2);
    this.boars = this.boars.filter((boar) => Math.abs(boar.x - x) + Math.abs(boar.y - y) > 2);
    if (this.warden && Math.hypot(this.warden.x - x, this.warden.y - y) < 3) this.shoo();
    if (Math.abs(this.x - x) + Math.abs(this.y - y) <= 2) this.hurt('cracker');
  }
  private runBoars(seconds: number): void {
    for (const boar of this.boars) {
      if (Math.abs(boar.y - this.y) > 12) continue;
      boar.time -= seconds;
      if (boar.mood === 'charging') {
        const next = boar.x + boar.way * 6.5 * seconds;
        const edge = boar.way > 0 ? Math.ceil(next) : Math.floor(next);
        if (this.at(edge, boar.y) !== OPEN) {
          boar.x = edge - boar.way;
          boar.mood = 'resting';
          boar.time = 1.6;
          this.tell({ is: 'thud', x: edge, y: boar.y });
        } else boar.x = next;
      } else if (boar.mood === 'pawing') {
        if (boar.time <= 0) {
          boar.mood = 'charging';
          this.tell({ is: 'charge', x: boar.x, y: boar.y });
        }
      } else if (boar.time <= 0 && this.y === boar.y && Math.abs(this.x - boar.x) < 8 && this.clear(boar)) {
        boar.way = this.x < boar.x ? -1 : 1;
        boar.mood = 'pawing';
        boar.time = 0.75;
      } else if (boar.time <= 0) boar.mood = 'dozing';
      const spot = this.spot;
      if (boar.mood !== 'dozing' && Math.abs(spot.x - boar.x) < 0.75 && Math.abs(spot.y - boar.y) < 0.6) this.hurt('boar');
    }
  }
  private clear(boar: Boar): boolean {
    const from = Math.round(boar.x);
    const way = Math.sign(this.x - from);
    for (let x = from; x !== this.x; x += way) if (this.at(x, boar.y) !== OPEN) return false;
    return true;
  }
  private walkWarden(seconds: number): void {
    const stratum = stratumAt(this.y);
    if (STRATA[stratum]!.id !== 'banned') {
      this.warden = null;
      return;
    }
    if (!this.warden) {
      this.warden = { x: this.x < SHAFT ? WIDE : -1, y: TOPS[stratum]! + 3, away: 2 };
      return;
    }
    const { warden } = this;
    if (warden.away > 0) {
      warden.away -= seconds;
      return;
    }
    const spot = this.spot;
    const far = Math.hypot(spot.x - warden.x, spot.y - warden.y);
    if (far < 0.7) {
      let fine = Math.min(4, this.load);
      const lumps = fine;
      for (let kind = this.sack.length - 1; kind >= 0 && fine > 0; kind -= 1) {
        const taken = Math.min(fine, this.sack[kind]!);
        this.sack[kind]! -= taken;
        fine -= taken;
      }
      this.tell({ is: 'fined', lumps, x: this.x, y: this.y });
      this.shoo();
      return;
    }
    const pace = Math.min(far, 1.5 * seconds);
    warden.x += ((spot.x - warden.x) / far) * pace;
    warden.y += ((spot.y - warden.y) / far) * pace;
  }
  private shoo(): void {
    if (this.warden) this.warden = { x: this.x < SHAFT ? WIDE : -1, y: this.warden.y, away: 7 };
  }
}
export const homeFrom = (row: number): number => Math.ceil(row * 0.22);

export function readPieces(text: unknown): Piece[] | null {
  if (typeof text !== 'string' || text.length !== DEEP * WIDE) return null;
  const pieces = [...text] as Piece[];
  return pieces.every((piece) => PIECES.includes(piece)) ? pieces : null;
}
