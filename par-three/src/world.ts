import { at, clamp, gap, inside, Lap, nearest, TAU, type Vec } from './geometry';
import type { Dance, Goose, Hole, Ramp, Shape } from './hole';

/** Everything moves in steps of this many seconds, so the same putt always does the same. */
export const STEP = 1 / 240;
export const BALL = 1.7;
export const CUP = 3;
export const TOP_SPEED = 150;
/** Kerbs stop whatever is lower than this. */
export const KERB = 2.4;
export const TURTLE = 4.6;
export const HEN = { size: 2.4, reach: 8.5, windUp: 0.6 } as const;
export const BIRD = { reach: 62, spread: 0.3, turn: 1.1, breath: 0.72, push: 150 } as const;
export const RING = { half: 4.6, boost: 92 } as const;
export const EGG = 2.3;
export const SWAN = 6.2;
export const COW = 5.2;
export const LADY = 5;
export const LORD = { size: 4.7, every: 2.4, leap: 1.25, height: 15, clear: 3.6 } as const;
export const PIPE = 3.6;
export const DRUM = { size: 5.6, kick: 82 } as const;
export const TREE = 3.4;
export const PEARS = 5;

const ROLL = 22;
const DRAG = 0.35;
const ICE = { roll: 3, drag: 0.16 } as const;
const DRIFT = { roll: 130, drag: 1.5 } as const;
const BOUNCE = 0.78;
const GRAVITY = 120;
const RAMP = { slope: 34, lift: 0.42, highest: 30, fastest: 90 } as const;
/** How long a ball bobs about before it sinks. */
const AFLOAT = 0.7;
const GONE = 0.9;
/** After this long, whatever keeps a ball going gives up. */
const PATIENCE = 14;

export type Lie = 'still' | 'rolling' | 'afloat' | 'riding' | 'piped' | 'sunk' | 'lost';

export type Happening =
  | { readonly what: 'putt' | 'knock' | 'thud' | 'lord' | 'lady' | 'cow' | 'egg' | 'land'; readonly at: Vec; readonly force: number }
  | { readonly what: 'turtle' | 'drum' | 'ring' | 'hen' | 'squawk'; readonly at: Vec; readonly which: number; readonly count: number }
  | { readonly what: 'pear' | 'splash' | 'out' | 'board' | 'alight' | 'sunk' | 'lip' | 'jump' | 'pipe' | 'pop' | 'dud' | 'back' | 'gust'; readonly at: Vec };

interface Mover {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Loose extends Mover {
  readonly kind: 'cow' | 'pear';
  readonly size: number;
  readonly weight: number;
  z: number;
  vz: number;
  /** Which way it has been turned, and how far it has rolled. */
  spin: number;
  turning: number;
}

interface Segment {
  readonly a: Vec;
  readonly b: Vec;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** How fast a ball has to start to be going at `pace` after rolling `distance` over the green. */
export function speedFor(distance: number, pace: number): number {
  let speed = Math.max(pace, 1);
  for (let left = distance; left > 0; left -= speed * STEP) speed += (ROLL + DRAG * speed) * STEP;
  return speed;
}

/** Where the eggs of a goose are. */
export function eggs(goose: Goose, time: number): { at: Vec; rolled: number }[] {
  const length = gap(goose.at, goose.to);
  const found: { at: Vec; rolled: number }[] = [];
  for (let rolled = ((time + goose.late) % goose.every) * goose.speed; rolled < length; rolled += goose.every * goose.speed) {
    const t = rolled / length;
    found.push({ at: at(goose.at.x + (goose.to.x - goose.at.x) * t, goose.at.y + (goose.to.y - goose.at.y) * t), rolled });
  }
  return found;
}

export function dancers(dance: Dance, time: number): Vec[] {
  return Array.from({ length: dance.count }, (_, i) => {
    const angle = (i / dance.count + time * dance.speed) * TAU;
    return at(dance.at.x + Math.cos(angle) * dance.reach, dance.at.y + Math.sin(angle) * dance.reach);
  });
}

/** How high a lord is off the ground. */
export function leap(late: number, time: number): number {
  const into = (time + late) % LORD.every;
  if (into > LORD.leap) return 0;
  const t = into / LORD.leap;
  return LORD.height * 4 * t * (1 - t);
}

/** Which bird is calling, or -1 between calls. */
export function calling(birds: number, time: number): number {
  const turn = time / BIRD.turn;
  return turn % 1 < BIRD.breath ? Math.floor(turn) % birds : -1;
}

export const rampHeight = (ramp: Ramp, point: Vec): number =>
  point.x < ramp.left || point.x > ramp.right || point.y < ramp.top || point.y > ramp.bottom ? 0 : ((point.x - ramp.left) / (ramp.right - ramp.left)) * 5;

/** One hole while somebody is playing it. */
export class World {
  time = 0;
  strokes = 0;
  lie: Lie = 'still';
  z = 0;
  readonly ball = { x: 0, y: 0, vx: 0, vy: 0 };
  /** How far the ball has rolled, for its spots. */
  readonly rolled = { x: 0, y: 0 };
  readonly turtles: { along: number; way: 1 | -1; hiding: number }[];
  readonly hens: { wind: number; armed: boolean; hop: number }[];
  readonly loose: Loose[] = [];
  /** When each drum was last hit, and each ring last gone through in this stroke. */
  readonly drums: number[];
  readonly rings: number[];
  readonly lap: Lap | null;
  /** The swan with the ball on her back. */
  swan = -1;
  pears = PEARS;
  happenings: Happening[] = [];

