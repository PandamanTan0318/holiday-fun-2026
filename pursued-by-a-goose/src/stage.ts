import { FLOOR, IDS, kindOf, WIDE, type Id, type Light, type Noise, type SetName } from './cast';

const WALK = 210;
const FLEE = 340;
const GOOSE = 235;
/** Closer to the edge than this, a puppet let go of is off. */
export const EDGE = 22;
/** How far out of sight the wings go. */
const WINGS = 110;
/** How long the act of a puppet lasts, in seconds. */
export const ACT = 1.1;
/** Slower than this, something let go of has landed gently. */
const HARD = 430;

export interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface Actor {
  readonly id: Id;
  x: number;
  /** Its feet, or the bottom of what flies. */
  y: number;
  vx: number;
  vy: number;
  /** 1 looks right. */
  dir: 1 | -1;
  on: boolean;
  /** Where a hand is taking it. */
  held: Spot | null;
  /** Which way the arrow keys are taking it. */
  steer: Spot | null;
  /** Where it is going by itself. */
  going: Spot | null;
  /** Seconds left of its act. */
  acting: number;
  /** Stuck fast. */
  pinned: Spot | null;
  /** Melted, or with its light out. */
  poorly: boolean;
  /** Runs away from the goose. */
  shy: boolean;
  /** Has been on stage in this show. */
  came: boolean;
  /** In the air because a hand let go of it. */
  dropped: boolean;
}

export type Happening =
  | { readonly type: 'on' | 'off' | 'shake' | 'strain' | 'bite' | 'flee'; readonly id: Id }
  /** `scripted` when the play did it, and not the puppeteer. */
  | { readonly type: 'act' | 'thump'; readonly id: Id; readonly scripted: boolean }
  | { readonly type: 'bump' | 'kiss'; readonly id: Id; readonly with: Id }
  | { readonly type: 'noise'; readonly noise: Noise }
  | { readonly type: 'light'; readonly light: Light }
  | { readonly type: 'grow' };

interface Wag {
  /** Where it last turned round, and which way it has gone since. */
  turn: number;
  way: number;
  times: number[];
}

const clamp = (value: number, least: number, most: number): number => Math.min(most, Math.max(least, value));
export const middle = ({ id, x, y }: { id: Id; x: number; y: number }): Spot => ({ x, y: y - kindOf(id).tall / 2 });

/** Where everything on the stage is, and what happens to it. Knows nothing of plays or pictures. */
export class Stage {
  readonly actors = new Map<Id, Actor>();
  light: Light = 'amber';
  set: SetName = 'kitchen';
  grown = false;
  private clock = 0;
  private happenings: Happening[] = [];
  private readonly wags = new Map<Id, Wag>();
  private readonly touching = new Set<string>();
  private readonly tender = new Map<string, number>();
  private prey: Id | null = null;
  private bitten = 0;
  private strained = 0;

  constructor() {
    for (const id of IDS) this.actors.set(id, { id, x: -WINGS, y: FLOOR, vx: 0, vy: 0, dir: 1, on: false, held: null, steer: null, going: null, acting: 0, pinned: null, poorly: false, shy: false, came: false, dropped: false });
  }

  get(id: Id): Actor {
    return this.actors.get(id)!;
  }

  /** What has happened since this was last asked. */
  take(): Happening[] {
    const { happenings } = this;
    this.happenings = [];
    return happenings;
  }

  /** Come on by itself, from the nearer side, or down from above. */
  enter(id: Id, x: number, y = FLOOR): void {
    const actor = this.get(id);
    if (!actor.on) {
      if (kindOf(id).flies) Object.assign(actor, { x, y: -20 });
      else Object.assign(actor, { x: x < WIDE / 2 ? EDGE : WIDE - EDGE, y: FLOOR });
      this.come(actor);
      actor.dir = x < WIDE / 2 ? 1 : -1;
    }
    actor.going = { x, y: kindOf(id).flies ? y : FLOOR };
  }

