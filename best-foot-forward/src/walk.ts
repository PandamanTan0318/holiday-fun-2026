/**
 * How to walk. There's a hip, and two very long legs. A foot that's down stays where it is, unless it's on ice. The one
 * that's up goes where it's put, and all the time it's up, the other one's getting tired.
 */
import { heightAt, stretchAt, under, type Street, type Thing } from './street';

export const TICK = 1 / 120;
/** As far apart as feet can go and still be stood on. */
const SPLITS = 184;
/** Hip to ankle, with the knee straight. */
export const LEG = 152;
const REACH = LEG * 0.985;
const FALLEN = 1.05;

export const GIFTS = ['coal', 'shortbread', 'salt', 'ginger'] as const;
export type Gift = (typeof GIFTS)[number];
/** How well each stays put on a tray. */
const GRIP: Readonly<Record<Gift, number>> = { coal: 0.2, shortbread: 0.25, salt: 0.18, ginger: 0.155 };
const TRAY = 50;

export interface Foot {
  x: number;
  y: number;
  down: boolean;
  /** Along the ice. */
  slip: number;
}
export interface Carried {
  readonly gift: Gift;
  /** Along the tray, from its middle. */
  at: number;
  pace: number;
  on: boolean;
}
export type Happening =
  | { readonly kind: 'down'; readonly foot: 0 | 1; readonly moved: number; readonly stubbed: boolean; readonly hard: number; readonly on: 'snow' | 'ice' | 'stone' | 'wood' | 'water' }
  | { readonly kind: 'dropped'; readonly gift: Gift; readonly x: number; readonly y: number; readonly way: number }
  | { readonly kind: 'fell' | 'arrived' | 'lamp' }
  | { readonly kind: 'cat' | 'sheep' | 'splash'; readonly x: number };

export interface Walker {
  readonly street: Street;
  /** How much there is of them, from 0 before any dumpling to 1. */
  readonly full: number;
  readonly feet: [Foot, Foot];
  held: 0 | 1 | null;
  /** Where it was lifted from. */
  from: number;
  /** Whether it's come up against something. */
  stubbed: boolean;
  /** How fast it's being dragged along the ground, if it is. */
  scrape: number;
  /** Where the foot's been asked to go. */
  want: { x: number; y: number };
  hip: { x: number; y: number; vx: number; vy: number };
  /** From upright, in radians: positive is forwards. */
  lean: number;
  leaning: number;
  tilt: number;
  tilting: number;
  /** Seconds the standing leg's been at it. */
  tired: number;
  readonly tray: Carried[];
  time: number;
  state: 'walking' | 'fallen' | 'home';
  /** Cats that have been stood on. */
  readonly awake: Set<Thing>;
  lamp: number;
  readonly said: Happening[];
}

export function begin(street: Street, at = 0, gifts: readonly Gift[] = GIFTS, full = 0): Walker {
  const foot = (x: number): Foot => ({ x, y: under(street, x).y, down: true, slip: 0 });
  const feet: [Foot, Foot] = [foot(at - 34), foot(at + 30)];
  return {
    street,
    full,
    feet,
    held: null,
    from: 0,
    stubbed: false,
    scrape: 0,
    want: { x: 0, y: 0 },
    hip: { x: at, y: Math.min(feet[0].y, feet[1].y) + 142, vx: 0, vy: 0 },
    lean: 0,
    leaning: 0,
    tilt: 0,
    tilting: 0,
    tired: 0,
    tray: GIFTS.filter((gift) => gifts.includes(gift)).map((gift) => ({ gift, at: GIFTS.indexOf(gift) * 25 - 37.5, pace: 0, on: true })),
    time: 0,
    state: 'walking',
    awake: new Set(),
    lamp: at,
    said: [],
  };
}

/** The one that's furthest behind, which is nearly always the one to move. */
export const behind = (walker: Walker): 0 | 1 => (walker.feet[0].x <= walker.feet[1].x ? 0 : 1);

