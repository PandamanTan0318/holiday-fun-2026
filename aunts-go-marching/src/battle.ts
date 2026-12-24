import { AUNTS, type AuntId, type Flavour } from './aunts';
import { ACROSS, along, carpetOf, DOWN, lengthOf, REUNION, toughAt, waveOf, type House } from './houses';
import { at, costOfNext, THINGS, type Branch, type Level, type Stats, type ThingId } from './things';

/** Seconds in a step. The same steps always give the same evening. */
export const STEP = 1 / 30;
/** How many kisses a face has room for. */
export const FACE = 10;
/** Seconds before the baby can be shown again. */
export const BABY_REST = 40;
export const BABY_HOLD = 3.5;
/** Dances an aunt has in her, and the seconds she is left alone after a cat. Nobody can be kept for ever. */
export const DANCES = 3;
const WARY = 1.5;
const BABY_FUSS = 12;
/** For letting the next lot in before the last are dealt with. */
export const EARLY = 15;
const NEAR = 1.7;
const FLIGHT = 0.28;

export interface Visitor {
  readonly key: number;
  readonly kind: AuntId;
  readonly way: number;
  readonly most: number;
  /** Fuss still wanted. */
  fuss: number;
  /** Tiles along her way. */
  gone: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** Seconds left of standing still, dancing backwards, and being slow. */
  held: number;
  waltz: number;
  slowed: number;
  slowBy: number;
  /** Seconds until she can be stopped in her tracks again. */
  wary: number;
  /** Waltzes so far. */
  danced: number;
  /** The chair she is in, and the tiles of those she has been in. */
  seat: number | null;
  readonly tried: string[];
  /** Fuss on its way to her. */
  promised: number;
  /** When something was last done for her. */
  touched: number;
}
export interface Placed {
  readonly key: number;
  readonly kind: ThingId;
  readonly x: number;
  readonly y: number;
  level: Level;
  branch: Branch;
  spent: number;
  /** Put down since the last knock at the door, so it can go back for nothing. */
  fresh: boolean;
  /** Seconds until its next go. */
  rest: number;
  /** When it last did something. */
  used: number;
  /** Fuss it has made altogether. */
  made: number;
}
export interface Shot {
  readonly from: Placed;
  readonly to: Visitor;
  readonly stats: Stats;
  left: number;
  x: number;
  y: number;
}
export type Happening =
  | { readonly what: 'arrive' | 'content' | 'kiss' | 'sat' | 'ding'; readonly who: Visitor }
  | { readonly what: 'throw' | 'waltz'; readonly thing: Placed }
  | { readonly what: 'land'; readonly shot: Shot }
  | { readonly what: 'clear' | 'held' | 'kissed' | 'nana' };

/** What is kept while nobody is in the house. */
export interface Lull {
  readonly house: string;
  readonly wave: number;
  readonly purse: number;
  readonly kisses: number;
  readonly baby: number;
  readonly things: readonly { readonly kind: ThingId; readonly x: number; readonly y: number; readonly level: Level; readonly branch: Branch; readonly spent: number; readonly fresh: boolean }[];
}

export class Battle {
  purse: number;
  kisses = 0;
  /** Waves let in so far. */
  wave = 0;
  /** Waves that have all gone home. */
  seenOff = 0;
  time = 0;
  over: 'held' | 'kissed' | null = null;
  /** Seconds until the baby is ready. */
  baby = 0;
  readonly aunts: Visitor[] = [];
  readonly things: Placed[] = [];
  readonly shots: Shot[] = [];
  private coming: { at: number; kind: AuntId; way: number; tough: number }[] = [];
  private news: Happening[] = [];
  private nextKey = 1;
  private busy = false;
  readonly carpet: ReadonlySet<string>;
  private readonly full: ReadonlySet<string>;
  private readonly lengths: readonly number[];

  constructor(readonly house: House) {
    this.purse = house.purse;
    this.carpet = carpetOf(house);
    this.full = new Set(house.stuff.map(([, x, y]) => `${x},${y}`));
    this.lengths = house.ways.map(lengthOf);
  }

  static resume(house: House, lull: Lull): Battle {
    const battle = new Battle(house);
    battle.purse = lull.purse;
    battle.kisses = lull.kisses;
    battle.wave = lull.wave;
    battle.seenOff = lull.wave;
    battle.baby = lull.baby;
    for (const { kind, x, y, level, branch, spent, fresh } of lull.things) {
      if (battle.isFree(x, y)) battle.things.push({ key: battle.nextKey++, kind, x, y, level, branch, spent, fresh, rest: 0, used: -9, made: 0 });
    }
    return battle;
  }