  private come(actor: Actor): void {
    Object.assign(actor, { vx: 0, vy: 0, on: true, came: true, held: null, steer: null, going: null, pinned: null });
    this.wags.delete(actor.id);
    this.happenings.push({ type: 'on', id: actor.id });
  }

  /** A hand on it, or a hand that has moved. `at` is where its feet should be. */
  hold(id: Id, at: Spot): void {
    const actor = this.get(id);
    if (!actor.on) {
      Object.assign(actor, { x: clamp(at.x, -WINGS, WIDE + WINGS), y: Math.min(FLOOR, at.y) });
      this.come(actor);
    }
    actor.held = at;
    actor.steer = null;
    actor.going = null;
  }

  /** `away` when it was let go of over the bench, and not the stage. */
  letGo(id: Id, away = false): void {
    const actor = this.get(id);
    const { held } = actor;
    actor.held = null;
    if (!actor.on || actor.pinned || !held) return;
    // A flick should not throw anybody clean off the stage.
    actor.vx = clamp(actor.vx, -480, 480);
    actor.dropped = true;
    if (away) this.leave(actor);
  }

  steer(id: Id, x: number, y: number): void {
    const actor = this.get(id);
    if (!actor.on) return;
    if (actor.steer && !x && !y) actor.dropped = true;
    actor.steer = x || y ? { x, y } : null;
    if (actor.steer) actor.going = null;
  }

  act(id: Id, scripted = false): void {
    const actor = this.get(id);
    if (!actor.on) return;
    actor.acting = ACT;
    this.happenings.push({ type: 'act', id, scripted });
  }

  makeNoise(noise: Noise): void {
    this.happenings.push({ type: 'noise', noise });
  }

  shine(light: Light): void {
    if (light === this.light) return;
    this.light = light;
    this.happenings.push({ type: 'light', light });
  }

  grow(): void {
    this.grown = true;
    this.happenings.push({ type: 'grow' });
  }

  pin(id: Id, at: Spot): void {
    const actor = this.get(id);
    Object.assign(actor, { ...at, pinned: at, vx: 0, vy: 0, going: null, steer: null });
  }

  /** Out it pops. */
  unpin(id: Id): void {
    const actor = this.get(id);
    Object.assign(actor, { pinned: null, held: null, dropped: false, vx: -230, vy: -520 });
  }

  /** Straight up in the air, all four feet. */
  startle(id: Id): void {
    const actor = this.get(id);
    if (actor.on && !actor.held) Object.assign(actor, { vy: -720, going: null, dropped: false });
  }

  /** Off, by the nearer side, whoever is holding it. */
  usher(id: Id): void {
    const actor = this.get(id);
    if (!actor.on) return;
    actor.held = actor.steer = null;
    actor.going = { x: actor.x < WIDE / 2 ? -WINGS : WIDE + WINGS, y: actor.y };
  }

  remove(id: Id): void {
    const actor = this.get(id);
    if (actor.on) this.leave(actor);
  }

  private leave(actor: Actor): void {
    Object.assign(actor, { on: false, held: null, steer: null, going: null, pinned: null, acting: 0 });
    this.happenings.push({ type: 'off', id: actor.id });
  }

  /** On it comes, from the far side. */
  loose(prey: Id): void {
    const goose = this.get('goose');
    const { x } = this.get(prey);
    if (!goose.on) {
      goose.x = x < WIDE / 2 ? WIDE + 60 : -60;
      goose.y = FLOOR;
      this.come(goose);
    }
    this.prey = prey;
    this.bitten = 0.6;
  }

  /** Whether the goose is about its own business. */
  get hunting(): boolean {
    return this.prey !== null;
  }

  /** Nobody is running, walking or falling, as at the end of a scene. */
  calmDown(): void {
    this.prey = null;
    for (const actor of this.actors.values()) {
      actor.held = actor.steer = actor.pinned = null;
      actor.shy = actor.poorly = false;
    }
  }

