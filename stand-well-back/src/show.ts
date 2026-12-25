/** A show: what goes up, where, and when. It lasts as long as the band does. */
import { BOX, cleanName, KEPT_MOST, starsToText, textToStars, type Shell, type Size } from './shells';

/** Everything goes off on half a beat. */
export const STEP = 60 / 96 / 2;
export const BAR = 8;
export const BARS = 16;
/** Bars of tune, and one more for the last of the sparks. */
export const STEPS = BARS * BAR;
export const LONG = (STEPS + BAR) * STEP;
export const CUES_MOST = 160;

export interface Cue {
  /** The half beat it bursts on. */
  readonly at: number;
  /** Across the sky, 0 to 1. */
  readonly x: number;
  /** Up it, from the rooftops at 0 to the top at 1. */
  readonly y: number;
  readonly shell: string;
}
export interface Show {
  readonly cues: readonly Cue[];
  /** Shells that weren't in the box. */
  readonly own: readonly Shell[];
}
export const NOTHING: Show = { cues: [], own: [] };
export const shellOf = (show: Pick<Show, 'own'>, id: string): Shell | undefined => BOX.find((shell) => shell.id === id) ?? show.own.find((shell) => shell.id === id);
export const inOrder = (cues: readonly Cue[]): Cue[] => [...cues].sort((a, b) => a.at - b.at);

const clean = (value: number): number => Math.round(Math.max(0, Math.min(1, value)) * 35) / 35;
/** Puts one in. Two of the same thing in the same place at once are one. */
export function add(show: Show, cue: Cue): Show {
  const next = { ...cue, x: clean(cue.x), y: clean(cue.y) };
  if (show.cues.length >= CUES_MOST || next.at < 0 || next.at >= STEPS || show.cues.some((old) => old.at === next.at && old.shell === next.shell && old.x === next.x && old.y === next.y)) return show;
  return { ...show, cues: [...show.cues, next] };
}

const base = (value: number, wide: number): string => Math.round(value).toString(36).padStart(wide, '0');
/** The whole show as text short enough for a link. */
export function toText(show: Show): string {
  const used = show.own.filter(({ id }) => show.cues.some(({ shell }) => shell === id));
  const names = [...BOX, ...used].map(({ id }) => id);
  const cues = inOrder(show.cues).filter(({ shell }) => names.includes(shell)).map(({ at, x, y, shell }) => `${base(at, 2)}${base(x * 35, 1)}${base(y * 35, 1)}${base(names.indexOf(shell), 1)}`);
  return ['1', cues.join(''), ...used.map(({ name, round, size, stars }) => `${round ? 1 : 0}${size}${starsToText(stars)}.${encodeURIComponent(name).replaceAll('~', '%7E')}`)].join('~');
}
export function fromText(text: string): Show | null {
  const [version, cues = '', ...packed] = text.split('~');
  if (version !== '1' || !/^(?:[0-9a-z]{5})*$/.test(cues) || cues.length / 5 > CUES_MOST || packed.length > KEPT_MOST) return null;
  const own: Shell[] = [];
  for (const [i, part] of packed.entries()) {
    const dot = part.indexOf('.');
    const stars = textToStars(part.slice(2, dot));
    const size = Number(part[1]);
    if (dot < 0 || !stars || !/^[01][012]$/.test(part.slice(0, 2))) return null;
    let name: string;
    try {
      name = decodeURIComponent(part.slice(dot + 1));
    } catch {
      return null;
    }
    own.push({ id: `own-${i}`, name: cleanName(name), round: part[0] === '1', size: size as Size, stars });
  }
  const names = [...BOX, ...own].map(({ id }) => id);
  let show: Show = { cues: [], own };
  for (let i = 0; i < cues.length; i += 5) {
    const [at, x, y, shell] = [cues.slice(i, i + 2), cues[i + 2]!, cues[i + 3]!, cues[i + 4]!].map((part) => parseInt(part, 36)) as [number, number, number, number];
    const id = names[shell];
    if (id === undefined || at >= STEPS) return null;
    show = add(show, { at, x: x / 35, y: y / 35, shell: id });
  }
  return show;
}