  private vz = 0;
  /** Where the last stroke was played from. */
  private from: Vec;
  private struck = 0;
  private lieSince = 0;
  private leaping = false;
  private readonly fields: { onRamp: boolean; pipe: number; exit: number; beats: number; gusted: boolean; lipped: boolean; landed: number } = { onRamp: false, pipe: -1, exit: -1, beats: 0, gusted: false, lipped: false, landed: 0 };
  private readonly segments: readonly Segment[];

  constructor(readonly hole: Hole) {
    this.from = hole.tee;
    this.ball.x = hole.tee.x;
    this.ball.y = hole.tee.y;
    this.turtles = (hole.turtles ?? []).map((_, i) => ({ along: i * 9, way: 1, hiding: 0 }));
    this.hens = (hole.hens ?? []).map(() => ({ wind: 0, armed: true, hop: 0 }));
    this.drums = (hole.drums ?? []).map(() => -9);
    this.rings = (hole.rings ?? []).map(() => -9);
    this.lap = hole.swans ? new Lap(hole.swans.lap) : null;
    for (const cow of hole.cows ?? []) this.loose.push({ kind: 'cow', ...cow, vx: 0, vy: 0, z: 0, vz: 0, size: COW, weight: 5, spin: 0, turning: 0 });
    this.segments = [...sides(hole.edge, true), ...(hole.kerbs ?? []).flatMap((shape) => sides(shape, false))];
  }

  get done(): boolean {
    return this.lie === 'sunk';
  }

  /** Whether the ball can be putted: it has stopped, and no hen is about to see to it. */
  get ready(): boolean {
    return this.lie === 'still' && this.time - this.lieSince > 0.12 && this.hens.every((hen) => hen.wind === 0);
  }

  get speed(): number {
    return Math.hypot(this.ball.vx, this.ball.vy);
  }

  /** How long the ball has been doing what it is doing. */
  get since(): number {
    return this.time - this.lieSince;
  }

  /** `power` is from 0 to 1. */
  putt(angle: number, power: number): boolean {
    if (!this.ready) return false;
    const speed = TOP_SPEED * clamp(power, 0.02, 1);
    this.strokes++;
    this.from = at(this.ball.x, this.ball.y);
    this.struck = this.time;
    this.rings.fill(-9);
    Object.assign(this.fields, { beats: 0, gusted: false, lipped: false });
    this.ball.vx = Math.cos(angle) * speed;
    this.ball.vy = Math.sin(angle) * speed;
    this.become('rolling');
    this.tell({ what: 'putt', at: this.from, force: clamp(power, 0, 1) });
    return true;
  }

