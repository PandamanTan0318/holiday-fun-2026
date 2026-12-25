/** The mixing bowl. Metres are about an inch, down is down, and the rim's at 0. */
export interface Food {
  readonly id: string;
  readonly name: string;
  /** With its article, as somebody would ask for it. */
  readonly a: string;
  readonly size: number;
}
/** Two of any of these make one of the next. */
export const FOODS: readonly Food[] = [
  { id: 'currant', name: 'currant', a: 'a currant', size: 0.46 },
  { id: 'cherry', name: 'cherry', a: 'a cherry', size: 0.64 },
  { id: 'walnut', name: 'walnut', a: 'a walnut', size: 0.84 },
  { id: 'clementine', name: 'clementine', a: 'a clementine', size: 1.06 },
  { id: 'pie', name: 'mince pie', a: 'a mince pie', size: 1.29 },
  { id: 'bun', name: 'cinnamon bun', a: 'a cinnamon bun', size: 1.5 },
  { id: 'cake', name: 'Christmas cake', a: 'a Christmas cake', size: 1.72 },
  { id: 'cheese', name: 'whole cheese', a: 'a whole cheese', size: 1.95 },
  { id: 'pudding', name: 'figgy pudding', a: 'a figgy pudding', size: 2.25 },
];
export const PUDDING = FOODS.length - 1;

export interface Lump {
  readonly key: number;
  readonly kind: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  /** Seconds since it was dropped, or made. */
  age: number;
  /** Whether it was made here. Those start small. */
  readonly made: boolean;
  /** How hard it's just been hit, which is how squashed it looks. */
  squash: number;
  /** Whether it's come down on anything yet. */
  landed: boolean;
}
export type Said =
  | { readonly kind: 'merge'; readonly made: number; readonly x: number; readonly y: number }
  | { readonly kind: 'both'; readonly x: number; readonly y: number }
  | { readonly kind: 'land'; readonly what: number; readonly hard: number }
  | { readonly kind: 'spill'; readonly what: number; readonly x: number };

/** The inside of the bowl, from rim to rim. */
export const RIM = 5;
export const DEEP = 9.4;
const HALF: readonly (readonly [number, number])[] = [[0, DEEP], [1.7, DEEP - 0.12], [2.9, DEEP - 0.62], [3.7, DEEP - 1.5], [4.15, DEEP - 2.7], [4.55, DEEP - 5], [RIM, 0]];
export const SHAPE: readonly (readonly [number, number])[] = [...HALF.slice(1).reverse().map(([x, y]) => [-x, y] as const), ...HALF];
/** Half as thick as the bowl is. */
export const WALL = 0.22;
/** Where the hand holds things, before it lets go. */
export const HAND = -3.4;
const GRAVITY = 26;
const STEPS = 6;
/** Two alike lean towards each other, if they're near enough to have noticed. */
export const YEARN = { far: 2.2, pull: 34 };
const GROW = 0.16;

export const sizeOf = ({ kind, made, age }: Lump): number => FOODS[kind]!.size * (made && age < GROW ? 0.72 + (0.28 * age) / GROW : 1);

export class Bowl {
  lumps: Lump[] = [];
  said: Said[] = [];
  private keys = 0;
  constructor(private readonly random: () => number = Math.random) {}

  /** As far to either side as this can be let go of. */
  static reach(kind: number): number {
    return RIM - 0.3 - FOODS[kind]!.size;
  }
  drop(kind: number, x: number): void {
    const reach = Bowl.reach(kind);
    // Never quite straight down, or things would balance on each other's heads.
    this.add(kind, Math.max(-reach, Math.min(reach, x)) + (this.random() - 0.5) * 0.02, HAND, false);
  }
  add(kind: number, x: number, y: number, made: boolean): Lump {
    const lump: Lump = { key: this.keys++, kind, x, y, vx: 0, vy: 0, angle: made ? 0 : (this.random() - 0.5) * 0.5, age: 0, made, squash: 0, landed: made };
    this.lumps.push(lump);
    return lump;
  }
  /** Whether it's in the bowl, or on top of what is. */
  private static inside({ x, y }: Lump): boolean {
    const wall = HALF.findIndex(([, down]) => down <= y);
    if (wall <= 0) return y <= 0 ? Math.abs(x) < RIM : Math.abs(x) < 1;
    const [[ax, ay], [bx, by]] = [HALF[wall - 1]!, HALF[wall]!];
    return Math.abs(x) < ax + ((bx - ax) * (ay - y)) / (ay - by);
  }
  /** The highest one of these, if there's one in the bowl that's landed. */
  top(kind: number): Lump | undefined {
    return this.lumps.filter((each) => each.kind === kind && each.landed && Bowl.inside(each)).sort((a, b) => a.y - b.y)[0];
  }
  take(kind: number): Lump | undefined {
    const lump = this.top(kind);
    if (lump) this.lumps.splice(this.lumps.indexOf(lump), 1);
    return lump;
  }
  /** A jolt from underneath. Small things go further, and what's still in the air doesn't feel it. */
  shake(much: number, lean = 0): void {
    for (const each of this.lumps) {
      if (!each.landed) continue;
      const light = 1.25 - FOODS[each.kind]!.size * 0.28;
      each.vy -= much * light * (0.75 + this.random() * 0.5);
      each.vx += (lean + (this.random() - 0.5) * 0.7) * much * light;
    }
  }
  /** How full it is, from 0 to 1 at the rim. */
  get full(): number {
    const tops = this.lumps.filter(({ age, vy, y }) => age > 0.6 && Math.abs(vy) < 2 && y < DEEP).map((each) => each.y - sizeOf(each));
    return tops.length ? Math.max(0, (DEEP - Math.min(...tops)) / DEEP) : 0;
  }

