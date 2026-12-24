import type { Point } from './geometry';
import { BOXES } from './knots';

export const HOUSE_AS = 'knot-before-christmas:house';
export const KNOT_AS = 'knot-before-christmas:knot';
export const MUTED_AS = 'knot-before-christmas:muted';
export const GOLD_AS = 'knot-before-christmas:gold';

export interface Progress {
  /** Strings hung on the house. */
  readonly hung: number;
  /** Boxes from the shed untangled since. */
  readonly shed: number;
}

/** A knot left half done. */
export interface Saved {
  readonly box: number;
  readonly clips: Point[];
  readonly tugs: number;
  /** Times the cat has helped. */
  readonly cat?: number;
}

const whole = (value: unknown, most = 100_000): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= most ? value : null;

function parse(text: string | null): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text ?? '');
    return typeof value === 'object' && value ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function readProgress(text: string | null): Progress {
  const value = parse(text);
  const hung = whole(value.hung, BOXES.length) ?? 0;
  return { hung, shed: hung === BOXES.length ? (whole(value.shed) ?? 0) : 0 };
}

/** The box to open next. */
export const boxAfter = ({ hung, shed }: Progress): number => hung + shed;

export function afterSolving(progress: Progress, box: number): Progress {
  // Another tab may have been here first, and nothing hung comes down again.
  if (box < BOXES.length) return { hung: Math.max(progress.hung, box + 1), shed: progress.shed };
  return { hung: BOXES.length, shed: Math.max(progress.shed, box - BOXES.length + 1) };
}

export function readKnot(text: string | null): Saved | null {
  const value = parse(text);
  const box = whole(value.box);
  const tugs = whole(value.tugs, Number.MAX_SAFE_INTEGER);
  if (box === null || tugs === null || !Array.isArray(value.clips)) return null;
  const clips: Point[] = [];
  for (const pair of value.clips as unknown[]) {
    const [x, y] = Array.isArray(pair) ? (pair as unknown[]) : [];
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    clips.push({ x, y });
  }
  return { box, tugs, clips, cat: whole(value.cat) ?? 0 };
}

export const writeKnot = ({ box, clips, tugs, cat }: Saved): string =>
  JSON.stringify({ box, tugs, ...(cat ? { cat } : {}), clips: clips.map(({ x, y }) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]) });

/** Which strings on the house are gold, by box. */
export function readGold(text: string | null): boolean[] {
  try {
    const value: unknown = JSON.parse(text ?? '');
    const boxes: unknown[] = Array.isArray(value) ? value : [];
    return BOXES.map((_, box) => boxes.includes(box));
  } catch {
    return BOXES.map(() => false);
  }
}

export const writeGold = (gold: readonly boolean[]): string => JSON.stringify(gold.flatMap((is, box) => (is ? [box] : [])));
