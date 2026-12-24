import type { Slope } from './physics';
import { BELFRY } from './tower';

export const SAVED_AS = 'merrily-on-high:tower';
export const SOUND_AS = 'merrily-on-high:sound';
export const SLOPE_AS = 'merrily-on-high:slope';
/** How many names fit on the peal board. */
export const LINES = 5;

export interface Peal {
  readonly who: string;
  readonly score: number;
  readonly slope: Slope;
}
export interface Tower {
  /** The next floor to put right, kept from one game to the next. */
  readonly floor: number;
  /** How many times Gloria has had her clapper back. */
  readonly year: number;
  readonly best: number;
  readonly board: readonly Peal[];
}
export const EMPTY: Tower = { floor: 0, year: 0, best: 0, board: [] };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const whole = (n: unknown, from: number, to: number): n is number => Number.isInteger(n) && (n as number) >= from && (n as number) <= to;
/** Three letters or numbers, as they would be painted on a board. */
export const initials = (text: string): string => Array.from(text.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '')).slice(0, 3).join('');

const ranked = (board: readonly Peal[]): Peal[] => {
  const seen = new Set<string>();
  return [...board]
    .sort((a, b) => b.score - a.score)
    .filter(({ who, score }) => !seen.has(`${who} ${score}`) && seen.add(`${who} ${score}`))
    .slice(0, LINES);
};

/** Whatever is saved, with anything that makes no sense left out. */
export function readTower(text: string | null): Tower {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return EMPTY;
  }
  if (!object(saved)) return EMPTY;
  const board = (Array.isArray(saved.board) ? (saved.board as unknown[]) : []).flatMap((line): Peal[] => {
    if (!object(line) || typeof line.who !== 'string' || !whole(line.score, 1, 1e12)) return [];
    const who = initials(line.who);
    return who ? [{ who, score: line.score, slope: line.slope === 'gentle' ? 'gentle' : 'proper' }] : [];
  });
  return {
    floor: whole(saved.floor, 0, BELFRY) ? saved.floor : 0,
    year: whole(saved.year, 0, 9999) ? saved.year : 0,
    best: whole(saved.best, 0, 1e12) ? saved.best : 0,
    board: ranked(board),
  };
}
/** The best of both, so that two tabs never undo each other. */
export function join(a: Tower, b: Tower): Tower {
  const ahead = a.year > b.year || (a.year === b.year && a.floor >= b.floor) ? a : b;
  return { floor: ahead.floor, year: ahead.year, best: Math.max(a.best, b.best), board: ranked([...a.board, ...b.board]) };
}
export const deserves = (tower: Tower, score: number): boolean => score > 0 && (tower.board.length < LINES || score > tower.board[tower.board.length - 1]!.score);