  step(): void {
    this.time += STEP;
    this.moveTurtles();
    for (const thing of this.loose) this.slide(thing);
    this.watchHens();
    switch (this.lie) {
      case 'still':
      case 'rolling':
        this.roll();
        break;
      case 'afloat':
        this.bob();
        break;
      case 'riding':
        this.ride();
        break;
      case 'piped':
        this.passThrough();
        break;
      case 'lost':
        if (this.since > GONE) this.putBack();
        break;
      case 'sunk':
    }
  }

  private become(lie: Lie): void {
    this.lie = lie;
    this.lieSince = this.time;
  }

  private tell(happening: Happening): void {
    this.happenings.push(happening);
  }

  private get here(): Vec {
    return at(this.ball.x, this.ball.y);
  }

  private roll(): void {
    const { ball, hole } = this;
    const before = this.here;
    if (this.lie === 'rolling') {
      ball.x += ball.vx * STEP;
      ball.y += ball.vy * STEP;
      this.rolled.x += ball.vx * STEP;
      this.rolled.y += ball.vy * STEP;
    }
    this.fall();

    if (this.z === 0) {
      const here = this.here;
      const push = this.slope(here);
      const speed = this.speed;
      const ground = this.ground(here);
      const tired = Math.max(0, this.time - this.struck - PATIENCE) * 9;
      const steep = Math.hypot(push.x, push.y);
      if (speed < 2.2 && steep <= ground.roll + tired) {
        ball.vx = ball.vy = 0;
        if (this.lie === 'rolling') this.become('still');
      } else {
        const slower = Math.max(0, speed - (ground.roll + tired + ground.drag * speed) * STEP) / (speed || 1);
        ball.vx = ball.vx * slower + push.x * STEP;
        ball.vy = ball.vy * slower + push.y * STEP;
      }
    }

    this.meet(before);
    // Whoever comes down on it can squeeze it against a kerb, but not through.
    if (this.z <= KERB && !this.leaping && !inside(ball, hole.edge) && inside(before, hole.edge)) Object.assign(ball, before);
    this.touchKerbs(ball, BALL, BOUNCE, this.z, (force, where) => {
      if (force > 6) this.tell({ what: 'knock', at: where, force: force / TOP_SPEED });
    });
    if (this.lie === 'still' && this.speed > 2.2) {
      this.struck = this.time;
      this.become('rolling');
    }
    // Pushed into a corner by somebody, it stays put.
    if (this.lie !== 'rolling' && this.lie !== 'still') return;

    if (this.z > 0) return;
    const here = this.here;
    if (!inside(here, hole.edge)) {
      this.tell({ what: 'out', at: here });
      if (this.leaping) this.strokes++;
      this.lose();
    } else if (this.wet(here)) {
      this.become('afloat');
    } else {
      this.leaping = false;
      this.tryCup(here);
    }
  }

  private fall(): void {
    if (this.z <= 0 && this.vz <= 0) return;
    this.vz -= GRAVITY * STEP;
    this.z += this.vz * STEP;
    if (this.z > 0) return;
    this.z = 0;
    if (this.wet(this.here)) {
      this.vz = 0;
      return;
    }
    const force = -this.vz;
    this.vz = force > 14 ? force * 0.34 : 0;
    this.tell({ what: 'land', at: this.here, force: force / 60 });
  }

  private wet(point: Vec): boolean {
    return !!this.hole.water?.some((shape) => inside(point, shape)) && !this.hole.bridges?.some((shape) => inside(point, shape));
  }

  private ground(point: Vec): { readonly roll: number; readonly drag: number } {
    if (this.hole.drifts?.some((shape) => inside(point, shape))) return DRIFT;
    if (this.hole.ice?.some((shape) => inside(point, shape))) return ICE;
    return { roll: ROLL, drag: DRAG };
  }

