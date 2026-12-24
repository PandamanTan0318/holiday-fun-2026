import { Box, Circle, Polygon, RevoluteJoint, Vec2, World, type Body, type Contact, type Joint } from 'planck';
import { CAT, FLOOR, GRAVITY, LEAP, POUNCES, STEP, TALL, WIDE } from './size';
import { kind, type Kind, type ThingId } from './things';

const PUFF = 2.4;

export interface Put {
  readonly id: ThingId;
  readonly x: number;
  /** Where its bottom is. */
  readonly y: number;
  /** The one thing they asked you not to touch. */
  readonly dear?: boolean;
}
export interface Thing extends Put {
  readonly kind: Kind;
  readonly body: Body;
  /** Which one of its kind it is, so that they don’t all look the same. */
  readonly n: number;
  /** Still on its nail or its chain. */
  hanging: boolean;
  chain: Joint | null;
  spoilt: boolean;
  /** Which way the cloth is being pulled, and seconds left of it. */
  pull: number;
  pulling: number;
  bare: boolean;
}
export interface Spoil {
  readonly id: ThingId;
  readonly dear: boolean;
  readonly price: number;
  readonly how: 'broke' | 'fell';
  /** Which pounce did it, from 1. */
  readonly pounce: number;
}
export type Happening =
  | { readonly type: 'spoil'; readonly spoil: Spoil; readonly x: number; readonly y: number }
  | { readonly type: 'smash'; readonly id: ThingId; readonly n: number; readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly angle: number }
  | { readonly type: 'knock'; readonly id: ThingId; readonly x: number; readonly y: number; readonly hard: number }
  | { readonly type: 'snap' | 'cloth' | 'bounce'; readonly id: ThingId; readonly x: number; readonly y: number }
  | { readonly type: 'pounce' | 'puff' | 'land'; readonly x: number; readonly y: number; readonly hard: number };

/** What happened, for the claim form. */
export interface Report {
  readonly log: readonly Spoil[];
  readonly ruin: number;
  readonly worth: number;
  readonly pounces: number;
  readonly puffs: number;
  /** Pounces with a bounce off something springy in them. */
  readonly bounces: number;
  /** Pounces that ended on the floor. */
  readonly floored: number;
  /** How many of these are still as they were. */
  readonly left: Readonly<Partial<Record<ThingId, number>>>;
}

/** What everything in a room costs, and everything inside it. */
export function worthOf(room: readonly Put[]): number {
  let worth = 0;
  for (const { id } of room) {
    const { price, spills } = kind(id);
    worth += price + (spills ? kind(spills[0] as ThingId).price * spills[1] : 0);
  }
  return worth;
}

const FLOORED = 2;
const EVERYTHING = 0xffff;

/** One go at one hall. The same pounces at the same moments always do the same damage. */
export class Romp {
  readonly world = new World({ gravity: new Vec2(0, GRAVITY), allowSleep: true });
  readonly cat: Body;
  things: Thing[] = [];
  readonly log: Spoil[] = [];
  readonly worth: number;
  ruin = 0;
  pounces = 0;
  puffs = 0;
  bounces = 0;
  floored = 0;
  time = 0;
  /** On her feet, and could go again. */
  ready = true;
  /** She can puff herself up once a pounce. */
  puffable = false;
  over = false;
  /** Bounces in this pounce. */
  private sprung = 0;
  private since = 0;
  private stood = 0;
  private quiet = 0;
  private happenings: Happening[] = [];
  private readonly made: Partial<Record<ThingId, number>> = {};
  private readonly smashing = new Map<Thing, true>();
  private readonly loosening = new Set<Thing>();
  private readonly walls: Body;

  constructor(room: readonly Put[], cat: readonly [number, number]) {
    this.walls = this.world.createBody();
    const wall = (x: number, y: number, w: number, h: number): void => {
      this.walls.createFixture({ shape: new Box(w / 2, h / 2, new Vec2(x, y)), friction: 0.7, filterCategoryBits: FLOORED });
    };
    wall(WIDE / 2, FLOOR + 1, WIDE + 8, 2);
    wall(WIDE / 2, -1, WIDE + 8, 2);
    wall(-1, TALL / 2, 2, TALL + 4);
    wall(WIDE + 1, TALL / 2, 2, TALL + 4);
    this.worth = worthOf(room);
    for (const put of room) this.add(put);
    this.cat = this.world.createBody({ type: 'dynamic', position: new Vec2(cat[0], cat[1] - CAT.h / 2), fixedRotation: true, bullet: true });
    const { w, h } = CAT;
    this.cat.createFixture({ shape: new Polygon([[-w / 2, -h / 5], [-w / 4, -h / 2], [w / 4, -h / 2], [w / 2, -h / 5], [w / 2, h / 4], [w / 3, h / 2], [-w / 3, h / 2], [-w / 2, h / 4]].map(([x, y]) => new Vec2(x!, y!))), density: 8.5, friction: 0.55, restitution: 0.05 });
    this.world.on('post-solve', (contact, impulse) => this.felt(contact, impulse.normalImpulses.slice(0, contact.getManifold().pointCount).reduce((sum, one) => sum + one, 0)));
    this.world.on('begin-contact', (contact) => this.touched(contact));
  }