  /** Something to carry on from later, unless there is somebody in the house. */
  lull(): Lull | null {
    if (this.busy || this.over) return null;
    return {
      house: this.house.id, wave: this.wave, purse: this.purse, kisses: this.kisses, baby: Math.ceil(this.baby),
      things: this.things.map(({ kind, x, y, level, branch, spent, fresh }) => ({ kind, x, y, level, branch, spent, fresh })),
    };
  }

  /** What has happened since this was last asked. */
  tell(): Happening[] {
    const news = this.news;
    this.news = [];
    return news;
  }

  get waves(): number {
    return this.house === REUNION ? Infinity : this.house.waves.length;
  }
  /** Nobody in the house, and nobody at the door. */
  get quiet(): boolean {
    return !this.busy;
  }
  /** The last lot are all inside, and there are more to come. Nana waits until everybody has gone. */
  get canLetIn(): boolean {
    if (this.over || this.coming.length || this.wave >= this.waves) return false;
    return !this.busy || !this.house.waves[this.wave]?.startsWith('nana');
  }

  letIn(): boolean {
    if (!this.canLetIn) return false;
    if (this.busy) this.purse += EARLY;
    this.wave++;
    this.busy = true;
    const tough = toughAt(this.house, this.wave);
    for (const { kind, count, gap, wait, way } of waveOf(this.house, this.wave)) {
      for (let i = 0; i < count; i++) this.coming.push({ at: this.time + wait + i * gap, kind, way: way ?? i % this.house.ways.length, tough });
    }
    this.coming.sort((a, b) => a.at - b.at);
    for (const thing of this.things) thing.fresh = false;
    return true;
  }

  isFree(x: number, y: number): boolean {
    const key = `${x},${y}`;
    return x >= 0 && y >= 0 && x < ACROSS && y < DOWN && !this.carpet.has(key) && !this.full.has(key) && !this.thingAt(x, y);
  }
  thingAt(x: number, y: number): Placed | undefined {
    return this.things.find((thing) => thing.x === x && thing.y === y);
  }

  place(kind: ThingId, x: number, y: number): Placed | null {
    const { cost } = THINGS[kind];
    if (this.over || cost > this.purse || !this.house.things.includes(kind) || !this.isFree(x, y)) return null;
    this.purse -= cost;
    const thing: Placed = { key: this.nextKey++, kind, x, y, level: 1, branch: 0, spent: cost, fresh: this.quiet, rest: 0, used: -9, made: 0 };
    this.things.push(thing);
    return thing;
  }
  improve(thing: Placed, branch: Branch = 0): boolean {
    const cost = costOfNext(thing.kind, thing.level);
    if (this.over || cost === null || cost > this.purse || !this.things.includes(thing)) return false;
    this.purse -= cost;
    thing.spent += cost;
    thing.level = thing.level === 1 ? 2 : 3;
    if (thing.level === 3) thing.branch = branch;
    return true;
  }
  /** What comes back for putting it away. */
  worth(thing: Placed): number {
    return thing.fresh ? thing.spent : Math.floor(thing.spent * 0.7);
  }
  putAway(thing: Placed): boolean {
    const index = this.things.indexOf(thing);
    if (this.over || index < 0) return false;
    this.purse += this.worth(thing);
    this.things.splice(index, 1);
    for (const aunt of this.aunts) {
      if (aunt.seat !== thing.key) continue;
      aunt.seat = null;
      // She may still be looking at the baby.
      aunt.held = Math.min(aunt.held, Math.max(0, this.baby - BABY_REST + BABY_HOLD));
    }
    return true;
  }

  showBaby(): boolean {
    if (this.over || this.baby > 0 || !this.aunts.some(({ kind }) => kind !== 'nana')) return false;
    this.baby = BABY_REST;
    for (const aunt of [...this.aunts]) {
      if (aunt.kind === 'nana') continue;
      // Even Winifred stops for the baby.
      aunt.held = Math.max(aunt.held, BABY_HOLD);
      this.please(aunt, BABY_FUSS, null, null);
    }
    this.sweep();
    return true;
  }

  statsOf(thing: Placed): Stats {
    return at(thing.kind, thing.level, thing.branch).stats;
  }
  /** How much faster than usual a thing works, with the music on. */
  hurryOf(thing: Placed): number {
    let most = 0;
    if (thing.kind === 'gramophone') return 1;
    for (const other of this.things) {
      if (other.kind !== 'gramophone') continue;
      const { hurry = 0, range } = this.statsOf(other);
      if (hurry > most && Math.hypot(other.x - thing.x, other.y - thing.y) <= range) most = hurry;
    }
    return 1 + most;
  }

