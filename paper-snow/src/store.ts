import { decode } from './flake';

/** A snowflake in the window: its link text, and its place as shares of the glass. */
export interface Hung {
  readonly code: string;
  u: number;
  v: number;
}

export const WINDOW_AS = 'paper-snow:window';
export const TABLE_AS = 'paper-snow:table';
export const MUTED_AS = 'paper-snow:muted';
/** As many as the glass has room for. */
export const MOST_HUNG = 12;

/** Read what was saved, leaving out anything damaged. */
export function readWindow(text: string | null): Hung[] {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(saved)) return [];
  return saved
    .flatMap((entry: unknown): Hung[] => {
      if (!Array.isArray(entry)) return [];
      const [code, u, v] = entry as unknown[];
      if (typeof code !== 'string' || typeof u !== 'number' || typeof v !== 'number' || !decode(code)) return [];
      return [{ code, u: share(u), v: share(v) }];
    })
    .slice(0, MOST_HUNG);
}

export const writeWindow = (hung: readonly Hung[]): string =>
  JSON.stringify(hung.map(({ code, u, v }) => [code, +u.toFixed(3), +v.toFixed(3)]));

export const share = (n: number): number => Math.min(1, Math.max(0, n));

/** The emptiest spot on a glass that is `wide` by `tall`. */
export function freeSpot(hung: readonly Hung[], wide: number, tall: number, random: () => number = Math.random): { u: number; v: number } {
  let best = { u: 0.5, v: 0.4 };
  let most = -Infinity;
  for (let i = 0; i < 400; i++) {
    const spot = { u: random(), v: random() };
    const near = Math.min(...hung.map(({ u, v }) => Math.hypot((u - spot.u) * wide, (v - spot.v) * tall)));
    // The first one goes near the middle. Later ones spread out to the edges.
    const room = hung.length ? near : -Math.hypot(spot.u - 0.5, spot.v - 0.35);
    if (room > most) {
      most = room;
      best = spot;
    }
  }
  return best;
}