export function lift(walker: Walker, which: 0 | 1 = behind(walker)): void {
  if (walker.state !== 'walking' || walker.held !== null) return;
  // One at a time. The other has to have landed.
  if (!walker.feet[1 - which]!.down) return;
  const foot = walker.feet[which];
  walker.held = which;
  foot.slip = 0;
  if (foot.down) walker.from = foot.x;
  walker.stubbed = false;
  // Clear of the ground, or it would only scrape along it.
  walker.want = { x: foot.x, y: foot.y + 9 };
}
export function letGo(walker: Walker): void {
  walker.held = null;
}

export function sheepAt(thing: Extract<Thing, { kind: 'sheep' }>, time: number): { x: number; way: 1 | -1 } {
  const long = thing.x1 - thing.x0;
  const part = ((time * thing.pace) / long) % 2;
  return part < 1 ? { x: thing.x0 + long * part, way: 1 } : { x: thing.x1 - long * (part - 1), way: -1 };
}
/** From 0 to 1. It comes and goes, and can be heard coming. */
export const gustAt = (time: number): number => Math.max(0, Math.sin(time * 1.15) - 0.25) / 0.75;

function jolt(walker: Walker, by: number): void {
  walker.leaning += by;
  walker.tilting += by * 1.4;
}

/** Moves a foot that's up, but not through anything. */
function carry(walker: Walker, foot: Foot, dt: number): void {
  const { hip, want, street } = walker;
  // There's nothing further back than the bottom of the hill.
  const stand = walker.feet[1 - walker.held!]!.x;
  let [x, y] = [Math.max(-190, stand - SPLITS, Math.min(stand + SPLITS, want.x)), want.y];
  // Only as far as there's leg. A leg that's stretched right out comes up at the end, which helps with kerbs.
  const far = Math.hypot(x - hip.x, y - hip.y);
  if (far > REACH) [x, y] = [hip.x + ((x - hip.x) * REACH) / far, hip.y + ((y - hip.y) * REACH) / far];
  y = Math.min(y, hip.y - 34);
  const [dx, dy] = [x - foot.x, y - foot.y];
  const was = foot.x;
  const scraping = foot.y < under(street, foot.x).y + 1.5 && y < foot.y + 4;
  const most = (scraping ? 150 : 820) * dt;
  const step = Math.min(1, most / (Math.hypot(dx, dy) || 1));
  const next = foot.y + dy * step;
  foot.y = Math.max(next, under(street, foot.x).y);
  const across = foot.x + dx * step;
  const ground = under(street, across).y;
  // Up a kerb without being asked, but not up a wall.
  if (ground <= foot.y + 7) {
    foot.x = across;
    // Going uphill isn't the same as being pushed into the ground.
    if (ground > foot.y && !scraping) want.y += ground - foot.y;
    foot.y = Math.max(foot.y, ground);
  } else walker.stubbed = true;
  walker.scrape = scraping ? Math.max(Math.abs(foot.x - was) / dt, walker.scrape * (1 - 5 * dt)) : 100;
}

