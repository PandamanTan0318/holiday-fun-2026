import { cut, FOLDS, halfAngle, tidyPath, wedge, type CutResult, type Folds, type Piece, type Point } from './shape';

export const MOST_CUTS = 80;
const MOST_POINTS = 400;
const VERSION = 1;

const within = (n: number): number => Math.round(Math.max(-1500, Math.min(1500, n)));

/** What it takes to make a snowflake again: a sheet, how it was folded, and each cut in turn. */
export interface Recipe {
  readonly folds: Folds;
  /** Index into the pile of papers. */
  readonly colour: number;
  readonly cuts: readonly (readonly Point[])[];
}

/** A sheet of paper on the table, and every step that got it there. */
export class Sheet {
  private steps: { path: readonly Point[]; paper: Piece }[] = [];

  constructor(
    readonly folds: Folds = 6,
    public colour = 0,
  ) {}

  /** Follow a recipe. Cuts that no longer work are left out. */
  static from(recipe: Recipe): Sheet {
    const sheet = new Sheet(recipe.folds, recipe.colour);
    for (const path of recipe.cuts) sheet.cut(path, true);
    return sheet;
  }

  get paper(): Piece {
    return this.steps.at(-1)?.paper ?? wedge(this.folds);
  }

  get cuts(): number {
    return this.steps.length;
  }

  get recipe(): Recipe {
    return { folds: this.folds, colour: this.colour, cuts: this.steps.map((step) => step.path) };
  }

  /** `exact` paths came from a recipe and are used as they are. */
  cut(path: readonly Point[], exact = false): CutResult | { readonly ok: false; readonly why: 'full' } {
    if (this.steps.length >= MOST_CUTS) return { ok: false, why: 'full' };
    const tidy = exact ? path : tidyPath(path, this.folds);
    if (tidy.length > MOST_POINTS) return { ok: false, why: 'full' };
    const result = cut(this.paper, tidy, this.folds);
    if (result.ok) this.steps.push({ path: tidy, paper: result.paper });
    return result;
  }

  copy(): Sheet {
    const copy = new Sheet(this.folds, this.colour);
    copy.steps = [...this.steps];
    return copy;
  }

  undo(): boolean {
    return this.steps.pop() !== undefined;
  }

  /** The same cuts on a sheet folded another way, squeezed to fit its wedge. */
  refold(folds: Folds): Sheet {
    const squeeze = halfAngle(folds) / halfAngle(this.folds);
    const cuts = this.steps.map(({ path }) =>
      path.map(([x, y]): Point => {
        const far = Math.hypot(x, y);
        // Points under the tip would swing over the top, so only the near side is squeezed.
        const turn = Math.atan2(x, y) * (y > 0 ? squeeze : 1);
        // Far corners would swing out of reach of what a link can hold.
        return [within(far * Math.sin(turn)), within(far * Math.cos(turn))];
      }),
    );
    return Sheet.from({ folds, colour: this.colour, cuts });
  }
}

/** Pack a recipe into a short string for a link. Points are stored as steps from the one before. */
export function encode({ folds, colour, cuts }: Recipe): string {
  const bytes = [VERSION, FOLDS.indexOf(folds), colour, cuts.length];
  const number = (value: number): void => {
    let left = value < 0 ? -value * 2 - 1 : value * 2;
    while (left > 127) {
      bytes.push((left & 127) | 128);
      left >>= 7;
    }
    bytes.push(left);
  };
  for (const path of cuts) {
    number(path.length);
    let [x, y] = [0, 0];
    for (const [nextX, nextY] of path) {
      number(nextX - x);
      number(nextY - y);
      [x, y] = [nextX, nextY];
    }
  }
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Unpack a link. Anything that is not a whole recipe gives null. */
export function decode(text: string): Recipe | null {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
  const [version, fold = -1, colour = 0, count = 0] = bytes;
  const folds = FOLDS[fold];
  if (version !== VERSION || !folds || bytes.length < 4 || count > MOST_CUTS) return null;
  let at = 4;
  const number = (): number => {
    let value = 0;
    for (let shift = 0; shift < 21; shift += 7) {
      const byte = bytes[at++];
      if (byte === undefined) return NaN;
      value |= (byte & 127) << shift;
      if (byte < 128) return value & 1 ? -(value + 1) / 2 : value / 2;
    }
    return NaN;
  };
  const cuts: Point[][] = [];
  for (let i = 0; i < count; i++) {
    const length = number();
    if (!(length >= 2 && length <= MOST_POINTS)) return null;
    const path: Point[] = [];
    let [x, y] = [0, 0];
    for (let j = 0; j < length; j++) {
      x += number();
      y += number();
      if (!(Math.abs(x) <= 2000 && Math.abs(y) <= 2000)) return null;
      path.push([x, y]);
    }
    cuts.push(path);
  }
  return at === bytes.length ? { folds, colour, cuts } : null;
}
