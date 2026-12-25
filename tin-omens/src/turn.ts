import { Euler, Quaternion, Vector3 } from 'three';

/** Which of a lump's two shadows. */
export type Side = 'front' | 'side';

const DEGREE = Math.PI / 180;
/** How far the light may be off, and how far the shadow may lean. */
export const NEAR = 9 * DEGREE;
export const LEAN = 17 * DEGREE;

const UP = new Vector3(0, 1, 0);
const RIGHT = new Vector3(1, 0, 0);
/** From the lump towards whoever holds the candle. */
const LIGHT = new Vector3(0, 0, 1);

/** Each shadow can be seen from the front or from behind, where it's the other way round. */
const POSES: readonly { side: Side; behind: boolean; turn: Quaternion }[] = [
  { side: 'front', behind: false, turn: new Quaternion() },
  { side: 'front', behind: true, turn: new Quaternion().setFromAxisAngle(UP, Math.PI) },
  { side: 'side', behind: false, turn: new Quaternion().setFromAxisAngle(UP, Math.PI / 2) },
  { side: 'side', behind: true, turn: new Quaternion().setFromAxisAngle(UP, -Math.PI / 2) },
];

export interface Closeness {
  readonly side: Side;
  readonly behind: boolean;
  readonly turn: Quaternion;
  /** How far off the light is, in radians. */
  readonly off: number;
  /** How far the shadow leans, in radians. Half a turn is upside down. */
  readonly lean: number;
}

/** How the lump, turned like this, compares with each way of seeing one of its shadows. */
export function compare(turn: Quaternion, wanted: readonly Side[] = ['front', 'side']): readonly Closeness[] {
  const here = LIGHT.clone().applyQuaternion(turn.clone().invert());
  return POSES.filter(({ side }) => wanted.includes(side)).map((pose) => {
    const there = LIGHT.clone().applyQuaternion(pose.turn.clone().invert());
    // Tip the light the shortest way to where it should be, and what's left over is the lean.
    const tipped = turn.clone().multiply(new Quaternion().setFromUnitVectors(there, here));
    const left = tipped.multiply(pose.turn.clone().invert());
    const lean = 2 * Math.atan2(left.z, left.w);
    return { side: pose.side, behind: pose.behind, turn: pose.turn, off: here.angleTo(there), lean: Math.atan2(Math.sin(lean), Math.cos(lean)) };
  });
}

/** A lean matters less than the light being off, because it's easy to see and easy to mend. */
const cost = ({ off, lean }: Closeness): number => Math.hypot(off, lean * 0.4);

export function nearest(turn: Quaternion, wanted?: readonly Side[]): Closeness | null {
  return [...compare(turn, wanted)].sort((a, b) => cost(a) - cost(b))[0] ?? null;
}

export const isThere = (close: Closeness): boolean => close.off < NEAR && Math.abs(close.lean) < LEAN;
export const isUpsideDown = (close: Closeness): boolean => close.off < NEAR * 1.6 && Math.abs(close.lean) > 120 * DEGREE;

/** From 0, nowhere near, to 1, as good as there. */
export const warmth = (close: Closeness): number => {
  const far = Math.max(0, cost(close) - NEAR * 0.5);
  return Math.max(0, 1 - far / (48 * DEGREE)) ** 1.6;
};

/** Turn it the way a finger pushes it, as you see it. Radians. */
export function push(turn: Quaternion, across: number, down: number, round = 0): Quaternion {
  const by = new Quaternion().setFromAxisAngle(UP, across).multiply(new Quaternion().setFromAxisAngle(RIGHT, down)).multiply(new Quaternion().setFromAxisAngle(LIGHT, -round));
  return by.multiply(turn).normalize();
}

/**
 * How a lump comes out of the water. The first two only need turning left or right.
 * After that they come up tipped, and further as the year goes on.
 */
export function comesUp(month: number, chance: () => number): Quaternion {
  const some = (from: number, to: number): number => (from + (to - from) * chance()) * (chance() < 0.5 ? -1 : 1) * DEGREE;
  if (month < 2) return new Quaternion().setFromAxisAngle(UP, some(40, 50));
  const far = Math.min(1, (month - 2) / 6);
  for (;;) {
    const turn = new Quaternion().setFromEuler(new Euler(some(22 + far * 20, 40 + far * 35), some(0, 180), some(far * 12, 10 + far * 60), 'ZXY'));
    if (compare(turn).every(({ off }) => off > 30 * DEGREE)) return turn;
  }
}
