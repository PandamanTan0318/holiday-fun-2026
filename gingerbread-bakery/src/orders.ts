import { SHAPES, type ShapeName } from './shapes';

export const ICINGS = ['pink', 'white', 'green', 'blue'] as const;
export type Icing = (typeof ICINGS)[number];

export const ICING_COLORS: Record<Icing, string> = {
  pink: '#ff7aa8',
  white: '#fff7ec',
  green: '#6fcf8a',
  blue: '#6fb8ff',
};

/** How much of the cookie is iced. */
export const COVERS = ['dabs', 'frosted'] as const;
export type Cover = (typeof COVERS)[number];

/** How many sprinkles. */
export const SPRINKLES = ['none', 'few', 'loads'] as const;
export type Sprinkles = (typeof SPRINKLES)[number];

export const CUSTOMERS = ['Mrs Pebble', 'Captain Frost', 'Little Ada', 'Mr Holly', 'Granny Bramble', 'Ivy the elf'] as const;

export interface Order {
  customer: string;
  shape: ShapeName;
  icing: Icing;
  cover: Cover;
  sprinkles: Sprinkles;
}

/** A cookie as it was served. `coverage` is the share of the cookie with icing on it, from 0 to 1. */
export interface Piece {
  shape: ShapeName;
  icing: Icing | null;
  coverage: number;
  sprinkles: number;
}

export interface Verdict {
  /** Whether each part of the order was right. The shape is the only part that sinks the whole cookie. */
  icing: boolean;
  cover: boolean;
  sprinkles: boolean;
  /** Coins for the cookie: two a matching part, plus a bonus for speed. */
  coins: number;
}

export const FROSTED_AT = 0.7;
export const DABS_AT = { least: 0.06, most: 0.4 } as const;
export const LOADS_AT = 16;
export const FEW_AT = { least: 1, most: 8 } as const;

/** Pick an order from a random number source in [0, 1). */
export function makeOrder(random: () => number, customer: number): Order {
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  return {
    customer: CUSTOMERS[customer % CUSTOMERS.length]!,
    shape: pick(SHAPES),
    icing: pick(ICINGS),
    cover: pick(COVERS),
    sprinkles: pick(SPRINKLES),
  };
}

/** Whether a sprinkle count is what the order asks for. */
export function sprinklesMatch(wanted: Sprinkles, count: number): boolean {
  if (wanted === 'none') return count === 0;
  if (wanted === 'few') return count >= FEW_AT.least && count <= FEW_AT.most;
  return count >= LOADS_AT;
}

/** Whether a share of iced cookie is what the order asks for. */
export function coverMatch(wanted: Cover, coverage: number): boolean {
  if (wanted === 'frosted') return coverage >= FROSTED_AT;
  return coverage >= DABS_AT.least && coverage < DABS_AT.most;
}

/**
 * Mark a served cookie. A cookie of the wrong shape earns nothing. Otherwise
 * each part that matches is worth two coins, and a cookie served while the
 * customer is still patient earns up to two more. `patience` is what is left of
 * their wait, from 0 to 1.
 */
export function judge(order: Order, piece: Piece, patience: number): Verdict {
  const none: Verdict = { icing: false, cover: false, sprinkles: false, coins: 0 };
  if (piece.shape !== order.shape) return none;
  const icing = piece.icing === order.icing;
  const cover = coverMatch(order.cover, piece.coverage);
  const sprinkles = sprinklesMatch(order.sprinkles, piece.sprinkles);
  const matched = [icing, cover, sprinkles].filter(Boolean).length;
  const bonus = matched > 0 ? Math.round(Math.min(1, Math.max(0, patience)) * 2) : 0;
  return { icing, cover, sprinkles, coins: matched * 2 + bonus };
}
