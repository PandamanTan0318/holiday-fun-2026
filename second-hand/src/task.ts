import type { Hand } from './hand';
import type { Pen } from './ink';
import type { Party } from './parties';

export type Cue = 'pop' | 'clink' | 'squeak' | 'honk' | 'thud' | 'whoosh' | 'tick' | 'munch' | 'crackle' | 'zip' | 'smash' | 'snap' | 'bong' | 'snore' | 'fizz' | 'step' | 'pat';

/** How the glove holds itself. */
export type Pose = 'point' | 'grip' | 'flat' | 'walk';

export interface Look {
  readonly hand: Hand;
  /** Seconds since the picture appeared. It runs on after the end. */
  readonly time: number;
  /** Null until it's settled. */
  readonly verdict: boolean | null;
  /** Seconds since it was settled. */
  readonly ago: number;
  readonly party: Party;
}

/** One go at a task. */
export interface Play {
  /** Returns true once it's done and false once it's spoilt. */
  step(seconds: number, hand: Hand, cue: (cue: Cue) => void): boolean | undefined;
  /** What somebody good at it would do next, for showing how it's done. The tests play by it too. */
  guide(hand: Hand, time: number): { readonly x: number; readonly y: number; readonly down: boolean };
  /** In the units of the hand, with the dial already clipped. */
  draw(pen: Pen, look: Look): void;
  pose?(hand: Hand): Pose;
  /** Where the glove is drawn, when that isn't quite where the hand is. */
  place?(hand: Hand): readonly [number, number];
}

export interface Start {
  readonly chance: () => number;
  readonly party: Party;
  /** 1 is an ordinary speed. Things that move by themselves move this much faster. */
  readonly pace: number;
}

export interface Task {
  readonly id: string;
  /** What to do, in as few words as possible. */
  readonly order: string | ((party: Party) => string);
  /** The same, for somebody who asks how. */
  readonly how: string;
  /** How long it takes at an ordinary speed. */
  readonly seconds: number;
  /** Leaving it alone until the time is up is how it's done. */
  readonly patience?: boolean;
  /** One tap settles it, so a tap that comes early must not count. */
  readonly careful?: boolean;
  /** Background, a flat colour. */
  readonly ground: string;
  /** What people say about it afterwards. */
  readonly done: string;
  readonly undone: string;
  start(start: Start): Play;
}

export const orderFor = (task: Task, party: Party): string => (typeof task.order === 'string' ? task.order : task.order(party));

export const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));
export const between = (chance: () => number, low: number, high: number): number => low + chance() * (high - low);
export const near = (hand: { x: number; y: number }, x: number, y: number, r: number): boolean => Math.hypot(hand.x - x, hand.y - y) < r;
export const pick = <T>(chance: () => number, from: readonly T[]): T => from[Math.floor(chance() * from.length)]!;
export function shuffle<T>(chance: () => number, from: readonly T[]): T[] {
  const all = [...from];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(chance() * (i + 1));
    [all[i], all[j]] = [all[j]!, all[i]!];
  }
  return all;
}
