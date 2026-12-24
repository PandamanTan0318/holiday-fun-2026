import { tangles, type Point, type Tangles } from './geometry';
import { BOARD, CLEARANCE, makeKnot, MARGIN, type Knot } from './knots';

const within = (value: number): number => Math.max(MARGIN, Math.min(BOARD - MARGIN, value));

/** One box being untangled. */
export class Game {
  readonly knot: Knot;
  readonly clips: Point[];
  /** How many times a clip has been moved and let go. */
  tugs = 0;
  private cache: Tangles | null = null;

  constructor(
    readonly box: number,
    saved?: { readonly clips: readonly Point[]; readonly tugs: number },
  ) {
    this.knot = makeKnot(box);
    this.clips = [...this.knot.start];
    if (saved && saved.clips.length === this.clips.length) {
      saved.clips.forEach((at, i) => this.move(i, at));
      this.tugs = saved.tugs;
    }
  }

  /** Put a clip somewhere, unless it is nailed down. */
  move(clip: number, to: Point): boolean {
    if (!this.clips[clip] || this.knot.nailed[clip]) return false;
    this.clips[clip] = { x: within(to.x), y: within(to.y) };
    this.cache = null;
    return true;
  }

  get tangles(): Tangles {
    this.cache ??= tangles(this.clips, this.knot.wires, CLEARANCE);
    return this.cache;
  }

  /** How many wires are still caught. */
  get caught(): number {
    return this.tangles.wires.filter(Boolean).length;
  }

  get solved(): boolean {
    return this.caught === 0;
  }

  /**
   * The cat bats one clip to where it belongs, choosing the most tangled of
   * those that are out of place. Returns which, or null if there is none.
   */
  help(): number | null {
    if (this.solved) return null;
    const { home, wires, nailed } = this.knot;
    let best: number | null = null;
    let worst = -1;
    this.clips.forEach((at, i) => {
      if (nailed[i] || Math.hypot(at.x - home[i]!.x, at.y - home[i]!.y) < 1) return;
      const caught = wires.filter(([a, b], w) => (a === i || b === i) && this.tangles.wires[w]).length;
      if (caught > worst) [best, worst] = [i, caught];
    });
    if (best !== null) this.move(best, home[best]!);
    return best;
  }

  /** Each wire's distance in wires from the first clip, for the light to run along. */
  depths(): number[] {
    const reach = this.clips.map((_, i) => (i === 0 ? 0 : Infinity));
    for (let grew = true; grew; ) {
      grew = false;
      for (const [a, b] of this.knot.wires) {
        for (const [from, to] of [[a, b], [b, a]] as const) {
          if (reach[from]! + 1 < reach[to]!) {
            reach[to] = reach[from]! + 1;
            grew = true;
          }
        }
      }
    }
    return this.knot.wires.map(([a, b]) => Math.min(reach[a]!, reach[b]!));
  }
}
