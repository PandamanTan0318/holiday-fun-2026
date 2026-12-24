import { BALL, DOOR, DRAIN, EDGES, FLIPPER, FOOT, KEY, LANDING, LANE_LINE, LEFT, mirror, onWire, PINS, RIGHT, START, TALL, WIDE, WIRE_LONG, type Edge, type Part } from './table';

export const STEP = 1 / 1000;
const TOP_SPEED = 2600;
/** Pull of the slope, in millimetres a second each second. */
export const SLOPE = { proper: 800, gentle: 520 } as const;
/** Degrees that a shot can be off and still be helped in. */
export const HELP = { proper: 5.5, gentle: 8 } as const;
export type Slope = keyof typeof SLOPE;

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How far up the wire it is, and how fast along it, or null on the table. */
  wire: number | null;
  /** Seconds left behind the verger's door. */
  held: number;
  /** Seconds that it has hardly moved. */
  still: number;
}
export type Line = 'high0' | 'high1' | 'high2' | 'high3' | 'leftLane' | 'rightLane' | 'key' | 'leftIn' | 'rightIn' | 'leftOut' | 'rightOut' | 'stairs' | 'top' | 'door';

/** What the table tells whoever is keeping score. */
export interface Ears {
  hit(part: Part, hard: number, ball: Ball): void;
  /** A ball crossed a line. `up` is whether it was on its way up. */
  cross(line: Line, up: boolean, speed: number, ball: Ball): void;
  gone(ball: Ball): void;
  flip(side: 0 | 1, along: number): void;
}
/** The stairs, the two lanes and the door, where a well-meant shot is helped in. */
const AIMS = [FOOT, { x: 33, y: 440 }, { x: 431, y: 440 }, { x: DOOR.x, y: DOOR.y + 20 }] as const;
const DEAF: Ears = { flip: () => undefined, hit: () => undefined, cross: () => undefined, gone: () => undefined };

export interface Flipper {
  readonly side: 0 | 1;
  readonly x: number;
  readonly y: number;
  /** Down from level, seen from its own side. */
  angle: number;
  spin: number;
  up: boolean;
}

/** Which edges are near each square of the table, so that a ball only looks at those. */
const SQUARE = 28;
const ACROSS = Math.ceil((WIDE + 40) / SQUARE);
const DOWN = Math.ceil((TALL + 80) / SQUARE);
const NEAR: readonly (readonly Edge[])[] = Array.from({ length: ACROSS * DOWN }, (_, i) => {
  const x = (i % ACROSS) * SQUARE;
  const y = Math.floor(i / ACROSS) * SQUARE;
  const near = BALL + 4;
  return EDGES.filter((edge) => {
    // Closest that the edge comes to the middle of the square.
    const [px, py] = [x + SQUARE / 2, y + SQUARE / 2];
    const t = closest(edge.ax, edge.ay, edge.bx, edge.by, px, py);
    return Math.hypot(edge.ax + (edge.bx - edge.ax) * t - px, edge.ay + (edge.by - edge.ay) * t - py) < edge.r + near + SQUARE * 0.72;
  });
});

function closest(ax: number, ay: number, bx: number, by: number, x: number, y: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const long = dx * dx + dy * dy;
  return long === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long));
}

