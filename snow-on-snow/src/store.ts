import { COMPLAINTS } from './complaints';
import { HELPERS, KNACKS, PERKS, TEACH_AT } from './helpers';
import { LANDMARKS } from './landmarks';
import { fresh, type Winter } from './winter';

export const SAVED_AS = 'snow-on-snow:winter';
export const SOUND_AS = 'snow-on-snow:sound';

export interface Saved {
  readonly winter: Winter;
  /** When, in milliseconds since 1970. */
  readonly at: number;
}
const TRICKS = new Set([...KNACKS.map((knack) => knack.id), ...HELPERS.flatMap((helper) => TEACH_AT.map((_, step) => `${helper.id}${step}`))]);
const number = (value: unknown, most: number, least = 0): number => (typeof value === 'number' && Number.isFinite(value) ? Math.max(least, Math.min(most, value)) : least);
const whole = (value: unknown, most: number, least = 0): number => Math.floor(number(value, most, least));
const known = (value: unknown, all: ReadonlySet<string>): string[] => (Array.isArray(value) ? [...new Set(value.filter((one): one is string => typeof one === 'string' && all.has(one)))] : []);

/** Makes sense of whatever was saved. Null if it was nothing much. */
export function read(text: string | null): Saved | null {
  let found: unknown;
  try {
    found = JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
  if (typeof found !== 'object' || found === null) return null;
  const saved = found as Record<string, unknown>;
  const total = number(saved.total, 1e60);
  const taps = whole(saved.taps, 1e12);
  const turn = whole(saved.number, 1e6, 1);
  // One that’s only just been started over is still worth having.
  if (total <= 0 && taps <= 0 && typeof saved.at !== 'number') return null;
  const counts = Array.isArray(saved.owned) ? (saved.owned as unknown[]) : [];
  const given = typeof saved.answers === 'object' && saved.answers !== null ? (saved.answers as Record<string, unknown>) : {};
  const answers: Winter['answers'] = {};
  for (const { id } of COMPLAINTS) if (Object.hasOwn(given, id) && (given[id] === 0 || given[id] === 1)) answers[id] = given[id];
  const spent = (value: unknown) => (typeof value === 'number' && value > 0 ? number(value, 1e9) : null);
  const finished = typeof saved.ended === 'object' && saved.ended !== null ? (saved.ended as Record<string, unknown>) : {};
  const time = spent(finished.time);
  const ended = time === null ? null : { time, number: whole(finished.number, 1e6, 1), taps: whole(finished.taps, 1e12) };
  const best = spent(saved.best) ?? time;
  return {
    at: number(saved.at, 1e15),
    winter: {
      ...fresh(),
      total, taps, answers, ended, best,
      number: turn,
      flakes: Math.min(total, number(saved.flakes, 1e60)),
      owned: HELPERS.map((_, kind) => whole(counts[kind], 5000)),
      tricks: known(saved.tricks, TRICKS),
      carrots: whole(saved.carrots, 1e6),
      perks: known(saved.perks, new Set(PERKS.map((perk) => perk.id))),
      highest: whole(saved.highest, LANDMARKS.length),
      time: number(saved.time, 1e9),
      pairs: whole(saved.pairs, 1e9),
      wind: number(saved.wind, 1),
      gust: number(saved.gust, 60),
      flurry: number(saved.flurry, 60),
      order: saved.order !== false,
    },
  };
}
export const write = (winter: Winter, at: number): string => JSON.stringify({ ...winter, at });
