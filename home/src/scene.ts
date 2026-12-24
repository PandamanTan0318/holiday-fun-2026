/** Side of the square that a scene is painted in. The glass is its inscribed circle. */
export const SIZE = 420;

export type Pen = CanvasRenderingContext2D;

/** What stands inside a globe. */
export interface Scene {
  /** Colour of what floats in the water. Snow, unless it says otherwise. */
  readonly flakes?: string;
  /** Nicks cut along the foot of this globe's stand. */
  readonly nicks?: number;
  /** Top of the snow at `x`, both in scene units. */
  ground(x: number): number;
  /** `lively` while someone points at the globe or has it focused. */
  advance(seconds: number, lively: boolean): void;
  /** The globe was shaken hard. */
  jolt(): void;
  /** `scale` is device pixels to a scene unit, for scenes that keep a picture. */
  draw(pen: Pen, scale: number): void;
  /** Marks on the stand's base, drawn in its units after the wood. */
  stamp?(pen: Pen): void;
}
