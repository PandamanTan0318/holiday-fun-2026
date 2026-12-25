/** A picture that starts as four squares. Any of them splits into four smaller ones. */
export type Colour = readonly [red: number, green: number, blue: number];
/** `depth` 0 is the whole picture, and each one after is half as wide. */
export interface Square {
  readonly depth: number;
  readonly x: number;
  readonly y: number;
}
export const DEEPEST = 6;
export const SIDE = 2 ** DEEPEST;

/** The average colour of every square there could be, by depth. */
export class Blur {
  private readonly levels: readonly (readonly Colour[])[];
  /** `data` is `SIDE` by `SIDE` dots, four numbers each, the way a canvas gives them. */
  constructor(data: ArrayLike<number>) {
    const levels: Colour[][] = [Array.from({ length: SIDE * SIDE }, (_, i): Colour => [data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!])];
    for (let side = SIDE / 2; side >= 1; side /= 2) {
      const finer = levels[0]!;
      levels.unshift(
        Array.from({ length: side * side }, (_, i): Colour => {
          const [x, y] = [(i % side) * 2, Math.floor(i / side) * 2];
          const four = [finer[y * side * 2 + x]!, finer[y * side * 2 + x + 1]!, finer[(y + 1) * side * 2 + x]!, finer[(y + 1) * side * 2 + x + 1]!];
          const mean = (part: 0 | 1 | 2): number => Math.sqrt(four.reduce((sum, colour) => sum + colour[part] ** 2, 0) / 4);
          return [mean(0), mean(1), mean(2)];
        }),
      );
    }
    this.levels = levels;
  }
  at({ depth, x, y }: Square): Colour {
    return this.levels[depth]![y * 2 ** depth + x]!;
  }
}

const key = ({ depth, x, y }: Square): number => ((depth * SIDE + x) * SIDE) + y;
export const parent = ({ depth, x, y }: Square): Square => ({ depth: depth - 1, x: x >> 1, y: y >> 1 });
const children = ({ depth, x, y }: Square): Square[] => [0, 1, 2, 3].map((i) => ({ depth: depth + 1, x: x * 2 + (i % 2), y: y * 2 + (i >> 1) }));

export class Squares {
  private readonly open = new Map<number, Square>();
  constructor() {
    for (const each of children({ depth: 0, x: 0, y: 0 })) this.open.set(key(each), each);
  }
  get list(): readonly Square[] {
    return [...this.open.values()];
  }
  /** The square with a point in it. Both run from 0 to 1. */
  at(x: number, y: number): Square {
    for (let depth = 1; depth <= DEEPEST; depth++) {
      const place = (part: number): number => Math.max(0, Math.min(2 ** depth - 1, Math.floor(part * 2 ** depth)));
      const found = this.open.get(key({ depth, x: place(x), y: place(y) }));
      if (found) return found;
    }
    throw new Error('A hole in the picture');
  }
  /** The four it’s become, or none if it won’t go any smaller. */
  split(square: Square): readonly Square[] {
    if (square.depth >= DEEPEST || !this.open.delete(key(square))) return [];
    const four = children(square);
    for (const each of four) this.open.set(key(each), each);
    return four;
  }
  /** Whichever’s next to it, going from the middle. */
  beside({ depth, x, y }: Square, across: number, down: number): Square {
    const wide = 1 / 2 ** depth;
    const reach = wide / 2 + 0.5 / SIDE;
    const step = (part: number, way: number): number => (part + 0.5) * wide + way * reach;
    return this.at(step(x, across), step(y, down));
  }
}

const HUES: readonly (readonly [upTo: number, name: string])[] = [[14, 'red'], [42, 'orange'], [68, 'yellow'], [165, 'green'], [255, 'blue'], [290, 'purple'], [340, 'pink'], [361, 'red']];
/** What you’d call a colour, if somebody asked. */
export function called([red, green, blue]: Colour): string {
  const [most, least] = [Math.max(red, green, blue), Math.min(red, green, blue)];
  const light = (most + least) / 510;
  const strong = most === least ? 0 : (most - least) / 255 / (1 - Math.abs(2 * light - 1));
  if (light < 0.1) return 'black';
  if (light > 0.94) return 'white';
  if (strong < 0.14 || most - least < 14) return light < 0.35 ? 'dark grey' : light > 0.72 ? 'pale grey' : 'grey';
  const turn = most === red ? ((green - blue) / (most - least) + 6) % 6 : most === green ? (blue - red) / (most - least) + 2 : (red - green) / (most - least) + 4;
  const hue = HUES.find(([upTo]) => turn * 60 < upTo)![1];
  if (hue === 'orange' && (light < 0.42 || strong < 0.5)) return light < 0.25 ? 'dark brown' : light > 0.65 ? 'cream' : 'brown';
  return light < 0.3 ? `dark ${hue}` : light > 0.74 ? `pale ${hue}` : hue;
}
