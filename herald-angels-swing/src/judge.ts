import type { Hit, Score } from './score';

/** Seconds either side of the beat. */
export const SPOT = 0.055;
export const NEAR = 0.135;

export type Mark = 'spot' | 'near' | 'missed';
export interface Result {
  readonly hit: Hit;
  readonly index: number;
  readonly time: number;
  /** Null until it has been decided. */
  mark: Mark | null;
  /** Seconds late, or early if below 0. */
  off: number;
}
export type News = { readonly kind: 'hit' | 'missed'; readonly result: Result } | { readonly kind: 'stray'; readonly time: number };

/** Decides what every press was worth. Times are in seconds from beat 0, as heard. */
export class Judge {
  readonly results: Result[];
  /** Presses at nothing in particular. */
  strays: number[] = [];
  private readonly room: number[];
  private from = 0;
  /** The start of the note being held, if there is one. */
  holding: Result | null = null;

  constructor(readonly score: Score) {
    this.results = score.hits.map((hit, index) => ({ hit, index, time: score.tempo.seconds(hit.at), mark: null, off: 0 }));
    // Quick ones have less room, so that a press never belongs to two.
    this.room = this.results.map((one, i) => {
      const near = this.results.filter((other, j) => j !== i && other.hit.up === one.hit.up && Math.abs(j - i) < 4).map((other) => Math.abs(other.time - one.time));
      return Math.min(NEAR, ...near.map((gap) => gap * 0.5));
    });
  }

  press(time: number): News {
    let best: Result | null = null;
    for (let i = this.from; i < this.results.length; i++) {
      const one = this.results[i]!;
      if (one.time - time > NEAR) break;
      if (one.mark || one.hit.up || Math.abs(one.time - time) > this.room[i]!) continue;
      if (!best || Math.abs(one.time - time) < Math.abs(best.time - time)) best = one;
    }
    if (!best) {
      this.strays.push(time);
      return { kind: 'stray', time };
    }
    this.land(best, time);
    if (this.results[best.index + 1]?.hit.up) this.holding = best;
    return { kind: 'hit', result: best };
  }

  /** Letting go only matters in the middle of a note. */
  release(time: number): News | null {
    if (!this.holding) return null;
    const end = this.results[this.holding.index + 1]!;
    this.holding = null;
    if (end.mark) return null;
    if (Math.abs(time - end.time) > this.room[end.index]!) {
      end.mark = 'missed';
      end.off = time - end.time;
      return { kind: 'missed', result: end };
    }
    this.land(end, time);
    return { kind: 'hit', result: end };
  }

  private land(result: Result, time: number): void {
    result.off = time - result.time;
    result.mark = Math.abs(result.off) <= SPOT ? 'spot' : 'near';
  }

  /** Gives up on whatever has gone by. */
  advance(time: number): News[] {
    const news: News[] = [];
    while (this.from < this.results.length) {
      const one = this.results[this.from]!;
      if (!one.mark) {
        if (time - one.time <= NEAR) break;
        one.mark = 'missed';
        if (one.hit.up) this.holding = null;
        news.push({ kind: 'missed', result: one });
        // A note that was never started can't be finished.
        const end = this.results[this.from + 1];
        if (!one.hit.up && end?.hit.up && !end.mark) end.mark = 'missed';
      }
      this.from++;
    }
    return news;
  }

  /** Forgets everything from here on, to have another go at it. */
  rewind(beat: number): void {
    this.holding = null;
    for (const one of this.results)
      if (one.hit.at >= beat - 1e-6) {
        one.mark = null;
        one.off = 0;
      }
    this.from = this.results.findIndex((one) => one.hit.at >= beat - 1e-6);
    if (this.from < 0) this.from = this.results.length;
    const time = this.score.tempo.seconds(beat);
    this.strays = this.strays.filter((one) => one < time);
  }

  get landed(): number {
    return this.results.filter(({ mark }) => mark === 'spot' || mark === 'near').length;
  }
  /** Out of a hundred. */
  get points(): number {
    if (!this.results.length) return 0;
    const got = this.results.reduce((sum, { mark }) => sum + (mark === 'spot' ? 1 : mark === 'near' ? 0.75 : 0), 0);
    return Math.max(0, Math.min(100, Math.round(((got - this.strays.length * 0.5) / this.results.length) * 100)));
  }
  get flawless(): boolean {
    return this.landed === this.results.length && this.strays.length === 0;
  }
  /** The middle of how late you were, or null if there's not enough to go on. */
  get habit(): number | null {
    const offs = this.results.filter(({ mark, hit }) => !hit.up && (mark === 'spot' || mark === 'near')).map(({ off }) => off);
    return offs.length < 8 ? null : middle(offs);
  }
}

export function middle(some: readonly number[]): number {
  const sorted = [...some].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2;
}

/** Where to pick a number up again: the start of a bar, and never between being told and having to do it. */
export function pickUp(score: Score, beat: number): number {
  const bar = (at: number) => [...score.bars].reverse().find((one) => one <= at + 1e-6) ?? 0;
  let from = bar(beat);
  for (let again = true; again; ) {
    again = false;
    for (const hit of score.hits)
      if (hit.cue < from - 1e-6 && hit.at >= from - 1e-6) {
        from = bar(hit.cue);
        again = true;
      }
  }
  return from;
}

/* ---------------------------------------------------------------------------------- What it's worth */
export type Rating = 'square' | 'tapping' | 'swinging' | 'halo';
export function rate(points: number, flawless: boolean): Rating {
  return flawless ? 'halo' : points >= 80 ? 'swinging' : points >= 55 ? 'tapping' : 'square';
}

/** Two whole goes in a row without a slip, not counting the ones that were `shown`. */
export function ready(judge: Judge, shown: (hit: Hit) => boolean = ({ go }) => go <= 1): boolean {
  const { score, results, strays } = judge;
  const goes = new Map<number, Result[]>();
  for (const one of results) if (!shown(one.hit)) goes.set(one.hit.go, [...(goes.get(one.hit.go) ?? []), one]);
  const done = [...goes.values()].filter((go) => go.every(({ mark }) => mark));
  return (
    done.length > 1 &&
    done.slice(-2).every((go) => {
      if (go.some(({ mark }) => mark === 'missed')) return false;
      // Pressing when there was nothing to press counts too, from the start of its first bar.
      const cue = Math.min(...go.map(({ hit }) => hit.cue));
      const from = score.tempo.seconds([...score.bars].reverse().find((bar) => bar <= cue + 1e-6) ?? 0) - 0.2;
      const to = go.at(-1)!.time + 0.3;
      return !strays.some((stray) => stray > from && stray < to);
    })
  );
}