  /** What the lie of the land does to a ball. */
  private slope(point: Vec): Vec {
    let x = 0;
    let y = 0;
    for (const bowl of this.hole.bowls ?? []) {
      const away = gap(point, bowl.at);
      if (away > bowl.reach || away < 0.5) continue;
      x += ((bowl.at.x - point.x) / away) * bowl.pull;
      y += ((bowl.at.y - point.y) / away) * bowl.pull;
    }
    for (const ramp of this.hole.ramps ?? []) {
      if (rampHeight(ramp, point) > 0) x -= RAMP.slope;
    }
    return at(x, y);
  }

  private tryCup(here: Vec): void {
    const { cup, mouth = CUP } = this.hole;
    const away = gap(here, cup);
    if (away > mouth * 1.8) return;
    const speed = this.speed;
    if ((away < mouth * 0.85 && speed < 78) || (away < mouth * 0.4 && speed < 105)) {
      Object.assign(this.ball, { x: cup.x, y: cup.y, vx: 0, vy: 0 });
      this.become('sunk');
      this.tell({ what: 'sunk', at: cup });
      return;
    }
    if (speed === 0) return;
    // The rim leans in a little, and bends the path of a ball that is too fast.
    const pull = away < mouth ? 190 : 26;
    this.ball.vx += ((cup.x - here.x) / (away || 1)) * pull * STEP;
    this.ball.vy += ((cup.y - here.y) / (away || 1)) * pull * STEP;
    // It was over the hole, and now it is not.
    if (this.fields.lipped && away > mouth) this.tell({ what: 'lip', at: cup });
    this.fields.lipped = away < mouth;
  }

  /** Bounce the ball off something round that may itself be moving. Returns how hard, or 0. */
  private bump(middle: Vec, size: number, motion: Vec = at(0, 0), bounce = BOUNCE, kick = 0): number {
    const { ball } = this;
    const dx = ball.x - middle.x;
    const dy = ball.y - middle.y;
    const away = Math.hypot(dx, dy);
    if (away >= size + BALL) return 0;
    const nx = away ? dx / away : 1;
    const ny = away ? dy / away : 0;
    ball.x = middle.x + nx * (size + BALL);
    ball.y = middle.y + ny * (size + BALL);
    const into = (ball.vx - motion.x) * nx + (ball.vy - motion.y) * ny;
    if (into >= 0) return 0;
    const out = Math.max(-into * bounce, kick);
    ball.vx += (out - into) * nx;
    ball.vy += (out - into) * ny;
    return -into;
  }

