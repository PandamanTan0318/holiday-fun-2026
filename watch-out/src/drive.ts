import { along, clamp, EDGE, ground, LAP, mix, RAILS, surface } from './land';
import { into, type Pad, touching, treesNear, under, type Stuff } from './places';

/** Everything goes from -1 to 1. Turning is right, climbing is up, and pace is giddy up. */
export interface Reins {
  readonly turn: number;
  readonly climb: number;
  readonly pace: number;
}
export const LOOSE: Reins = { turn: 0, climb: 0, pace: 0 };
export const SLOW = 17;
export const CRUISE = 32;
export const FAST = 56;
const TURNS = 1.15;
const CEILING = 175;
const FALL = 34;
/** How wide the sleigh is, near enough, and how far in front the reindeer are. */
const ROUND = 1.5;
const AHEAD = 6.5;
/** How near a chimney a parcel has to be to find its own way in. */
const KNACK = 5.5;

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
export interface Target {
  readonly id: string;
  readonly name: string;
  at(time: number): Spot;
  /** Its own knack, if it needs a bigger one. */
  readonly reach?: number;
}
export interface Gate extends Spot {
  readonly heading: number;
}
export type Step =
  | { readonly kind: 'gates'; readonly gates: readonly Gate[]; readonly say?: string }
  | { readonly kind: 'drops'; readonly targets: readonly Target[]; readonly say?: string }
  | { readonly kind: 'park'; readonly pad: Pad; readonly say?: string };
/** How wide a wreath is, from its middle. */
export const WREATH = 7.5;

export interface Parcel extends Spot {
  readonly id: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly to: Target | undefined;
  readonly lands: number;
  /** Let go of when nobody had asked for any, so it is nobody’s fault. */
  readonly spare: boolean;
}
export interface Aim extends Spot {
  readonly time: number;
  readonly target: Target | undefined;
}
export type News =
  | { readonly kind: 'gate' | 'step' | 'done' | 'dropped' | 'off' | 'turned' }
  | { readonly kind: 'home'; readonly target: Target; readonly at: Spot }
  | { readonly kind: 'missed' | 'bump' | 'brush'; readonly stuff: Stuff; readonly at: Spot; readonly minor: boolean }
  | { readonly kind: 'parked'; readonly pad: Pad }
  | { readonly kind: 'fast'; readonly pad: Pad };

export interface Start extends Spot {
  readonly heading: number;
}
const settle = (from: number, to: number, rate: number, dt: number): number => to + (from - to) * Math.exp(-rate * dt);
export const between = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const TRAIN = 15;
/** How far behind the engine each truck is. The last four are open. */
export const TRUCKS = [13, 25, 37, 49, 61] as const;
export const engineAt = (time: number, from: number): number => (from + time * TRAIN) % LAP;
export const truck = (nth: number, from: number): Target => ({
  id: `truck-${nth}`,
  name: `truck ${nth}`,
  reach: 7,
  at: (time) => ({ ...along(engineAt(time, from) - TRUCKS[nth]!), y: RAILS + 3.6 }),
});
export const BOATS = [
  { x: -80, z: 540, r: 34, rate: 0.13, who: 'the Saucy Sprout' },
  { x: 20, z: 610, r: 42, rate: -0.11, who: 'the Cod Willing' },
  { x: 290, z: 610, r: 36, rate: 0.12, who: 'the Unsinkable III' },
] as const;
export function boatAt(nth: number, time: number): Spot & { readonly heading: number } {
  const { x, z, r, rate } = BOATS[nth]!;
  const a = time * rate + nth * 2;
  return { x: x + Math.sin(a) * r, y: 0, z: z - Math.cos(a) * r, heading: a + (rate > 0 ? Math.PI / 2 : -Math.PI / 2) };
}
export const boat = (nth: number): Target => ({ id: `boat-${nth}`, name: BOATS[nth]!.who, reach: 7, at: (time) => ({ ...boatAt(nth, time), y: 3.4 }) });

/** One go in the sleigh, from moving off to getting out. */
export class Drive {
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch = 0;
  roll = 0;
  speed = CRUISE;
  time = 0;
  minors = 0;
  /** Sliding along on the snow, which is technically sledging. */
  sledging = false;
  /** Seconds left of being parked. */
  parked = 0;
  pad: Pad | undefined;
  parcels: Parcel[] = [];
  now = 0;
  /** Wreaths gone through in this step. */
  gate = 0;
  readonly delivered = new Set<string>();
  done = false;
  private readonly kick = { x: 0, y: 0, z: 0 };
  private turning = 0;
  private bumped = -9;
  private brushed = -9;
  private hurried = -9;
  private away = false;
  private count = 0;
  private news: News[] = [];

