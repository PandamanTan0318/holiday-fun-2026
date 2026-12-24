/** The sky outside the window goes by the real time of day. */

type Rgb = readonly [number, number, number];

interface Hour {
  readonly at: number;
  readonly top: Rgb;
  readonly bottom: Rgb;
  /** What the light does to the snow and the hills: 1 at noon, 0 at night. */
  readonly light: number;
}

const NIGHT = { top: [20, 42, 94], bottom: [90, 127, 184], light: 0 } as const;
const DAY = { top: [96, 158, 212], bottom: [214, 233, 246], light: 1 } as const;

const HOURS: readonly Hour[] = [
  { at: 0, ...NIGHT },
  { at: 6.3, ...NIGHT },
  { at: 7.7, top: [92, 104, 168], bottom: [255, 200, 170], light: 0.5 },
  { at: 9.3, ...DAY },
  { at: 15, ...DAY },
  { at: 16.6, top: [84, 82, 150], bottom: [255, 172, 128], light: 0.5 },
  { at: 18, ...NIGHT },
  { at: 24, ...NIGHT },
];

export interface Outside {
  readonly top: string;
  readonly bottom: string;
  readonly light: number;
}

export const rgb = (from: Rgb, to: Rgb, share: number): string => `rgb(${from.map((c, i) => Math.round(c + (to[i]! - c) * share)).join(' ')})`;

/** The sky at an hour from 0 to 24. */
export function outsideAt(hour: number): Outside {
  const next = Math.max(1, HOURS.findIndex(({ at }) => at > hour));
  const [a, b] = [HOURS[next - 1]!, HOURS[next]!];
  const share = (hour - a.at) / (b.at - a.at);
  return { top: rgb(a.top, b.top, share), bottom: rgb(a.bottom, b.bottom, share), light: a.light + (b.light - a.light) * share };
}

export const hourOf = (now: Date): number => now.getHours() + now.getMinutes() / 60;