  /** Everybody the ball can run into. */
  private meet(before: Vec): void {
    const { hole, ball, time } = this;
    if (hole.tree && this.z < 12) {
      const force = this.bump(hole.tree, TREE);
      if (force > 6) this.tell({ what: 'thud', at: hole.tree, force: force / TOP_SPEED });
      if (force > 32 && this.pears > 0) this.dropPear(hole.tree);
    }
    if (this.z < 6) {
      hole.turtles?.forEach(({ from, to, speed }, i) => {
        const turtle = this.turtles[i]!;
        const length = gap(from, to);
        const pace = turtle.hiding > 0 ? 0 : (speed * turtle.way) / length;
        const force = this.bump(this.turtle(i), TURTLE, at((to.x - from.x) * pace, (to.y - from.y) * pace));
        if (force > 9 && turtle.hiding <= 0.5) {
          if (turtle.hiding <= 0) this.tell({ what: 'turtle', at: this.turtle(i), which: i, count: 0 });
          turtle.hiding = 2.6;
        }
      });
      hole.hens?.forEach(({ at: where }, i) => {
        const hen = this.hens[i]!;
        if (hen.hop > 0) return;
        if (this.bump(where, HEN.size, undefined, 0.4) > 25) this.tell({ what: 'squawk', at: where, which: i, count: 0 });
      });
      for (const goose of hole.geese ?? []) {
        const length = gap(goose.at, goose.to);
        const motion = at(((goose.to.x - goose.at.x) / length) * goose.speed, ((goose.to.y - goose.at.y) / length) * goose.speed);
        for (const egg of eggs(goose, time)) {
          const force = this.bump(egg.at, EGG, motion, 0.9);
          if (force > 4) this.tell({ what: 'egg', at: egg.at, force: force / TOP_SPEED });
        }
      }
    }
    for (const dance of hole.dances ?? []) {
      for (const lady of dancers(dance, time)) {
        const spin = dance.speed * TAU;
        const motion = at(-(lady.y - dance.at.y) * spin, (lady.x - dance.at.x) * spin);
        const force = this.bump(lady, LADY, motion, 0.9);
        if (force > 4) this.tell({ what: 'lady', at: lady, force: force / TOP_SPEED });
      }
    }
    for (const { at: where, late } of hole.lords ?? []) {
      if (leap(late, time) > LORD.clear + this.z) continue;
      const force = this.bump(where, LORD.size);
      if (force > 4) this.tell({ what: 'lord', at: where, force: force / TOP_SPEED });
    }
    hole.drums?.forEach((drum, i) => {
      if (this.z > 6) return;
      const kick = DRUM.kick * 0.94 ** this.fields.beats;
      if (this.bump(drum, DRUM.size, undefined, BOUNCE, this.speed > 8 ? kick : 0) < 8) return;
      this.fields.beats++;
      this.drums[i] = time;
      this.tell({ what: 'drum', at: drum, which: i, count: this.fields.beats });
    });
    for (const thing of this.loose) if (Math.abs(thing.z - this.z) < 5) this.shove(thing);
    hole.rings?.forEach((ring, i) => this.throughRing(ring, i, before));
    this.blow();
    hole.pipes?.forEach((pipe, i) => {
      const away = gap(ball, pipe.at);
      if (i === this.fields.exit) {
        if (away > PIPE + BALL + 1) this.fields.exit = -1;
        return;
      }
      if (away > PIPE || ball.vx * Math.cos(pipe.facing) + ball.vy * Math.sin(pipe.facing) >= 0) return;
      this.fields.pipe = i;
      this.become('piped');
      this.tell({ what: pipe.to === i ? 'dud' : 'pipe', at: pipe.at });
    });
    this.climb(before);
  }

  private climb(before: Vec): void {
    // From behind, a ramp is a step.
    const step = this.hole.ramps?.find((one) => before.x >= one.right && rampHeight(one, this.ball) > 0);
    if (step && this.z < 3) {
      this.ball.x = step.right + 0.01;
      this.ball.vx = Math.abs(this.ball.vx) * BOUNCE;
      return;
    }
    const ramp = this.hole.ramps?.find((one) => rampHeight(one, before) > 0);
    if (!ramp || this.z > 0 || this.ball.x < ramp.right || this.ball.vx < 24) return;
    this.ball.vx = Math.min(this.ball.vx, RAMP.fastest);
    this.vz = Math.min(this.ball.vx * RAMP.lift, RAMP.highest);
    this.z = 5;
    this.leaping = true;
    this.tell({ what: 'jump', at: this.here });
  }

  private throughRing(ring: { readonly at: Vec; readonly facing: number }, which: number, before: Vec): void {
    const { ball } = this;
    const nx = Math.cos(ring.facing);
    const ny = Math.sin(ring.facing);
    for (const side of [-1, 1]) this.bump(at(ring.at.x - ny * RING.half * side, ring.at.y + nx * RING.half * side), 0.6);
    const was = (before.x - ring.at.x) * nx + (before.y - ring.at.y) * ny;
    const is = (ball.x - ring.at.x) * nx + (ball.y - ring.at.y) * ny;
    if (was < 0 === is < 0 || Math.abs((ball.x - ring.at.x) * -ny + (ball.y - ring.at.y) * nx) > RING.half) return;
    const way = is > was ? 1 : -1;
    const speed = Math.max(this.speed, RING.boost);
    ball.vx = ball.vx * 0.12 + nx * way * speed * 0.9;
    ball.vy = ball.vy * 0.12 + ny * way * speed * 0.9;
    const fresh = this.rings[which]! < 0;
    this.rings[which] = this.time;
    this.tell({ what: 'ring', at: ring.at, which, count: fresh ? this.rings.filter((when) => when >= 0).length : 0 });
  }

