import { SHELF } from './gifts';
import { house, HOUSES } from './parties';
import { Party, YOU, type Move } from './party';

export const SAVED_AS = 'elephant-in-the-room:shelf';
export const MUTED_AS = 'elephant-in-the-room:muted';
const MOST_PARTIES = 100_000;

/** A party that somebody walked out of. It is played again from the same seed. */
export interface Unfinished {
  readonly party: number;
  readonly seed: number;
  /** The player's own moves. The guests always do the same. */
  readonly moves: readonly Move[];
}

export interface Saved {
  /** What has been brought home, by id, in the order of `SHELF`. */
  readonly shelf: readonly string[];
  /** Parties been to. The next one is open. */
  readonly been: number;
  /** Parties, by number, that nobody left happier than the player. */
  readonly won: readonly number[];
  readonly unfinished: Unfinished | null;
}

export const NOTHING: Saved = { shelf: [], been: 0, won: [], unfinished: null };

const isCount = (value: unknown, most: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most;

/** What was saved, without whatever is damaged. */
export function read(text: string | null): Saved {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return NOTHING;
  }
  if (typeof saved !== 'object' || !saved) return NOTHING;
  const { shelf, been, won, unfinished } = saved as Record<string, unknown>;
  const parties = isCount(been, MOST_PARTIES) ? been : 0;
  return {
    shelf: Array.isArray(shelf) ? SHELF.flatMap(({ id }) => (shelf.includes(id) ? [id] : [])) : [],
    been: parties,
    won: Array.isArray(won) ? [...new Set(won.filter((value): value is number => isCount(value, parties - 1)))] : [],
    unfinished: readUnfinished(unfinished, parties),
  };
}

function readUnfinished(saved: unknown, been: number): Unfinished | null {
  if (typeof saved !== 'object' || !saved) return null;
  const { party, seed, moves } = saved as Record<string, unknown>;
  if (!isCount(party, been) || !isCount(seed, 2 ** 32) || !Array.isArray(moves)) return null;
  const unfinished = { party, seed, moves: moves as Move[] };
  return resume(unfinished) ? unfinished : null;
}

/** Play a party up to where it was left, or nothing if that can't have happened. */
export function resume({ party: number, seed, moves }: Unfinished): Party | null {
  const party = new Party(house(number), seed);
  try {
    for (const move of moves) {
      hurry(party);
      party.play(move);
    }
    hurry(party);
  } catch {
    return null;
  }
  return party.stage === 'over' ? null : party;
}

/** Let the guests get on with it until the player has to choose. */
function hurry(party: Party): void {
  while (party.stage !== 'over' && party.actor !== YOU) party.play(party.guestMove());
}

export function bringHome(saved: Saved, number: number, party: Party): Saved {
  const { holding } = party.seats[YOU]!;
  const id = holding === null ? null : party.things[holding]!.gift.id;
  return {
    shelf: SHELF.flatMap((gift) => (gift.id === id || saved.shelf.includes(gift.id) ? [gift.id] : [])),
    been: Math.max(saved.been, number + 1),
    won: party.won && !saved.won.includes(number) ? [...saved.won, number] : saved.won,
    unfinished: null,
  };
}

/** The invitations to show: every one of the six, and after those the next. */
export const invitations = ({ been }: Saved): number => Math.max(HOUSES.length, been + 1);