/** A small seeded shuffle, so that a game can be played again exactly. */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  balls: Ball[] = [];
  readonly flippers: readonly [Flipper, Flipper] = [
    { side: 0, x: FLIPPER.x, y: FLIPPER.y, angle: FLIPPER.rest, spin: 0, up: false },
    { side: 1, x: mirror(FLIPPER.x), y: FLIPPER.y, angle: FLIPPER.rest, spin: 0, up: false },
  ];
  slope: number = SLOPE.proper;
  help: number = HELP.proper;
  /** How long the verger keeps a ball. The game can ask for longer. */
  doorTime = 0.9;

  constructor(public ears: Ears = DEAF, private readonly random: () => number = Math.random) {}

  /** The same table with nobody listening, to look ahead with. */
  fork(random: () => number = () => 0.5): World {
    const twin = new World(DEAF, random);
    twin.balls = this.balls.map((ball) => ({ ...ball }));
    this.flippers.forEach((flipper, i) => Object.assign(twin.flippers[i]!, flipper));
    twin.slope = this.slope;
    twin.help = this.help;
    return twin;
  }

  add(x: number = START.x, y: number = START.y, vx = 0, vy = 0): Ball {
    const ball: Ball = { x, y, vx, vy, wire: null, held: 0, still: 0 };
    this.balls.push(ball);
    return ball;
  }
  /** The ball that is waiting for the plunger. */
  waiting(): Ball | undefined {
    return this.balls.find((ball) => ball.wire === null && ball.x > RIGHT && ball.y > START.y - 6 && Math.abs(ball.vy) < 60);
  }
  nudge(across: number, up: number): void {
    for (const ball of this.balls) {
      if (ball.wire !== null || ball.held > 0 || ball.x > RIGHT) continue;
      ball.vx += across;
      ball.vy -= up;
    }
  }

  step(dt: number = STEP): void {
    for (const flipper of this.flippers) {
      const aim = flipper.up ? FLIPPER.up : FLIPPER.rest;
      const speed = flipper.up ? -21 : 13;
      const next = flipper.angle + speed * dt;
      const there = flipper.up ? next <= aim : next >= aim;
      flipper.spin = flipper.angle === aim ? 0 : speed;
      flipper.angle = there ? aim : next;
    }
    // A ball can be lost or added while others move.
    for (const ball of [...this.balls]) {
      if (ball.held > 0) this.wait(ball, dt);
      else if (ball.wire !== null) this.ride(ball, dt);
      else this.roll(ball, dt);
    }
    for (let i = 0; i < this.balls.length; i++) for (let n = i + 1; n < this.balls.length; n++) this.knock(this.balls[i]!, this.balls[n]!);
  }

  private wait(ball: Ball, dt: number): void {
    ball.held -= dt;
    if (ball.held > 0) return;
    ball.held = 0;
    ball.x = DOOR.x;
    ball.y = DOOR.y + 24;
    ball.vx = -118 + (this.random() - 0.5) * 24;
    ball.vy = 380 + this.random() * 30;
  }

  private ride(ball: Ball, dt: number): void {
    const far = ball.wire!;
    const here = onWire(far);
    const climb = far < LANDING ? -560 * (this.slope / SLOPE.proper) : 0;
    // On the wire `vy` is speed along it and `vx` means nothing.
    ball.vy += (this.slope * here.fall * (far < LANDING ? 1 : 0.8) + climb) * dt;
    if (far > LANDING) ball.vy = Math.min(620, Math.max(ball.vy, 160));
    const next = far + ball.vy * dt;
    if (far < LANDING && next >= LANDING) this.ears.cross('top', true, ball.vy, ball);
    if (next <= 0) {
      ball.wire = null;
      ball.x = FOOT.x;
      ball.y = FOOT.y + 8;
      ball.vx = 0;
      ball.vy = Math.abs(ball.vy);
      return;
    }
    if (next >= WIRE_LONG) {
      ball.wire = null;
      ball.x = 69;
      ball.y = 648;
      ball.vx = 0;
      ball.vy = Math.min(ball.vy, 260);
      return;
    }
    ball.wire = next;
    const there = onWire(next);
    ball.x = there.x;
    ball.y = there.y;
  }

  private roll(ball: Ball, dt: number): void {
    const [wasX, wasY] = [ball.x, ball.y];
    ball.vy += this.slope * dt;
    const drag = 1 - 0.07 * dt;
    ball.vx *= drag;
    ball.vy *= drag;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > TOP_SPEED) {
      ball.vx *= TOP_SPEED / speed;
      ball.vy *= TOP_SPEED / speed;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    // The plunger's tip.
    if (ball.x > RIGHT && ball.y > START.y) {
      ball.y = START.y;
      ball.vy = ball.vy > 60 ? -ball.vy * 0.25 : 0;
    }
    const cell = Math.floor(ball.y / SQUARE) * ACROSS + Math.floor(ball.x / SQUARE);
    for (const edge of NEAR[cell] ?? []) this.touch(ball, edge);
    if (ball.y > 730) for (const flipper of this.flippers) this.bat(ball, flipper);
    if (!Number.isFinite(ball.x + ball.y) || ball.x < LEFT - 20 || ball.x > WIDE + 20 || ball.y < -20) {
      // This should never happen. Put it back at the start if it does.
      Object.assign(ball, { x: START.x, y: START.y, vx: 0, vy: 0 });
      return;
    }
    this.lines(ball, wasY);
    if (ball.y > DRAIN && ball.x < RIGHT) {
      this.balls = this.balls.filter((other) => other !== ball);
      this.ears.gone(ball);
      return;
    }
    // Give a ball that has come to rest somewhere silly a push.
    const resting = Math.hypot(ball.x - wasX, ball.y - wasY) < 12 * dt && ball.x < RIGHT && ball.y < 700;
    ball.still = resting ? ball.still + dt : Math.max(0, ball.still - dt * 4);
    if (ball.still > 1.2) {
      ball.still = 0;
      ball.vx += (this.random() - 0.5) * 500;
      ball.vy -= 120 + this.random() * 200;
    }
  }

  private touch(ball: Ball, edge: Edge): void {
    const t = closest(edge.ax, edge.ay, edge.bx, edge.by, ball.x, ball.y);
    let nx = ball.x - (edge.ax + (edge.bx - edge.ax) * t);
    let ny = ball.y - (edge.ay + (edge.by - edge.ay) * t);
    const far = Math.hypot(nx, ny);
    const deep = BALL + edge.r - far;
    if (deep <= 0 || far === 0) return;
    nx /= far;
    ny /= far;
    if (edge.part === 'gate') {
      // Gates open one way only: up and to the left of the plunger's, and to the right of the other.
      const [gx, gy] = [edge.by - edge.ay, edge.ax - edge.bx];
      if (nx * gx + ny * gy < 0 || ball.vx * gx + ball.vy * gy > 0) return;
    }
    ball.x += nx * deep;
    ball.y += ny * deep;
    const into = -(ball.vx * nx + ball.vy * ny);
    if (into <= 0) return;
    let away = into > 45 ? into * edge.bounce : 0;
    if (edge.part.startsWith('bell')) away = Math.max(away, 620);
    else if (edge.part.startsWith('sling') && into > 70 && t > 0.05 && t < 0.95) away = Math.max(away, 560);
    ball.vx += nx * (into + away);
    ball.vy += ny * (into + away);
    if (edge.part.startsWith('bell')) {
      // Two bells could otherwise pass a ball straight back and forth for ever.
      const turn = (this.random() - 0.5) * 0.3;
      [ball.vx, ball.vy] = [ball.vx * Math.cos(turn) - ball.vy * Math.sin(turn), ball.vx * Math.sin(turn) + ball.vy * Math.cos(turn)];
    }
    if (into > 25) this.ears.hit(edge.part, into, ball);
  }

  private bat(ball: Ball, flipper: Flipper): void {
    const way = flipper.side ? -1 : 1;
    const [cos, sin] = [Math.cos(flipper.angle) * way, Math.sin(flipper.angle)];
    const t = closest(flipper.x, flipper.y, flipper.x + cos * FLIPPER.long, flipper.y + sin * FLIPPER.long, ball.x, ball.y);
    const [cx, cy] = [flipper.x + cos * FLIPPER.long * t, flipper.y + sin * FLIPPER.long * t];
    let nx = ball.x - cx;
    let ny = ball.y - cy;
    const far = Math.hypot(nx, ny);
    const deep = BALL + FLIPPER.thick + (FLIPPER.thin - FLIPPER.thick) * t - far;
    if (deep <= 0 || far === 0) return;
    nx /= far;
    ny /= far;
    ball.x += nx * deep;
    ball.y += ny * deep;
    // How fast this bit of the flipper is moving.
    const spin = flipper.spin * way;
    const [fx, fy] = [-spin * (cy + ny * 6 - flipper.y), spin * (cx + nx * 6 - flipper.x)];
    const into = -((ball.vx - fx) * nx + (ball.vy - fy) * ny);
    if (into <= 0) return;
    if (flipper.spin < 0 && t > 0.1 && ny < 0) {
      this.strike(ball, flipper, t);
      return;
    }
    const away = into > 60 ? into * 0.32 : 0;
    ball.vx += nx * (into + away);
    ball.vy += ny * (into + away);
  }

  /**
   * Where a ball goes when a flipper hits it. Near the pivot it goes to its own side, and near the tip
   * right across the table. Working out the real blow gives jumps of 20 degrees for a millisecond's
   * difference, so this is a smooth rule instead, with a little help towards the four ways in.
   */
  private strike(ball: Ball, flipper: Flipper, t: number): void {
    const way = flipper.side ? -1 : 1;
    let turn = (-34 + 80 * t ** 1.15) * way;
    for (const aim of AIMS) {
      const dead = (Math.atan2(aim.x - ball.x, ball.y - aim.y) * 180) / Math.PI;
      const off = turn - dead;
      // Past the lanes there are panels to hit, so there is less help on that side.
      const past = (aim.x < 54 && off < 0) || (aim.x > 410 && off > 0);
      if (Math.abs(off) < (past ? 3 : this.help)) {
        turn = dead + off * 0.25;
        break;
      }
    }
    const speed = (1450 + 800 * t) * Math.sqrt(this.slope / SLOPE.proper);
    ball.vx = Math.sin((turn * Math.PI) / 180) * speed;
    ball.vy = -Math.cos((turn * Math.PI) / 180) * speed;
    // Clear of the flipper, so that it's only hit once.
    ball.y -= 4;
    this.ears.flip(flipper.side, t);
  }

  private lines(ball: Ball, wasY: number): void {
    const { x, y } = ball;
    const crossed = (at: number) => (wasY < at) !== (y < at);
    const up = y < wasY;
    const speed = Math.abs(ball.vy);
    const say = (line: Line) => this.ears.cross(line, up, speed, ball);
    if (crossed(140) && x > PINS[0] && x < PINS[4]) say(`high${PINS.findIndex((pin) => pin > x) - 1}` as Line);
    if (x < 54 && crossed(LANE_LINE)) say('leftLane');
    if (x < 54 && crossed(KEY.y)) say('key');
    if (x > 410 && x < RIGHT && crossed(LANE_LINE)) say('rightLane');
    if (crossed(690)) {
      if (x < 50) say('leftOut');
      else if (x < 88) say('leftIn');
      else if (x > mirror(50) && x < RIGHT) say('rightOut');
      else if (x > mirror(88) && x < RIGHT) say('rightIn');
    }
    if (y < 416 && ball.vy < 0 && x > 110 && x < 160 && y > 395) {
      ball.vy = Math.hypot(ball.vx, ball.vy) * 0.96;
      ball.wire = 1;
      this.ears.cross('stairs', true, ball.vy, ball);
    }
    if (y < 412 && y > 385 && x > 360 && x < 410) {
      Object.assign(ball, { x: DOOR.x, y: DOOR.y, vx: 0, vy: 0, held: this.doorTime });
      this.ears.cross('door', true, 0, ball);
    }
  }

  private knock(a: Ball, b: Ball): void {
    if (a.wire !== null || b.wire !== null || a.held > 0 || b.held > 0) return;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const far = Math.hypot(dx, dy);
    if (far >= BALL * 2 || far === 0) return;
    const [nx, ny] = [dx / far, dy / far];
    const deep = BALL * 2 - far;
    a.x -= (nx * deep) / 2;
    a.y -= (ny * deep) / 2;
    b.x += (nx * deep) / 2;
    b.y += (ny * deep) / 2;
    const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (into <= 0) return;
    const push = into * 0.95;
    a.vx -= push * nx;
    a.vy -= push * ny;
    b.vx += push * nx;
    b.vy += push * ny;
  }
}