  /** A calling bird blows a ball that is on its way. One that lies still is left alone. */
  private blow(): void {
    const birds = this.hole.birds;
    if (!birds || this.lie !== 'rolling') return;
    const bird = birds[calling(birds.length, this.time)];
    if (!bird) return;
    const { ball } = this;
    const away = gap(ball, bird.at);
    if (away > BIRD.reach || away < 1) return;
    const angle = Math.atan2(ball.y - bird.at.y, ball.x - bird.at.x) - bird.facing;
    if (Math.cos(angle) < Math.cos(BIRD.spread)) return;
    const push = BIRD.push * (1 - (away / BIRD.reach) * 0.6) * STEP;
    ball.vx += Math.cos(bird.facing) * push;
    ball.vy += Math.sin(bird.facing) * push;
    if (this.fields.gusted) return;
    this.fields.gusted = true;
    this.tell({ what: 'gust', at: this.here });
  }

  /** The ball and something heavier knock each other away. */
  private shove(thing: Loose): void {
    const { ball } = this;
    const dx = ball.x - thing.x;
    const dy = ball.y - thing.y;
    const away = Math.hypot(dx, dy);
    if (away >= thing.size + BALL || away === 0) return;
    const nx = dx / away;
    const ny = dy / away;
    const over = thing.size + BALL - away;
    const share = thing.weight / (1 + thing.weight);
    ball.x += nx * over * share;
    ball.y += ny * over * share;
    thing.x -= nx * over * (1 - share);
    thing.y -= ny * over * (1 - share);
    const into = (ball.vx - thing.vx) * nx + (ball.vy - thing.vy) * ny;
    if (into >= 0) return;
    const push = -(1 + BOUNCE) * into;
    ball.vx += push * share * nx;
    ball.vy += push * share * ny;
    thing.vx -= push * (1 - share) * nx;
    thing.vy -= push * (1 - share) * ny;
    thing.turning += (ball.vx * ny - ball.vy * nx) * 0.012;
    if (into < -8) this.tell({ what: thing.kind === 'cow' ? 'cow' : 'thud', at: at(thing.x, thing.y), force: -into / TOP_SPEED });
  }

  private dropPear(tree: Vec): void {
    const angle = Math.atan2(this.ball.y - tree.y, this.ball.x - tree.x) + (PEARS - this.pears) * 2.4 + 1.2;
    this.pears--;
    this.loose.push({ kind: 'pear', x: tree.x + Math.cos(angle) * 7, y: tree.y + Math.sin(angle) * 7, vx: Math.cos(angle) * 14, vy: Math.sin(angle) * 14, z: 14, vz: 0, size: 1.5, weight: 0.5, spin: angle, turning: 0 });
    this.tell({ what: 'pear', at: tree });
  }