  private add(put: Put, flung?: { vx: number; vy: number; spin: number }): Thing {
    const about = kind(put.id);
    const body = this.world.createBody({
      type: about.fixed || about.hung === 'nail' ? 'static' : 'dynamic',
      position: new Vec2(put.x, put.y - about.h / 2),
      gravityScale: about.floats ? -0.25 : 1,
      linearDamping: about.floats ? 0.9 : 0,
      angularDamping: about.floats ? 2 : 0.3,
      awake: !!flung || !!about.floats,
    });
    for (const part of about.parts ?? [{ box: [about.w, about.h] as const }]) {
      const shape = part.ball
        ? new Circle(new Vec2(part.ball[1] ?? 0, part.ball[2] ?? 0), part.ball[0])
        : part.box
          ? new Box(part.box[0] / 2, part.box[1] / 2, new Vec2(part.box[2] ?? 0, part.box[3] ?? 0))
          : new Polygon(pairs(part.poly!));
      body.createFixture({ shape, density: about.heft, friction: about.bounce ? 0.4 : 0.55, restitution: about.bounce ?? 0.08, filterMaskBits: part.legs ? FLOORED : EVERYTHING });
    }
    if (part(about)) body.setAngularDamping(1.2);
    if (flung) {
      body.setLinearVelocity(new Vec2(flung.vx, flung.vy));
      body.setAngularVelocity(flung.spin);
    }
    const n = (this.made[put.id] = (this.made[put.id] ?? -1) + 1);
    const thing: Thing = { ...put, kind: about, body, n, hanging: !!about.hung, chain: null, spoilt: false, pull: 0, pulling: 0, bare: !about.cloth };
    body.setUserData(thing);
    if (about.hung === 'chain') thing.chain = this.world.createJoint(new RevoluteJoint({}, this.walls, body, new Vec2(put.x, 0)));
    this.things.push(thing);
    return thing;
  }

  private touched(contact: Contact): void {
    const [one, other] = [contact.getFixtureA().getBody(), contact.getFixtureB().getBody()];
    if (one !== this.cat && other !== this.cat) return;
    const thing = (one === this.cat ? other : one).getUserData() as Thing | null;
    // Only from on top, not from brushing past the side.
    const above = thing && this.cat.getPosition().y < thing.body.getPosition().y - thing.kind.h * 0.3;
    if ((thing?.kind.bounce ?? 0) >= 0.9 && above && this.cat.getLinearVelocity().y > 3 && this.pounces > 0) {
      if (this.sprung++ === 0) this.bounces++;
      // Two good ones, and then she’d like to get on.
      else contact.setRestitution(0.35);
      this.tell({ type: 'bounce', id: thing.id, x: this.cat.getPosition().x, y: this.cat.getPosition().y });
    }
  }
  private felt(contact: Contact, impulse: number): void {
    if (this.pounces === 0) return;
    for (const [mine, its] of [[contact.getFixtureA(), contact.getFixtureB()], [contact.getFixtureB(), contact.getFixtureA()]] as const) {
      const body = mine.getBody();
      const thing = body.getUserData() as Thing | null;
      if (!thing) {
        if (body === this.cat && impulse / body.getMass() > 3.5) this.tell({ type: 'land', x: body.getPosition().x, y: body.getPosition().y, hard: impulse / body.getMass() });
        continue;
      }
      if (thing.hanging) {
        if (impulse > (thing.kind.hold ?? 0)) this.loosening.add(thing);
        continue;
      }
      if (thing.kind.fixed) continue;
      const sudden = impulse / body.getMass();
      if (thing.kind.tough !== undefined && sudden > thing.kind.tough) this.smashing.set(thing, true);
      else if (sudden > 2.2 && impulse > 0.25 && !(its.getBody().getUserData() as Thing | null)?.kind.floats) {
        const { x, y } = body.getPosition();
        this.tell({ type: 'knock', id: thing.id, x, y, hard: impulse });
      }
    }
  }
  private tell(happening: Happening): void {
    this.happenings.push(happening);
  }
  /** What’s happened since the last time anybody asked. */
  news(): Happening[] {
    const news = this.happenings;
    this.happenings = [];
    return news;
  }

