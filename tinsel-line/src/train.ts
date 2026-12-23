import { beside, column, opposite, row, SIDES, SQUARES, type Layout, type Side } from './layout';

/** Lengths are in squares, speeds in squares a second. */
export const ENGINE = 0.92;
export const WAGON = 0.76;
export const MOST_WAGONS = 5;
export const SPEEDS = [0, 1, 1.9] as const;
export type Speed = 0 | 1 | 2;

/** The part of a square before the buffers at the end of the line. */
const STUB = 0.42;
const BEND = Math.PI / 4;
const GATHER = 1.1;
const BRAKE = 1.5;
const WAIT = 2.6;
/** When in a stop the toys get off, and when others get on. */
const OFF_AT = 0.35;
const ON_AT = 1.15;
const TURN_ROUND = 0.7;
const NEXT_TOY = 4;
/** Track that is remembered behind the train, for whoever rides behind it. */
const TRAIL = 1.4;

export const TOYS = ['bear', 'penguin', 'rabbit', 'robot', 'gingerbread', 'duck'] as const;
export type Toy = (typeof TOYS)[number];
export const SEATS = 3;

/** One square of the train's way. A side is null at the end of the line. */
export interface Step {
  readonly at: number;
  readonly from: Side | null;
  readonly to: Side | null;
}

/** A place on the track, in squares from the corner of the mat, and the way it runs there. */
export interface Spot {
  readonly x: number;
  readonly z: number;
  readonly dx: number;
  readonly dz: number;
}

export type News =
  | { readonly kind: 'alight' | 'board'; readonly toy: Toy; readonly wagon: number; readonly station: number; readonly seat: number }
  | { readonly kind: 'arrive'; readonly toy: Toy; readonly station: number; readonly seat: number }
  | { readonly kind: 'stop' | 'go' | 'buffers' }
  | { readonly kind: 'points'; readonly at: number };

const DX = [0, 1, 0, -1] as const;
const DZ = [-1, 0, 1, 0] as const;

export function stepLength({ from, to }: Step): number {
  if (from === null || to === null) return STUB;
  return from === opposite(to) ? 1 : BEND;
}

/** Where a train is after `far` on a step. */
export function along({ at, from, to }: Step, far: number): Spot {
  const x = column(at) + 0.5;
  const z = row(at) + 0.5;
  if (from !== null && to !== null && from !== opposite(to)) {
    // A quarter turn round the corner between the two sides.
    const cx = x + (DX[from] + DX[to]) / 2;
    const cz = z + (DZ[from] + DZ[to]) / 2;
    const turn = far / 0.5;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    return {
      x: cx - (DX[to] * cos + DX[from] * sin) / 2,
      z: cz - (DZ[to] * cos + DZ[from] * sin) / 2,
      dx: DX[to] * sin - DX[from] * cos,
      dz: DZ[to] * sin - DZ[from] * cos,
    };
  }
  const way = to ?? opposite(from!);
  // Lines that start at buffers start near the middle.
  const past = from === null ? far + 0.5 - STUB : far - 0.5;
  return { x: x + DX[way] * past, z: z + DZ[way] * past, dx: DX[way], dz: DZ[way] };
}

/** Follow the track out of a step, up to its end or the first square met again. */
function follow(layout: Layout, first: Step): Step[] {
  const steps = [first];
  const seen = new Set([first.at * 4 + (first.from ?? 0)]);
  for (let last = first; last.to !== null; ) {
    const at = beside(last.at, last.to)!;
    const from = opposite(last.to);
    if (seen.has(at * 4 + from)) break;
    seen.add(at * 4 + from);
    last = { at, from, to: layout.exit(at, from) };
    steps.push(last);
  }
  return steps;
}

const reverse = (steps: readonly Step[]): Step[] => steps.map(({ at, from, to }) => ({ at, from: to, to: from })).reverse();
const total = (steps: readonly Step[]): number => steps.reduce((sum, step) => sum + stepLength(step), 0);

export class Train {
  speed: Speed = 1;
  wanted = 3;
  /** Toys given a ride, ever. */
  carried = 0;
  /** Who sits in each wagon. */
  readonly riders: (Toy | null)[] = Array.from({ length: MOST_WAGONS }, () => null);
  /** Who waits at each station. */
  readonly waiting = new Map<number, (Toy | null)[]>();
  /** The way behind and under the train, up to its front. Empty when it is off the track. */
  private steps: Step[] = [];
  /** How many of those steps the whole train has left. */
  private left = 0;
  /** How far the front is along the last step. */
  private front = 0;
  private count = 0;
  private pace = 0;
  /** Pushing its wagons, with the engine at the back. */
  private backwards = false;
  private pause = 0;
  private stop: { stations: number[]; off: boolean; on: boolean } | null = null;
  /** The square of the last stop, until the train has left it. */
  private stopped = -1;
  private readonly refill = new Map<number, number>();