  step(): void {
    if (this.over || !this.busy) return;
    this.time += STEP;
    this.baby = Math.max(0, this.baby - STEP);
    while (this.coming.length && this.coming[0]!.at <= this.time) {
      const { kind, way, tough } = this.coming.shift()!;
      this.welcome(kind, way, 0, tough);
    }
    this.walk();
    if (this.over) return;
    for (const thing of this.things) this.work(thing);
    this.fly();
    this.sweep();
    if (this.busy && !this.aunts.length && !this.coming.length) {
      this.busy = false;
      this.shots.length = 0;
      if (this.wave >= this.waves) {
        this.seenOff = this.wave;
        this.over = 'held';
        this.news.push({ what: 'held' });
      } else {
        while (this.seenOff < this.wave) this.purse += 20 + ++this.seenOff * 4;
        this.news.push({ what: 'clear' });
      }
    }
  }

  private welcome(kind: AuntId, way: number, gone: number, tough: number): void {
    const most = Math.round(AUNTS[kind].fuss * tough);
    const who: Visitor = { key: this.nextKey++, kind, way, most, fuss: most, gone, ...along(this.house.ways[way]!, gone), held: 0, waltz: 0, slowed: 0, slowBy: 0, wary: 0, danced: 0, seat: null, tried: [], promised: 0, touched: -9 };
    this.aunts.push(who);
    this.news.push({ what: 'arrive', who });
  }

  private walk(): void {
    const bosses = this.aunts.filter(({ kind }) => AUNTS[kind].bossy);
    const singers = this.aunts.filter(({ kind }) => AUNTS[kind].sings);
    const talkers = this.things.filter(({ kind }) => THINGS[kind].way === 'around').map((thing) => ({ thing, stats: this.statsOf(thing) }));
    for (const aunt of [...this.aunts]) {
      const { speed, brisk } = AUNTS[aunt.kind];
      if (singers.some((other) => other !== aunt && near(other, aunt, NEAR))) aunt.fuss = Math.min(aunt.most, aunt.fuss + aunt.most * 0.045 * STEP);
      aunt.slowed = Math.max(0, aunt.slowed - STEP);
      aunt.wary = Math.max(0, aunt.wary - STEP);
      if (aunt.held > 0) {
        aunt.held = Math.max(0, aunt.held - STEP);
        if (aunt.held === 0) this.stand(aunt);
        continue;
      }
      if (aunt.waltz > 0) {
        aunt.waltz = Math.max(0, aunt.waltz - STEP);
        aunt.gone = Math.max(0, aunt.gone - 0.9 * STEP);
      } else {
        let slow = aunt.slowed > 0 ? aunt.slowBy : 0;
        for (const { thing, stats } of talkers) if (near(thing, aunt, stats.range)) slow = Math.max(slow, stats.slow ?? 0);
        const hurry = bosses.some((other) => other !== aunt && near(other, aunt, NEAR)) ? 1.4 : 1;
        aunt.gone += speed * STEP * hurry * (brisk ? 1 : 1 - slow);
      }
      Object.assign(aunt, along(this.house.ways[aunt.way]!, aunt.gone));
      if (aunt.gone < this.lengths[aunt.way]! - 0.45) continue;
      this.aunts.splice(this.aunts.indexOf(aunt), 1);
      if (aunt.kind === 'nana') {
        this.news.push({ what: 'nana' });
        continue;
      }
      this.kisses = Math.min(FACE, this.kisses + AUNTS[aunt.kind].kisses);
      this.news.push({ what: 'kiss', who: aunt });
      if (this.kisses < FACE) continue;
      this.over = 'kissed';
      this.news.push({ what: 'kissed' });
      return;
    }
  }

  private work(thing: Placed): void {
    const stats = this.statsOf(thing);
    const { way, flavour, biggest } = THINGS[thing.kind];
    thing.rest -= STEP * this.hurryOf(thing);
    if (thing.rest > 0) return;
    const close = this.aunts.filter((aunt) => aunt.kind !== 'nana' && aunt.gone > 0.2 && near(thing, aunt, stats.range));
    if (way === 'help') {
      const dancers = close.filter(({ kind, held, danced }) => !AUNTS[kind].brisk && held === 0 && danced < DANCES);
      if (!stats.waltz || !dancers.length) return;
      for (const aunt of dancers) {
        aunt.waltz = stats.waltz;
        aunt.danced++;
      }
      this.used(thing, stats);
      this.news.push({ what: 'waltz', thing });
    } else if (way === 'around') {
      if (!close.length) return;
      for (const aunt of close) this.please(aunt, stats.fuss, flavour, thing);
      this.used(thing, stats);
    } else if (way === 'seat') {
      const taken = this.aunts.filter((aunt) => aunt.seat === thing.key).length;
      const next = close
        .filter((aunt) => aunt.fuss > 0 && aunt.seat === null && aunt.held === 0 && !AUNTS[aunt.kind].brisk && aunt.kind !== 'bitsy' && !aunt.tried.includes(`${thing.x},${thing.y}`))
        .sort((a, b) => b.gone - a.gone)[0];
      if (!next || taken >= (stats.seats ?? 1)) return;
      next.seat = thing.key;
      next.tried.push(`${thing.x},${thing.y}`);
      next.held = stats.hold!;
      next.waltz = 0;
      this.used(thing, stats);
      this.news.push({ what: 'sat', who: next });
    } else {
      const wanting = close.filter((aunt) => aunt.fuss - aunt.promised > 0);
      // The one nearest to you first, or the one who wants the most.
      wanting.sort((a, b) => (biggest ? b.fuss - b.promised - (a.fuss - a.promised) : this.toGo(a) - this.toGo(b)));
      if (!wanting.length) return;
      for (const to of wanting.slice(0, stats.seats ?? 1)) {
        to.promised += felt(to, stats.fuss, flavour);
        this.shots.push({ from: thing, to, stats, left: FLIGHT, x: to.x, y: to.y });
      }
      this.used(thing, stats);
      this.news.push({ what: 'throw', thing });
    }
  }
  private used(thing: Placed, stats: Stats): void {
    thing.rest = stats.every;
    thing.used = this.time;
  }
  toGo(aunt: Visitor): number {
    return this.lengths[aunt.way]! - aunt.gone;
  }