  /** Jumps this fast, in metres a second. */
  pounce(vx: number, vy: number): boolean {
    if (!this.ready || this.over || this.pounces >= POUNCES) return false;
    const speed = Math.hypot(vx, vy);
    if (!(speed > 0.5)) return false;
    const most = Math.min(1, LEAP / speed);
    this.pounces++;
    this.ready = false;
    this.puffable = true;
    this.since = this.stood = this.quiet = this.sprung = 0;
    this.cat.setAwake(true);
    this.cat.setLinearVelocity(new Vec2(vx * most, vy * most));
    const { x, y } = this.cat.getPosition();
    this.tell({ type: 'pounce', x, y, hard: speed * most });
    return true;
  }
  /** Twice the size, in no time. Pushes everything away, and her up. */
  puff(): boolean {
    if (!this.puffable || this.ready || this.over) return false;
    this.puffable = false;
    this.puffs++;
    const at = this.cat.getPosition();
    const { x, y } = at;
    for (const thing of this.things) {
      const { body } = thing;
      const to = Vec2.sub(body.getPosition(), at);
      const far = Math.max(0, to.length() - Math.min(thing.kind.w, thing.kind.h) / 2);
      if (far > PUFF || thing.kind.fixed) continue;
      const strong = 1 - far / PUFF;
      if (thing.kind.hung && thing.hanging) {
        if (strong * 28 > (thing.kind.hold ?? 0)) this.loosen(thing);
        else if (!thing.chain) continue;
      }
      to.normalize();
      // Light things fly, and heavy ones only rock.
      const push = Math.min(body.getMass() * 11, 13) * strong;
      body.setAwake(true);
      body.applyLinearImpulse(new Vec2(to.x * push, to.y * push - push * 0.25), new Vec2(body.getPosition().x, body.getPosition().y - thing.kind.h * 0.2));
    }
    const { x: vx, y: vy } = this.cat.getLinearVelocity();
    this.cat.setAwake(true);
    this.cat.setLinearVelocity(new Vec2(vx * 0.8, Math.min(vy * 0.4, 0) - 6.5));
    this.since = Math.min(this.since, 1);
    this.stood = 0;
    this.tell({ type: 'puff', x, y, hard: 10 });
    return true;
  }

  step(): void {
    this.time += STEP;
    this.since += STEP;
    this.drag();
    this.world.step(STEP, 8, 4);
    this.world.clearForces();
    for (const thing of this.loosening) this.loosen(thing);
    this.loosening.clear();
    for (const thing of this.smashing.keys()) this.smash(thing);
    this.smashing.clear();
    if (this.pounces > 0) {
      for (const thing of [...this.things]) {
        if (!thing.spoilt && thing.kind.tips && Math.abs(Math.sin(thing.body.getAngle() / 2)) > 0.42) {
          this.spoil(thing, 'fell');
          this.spill(thing);
        }
      }
    }
    this.watch();
  }

  /** The cloth comes with her, and so does whatever’s on it. */
  private drag(): void {
    const { x, y } = this.cat.getPosition();
    const { x: vx } = this.cat.getLinearVelocity();
    for (const thing of this.things) {
      if (!thing.kind.cloth) continue;
      const at = thing.body.getPosition();
      if (!thing.bare && this.pounces > 0 && Math.abs(vx) > 3 && Math.abs(x - at.x) < thing.kind.w / 2 + 0.2 && y > at.y - thing.kind.h / 2 + 0.2 && y < at.y + thing.kind.h / 2 + 0.2) {
        thing.bare = true;
        thing.pull = Math.sign(vx) * Math.min(8, Math.abs(vx) * 0.75);
        thing.pulling = 0.45;
        this.tell({ type: 'cloth', id: thing.id, x: at.x, y: at.y });
      }
      if (thing.pulling <= 0) continue;
      thing.pulling -= STEP;
      for (let edge = thing.body.getContactList(); edge; edge = edge.next ?? null) {
        const other = edge.other;
        if (!other || !edge.contact.isTouching() || !other.isDynamic() || other === this.cat || other.getPosition().y > at.y) continue;
        const { x: ox, y: oy } = other.getLinearVelocity();
        other.setAwake(true);
        other.setLinearVelocity(new Vec2(ox + (thing.pull - ox) * 0.3, oy));
      }
    }
  }