  tick(seconds: number): void {
    const step = seconds / STEPS;
    for (let i = 0; i < STEPS; i++) this.step(step);
    this.merge();
    for (const each of this.lumps) {
      each.age += seconds;
      each.squash *= 0.86;
    }
    for (const each of this.lumps.filter(({ x, y }) => y > DEEP + 2.5 || (Math.abs(x) > RIM + 0.4 && y > 2.5))) {
      this.lumps.splice(this.lumps.indexOf(each), 1);
      this.said.push({ kind: 'spill', what: each.kind, x: each.x });
    }
  }
  private step(dt: number): void {
    const { lumps } = this;
    const from = lumps.map(({ x, y }) => [x, y] as const);
    for (let i = 0; i < lumps.length; i++) {
      const a = lumps[i]!;
      for (let j = i + 1; j < lumps.length; j++) {
        const b = lumps[j]!;
        if (a.kind !== b.kind) continue;
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const far = Math.hypot(dx, dy) || 0.001;
        const size = FOODS[a.kind]!.size;
        if (far > size * 2 + YEARN.far) continue;
        const pull = (YEARN.pull * dt) / far;
        a.vx += dx * pull;
        a.vy += dy * pull;
        b.vx -= dx * pull;
        b.vy -= dy * pull;
      }
    }
    for (const each of lumps) {
      each.vy += GRAVITY * dt;
      each.x += each.vx * dt;
      each.y += each.vy * dt;
    }
    const touched = new Set<Lump>();
    for (let again = 0; again < 3; again++) {
      for (let i = 0; i < lumps.length; i++) {
        const a = lumps[i]!;
        const ra = sizeOf(a);
        for (let j = i + 1; j < lumps.length; j++) {
          const b = lumps[j]!;
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const both = ra + sizeOf(b);
          if (Math.abs(dx) > both || Math.abs(dy) > both) continue;
          const far = Math.hypot(dx, dy) || 0.001;
          if (far >= both) continue;
          const [ma, mb] = [ra * ra, (both - ra) ** 2];
          // Plasticine gives a bit, so it's eased apart and not thrown.
          const push = ((both - far) / far) * 0.7;
          const share = mb / (ma + mb);
          a.x -= dx * push * share;
          a.y -= dy * push * share;
          b.x += dx * push * (1 - share);
          b.y += dy * push * (1 - share);
          touched.add(a).add(b);
        }
        if (this.wall(a, ra)) touched.add(a);
      }
    }
    lumps.forEach((each, i) => {
      const [x, y] = from[i]!;
      const [vx, vy] = [(each.x - x) / dt, (each.y - y) / dt];
      if (touched.has(each)) {
        each.landed = true;
        const hit = Math.hypot(vx - each.vx, vy - each.vy);
        if (hit > 5) {
          if (each.squash < 0.1) this.said.push({ kind: 'land', what: each.kind, hard: Math.min(1, hit / 18) });
          each.squash = Math.max(each.squash, Math.min(1, hit / 16));
        }
        // It's sticky stuff.
        [each.vx, each.vy] = [vx * 0.992, vy * 0.992];
        const over = Math.abs(each.x) - RIM;
        // Nothing gets to sit on the rim. It's in or it's out.
        if (each.y < 0.3 && Math.abs(over) < 0.5) each.vx += Math.sign(each.x) * (over < 0 ? -4 : 4) * dt;
        else if (Math.hypot(each.vx, each.vy) < 0.09) each.vx = each.vy = 0;
      } else [each.vx, each.vy] = [vx * 0.9995, vy];
      // Easing things apart mustn't fire anything out of the top.
      const speed = Math.hypot(each.vx, each.vy);
      if (speed > 16) [each.vx, each.vy] = [(each.vx * 16) / speed, (each.vy * 16) / speed];
      each.angle += (each.vx * dt) / FOODS[each.kind]!.size;
    });
  }
  private wall(each: Lump, size: number): boolean {
    let hit = false;
    for (let i = 1; i < SHAPE.length; i++) {
      const [[ax, ay], [bx, by]] = [SHAPE[i - 1]!, SHAPE[i]!];
      const [wx, wy] = [bx - ax, by - ay];
      const along = Math.max(0, Math.min(1, ((each.x - ax) * wx + (each.y - ay) * wy) / (wx * wx + wy * wy)));
      const [dx, dy] = [each.x - ax - wx * along, each.y - ay - wy * along];
      const far = Math.hypot(dx, dy) || 0.001;
      const near = size + WALL - far;
      if (near <= 0) continue;
      each.x += (dx / far) * near;
      each.y += (dy / far) * near;
      hit = true;
    }
    return hit;
  }
  private merge(): void {
    for (let i = 0; i < this.lumps.length; i++) {
      const a = this.lumps[i]!;
      if (a.age < 0.09) continue;
      const j = this.lumps.findIndex((b, at) => at > i && b.kind === a.kind && b.age >= 0.09 && Math.hypot(b.x - a.x, b.y - a.y) < sizeOf(a) + sizeOf(b) + 0.03);
      if (j < 0) continue;
      const b = this.lumps[j]!;
      this.lumps.splice(j, 1);
      this.lumps.splice(i, 1);
      i--;
      const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      if (a.kind === PUDDING) {
        this.said.push({ kind: 'both', x, y });
        continue;
      }
      const made = this.add(a.kind + 1, x, y, true);
      made.squash = 0.8;
      made.angle = (a.angle + b.angle) / 2;
      [made.vx, made.vy] = [(a.vx + b.vx) / 2, Math.min(0, (a.vy + b.vy) / 2) - 1.2];
      this.said.push({ kind: 'merge', made: made.kind, x, y });
    }
  }
}
