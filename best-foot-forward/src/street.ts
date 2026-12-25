/** What's underfoot, and what's in the way. `y` goes up, and a unit's a bit under a centimetre. */

export type Surface = 'snow' | 'ice' | 'stone' | 'wood' | 'water';
export interface Stretch {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly kind: Surface;
  /** Gives a bit when it's stood on. */
  readonly loose?: boolean;
  /** How far this is above what it's standing on. */
  readonly high?: number;
}
export type Thing =
  | { readonly kind: 'cat'; readonly x0: number; readonly x1: number }
  | { readonly kind: 'sheep'; readonly x0: number; readonly x1: number; readonly pace: number }
  | { readonly kind: 'gust'; readonly x0: number; readonly x1: number; readonly push: number }
  | { readonly kind: 'lamp'; readonly x: number }
  | { readonly kind: 'bin' | 'gate' | 'sledge' | 'snowman' | 'wall'; readonly x: number; readonly high: number };
export interface Street {
  readonly ground: readonly Stretch[];
  readonly things: readonly Thing[];
  /** The edge of the doorstep. A foot past here is the first foot. */
  readonly door: number;
}

/** Lays a street a piece at a time, from left to right. */
export class Paving {
  readonly ground: Stretch[] = [];
  readonly things: Thing[] = [];
  x = 0;
  y = 0;
  constructor() {
    this.lay(-600, 0, 'snow', -600);
    this.x = 0;
  }
  private lay(long: number, rise: number, kind: Surface, from?: number, loose = false): this {
    if (from !== undefined) {
      this.ground.push({ x0: from, x1: 0, y0: this.y, y1: this.y, kind });
      return this;
    }
    this.ground.push({ x0: this.x, x1: this.x + long, y0: this.y, y1: this.y + rise, kind, ...(loose ? { loose } : {}) });
    this.x += long;
    this.y += rise;
    return this;
  }
  snow(long: number, rise = 0): this {
    return this.lay(long, rise, 'snow');
  }
  ice(long: number, rise = 0): this {
    return this.lay(long, rise, 'ice');
  }
  /** A step up, or down. */
  step(high: number, long: number, kind: Surface = 'stone'): this {
    this.y += high;
    return this.lay(long, 0, kind);
  }
  /** Something solid to get over. */
  over(kind: 'bin' | 'gate' | 'sledge' | 'snowman' | 'wall', high: number, wide: number): this {
    this.things.push({ kind, x: this.x + wide / 2, high });
    this.y += high;
    this.ground.push({ x0: this.x, x1: this.x + wide, y0: this.y, y1: this.y, kind: kind === 'gate' || kind === 'sledge' ? 'wood' : 'stone', high });
    this.x += wide;
    this.y -= high;
    return this;
  }
  /** The burn, with stones to cross it on. */
  burn(gaps: readonly number[], stone = 54, loose = false): this {
    const bank = this.y;
    gaps.forEach((gap, i) => {
      this.y = bank - 60;
      this.lay(gap, 0, 'water');
      if (i < gaps.length - 1) {
        this.y = bank - 6;
        this.lay(stone, 0, 'stone', undefined, loose);
      }
    });
    this.y = bank;
    return this;
  }
  cat(long = 62): this {
    this.things.push({ kind: 'cat', x0: this.x, x1: this.x + long });
    return this.snow(long);
  }
  sheep(long: number, pace = 46): this {
    this.things.push({ kind: 'sheep', x0: this.x, x1: this.x + long, pace });
    return this.snow(long);
  }
  /** Wind over whatever's laid next. */
  gust(long: number, push: number): this {
    this.things.push({ kind: 'gust', x0: this.x, x1: this.x + long, push });
    return this;
  }
  lamp(): this {
    this.things.push({ kind: 'lamp', x: this.x });
    return this;
  }
  /** The doorstep, and a bit of the hall. */
  door(high = 24): Street {
    this.step(high, 90);
    const door = this.x;
    this.step(8, 500, 'wood');
    return { ground: this.ground, things: this.things, door };
  }
}

export function stretchAt(street: Pick<Street, 'ground'>, x: number): Stretch {
  const { ground } = street;
  let [low, high] = [0, ground.length - 1];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (ground[middle]!.x1 <= x) low = middle + 1;
    else high = middle;
  }
  return ground[low]!;
}
export function heightAt(street: Pick<Street, 'ground'>, x: number): number {
  const { x0, x1, y0, y1 } = stretchAt(street, x);
  return y0 + (y1 - y0) * Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
}

/** A boot, from the ankle: this far back to the heel, and this far on to the toe. */
export const HEEL = 9;
export const TOE = 21;
/** What a boot would rest on, with its ankle at `x`. Water's only what's under it if nothing else is. */
export function under(street: Pick<Street, 'ground'>, x: number): { y: number; kind: Surface; loose: boolean; stretch: Stretch } {
  let best: { y: number; kind: Surface; loose: boolean; stretch: Stretch } | null = null;
  for (const at of [x, x - HEEL, x + TOE, x + TOE / 2]) {
    const stretch = stretchAt(street, at);
    const y = heightAt(street, at);
    // A sloping pavement isn't a step: what counts there is what's under the ankle.
    if (!best || y > best.y + (stretch === best.stretch || Math.abs(y - best.y) < 9 ? 9 : 0.01)) best = { y, kind: stretch.kind, loose: !!stretch.loose, stretch };
  }
  return best!;
}
