import { HOLES, LIMIT, ROUND } from './holes';

export const CARD_AS = 'par-three:card';
export const MUTED_AS = 'par-three:muted';
export const MOST_PLAYERS = 4;

/** A round that is being played. Everybody finishes a hole before the next one starts. */
export interface Round {
  /** Strokes by player and then hole, for the holes that have been played. */
  readonly scores: readonly (readonly number[])[];
}

export interface Card {
  /** Fewest strokes at each hole, or 0. The nineteenth is last. */
  readonly best: readonly number[];
  /** The best whole round, or 0. */
  readonly round: number;
  readonly playing: Round | null;
}

export const EMPTY: Card = { best: HOLES.map(() => 0), round: 0, playing: null };

const isScore = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= LIMIT;

/** What was saved, without whatever is damaged. */
export function readCard(text: string | null): Card {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return EMPTY;
  }
  if (typeof saved !== 'object' || !saved) return EMPTY;
  const { best, round, playing } = saved as Record<string, unknown>;
  return {
    best: HOLES.map((_, i) => (Array.isArray(best) && isScore(best[i]) ? best[i] : 0)),
    round: Number.isInteger(round) && (round as number) >= ROUND && (round as number) <= ROUND * LIMIT ? (round as number) : 0,
    playing: readRound(playing),
  };
}

function readRound(saved: unknown): Round | null {
  const scores = (saved as { scores?: unknown } | null | undefined)?.scores;
  if (!Array.isArray(scores) || scores.length < 1 || scores.length > MOST_PLAYERS) return null;
  if (!scores.every((row): row is number[] => Array.isArray(row) && row.length <= ROUND && row.every(isScore))) return null;
  const round = { scores };
  // Nobody can be more than a hole ahead, and those who are, are the first in line.
  const [first] = scores;
  const fair = scores.every((row, i) => row.length <= (scores[i - 1] ?? first!).length && row.length >= first!.length - 1);
  return fair && upNext(round) ? round : null;
}

/** Whose turn it is and at which hole, or nothing once the round is over. */
export function upNext({ scores }: Round): { player: number; hole: number } | null {
  const hole = Math.min(...scores.map((row) => row.length));
  return hole >= ROUND ? null : { player: scores.findIndex((row) => row.length === hole), hole };
}

export const newRound = (players: number): Round => ({ scores: Array.from({ length: players }, () => []) });

export const total = (row: readonly number[]): number => row.reduce((sum, strokes) => sum + strokes, 0);

/** The card with one more hole on it. */
export function mark(card: Card, hole: number, strokes: number, inRound: boolean): Card {
  const best = card.best.map((was, i) => (i === hole && (was === 0 || strokes < was) ? strokes : was));
  const turn = inRound && card.playing ? upNext(card.playing) : null;
  if (!card.playing || !turn) return { ...card, best };
  const playing = { scores: card.playing.scores.map((row, i) => (i === turn.player ? [...row, strokes] : row)) };
  const done = playing.scores.filter((row) => row.length === ROUND).map(total);
  return { best, playing, round: Math.min(...done, card.round || Infinity) < Infinity ? Math.min(...done, card.round || Infinity) : 0 };
}

/** The clubhouse opens to anybody who has played every hole. */
export const isOpen = (card: Card, hole: number): boolean => hole < ROUND || card.best.slice(0, ROUND).every((strokes) => strokes > 0);

export const played = (card: Card): number => card.best.slice(0, ROUND).filter((strokes) => strokes > 0).length;

/** "3 under par", and so on. */
export function against(strokes: number, par: number): string {
  const over = strokes - par;
  return over === 0 ? 'level par' : `${Math.abs(over)} ${over > 0 ? 'over' : 'under'} par`;
}

export function called(strokes: number, par: number): string {
  if (par === 1) return 'Cocoa!';
  if (strokes === 1) return 'Hole in one!';
  const over = strokes - par;
  return over <= -1 ? 'Birdie!' : over === 0 ? 'Par' : over === 1 ? 'Bogey' : over === 2 ? 'Double bogey' : 'A nice long walk';
}
