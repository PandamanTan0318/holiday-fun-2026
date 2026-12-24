import { tangles, type Point, type Tangles } from './geometry';
import { BOARD, CLEARANCE, makeKnot, MARGIN, type Knot } from './knots';

const within = (value: number): number => Math.max(MARGIN, Math.min(BOARD - MARGIN, value));

/** One box being untangled. */
export class Game {
  readonly knot: Knot;
  readonly clips: Point[];
  /** How many times a clip has been moved and let go. */
  tugs = 0;
  /** How many clips the cat has put in place. */
  cat = 0;
  private cache: Tangles | null = null;
  /** Where clips were before each tug, the latest last. */
  private readonly before: { clip: number; at: Point }[] = [];

  constructor(
    readonly box: number,
    saved?: { readonly clips: readonly Point[]; readonly tugs: number; readonly cat?: number },
  ) {
    this.knot = makeKnot(box);
    this.clips = [...this.knot.start];
    if (saved && saved.clips.length === this.clips.length) {
      saved.clips.forEach((at, i) => this.move(i, at));
      this.tugs = saved.tugs;
      this.cat = saved.cat ?? 0;
    }
  }

  /** Put a clip somewhere, unless it is nailed down. */
  move(clip: number, to: Point): boolean {
    if (!this.clips[clip] || this.knot.nailed[clip]) return false;
    this.clips[clip] = { x: within(to.x), y: within(to.y) };
    this.cache = null;
    return true;
  }

  /** Tugs enough to put every loose clip somewhere once. */
  get par(): number {
    return this.knot.nailed.filter((held) => !held).length;
  }

  /** Whether it earns a gold string as it stands: no more tugs than clips, and no cat. */
  get golden(): boolean {
    return this.cat === 0 && this.tugs <= this.par;
  }

  /** Note where a clip was before a tug, to be able to put it back. */
  remember(clip: number, at: Point): void {
    this.before.push({ clip, at });
  }

  get undoable(): boolean {
    return this.before.length > 0;
  }

  /** Put the last clip that was tugged back where it was. The tug still counts. */
  undo(): number | null {
    const last = this.before.pop();
    if (!last) return null;
    this.move(last.clip, last.at);
    return last.clip;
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
    if (best !== null) {
      this.remember(best, this.clips[best]!);
      this.move(best, home[best]!);
      this.cat++;
    }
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