  tick(seconds: number): void {
    this.clock += seconds;
    this.chase(seconds);
    for (const actor of this.actors.values()) {
      if (actor.on) this.move(actor, seconds);
    }
    this.meet(seconds);
  }

  private chase(seconds: number): void {
    const goose = this.get('goose');
    for (const actor of this.actors.values()) {
      if (!actor.shy || !actor.on || !goose.on || Math.abs(actor.x - goose.x) > 165) continue;
      const away = actor.x === goose.x ? (actor.x < WIDE / 2 ? -1 : 1) : Math.sign(actor.x - goose.x);
      const to = away < 0 ? -WINGS : WIDE + WINGS;
      if (actor.going?.x !== to) this.happenings.push({ type: 'flee', id: actor.id });
      actor.going = { x: to, y: FLOOR };
    }
    if (!this.prey) return;
    const prey = this.get(this.prey);
    this.bitten -= seconds;
    if (!prey.on) {
      // After them, into the wings.
      const to = prey.x < WIDE / 2 ? -WINGS : WIDE + WINGS;
      goose.going = { x: to, y: FLOOR };
      this.prey = null;
      return;
    }
    const gap = prey.x - goose.x;
    goose.going = { x: prey.x - Math.sign(gap) * 48, y: FLOOR };
    if (Math.abs(gap) > 78 || prey.y < FLOOR - 130 || this.bitten > 0) return;
    this.bitten = 0.9;
    this.happenings.push({ type: 'bite', id: prey.id });
    if (prey.held || prey.steer || prey.pinned) return;
    // Left to themselves they are bitten off the stage, a hop at a time.
    prey.going = null;
    const away = goose.x < prey.x ? 1 : -1;
    prey.vx = away * 330;
    prey.vy = -260;
  }

  private move(actor: Actor, seconds: number): void {
    const { id } = actor;
    const { flies, tall } = kindOf(id);
    actor.acting = Math.max(0, actor.acting - seconds);
    const [fromX, fromY] = [actor.x, actor.y];
    if (actor.pinned) {
      const { held, pinned } = actor;
      actor.x = pinned.x;
      actor.y = pinned.y;
      if (!held || Math.hypot(held.x - pinned.x, held.y - pinned.y) < 24) return;
      actor.x += clamp((held.x - pinned.x) * 0.04, -6, 6);
      actor.y += clamp((held.y - pinned.y) * 0.04, -8, 2);
      this.strained -= seconds;
      if (this.strained > 0) return;
      this.strained = 0.7;
      this.happenings.push({ type: 'strain', id });
      return;
    }
    if (actor.held) {
      const near = 1 - Math.exp(-26 * seconds);
      actor.x += (clamp(actor.held.x, -WINGS, WIDE + WINGS) - actor.x) * near;
      actor.y += (clamp(actor.held.y, tall * 0.55, FLOOR) - actor.y) * near;
    } else if (actor.steer) {
      actor.x += actor.steer.x * 280 * seconds;
      actor.y = clamp(actor.y + actor.steer.y * 280 * seconds, tall * 0.55, FLOOR);
    } else if (actor.going) {
      const pace = (actor.shy && Math.abs(actor.going.x - WIDE / 2) > WIDE / 2 ? FLEE : id === 'goose' ? GOOSE : WALK) * seconds;
      actor.x += clamp(actor.going.x - actor.x, -pace, pace);
      actor.y += clamp(actor.going.y - actor.y, -pace * 1.6, pace * 1.6);
      if (actor.x === actor.going.x && actor.y === actor.going.y && id !== this.hunter) {
        Object.assign(actor, { going: null, vx: 0, vy: 0 });
        return;
      }
    } else if (flies) {
      const slow = Math.exp(-3.5 * seconds);
      actor.vx *= slow;
      actor.vy *= slow;
      actor.x += actor.vx * seconds;
      actor.y = clamp(actor.y + actor.vy * seconds, tall * 0.55, FLOOR);
      this.end(actor);
      return;
    } else {
      actor.vy = Math.min(900, actor.vy + 1150 * seconds);
      actor.vx *= Math.exp(-(actor.y >= FLOOR ? 9 : 1.1) * seconds);
      actor.x += actor.vx * seconds;
      actor.y += actor.vy * seconds;
      if (actor.y >= FLOOR) {
        if (actor.vy > HARD) this.happenings.push({ type: 'thump', id, scripted: !actor.dropped });
        actor.y = FLOOR;
        actor.vy = actor.vy > HARD ? -actor.vy * 0.28 : 0;
        if (!actor.vy) actor.dropped = false;
      }
      this.end(actor);
      return;
    }
    // What a hand was doing carries on when it lets go, up to a point.
    if (seconds > 0) {
      const blend = 1 - Math.exp(-18 * seconds);
      actor.vx += (clamp((actor.x - fromX) / seconds, -900, 900) - actor.vx) * blend;
      actor.vy += (clamp((actor.y - fromY) / seconds, -800, 800) - actor.vy) * blend;
    }
    if (Math.abs(actor.vx) > 45) actor.dir = actor.vx > 0 ? 1 : -1;
    if (actor.held || actor.steer) this.wag(actor);
    this.end(actor);
  }