  constructor(
    start: Start,
    readonly steps: readonly Step[],
  ) {
    ({ x: this.x, y: this.y, z: this.z, heading: this.heading } = start);
  }

  get step(): Step | undefined {
    return this.steps[this.now];
  }
  /** What wants finding next. */
  get wanted(): readonly Target[] {
    const { step } = this;
    return step?.kind === 'drops' ? step.targets.filter(({ id }) => !this.delivered.has(id)) : [];
  }

  /** Where a parcel would go if it were dropped now. */
  aim(): Aim {
    const { wanted } = this;
    const vx = Math.sin(this.heading) * Math.cos(this.pitch) * this.speed;
    const vz = -Math.cos(this.heading) * Math.cos(this.pitch) * this.speed;
    const vy = Math.sin(this.pitch) * this.speed * 0.6 - 3;
    const dt = 1 / 30;
    let { x, z } = this;
    let y = this.y - 1.4;
    // Ones already on their way don’t need another.
    const open = wanted.filter(({ id }) => !this.parcels.some(({ to }) => to?.id === id));
    for (let t = dt; t < 7; t += dt) {
      const before = y;
      x += vx * dt;
      z += vz * dt;
      y += (vy - FALL * t) * dt;
      for (const target of open) {
        const at = target.at(this.time + t);
        if (y <= at.y && before > at.y - 1.5 && Math.hypot(at.x - x, at.z - z) < (target.reach ?? KNACK)) return { ...at, time: t, target };
      }
      if (under(x, y, z)) return { x, y, z, time: t, target: undefined };
    }
    return { x, y, z, time: 7, target: undefined };
  }

  drop(): boolean {
    if (this.parked > 0 || this.done || this.parcels.length > 5) return false;
    const { target, time, ...at } = this.aim();
    // A good throw goes exactly where the ring said, wherever that is by then.
    const vx = (at.x - this.x) / time;
    const vz = (at.z - this.z) / time;
    this.parcels.push({ id: this.count++, x: this.x, y: this.y - 1.4, z: this.z, vx, vz, vy: Math.sin(this.pitch) * this.speed * 0.6 - 3, to: target, lands: this.time + time, spare: this.step?.kind !== 'drops' });
    this.news.push({ kind: 'dropped' });
    return true;
  }

  private advance(): void {
    this.now++;
    this.gate = 0;
    this.done = this.now >= this.steps.length;
    this.news.push({ kind: this.done ? 'done' : 'step' });
  }

  private fly(reins: Reins, dt: number): void {
    const turn = clamp(reins.turn, -1, 1);
    let climb = clamp(reins.climb, -1, 1);
    const pace = clamp(reins.pace, -1, 1);
    this.speed = settle(this.speed, pace > 0 ? mix(CRUISE, FAST, pace) : mix(CRUISE, SLOW, -pace), 1.3, dt);
    this.turning = settle(this.turning, turn, 6, dt);
    // Slower is tighter.
    this.heading += this.turning * TURNS * mix(1.12, 0.82, (this.speed - SLOW) / (FAST - SLOW)) * dt;
    this.roll = settle(this.roll, this.turning * 0.62, 7, dt);

    // Reindeer have done this before, and will not fly into a hill unless told to.
    const fx = Math.sin(this.heading);
    const fz = -Math.cos(this.heading);
    if (climb > -0.25) {
      const rise = Math.max(surface(this.x + fx * 16, this.z + fz * 16), surface(this.x + fx * 34, this.z + fz * 34) - 3) + 4.5 - this.y;
      if (rise > 0) climb = Math.max(climb, clamp(rise / 7, 0, 1));
    }
    const ceiling = Math.max(CEILING, surface(this.x, this.z) + 45, surface(this.x + fx * 34, this.z + fz * 34) + 45);
    if (this.y > ceiling - 25) climb = Math.min(climb, Math.max(-1, (ceiling - this.y) / 25));
    this.pitch = settle(this.pitch, climb * (climb > 0 ? 0.68 : 0.6), 3.4, dt);

    const flat = Math.cos(this.pitch) * this.speed;
    this.x += (fx * flat + this.kick.x) * dt;
    this.y += (Math.sin(this.pitch) * this.speed + this.kick.y) * dt;
    this.z += (fz * flat + this.kick.z) * dt;
    for (const way of ['x', 'y', 'z'] as const) this.kick[way] = settle(this.kick[way], 0, 2.6, dt);

    // Past the edge the wind has its own ideas.
    const far = Math.hypot(this.x, this.z);
    if (far > EDGE) {
      const home = Math.atan2(-this.x, this.z);
      const off = Math.atan2(Math.sin(home - this.heading), Math.cos(home - this.heading));
      this.heading += clamp(off, -1, 1) * 2.4 * dt * clamp((far - EDGE) / 20, 0.3, 1);
      if (!this.away) this.news.push({ kind: 'turned' });
      this.away = true;
    } else if (far < EDGE - 30) this.away = false;
  }