  constructor(
    private readonly layout: () => Layout,
    private readonly random: () => number = Math.random,
  ) {}

  get running(): boolean {
    return this.steps.length > 0;
  }

  get wagons(): number {
    return this.count;
  }

  get moving(): number {
    return this.pace;
  }

  get reversed(): boolean {
    return this.backwards;
  }

  get atStation(): boolean {
    return this.stop !== null;
  }

  private get long(): number {
    return ENGINE + this.count * WAGON;
  }

  /** The square under the engine. */
  get square(): number | null {
    return this.running ? this.find(this.backwards ? this.long : 0).step.at : null;
  }

  /** The middle of the engine (0) or of a wagon (from 1), and the way it faces. `off` is a distance on from there, the way it faces. */
  spot(vehicle: number, off = 0): Spot {
    const behind = vehicle === 0 ? ENGINE / 2 : ENGINE + (vehicle - 0.5) * WAGON;
    const { step, far } = this.find(this.backwards ? this.long - behind + off : behind - off);
    const spot = along(step, far);
    return this.backwards ? { ...spot, dx: -spot.dx, dz: -spot.dz } : spot;
  }

  /** The step that lies `behind` the front of the train. */
  private find(behind: number): { step: Step; far: number; index: number } {
    let index = this.steps.length - 1;
    let far = this.front - behind;
    while (far < 0 && index > 0) far += stepLength(this.steps[--index]!);
    return { step: this.steps[index]!, far, index };
  }

  /** Put the train back on track that has changed, if it has to be. */
  relay(): void {
    const layout = this.layout();
    for (const at of this.waiting.keys()) if (layout.platform(at) === null) this.waiting.delete(at);
    for (let at = 0; at < SQUARES; at++) {
      if (layout.platform(at) !== null && !this.waiting.has(at)) {
        this.waiting.set(at, Array.from({ length: SEATS }, (_, seat) => (seat < 2 ? this.pick() : null)));
      }
    }
    const good = ({ at, from, to }: Step): boolean => (from === null || layout.leads(at, from)) && (to === null || layout.leads(at, to));
    if (!this.steps.slice(0, this.left).every(good)) {
      this.steps.splice(0, this.left);
      this.left = 0;
    }
    const holds = this.steps.every(good);
    const last = this.steps.at(-1);
    const found = this.place(this.square);
    // Only move a train that is on good track to give it wagons it had no room for, or take some off.
    if (holds && last && (this.count === this.wanted || found?.count === this.count)) {
      // The end of the line may have been carried on.
      if (last.to === null) this.steps[this.steps.length - 1] = { ...last, to: layout.exit(last.at, last.from!) };
      return;
    }
    this.mount(found);
  }

  private mount(place: { steps: Step[]; count: number } | null): void {
    this.steps = place?.steps ?? [];
    this.left = 0;
    this.count = place?.count ?? 0;
    this.stop = null;
    this.stopped = -1;
    this.pause = 0;
    this.pace = 0;
    this.backwards = false;
    this.riders.fill(null, this.count);
    const last = this.steps.at(-1);
    this.front = last ? stepLength(last) - 0.01 : 0;
  }

  /** The track nearest to a square with room for the train, and the wagons that fit there. */
  private place(near: number | null): { steps: Step[]; count: number } | null {
    const layout = this.layout();
    const from = near ?? 0;
    const far = (at: number): number => Math.hypot(column(at) - column(from), row(at) - row(from));
    const tracks = Array.from({ length: SQUARES }, (_, at) => at).filter((at) => layout.hasTrack(at)).sort((a, b) => far(a) - far(b));
    const tried = new Set<number>();
    for (const at of tracks) {
      if (tried.has(at)) continue;
      const to = SIDES.find((side) => layout.leads(at, side))!;
      const start = layout.sides(at).length === 1 ? null : layout.exit(at, to);
      // As far back as the line goes, then forward again over all of it.
      const back = follow(layout, { at, from: to, to: start });
      const whole = back.at(-1)!.to === null ? follow(layout, reverse(back)[0]!) : back;
      for (const step of whole) tried.add(step.at);
      const room = total(whole) - 0.15;
      if (room < ENGINE) continue;
      const count = Math.min(this.wanted, Math.floor((room - ENGINE) / WAGON));
      const steps: Step[] = [];
      for (const step of whole) {
        if (total(steps) >= ENGINE + count * WAGON + 0.05) break;
        steps.push(step);
      }
      return { steps, count };
    }
    return null;
  }

  private pick(): Toy {
    return TOYS[Math.floor(this.random() * TOYS.length)]!;
  }

