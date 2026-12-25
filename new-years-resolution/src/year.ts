import { type Picture, PICTURES } from './pictures';

export type Random = () => number;
/** The same year every time, for a given number. */
export function seeded(seed: number): Random {
  let at = (seed * 7919 + 17) % 2147483647;
  const next = (): number => (at = (at * 48271) % 2147483647) / 2147483647;
  next();
  next();
  return next;
}
export function shuffled<T>(list: readonly T[], random: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

/** How clear a year can come out. */
export const SIZES: readonly (readonly [number, number])[] = [[16, 9], [32, 18], [48, 27], [64, 36], [96, 54], [160, 90], [256, 144], [320, 180], [480, 270], [640, 360], [1280, 720], [1920, 1080], [3840, 2160]];
export const MOST = 3;
const FULL = MONTHS.length * MOST;
export const total = (got: readonly number[]): number => got.reduce((sum, each) => sum + each, 0);
const step = (points: number): number => Math.floor((points / FULL) * (SIZES.length - 1) + 1e-9);
export const rung = (got: readonly number[]): number => step(total(got));
/** How clear so many points make it. */
export const sized = (points: number): readonly [number, number] => SIZES[step(points)]!;
export const size = (got: readonly number[]): readonly [number, number] => SIZES[rung(got)]!;
export const written = ([wide, high]: readonly [number, number]): string => `${wide} × ${high}`;

/** Squares you can split and still get the most for it, then the next most. */
export const SOON = 6;
export const LATER = 16;
export const LAST = 40;
export const worth = (splits: number, slips: number): number => (slips ? (slips > 1 ? 0 : 1) : splits <= SOON ? 3 : splits <= LATER ? 2 : 1);

/** Things that happen to pictures. */
export type Trouble = 'fog' | 'over' | 'meddled';
export function trouble(year: number, month: number): Trouble | null {
  if (month === 10) return 'fog';
  if (month === 5) return 'over';
  if (month === 8) return 'meddled';
  // Nobody learns.
  if (year > 0 && month === 2) return 'meddled';
  if (year > 0 && month === 7) return 'over';
  if (year > 1 && month === 3) return 'fog';
  return null;
}

/** Twelve of them, starting with whoever hasn’t had a go. */
export function plan(year: number, best: Readonly<Record<string, number>>): string[] {
  const random = seeded(year + 1);
  const all = shuffled(PICTURES, random);
  const fresh = all.filter(({ id }) => best[id] === undefined);
  const met = all.filter(({ id }) => best[id] !== undefined);
  // Half of what’s left goes to the ones you’ve found hardest, and the rest to anybody, or it’d be the same people every year.
  const hard = [...met].sort((a, b) => best[a.id]! - best[b.id]!).slice(0, Math.ceil((MONTHS.length - fresh.length) / 2));
  const chosen = [...fresh, ...hard, ...met.filter((each) => !hard.includes(each))].slice(0, MONTHS.length);
  return shuffled(chosen, random).map(({ id }) => id);
}
/** What it might be. Later years have more to choose from. */
export function choices(picture: Picture, year: number, month: number): string[] {
  const random = seeded(year * 12 + month + 101);
  const others = shuffled(PICTURES.map(({ title }) => title).filter((title) => title !== picture.title && !picture.fakes.includes(title)), random);
  return shuffled([picture.title, ...picture.fakes, ...others.slice(0, year > 2 ? 4 : 2)], random);
}