  private fault(kind: 'bump' | 'brush' | 'missed', stuff: Stuff, at: Spot, minor = true): void {
    const counts = minor && !this.done;
    if (counts) this.minors++;
    this.news.push({ kind, stuff, at, minor: counts });
  }

  private collide(): void {
    const fx = Math.sin(this.heading) * Math.cos(this.pitch);
    const fy = Math.sin(this.pitch);
    const fz = -Math.cos(this.heading) * Math.cos(this.pitch);
    for (const reach of [AHEAD, 0]) {
      const at = { x: this.x + fx * reach, y: this.y + fy * reach, z: this.z + fz * reach };
      const hit = touching(at.x, at.y, at.z, ROUND);
      if (!hit || (reach && hit.ny > 0 && this.settling())) continue;
      this.x += hit.nx * hit.deep;
      this.y += hit.ny * hit.deep;
      this.z += hit.nz * hit.deep;
      if (hit.ny > 0) {
        this.kick.y = Math.max(this.kick.y, 13);
        this.pitch = Math.max(this.pitch, 0.2);
      } else if (hit.ny < 0) {
        this.kick.y = Math.min(this.kick.y, -8);
        this.pitch = Math.min(this.pitch, -0.12);
      } else {
        const into = fx * hit.nx + fz * hit.nz;
        this.kick.x = hit.nx * 17;
        this.kick.z = hit.nz * 17;
        this.kick.y = Math.max(this.kick.y, 7);
        // Round to face along it, whichever way is nearer.
        const side = Math.sign(fx * hit.nz - fz * hit.nx) || 1;
        this.heading += side * clamp(-into, 0, 1) * 0.75;
        this.speed = Math.max(SLOW * 0.7, this.speed * (1 + into * 0.6));
      }
      // The roof they were sent to is only ever come down on too hard.
      const welcome = this.step?.kind === 'park' && hit.ny > 0 && this.over(this.step.pad);
      if (this.time - this.bumped > 1.8 && !welcome) this.fault('bump', hit.stuff, at);
      if (welcome && this.step?.kind === 'park') this.hurry(this.step.pad);
      this.bumped = this.time;
    }

    const floor = surface(this.x, this.z) + 1;
    const falling = Math.sin(this.pitch) * this.speed + this.kick.y;
    this.sledging = this.y < floor + 0.25 && falling < 3;
    if (this.y < floor) {
      this.y = floor;
      const wet = ground(this.x, this.z) < 0;
      if ((falling < -15 || wet) && this.time - this.bumped > 1.8) {
        if (!wet && this.step?.kind === 'park' && this.over(this.step.pad)) this.hurry(this.step.pad);
        else this.fault('bump', wet ? 'sea' : 'ground', this.spot());
        this.bumped = this.time;
        this.kick.y = 12;
      }
      this.pitch = Math.max(this.pitch, 0);
    }
    if (this.time - this.brushed > 2.5)
      for (const tree of treesNear(this.x, this.z)) {
        const up = (this.y - tree.y) / tree.tall;
        if (up < 0 || up > 1 || Math.hypot(tree.x - this.x, tree.z - this.z) > (1 - up) * tree.tall * 0.27 + 0.6) continue;
        this.brushed = this.time;
        this.speed *= 0.7;
        this.fault('brush', 'tree', this.spot());
        break;
      }
  }

  /** Low and slow over the roof to be parked on. The reindeer may put their feet down first. */
  private settling(): boolean {
    const { step } = this;
    return step?.kind === 'park' && this.speed <= SLOW + 7 && this.over(step.pad);
  }
  private hurry(pad: Pad): void {
    if (this.time - this.hurried > 4) this.news.push({ kind: 'fast', pad });
    this.hurried = this.time;
  }
  private over({ x, z, w, d }: Pad): boolean {
    // No pad is turned, and the reindeer go in front.
    return Math.abs(this.x - x) < w / 2 + AHEAD + 1 && Math.abs(this.z - z) < d / 2 + AHEAD + 1;
  }
  private spot(): Spot {
    return { x: this.x, y: this.y, z: this.z };
  }