  private slide(thing: Loose): void {
    if (thing.z > 0 || thing.vz > 0) {
      thing.vz -= GRAVITY * STEP;
      thing.z += thing.vz * STEP;
      if (thing.z <= 0) {
        thing.z = 0;
        thing.vz = thing.vz < -14 ? -thing.vz * 0.3 : 0;
      }
    }
    const speed = Math.hypot(thing.vx, thing.vy);
    if (speed > 0) {
      const icy = this.hole.ice?.some((shape) => inside(thing, shape));
      const slower = Math.max(0, speed - (icy ? 5 + speed * 0.25 : 45) * STEP) / speed;
      thing.vx *= slower;
      thing.vy *= slower;
      thing.x += thing.vx * STEP;
      thing.y += thing.vy * STEP;
    }
    thing.spin += thing.turning * STEP;
    thing.turning *= 1 - 0.6 * STEP;
    for (const other of this.loose) {
      if (other === thing) break;
      const away = gap(thing, other);
      const over = thing.size + other.size - away;
      if (over <= 0 || away === 0) continue;
      const nx = (thing.x - other.x) / away;
      const ny = (thing.y - other.y) / away;
      const share = other.weight / (thing.weight + other.weight);
      thing.x += nx * over * share;
      thing.y += ny * over * share;
      other.x -= nx * over * (1 - share);
      other.y -= ny * over * (1 - share);
      const into = (thing.vx - other.vx) * nx + (thing.vy - other.vy) * ny;
      if (into >= 0) continue;
      thing.vx -= 1.8 * into * share * nx;
      thing.vy -= 1.8 * into * share * ny;
      other.vx += 1.8 * into * (1 - share) * nx;
      other.vy += 1.8 * into * (1 - share) * ny;
      if (thing.kind === 'cow' && into < -5) this.tell({ what: 'cow', at: at(thing.x, thing.y), force: -into / TOP_SPEED });
    }
    const { tree, cup } = this.hole;
    if (tree && thing.z === 0) this.keepOff(thing, tree, TREE, 1);
    // Nothing settles on the cup.
    if (thing.z === 0) this.keepOff(thing, cup, CUP, 0.004);
    this.touchKerbs(thing, thing.size, 0.7, 0);
  }

  private keepOff(thing: Loose, middle: Vec, size: number, firmly: number): void {
    const away = gap(thing, middle);
    const over = size + thing.size - away;
    if (over <= 0) return;
    const nx = away ? (thing.x - middle.x) / away : 1;
    const ny = away ? (thing.y - middle.y) / away : 0;
    thing.x += nx * over * firmly;
    thing.y += ny * over * firmly;
    const into = thing.vx * nx + thing.vy * ny;
    if (firmly < 1 || into >= 0) return;
    thing.vx -= 1.5 * into * nx;
    thing.vy -= 1.5 * into * ny;
  }

  private touchKerbs(thing: Mover, size: number, bounce: number, z: number, felt?: (force: number, where: Vec) => void): void {
    if (z > KERB) return;
    for (const { a, b, left, right, top, bottom } of this.segments) {
      if (thing.x < left - size || thing.x > right + size || thing.y < top - size || thing.y > bottom + size) continue;
      const touch = nearest(thing, a, b);
      const dx = thing.x - touch.x;
      const dy = thing.y - touch.y;
      const away = Math.hypot(dx, dy);
      if (away >= size || away === 0) continue;
      const nx = dx / away;
      const ny = dy / away;
      thing.x = touch.x + nx * size;
      thing.y = touch.y + ny * size;
      const into = thing.vx * nx + thing.vy * ny;
      if (into >= 0) continue;
      thing.vx -= (1 + bounce) * into * nx;
      thing.vy -= (1 + bounce) * into * ny;
      felt?.(-into, touch);
    }
  }

  private moveTurtles(): void {
    this.turtles.forEach((turtle, i) => {
      if (turtle.hiding > 0) {
        turtle.hiding = Math.max(0, turtle.hiding - STEP);
        return;
      }
      const { from, to, speed } = this.hole.turtles![i]!;
      turtle.along += turtle.way * speed * STEP;
      if (turtle.along > gap(from, to)) turtle.way = -1;
      if (turtle.along < 0) turtle.way = 1;
    });
  }

