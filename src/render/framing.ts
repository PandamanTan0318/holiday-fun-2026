/** What the camera shows, for a canvas of a given shape. */
export interface Framing {
  /** Smallest area, in logical pixels, that is always visible. */
  readonly minWidth: number;
  readonly minHeight: number;
  /** Where the panda rolls, as a share of the view's width and height. */
  readonly pandaX: number;
  readonly ground: number;
}

const WIDE: Framing = { minWidth: 640, minHeight: 480, pandaX: 0.27, ground: 0.68 };
/**
 * Held upright, a phone has little width. Moving the panda to the left lets the
 * camera come closer without showing less of the slope ahead.
 */
const TALL: Framing = { minWidth: 560, minHeight: 480, pandaX: 0.17, ground: 0.66 };

export function framingFor(width: number, height: number): Framing {
  return height > width ? TALL : WIDE;
}

/** How much of the slope is visible ahead of the panda, at the least. */
export function lookAhead({ minWidth, pandaX }: Framing): number {
  return minWidth * (1 - pandaX);
}