  advance(seconds: number): News[] {
    const news: News[] = [];
    for (const [at, left] of this.refill) {
      if (left > seconds) {
        this.refill.set(at, left - seconds);
        continue;
      }
      this.refill.delete(at);
      const seats = this.waiting.get(at);
      const seat = seats?.indexOf(null) ?? -1;
      if (!seats || seat < 0) continue;
      const toy = this.pick();
      seats[seat] = toy;
      news.push({ kind: 'arrive', toy, station: at, seat });
      if (seats.includes(null)) this.refill.set(at, NEXT_TOY);
    }
    if (!this.running) return news;
    if (this.pause > 0) {
      this.pause -= seconds;
      this.pace = 0;
      if (this.stop) this.serve(news);
      if (this.pause > 0) return news;
      if (this.stop) {
        for (const at of this.stop.stations) this.refill.set(at, 1.5);
        this.stop = null;
        news.push({ kind: 'go' });
      }
    }

    const top = SPEEDS[this.speed];
    this.pace = this.pace < top ? Math.min(top, this.pace + GATHER * seconds) : Math.max(top, this.pace - BRAKE * 2 * seconds);
    const ahead = this.nextStop();
    if (ahead) this.pace = Math.min(this.pace, Math.sqrt(2 * BRAKE * ahead.far) + 0.04);
    let go = this.pace * seconds;
    if (ahead && go > 0 && go >= ahead.far) {
      this.roll(ahead.far, news);
      this.stop = { stations: ahead.stations, off: false, on: false };
      this.stopped = ahead.at;
      this.pause = WAIT;
      this.pace = 0;
      news.push({ kind: 'stop' });
      return news;
    }
    // Slow down for the buffers.
    const last = this.steps.at(-1)!;
    if (last.to === null) go = Math.min(go, Math.max(0.12, (STUB - this.front) * 3) * seconds);
    this.roll(go, news);
    return news;
  }

  private serve(news: News[]): void {
    const { stop } = this;
    if (!stop) return;
    const spent = WAIT - this.pause;
    if (!stop.off && spent >= OFF_AT) {
      stop.off = true;
      const station = stop.stations[0]!;
      this.riders.forEach((toy, wagon) => {
        if (!toy) return;
        this.riders[wagon] = null;
        this.carried++;
        news.push({ kind: 'alight', toy, wagon, station, seat: wagon % SEATS });
      });
    }
    if (!stop.on && spent >= ON_AT) {
      stop.on = true;
      for (const station of stop.stations) {
        this.waiting.get(station)?.forEach((toy, seat, seats) => {
          const wagon = this.riders.findIndex((rider, i) => i < this.count && !rider);
          if (!toy || wagon < 0) return;
          seats[seat] = null;
          this.riders[wagon] = toy;
          news.push({ kind: 'board', toy, wagon, station, seat });
        });
      }
    }
  }

  /** The next platform under the way that the train has already taken. Trains stop with their middle at it. */
  private nextStop(): { far: number; at: number; stations: number[] } | null {
    const middle = this.find(this.long / 2);
    if (middle.step.at !== this.stopped) this.stopped = -1;
    let far = -middle.far;
    for (let i = middle.index; i < this.steps.length; i++) {
      const step = this.steps[i]!;
      const centre = far + stepLength(step) / 2;
      far += stepLength(step);
      if (centre < -0.001 || step.at === this.stopped) continue;
      const stations = this.layout().stationsAt(step.at);
      if (stations.length > 0) return { far: Math.max(0, centre), at: step.at, stations };
    }
    return null;
  }

  private roll(go: number, news: News[]): void {
    const layout = this.layout();
    this.front += go;
    for (;;) {
      const last = this.steps.at(-1)!;
      const length = stepLength(last);
      if (this.front < length) break;
      if (last.to === null) {
        this.bounce();
        news.push({ kind: 'buffers' });
        break;
      }
      this.front -= length;
      const at = beside(last.at, last.to)!;
      const from = opposite(last.to);
      this.steps.push({ at, from, to: layout.exit(at, from) });
    }
    // Let go of the squares that the whole train has left.
    const { index } = this.find(this.long);
    for (; this.left < index; this.left++) {
      const { at } = this.steps[this.left]!;
      // Points change behind every train, so that it finds its way all over the line.
      if (this.steps.slice(index).some((step) => step.at === at) || !layout.throwPoints(at)) continue;
      news.push({ kind: 'points', at });
    }
    const gone = Math.min(this.left, this.find(this.long + TRAIL).index);
    this.steps.splice(0, gone);
    this.left -= gone;
  }

  /** Set off the other way, with the back of the train as its front. */
  private bounce(): void {
    this.front = stepLength(this.steps.at(-1)!);
    const { index, far } = this.find(this.long);
    const steps = this.steps.slice(index);
    this.front = Math.max(0, stepLength(steps[0]!) - far);
    this.steps = reverse(steps);
    this.left = 0;
    // The line may have been carried on behind the train.
    const last = this.steps.at(-1)!;
    if (last.to === null) this.steps[this.steps.length - 1] = { ...last, to: this.layout().exit(last.at, last.from!) };
    this.backwards = !this.backwards;
    this.pause = TURN_ROUND;
    this.pace = 0;
    this.stopped = -1;
  }
}