  turtle(which: number): Vec {
    const { from, to } = this.hole.turtles![which]!;
    const t = clamp(this.turtles[which]!.along / gap(from, to), 0, 1);
    return at(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
  }

  /** A hen who finds a ball lying about passes it on. */
  private watchHens(): void {
    this.hens.forEach((hen, i) => {
      const { at: where, to, pace } = this.hole.hens![i]!;
      hen.hop = Math.max(0, hen.hop - STEP);
      const near = gap(this.ball, where) < HEN.reach;
      if (!near) hen.armed = true;
      if (!hen.armed || !near || this.lie !== 'still' || this.strokes === 0) {
        hen.wind = 0;
        return;
      }
      hen.wind += STEP;
      if (hen.wind < HEN.windUp) return;
      Object.assign(hen, { wind: 0, armed: false, hop: 0.45 });
      const speed = speedFor(gap(this.ball, to), pace);
      const angle = Math.atan2(to.y - this.ball.y, to.x - this.ball.x);
      this.ball.vx = Math.cos(angle) * speed;
      this.ball.vy = Math.sin(angle) * speed;
      this.struck = this.time;
      this.become('rolling');
      this.tell({ what: 'hen', at: where, which: i, count: 0 });
    });
  }

  swanAt(which: number, time = this.time): Vec {
    const { count, speed } = this.hole.swans!;
    return this.lap!.at(time * speed + (which * this.lap!.length) / count);
  }

  private bob(): void {
    const { ball, hole } = this;
    ball.vx *= 1 - 9 * STEP;
    ball.vy *= 1 - 9 * STEP;
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    this.touchKerbs(ball, BALL, 0.4, 0);
    for (let i = 0; i < (hole.swans?.count ?? 0); i++) {
      if (gap(this.swanAt(i), ball) > SWAN) continue;
      this.swan = i;
      this.fields.landed = this.speed;
      this.become('riding');
      this.tell({ what: 'board', at: this.here });
      return;
    }
    // Quick enough, it skims out on the other side.
    if (!this.wet(this.here)) {
      this.become('rolling');
      return;
    }
    if (this.since < AFLOAT) return;
    this.strokes++;
    this.tell({ what: 'splash', at: this.here });
    this.lose();
  }

  private ride(): void {
    const { ball, lap } = this;
    const { count, speed, stop, shore } = this.hole.swans!;
    const swan = this.swanAt(this.swan);
    ball.vx = ball.vy = 0;
    const settle = Math.min(1, STEP * 14);
    ball.x += (swan.x - ball.x) * settle;
    ball.y += (swan.y - ball.y) * settle;
    if (this.since < 0.4) return;
    const length = lap!.length;
    const passed = (time: number): number => Math.floor((time * speed + (this.swan * length) / count) / length - stop);
    if (passed(this.time) === passed(this.time - STEP)) return;
    // The harder it landed on her, the further she throws it.
    const air = 0.5;
    const temper = clamp(0.75 + this.fields.landed / 160, 0.8, 1.35) / air;
    ball.vx = (shore.x - ball.x) * temper;
    ball.vy = (shore.y - ball.y) * temper;
    this.z = 0.01;
    this.vz = (GRAVITY * air) / 2;
    this.swan = -1;
    this.struck = this.time;
    this.become('rolling');
    this.tell({ what: 'alight', at: this.here });
  }

  private passThrough(): void {
    const { ball, fields } = this;
    const pipes = this.hole.pipes!;
    const pipe = pipes[fields.pipe]!;
    const exit = pipes[pipe.to]!;
    const wait = 0.45 + gap(pipe.at, exit.at) / 160;
    const speed = this.speed;
    if (this.since < wait) return;
    const out = clamp(speed * 0.92, 46, 110);
    Object.assign(ball, { x: exit.at.x, y: exit.at.y, vx: Math.cos(exit.facing) * out, vy: Math.sin(exit.facing) * out });
    fields.exit = pipe.to;
    fields.pipe = -1;
    this.become('rolling');
    this.tell({ what: 'pop', at: exit.at });
  }

  private lose(): void {
    this.ball.vx = this.ball.vy = this.vz = 0;
    this.leaping = false;
    this.become('lost');
  }

  private putBack(): void {
    Object.assign(this.ball, { ...this.from, vx: 0, vy: 0 });
    this.z = this.vz = 0;
    this.fields.exit = -1;
    this.become('still');
    this.tell({ what: 'back', at: this.from });
  }
}

function sides(shape: Shape, closed: boolean): Segment[] {
  return shape.slice(closed ? 0 : 1).map((b, i) => {
    const a = closed ? shape[(i + shape.length - 1) % shape.length]! : shape[i]!;
    return { a, b, left: Math.min(a.x, b.x), right: Math.max(a.x, b.x), top: Math.min(a.y, b.y), bottom: Math.max(a.y, b.y) };
  });
}