  private get hunter(): Id | null {
    return this.prey ? 'goose' : null;
  }

  private end(actor: Actor): void {
    if (actor.held) return;
    // On the way in is not on the way out.
    if (actor.going && Math.abs(actor.going.x - WIDE / 2) < WIDE / 2) return;
    const margin = actor.going || actor.id === this.hunter ? -60 : EDGE - 2;
    if (actor.id === this.hunter) return;
    if (actor.x < margin || actor.x > WIDE - margin) this.leave(actor);
  }

  /** Back and forth, quickly: a dance. */
  private wag({ id, x }: Actor): void {
    const wag = this.wags.get(id) ?? { turn: x, way: 0, times: [] };
    this.wags.set(id, wag);
    const moved = x - wag.turn;
    if (Math.sign(moved) === wag.way || wag.way === 0) {
      // Still going the same way, so this is the furthest it has been.
      if (wag.way === 0 && Math.abs(moved) > 14) wag.way = Math.sign(moved);
      if (wag.way !== 0) wag.turn = x;
    } else if (Math.abs(moved) > 14) {
      wag.way = Math.sign(moved);
      wag.turn = x;
      wag.times = [...wag.times.filter((at) => at > this.clock - 2), this.clock];
      if (wag.times.length >= 4) {
        wag.times = [];
        this.happenings.push({ type: 'shake', id });
      }
    }
  }

  private meet(seconds: number): void {
    const present = [...this.actors.values()].filter(({ on }) => on);
    for (const [i, a] of present.entries()) {
      for (const b of present.slice(i + 1)) {
        const pair = `${a.id} ${b.id}`;
        const [one, other] = [middle(a), middle(b)];
        const [across, up] = [Math.abs(one.x - other.x), Math.abs(one.y - other.y)];
        if (across < 74 && up < 110) {
          if (!this.touching.has(pair)) {
            this.touching.add(pair);
            this.happenings.push({ type: 'bump', id: a.id, with: b.id });
          }
        } else if (across > 104 || up > 140) this.touching.delete(pair);

        const [left, right] = a.x < b.x ? [a, b] : [b, a];
        const still = Math.hypot(a.vx, a.vy) < 40 && Math.hypot(b.vx, b.vy) < 40;
        const people = !kindOf(a.id).prop && !kindOf(b.id).prop;
        if (people && across > 8 && across < 84 && up < 60 && still && left.dir === 1 && right.dir === -1) {
          const long = this.tender.get(pair) ?? 0;
          this.tender.set(pair, long + seconds);
          if (long < 0.9 && long + seconds >= 0.9) this.happenings.push({ type: 'kiss', id: a.id, with: b.id });
        } else if (across > 120) this.tender.delete(pair);
      }
    }
  }
}