  /** Down gently, on the right roof, with the reins held in. */
  private touchDown(): void {
    const { step } = this;
    if (step?.kind !== 'park') return;
    const { pad } = step;
    const [x, z] = into(pad.turn, this.x - pad.x, this.z - pad.z);
    if (Math.abs(x) > pad.w / 2 || Math.abs(z) > pad.d / 2 || this.y > pad.y + 3.4 || this.y < pad.y - 2) return;
    if (this.speed > SLOW + 7) {
      this.hurry(pad);
      return;
    }
    this.parked = 3.4;
    this.pad = pad;
    this.kick.x = this.kick.y = this.kick.z = 0;
    this.news.push({ kind: 'parked', pad });
  }

  private stand(dt: number): void {
    const { pad } = this;
    if (!pad) return;
    this.parked = Math.max(0, this.parked - dt);
    this.speed = settle(this.speed, 0, 6, dt);
    this.pitch = settle(this.pitch, 0, 8, dt);
    this.roll = settle(this.roll, 0, 8, dt);
    // Stops well short of the edge.
    const [lx, lz] = into(pad.turn, this.x - pad.x, this.z - pad.z);
    const [fx, fz] = [Math.sin(this.heading), -Math.cos(this.heading)];
    this.x += (fx * this.speed - Math.sign(lx) * Math.max(0, Math.abs(lx) - pad.w * 0.3) * 1.5) * dt;
    this.z += (fz * this.speed - Math.sign(lz) * Math.max(0, Math.abs(lz) - pad.d * 0.25) * 1.5) * dt;
    this.y = settle(this.y, pad.y + 1.05, 7, dt);
    if (this.parked > 0) return;
    this.y = pad.y + ROUND + 0.2;
    // Scraping the gutter on the way off is not held against anybody.
    this.bumped = this.time;
    this.pad = undefined;
    this.speed = SLOW;
    this.kick.y = 16;
    this.pitch = 0.5;
    this.news.push({ kind: 'off' });
    this.advance();
  }

  private pass(from: Spot): void {
    const { step } = this;
    if (step?.kind !== 'gates') return;
    const gate = step.gates[this.gate]!;
    // The nearest that this step came to the middle of it.
    const d = { x: this.x - from.x, y: this.y - from.y, z: this.z - from.z };
    const t = clamp(((gate.x - from.x) * d.x + (gate.y - from.y) * d.y + (gate.z - from.z) * d.z) / (d.x * d.x + d.y * d.y + d.z * d.z || 1), 0, 1);
    if (between(gate, { x: from.x + d.x * t, y: from.y + d.y * t, z: from.z + d.z * t }) > WREATH) return;
    this.gate++;
    this.news.push({ kind: 'gate' });
    if (this.gate === step.gates.length) this.advance();
  }

  private fall(dt: number): void {
    const left: Parcel[] = [];
    for (const parcel of this.parcels) {
      const vy = parcel.vy - FALL * dt;
      const next = { ...parcel, x: parcel.x + parcel.vx * dt, y: parcel.y + vy * dt, z: parcel.z + parcel.vz * dt, vy };
      if (parcel.to && this.time >= parcel.lands) {
        if (this.delivered.has(parcel.to.id)) continue;
        this.delivered.add(parcel.to.id);
        this.news.push({ kind: 'home', target: parcel.to, at: parcel.to.at(this.time) });
        const { step } = this;
        if (step?.kind === 'drops' && !this.wanted.length) this.advance();
        continue;
      }
      const stuff = parcel.to ? undefined : under(next.x, next.y, next.z);
      if (stuff) this.fault('missed', stuff, next, !parcel.spare);
      else left.push(next);
    }
    this.parcels = left;
  }

  /** Moves everything on, in steps small enough not to go through walls. */
  go(reins: Reins, seconds: number): News[] {
    this.news = [];
    const goes = Math.max(1, Math.ceil(seconds * 60));
    const dt = seconds / goes;
    for (let i = 0; i < goes; i++) {
      this.time += dt;
      const from = this.spot();
      if (this.parked > 0) this.stand(dt);
      else {
        this.fly(reins, dt);
        this.touchDown();
        if (!this.pad) this.collide();
        this.pass(from);
      }
      this.fall(dt);
    }
    return this.news;
  }
}
