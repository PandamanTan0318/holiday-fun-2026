/** A cam has twelve notches, one for each hour on the handle's dial. */
export const NOTCHES = 12;
/** The furthest out a notch can be. The furthest in is 0. */
export const TOP = 4;
/** How many moments of a turn are looked at when a toy is checked. */
export const MOMENTS = 24;

/** How far out the rim is at each notch, clockwise from the top. */
export type Cam = readonly number[];

/** How a figure is joined to a cam. */
export interface Link {
  readonly cam: number;
  /** Joined through a rocker, so that it goes down when the cam pushes up. */
  readonly flip?: boolean;
  /** Which side of the cam its roller is on, as the hour it reads ahead: 3 is the right, 9 the left. */
  readonly ahead?: 0 | 3 | 9;
}

/** Where every figure is at each of the 24 moments of a turn, from 0 to 4. */
export type Motion = readonly number[];

export const wrap = (n: number, size: number): number => ((n % size) + size) % size;

export const plain = (): Cam => Array.from({ length: NOTCHES }, () => 2);

/** The rim between notches: a smooth curve that never goes past the notches beside it. */
export function lift(cam: Cam, notch: number): number {
  const place = wrap(notch, NOTCHES);
  const i = Math.floor(place);
  const u = place - i;
  const at = (n: number) => cam[wrap(n, NOTCHES)]!;
  const slope = (n: number) => {
    const before = at(n) - at(n - 1);
    const after = at(n + 1) - at(n);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const from = at(i);
  const to = at(i + 1);
  const u2 = u * u;
  const u3 = u2 * u;
  return from * (2 * u3 - 3 * u2 + 1) + slope(i) * (u3 - 2 * u2 + u) + to * (3 * u2 - 2 * u3) + slope(i + 1) * (u3 - u2);
}

/** How high a figure is after this many turns of the handle. */
export function height(link: Link, cam: Cam, fast: boolean, turns: number): number {
  const up = lift(cam, wrap(turns, 1) * NOTCHES * (fast ? 2 : 1) + (link.ahead ?? 0));
  return link.flip ? TOP - up : up;
}

export function motion(link: Link, cam: Cam, fast: boolean): Motion {
  return Array.from({ length: MOMENTS }, (_, i) => height(link, cam, fast, i / MOMENTS));
}

/** What came of checking a wish. `wrong` holds the moments that spoil it, where there are any. */
export interface Verdict {
  readonly ok: boolean;
  readonly wrong: readonly number[];
}

const verdict = (ok: boolean, wrong: readonly number[] = []): Verdict => ({ ok: ok && wrong.length === 0, wrong });
const moments = (test: (i: number) => boolean): number[] => Array.from({ length: MOMENTS }, (_, i) => i).filter(test);
const at = (m: Motion, i: number): number => m[wrap(i, MOMENTS)]!;

const UP = 3;
const DOWN = 2.1;
/** A shade over half way, so that one may go down while another comes up. */
const OUT = 2.6;
const IN = 1.4;

/** The moments at which it comes up, having been down since the last time. */
export function rises(m: Motion): number[] {
  const start = m.findIndex((v) => v <= DOWN);
  if (start < 0) return [];
  const found: number[] = [];
  let up = false;
  for (let i = start; i < start + MOMENTS; i++) {
    const v = at(m, i);
    if (!up && v >= UP) {
      up = true;
      found.push(wrap(i, MOMENTS));
    } else if (up && v <= DOWN) up = false;
  }
  return found.sort((a, b) => a - b);
}

export const pops = (m: Motion, times: number): Verdict => verdict(rises(m).length === times);

/** It goes all the way down between one time and the next. */
export function shuts(m: Motion): Verdict {
  const ups = rises(m);
  if (ups.length === 0) return verdict(false);
  // Where it doesn’t shut, the place to push in is where it is lowest already.
  const wrong = ups.flatMap((from, i) => {
    const between = Array.from({ length: (ups[i + 1] ?? ups[0]! + MOMENTS) - from }, (_, j) => wrap(from + j, MOMENTS));
    const lowest = Math.min(...between.map((j) => at(m, j)));
    return lowest < 0.1 ? [] : between.filter((j) => at(m, j) < lowest + 0.1);
  });
  return verdict(true, wrong);
}

/** Up for at least this many hours out of twelve. */
export const upFor = (m: Motion, hours: number): Verdict => verdict(m.filter((v) => v >= OUT).length >= hours * 2);
export const downFor = (m: Motion, hours: number): Verdict => verdict(m.filter((v) => v <= IN).length >= hours * 2);

/** Never out at the same time as any of the others. */
export function apart(...all: Motion[]): Verdict {
  return verdict(true, moments((i) => all.filter((m) => at(m, i) > OUT).length > 1));
}

/** Out only while the other is no higher than this. */
export const whileDown = (m: Motion, other: Motion, most: number): Verdict => verdict(true, moments((i) => at(m, i) > OUT && at(other, i) > most));

/** There is always one of them out, or on the half hour one going down as another comes up. */
export function neverEmpty(...all: Motion[]): Verdict {
  return verdict(true, moments((i) => all.every((m) => at(m, i) < (i % 2 ? IN : OUT))));
}

/** The first is only ever out while the second is too. */
export function onlyDuring(m: Motion, other: Motion): Verdict {
  return verdict(true, moments((i) => at(m, i) > OUT && at(other, i) < OUT));
}

const goesAllTheWay = (m: Motion): boolean => Math.max(...m) > 3.5 && Math.min(...m) < 0.5;
/** One notch an hour is slow. Two are not. */
const SLOW = 0.8;

export const climbsSlowly = (m: Motion): Verdict => verdict(goesAllTheWay(m), moments((i) => at(m, i + 1) - at(m, i) > SLOW));
export const sinksSlowly = (m: Motion): Verdict => verdict(goesAllTheWay(m), moments((i) => at(m, i) - at(m, i + 1) > SLOW));
/** Right from the top to the bottom within the hour. */
export const drops = (m: Motion): Verdict => verdict(moments((i) => at(m, i) > 3.5 && at(m, i + 2) < 0.5).length > 0);
export const jumps = (m: Motion): Verdict => verdict(moments((i) => at(m, i) < 0.5 && at(m, i + 2) > 3.5).length > 0);

export const both = (...all: Verdict[]): Verdict => verdict(all.every(({ ok }) => ok), [...new Set(all.flatMap(({ wrong }) => wrong))].sort((a, b) => a - b));