  private loosen(thing: Thing): void {
    if (!thing.hanging) return;
    thing.hanging = false;
    if (thing.chain) this.world.destroyJoint(thing.chain);
    thing.chain = null;
    thing.body.setDynamic();
    thing.body.setAwake(true);
    const { x, y } = thing.body.getPosition();
    this.tell({ type: 'snap', id: thing.id, x, y });
    this.spoil(thing, 'fell');
  }
  private smash(thing: Thing): void {
    const at = this.things.indexOf(thing);
    if (at < 0) return;
    this.things.splice(at, 1);
    const { x, y } = thing.body.getPosition();
    const { x: vx, y: vy } = thing.body.getLinearVelocity();
    this.tell({ type: 'smash', id: thing.id, n: thing.n, x, y, vx, vy, angle: thing.body.getAngle() });
    const whole = !thing.spoilt;
    this.spoil(thing, 'broke');
    // What was on top of it has further to go.
    for (let edge = thing.body.getContactList(); edge; edge = edge.next ?? null) edge.other?.setAwake(true);
    this.world.destroyBody(thing.body);
    if (whole) this.spill(thing);
  }
  private spoil(thing: Thing, how: Spoil['how']): void {
    if (thing.spoilt) return;
    thing.spoilt = true;
    if (thing.kind.price === 0) return;
    const spoil: Spoil = { id: thing.id, dear: !!thing.dear, price: thing.kind.price, how, pounce: this.pounces };
    this.log.push(spoil);
    this.ruin += spoil.price;
    const { x, y } = thing.body.getPosition();
    this.tell({ type: 'spoil', spoil, x, y });
  }
  private spill(thing: Thing): void {
    if (!thing.kind.spills) return;
    const [id, many] = thing.kind.spills as readonly [ThingId, number];
    const { x, y } = thing.body.getPosition();
    const { x: vx } = thing.body.getLinearVelocity();
    const about = kind(id);
    for (let i = 0; i < many; i++) {
      const aside = (i - (many - 1) / 2) * about.w * 1.1;
      const px = Math.min(WIDE - about.w, Math.max(about.w, x + aside));
      this.add({ id, x: px, y: Math.min(FLOOR - 0.05, Math.max(about.h + 0.1, y + about.h / 2 - (i % 2) * about.h)) }, { vx: vx * 0.6 + aside * 2.4, vy: -3.2 - (i % 3), spin: (i % 2 ? 1 : -1) * 3 });
    }
  }

  /** Is she on her feet, and is it all over? */
  private watch(): void {
    const { x: vx, y: vy } = this.cat.getLinearVelocity();
    let standing = false;
    let floor = false;
    for (let edge = this.cat.getContactList(); edge; edge = edge.next ?? null) {
      if (!edge.contact.isTouching()) continue;
      const normal = edge.contact.getWorldManifold(null)?.normal;
      if (!normal) continue;
      if ((edge.contact.getFixtureA().getBody() === this.cat ? normal.y : -normal.y) > 0.5) {
        standing = true;
        floor ||= edge.other === this.walls;
      }
    }
    if (!this.ready && this.pounces > 0) {
      if (standing && this.since > 0.12) {
        this.cat.setLinearVelocity(new Vec2(vx * 0.93, vy));
        this.stood = Math.hypot(vx, vy) < 1.6 ? this.stood + STEP : 0;
      } else this.stood = 0;
      if (this.stood > 0.12 || this.since > 4) {
        this.puffable = false;
        if (floor) this.floored++;
        if (this.pounces < POUNCES) this.ready = true;
        else this.stood = 1;
      }
    }
    if (this.over || this.pounces === 0) return;
    if (this.things.every((thing) => thing.spoilt || thing.kind.price === 0)) this.quiet += STEP * 2;
    else if (this.pounces === POUNCES && !this.puffable) {
      const moving = this.things.some(({ body, kind: about }) => !about.floats && about.price > 0 && body.isAwake() && body.getLinearVelocity().length() > 0.35);
      this.quiet = moving && this.since < 9 ? 0 : this.quiet + STEP;
    }
    if (this.quiet > 0.8) this.finish();
  }
  /** Time to look innocent. */
  finish(): void {
    this.over = true;
    this.ready = this.puffable = false;
  }

  report(): Report {
    const left: Partial<Record<ThingId, number>> = {};
    for (const thing of this.things) if (!thing.spoilt) left[thing.id] = (left[thing.id] ?? 0) + 1;
    return { log: this.log, ruin: this.ruin, worth: this.worth, pounces: this.pounces, puffs: this.puffs, bounces: this.bounces, floored: this.floored, left };
  }
}

const pairs = (points: readonly number[]): Vec2[] => {
  const all: Vec2[] = [];
  for (let i = 0; i < points.length; i += 2) all.push(new Vec2(points[i]!, points[i + 1]!));
  return all;
};
/** Balls stop rolling in the end. */
const part = (about: Kind): boolean => !!about.parts?.every((one) => one.ball) && !about.floats;