  private fly(): void {
    for (const shot of [...this.shots]) {
      const { to, stats, from } = shot;
      const here = this.aunts.includes(to);
      if (here) {
        shot.x = to.x;
        shot.y = to.y;
      }
      shot.left -= STEP;
      if (shot.left > 0) continue;
      this.shots.splice(this.shots.indexOf(shot), 1);
      const { flavour } = THINGS[from.kind];
      to.promised = Math.max(0, to.promised - felt(to, stats.fuss, flavour));
      const splash = stats.splash;
      const those = splash ? this.aunts.filter((aunt) => aunt.kind !== 'nana' && near(shot, aunt, splash)) : here ? [to] : [];
      for (const aunt of those) {
        this.please(aunt, stats.fuss, flavour, from);
        if (AUNTS[aunt.kind].brisk) continue;
        if (stats.hold && aunt.wary === 0) {
          aunt.held = Math.max(aunt.held, stats.hold);
          aunt.wary = stats.hold + WARY;
        }
        if (stats.slow) {
          aunt.slowed = stats.slowFor ?? 1;
          aunt.slowBy = stats.slow;
        }
      }
      this.news.push({ what: 'land', shot });
    }
    // A chair makes a fuss for as long as she is in it.
    for (const aunt of this.aunts) {
      if (aunt.seat === null) continue;
      const chair = this.things.find(({ key }) => key === aunt.seat);
      if (!chair) continue;
      const { fuss } = this.statsOf(chair);
      this.please(aunt, fuss * STEP * 2 * this.hurryOf(chair), THINGS.chair.flavour, chair, true);
    }
  }

  private please(aunt: Visitor, fuss: number, flavour: Flavour | null, thing: Placed | null, bit = false): void {
    const amount = Math.min(aunt.fuss, felt(aunt, fuss, flavour, bit));
    aunt.fuss -= amount;
    aunt.touched = this.time;
    if (thing) thing.made += amount;
  }
  private stand(aunt: Visitor): void {
    aunt.held = 0;
    aunt.seat = null;
  }

  /** See off everybody who has had enough. */
  private sweep(): void {
    for (const aunt of [...this.aunts]) {
      if (aunt.fuss > 1e-6 || aunt.kind === 'nana') continue;
      const { pays, brings } = AUNTS[aunt.kind];
      this.aunts.splice(this.aunts.indexOf(aunt), 1);
      this.purse += pays;
      this.news.push({ what: 'content', who: aunt });
      if (brings) this.welcome(brings, aunt.way, aunt.gone, aunt.most / AUNTS[aunt.kind].fuss);
    }
  }
}

const near = (a: { x: number; y: number }, b: { x: number; y: number }, range: number): boolean => Math.hypot(a.x - b.x, a.y - b.y) <= range;

/** How much of a fuss it is to her. `bit` is for a little at a time, where cardigans take a share. */
export function felt(aunt: { readonly kind: AuntId }, fuss: number, flavour: Flavour | null, bit = false): number {
  const { loves, bored, cardigans = 0 } = AUNTS[aunt.kind];
  const liked = flavour === null ? fuss : flavour === loves ? fuss * 1.6 : flavour === bored ? fuss * 0.25 : fuss;
  if (!cardigans) return liked;
  return bit ? liked * 0.7 : Math.max(Math.min(1, liked), liked - cardigans);
}

/** Rosettes for an evening: three for a clean face, one for getting through it. */
export const rosettes = (kisses: number): 1 | 2 | 3 => (kisses === 0 ? 3 : kisses <= 3 ? 2 : 1);