export function tick(walker: Walker): void {
  const dt = TICK;
  const { feet, hip, street } = walker;
  if (walker.state === 'home') return;
  walker.time += dt;
  if (walker.state === 'fallen') {
    walker.lean += walker.leaning * dt;
    walker.leaning += Math.sign(walker.lean) * 9 * dt;
    if (Math.abs(walker.lean) > Math.PI / 2) [walker.lean, walker.leaning] = [(Math.sign(walker.lean) * Math.PI) / 2, 0];
    const floor = heightAt(street, hip.x) + 16;
    hip.vy -= 900 * dt;
    hip.y = Math.max(floor, hip.y + hip.vy * dt);
    hip.x += hip.vx * dt;
    hip.vx *= 0.985;
    return;
  }

  feet.forEach((foot, i) => {
    if (walker.held === i) {
      foot.down = false;
      carry(walker, foot, dt);
      return;
    }
    const ground = under(street, foot.x);
    if (!foot.down) {
      const fall = Math.max(150, foot.slip) + 1500 * dt;
      foot.slip = fall;
      // It can't come down any further than the knees will let it, and they're bending.
      const lowest = hip.y - Math.sqrt(Math.max(0, REACH ** 2 - (foot.x - hip.x) ** 2));
      foot.y = Math.max(ground.y, Math.min(foot.y, Math.max(lowest, foot.y - fall * dt)));
      if (foot.y > ground.y + 0.01) return;
      foot.y = ground.y;
      foot.down = true;
      foot.slip = 0;
      const hard = Math.min(1, fall / 600);
      walker.said.push({ kind: 'down', foot: i as 0 | 1, moved: Math.abs(foot.x - walker.from), stubbed: walker.stubbed, hard, on: ground.kind });
      jolt(walker, hard * 0.22 * Math.sign(foot.x - hip.x));
      if (ground.kind === 'water') {
        walker.said.push({ kind: 'splash', x: foot.x });
        topple(walker, Math.sign(foot.x - hip.x) || 1);
        return;
      }
      if (ground.loose) jolt(walker, 0.7 * (Math.sin(foot.x) > 0 ? 1 : -1));
      for (const thing of street.things) {
        if (thing.kind !== 'cat' || walker.awake.has(thing) || foot.x + 21 < thing.x0 || foot.x - 9 > thing.x1) continue;
        walker.awake.add(thing);
        walker.said.push({ kind: 'cat', x: foot.x });
        jolt(walker, 2.3);
      }
      return;
    }
    if (ground.kind === 'ice') {
      // Legs apart on ice go further apart, and downhill's downhill.
      const { x0, x1, y0, y1 } = stretchAt(street, foot.x);
      const spread = foot.x - hip.x;
      const push = Math.sign(spread) * Math.max(0, Math.abs(spread) - 26) * 3.4 - ((y1 - y0) / (x1 - x0)) * 420;
      foot.slip += push * dt;
      foot.slip *= 1 - 0.9 * dt;
      const x = foot.x + foot.slip * dt;
      if (under(street, x).y <= foot.y + 7) foot.x = x;
      else foot.slip = 0;
      foot.y = under(street, foot.x).y;
    } else foot.slip = 0;
  });
  if ((walker.state as string) !== 'walking') return;

  // Whatever's down holds them up. A foot that's being held against the ground helps too.
  const holding = feet.filter((foot, i) => foot.down || (walker.held === i && walker.scrape < 12 && foot.y <= under(street, foot.x).y + 1.5));
  const both = holding.length > 1;
  const stand = feet.find(({ down }) => down) ?? feet[0];
  const other = feet[0] === stand ? feet[1] : feet[0];
  walker.tired = both ? Math.max(0, walker.tired - dt * 1.6) : walker.tired + dt;

  const middle = both ? (feet[0].x + feet[1].x) / 2 : stand.x + Math.max(-74, Math.min(74, (other.x - stand.x) * 0.45));
  const before = hip.vx;
  hip.vx += ((middle - hip.x) * 34 - hip.vx * 9.5) * dt;
  hip.x += hip.vx * dt;
  const pull = (hip.vx - before) / dt;
  let height = Infinity;
  for (const foot of holding.length ? holding : [stand]) height = Math.min(height, foot.y + Math.sqrt(Math.max(900, (LEG * 0.95) ** 2 - (foot.x - hip.x) ** 2)));
  // Bending the one leg, so that the other can get down there.
  if (!both) {
    const low = Math.max(under(street, other.x).y, walker.held === null ? -Infinity : Math.min(walker.want.y, other.y));
    height = Math.min(height, low + Math.sqrt(Math.max(900, (LEG * 0.95) ** 2 - (other.x - hip.x) ** 2)));
  }
  hip.vy += ((height - hip.y) * 150 - hip.vy * 21) * dt;
  hip.y += hip.vy * dt;

  // Legs only go so far.
  for (const foot of feet) {
    if (foot.down && Math.abs(foot.x - hip.x) > LEG * 0.9) {
      topple(walker, Math.sign(hip.x - foot.x) || 1);
      return;
    }
  }

  // Leaning.
  const off = hip.x - stand.x;
  const heavy = 1 + walker.full * 0.35;
  const stiff = both ? 46 : 34 * Math.exp(-(((walker.tired * heavy) / 2.6) ** 1.7));
  const sway = both ? 0 : Math.sin(walker.time * 5.3) * Math.min(1.6, walker.tired * 0.55) * heavy;
  let push = both ? 0 : (off / LEG) * 4.6 * heavy + sway;
  for (const thing of street.things) {
    if (thing.kind === 'gust' && hip.x > thing.x0 && hip.x < thing.x1) push += gustAt(walker.time) * thing.push * (both ? 0.55 : 1);
    else if (thing.kind === 'sheep') {
      const sheep = sheepAt(thing, walker.time);
      for (const foot of feet) {
        if (Math.abs(foot.x - sheep.x) > 26 || foot.y > heightAt(street, sheep.x) + 46) continue;
        if (walker.said.some(({ kind }) => kind === 'sheep')) continue;
        if ((foot.x - sheep.x) * sheep.way > 0) {
          push += sheep.way * 5;
          if (walker.time % 0.8 < dt) walker.said.push({ kind: 'sheep', x: sheep.x });
        }
      }
    } else if (thing.kind === 'lamp' && thing.x > walker.lamp && both && Math.min(feet[0].x, feet[1].x) > thing.x - 40) {
      walker.lamp = thing.x;
      walker.said.push({ kind: 'lamp' });
    }
  }
  walker.leaning += (push - stiff * walker.lean - (both ? 9 : 4.6) * walker.leaning - pull * 0.003) * dt;
  walker.lean += walker.leaning * dt;
  if (Math.abs(walker.lean) > FALLEN) {
    topple(walker, Math.sign(walker.lean));
    return;
  }

  // The tray, which is held out in front by somebody doing their best.
  walker.tilting += (-pull * 0.018 - 95 * (walker.tilt - walker.lean * 0.62) - 11 * walker.tilting) * dt;
  walker.tilt += walker.tilting * dt;
  const steep = Math.sin(walker.tilt);
  const on = walker.tray.filter((each) => each.on);
  for (const each of on) {
    const grip = GRIP[each.gift];
    // Positive leans forward, so things go forward.
    if (Math.abs(steep) > grip) each.pace += (steep - Math.sign(steep) * grip) * 1800 * dt;
    else each.pace *= 1 - 9 * dt;
    each.at += each.pace * dt;
  }
  on.sort((a, b) => a.at - b.at);
  on.forEach((each, i) => {
    const next = on[i + 1];
    if (!next || next.at - each.at >= 20) return;
    const lap = (20 - (next.at - each.at)) / 2;
    each.at -= lap;
    next.at += lap;
    each.pace = next.pace = (each.pace + next.pace) / 2;
  });
  for (const each of on) {
    if (Math.abs(each.at) <= TRAY) continue;
    each.on = false;
    walker.said.push({ kind: 'dropped', gift: each.gift, x: each.at, y: 0, way: Math.sign(each.at) });
  }

  if (both && feet.every(({ down }) => down) && Math.max(feet[0].x, feet[1].x) > street.door + 4) {
    walker.state = 'home';
    walker.said.push({ kind: 'arrived' });
  }
}

function topple(walker: Walker, way: number): void {
  walker.state = 'fallen';
  walker.held = null;
  walker.leaning = way * Math.max(1.2, Math.abs(walker.leaning));
  walker.said.push({ kind: 'fell' });
  for (const each of walker.tray) {
    if (each.on) walker.said.push({ kind: 'dropped', gift: each.gift, x: each.at, y: 0, way });
    each.on = false;
  }
}

/** Where the knee goes. It bends forwards. */
export function knee(hip: { x: number; y: number }, foot: { x: number; y: number }): { x: number; y: number } {
  const half = LEG / 2;
  const [dx, dy] = [foot.x - hip.x, foot.y - hip.y];
  const far = Math.max(1, Math.hypot(dx, dy));
  const out = Math.sqrt(Math.max(0, half * half - (far * far) / 4));
  return { x: hip.x + dx / 2 - (dy / far) * out, y: hip.y + dy / 2 + (dx / far) * out };
}
