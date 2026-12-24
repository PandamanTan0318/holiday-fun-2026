/** The table, in millimetres, with the player at the bottom. Everything that a ball can touch is here. */
export const WIDE = 504;
export const TALL = 900;
export const BALL = 13;

export interface Spot {
  readonly x: number;
  readonly y: number;
}
export type Part =
  | 'wall'
  | 'rubber'
  | 'gate'
  | `bell${0 | 1 | 2}`
  | `sling${0 | 1}`
  | `panel${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}`;

/** A straight edge with round ends. A post is one with no length. */
export interface Edge {
  readonly part: Part;
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  /** Half its thickness. */
  readonly r: number;
  /** How much of its speed a ball keeps. */
  readonly bounce: number;
}

export const LEFT = 12;
export const RIGHT = 452;
export const SIDE = 492;
export const ARCH = { x: 252, y: 252, r: 240 } as const;
/** Where a ball waits for the plunger. */
export const START: Spot = { x: 472, y: 827 };
export const DRAIN = 884;

export const BELLS: readonly (Spot & { readonly r: number })[] = [
  { x: 217, y: 245, r: 23 },
  { x: 303, y: 245, r: 23 },
  { x: 260, y: 326, r: 23 },
];
/** The pins between the four lanes at the top. */
export const PINS = [184, 222, 260, 298, 336] as const;
export const PIN_TOP = 116;
export const PIN_END = 160;

/** DING down the left, DONG down the right. */
export const LETTERS = ['D', 'I', 'N', 'G', 'D', 'O', 'N', 'G'] as const;
export const PANEL = 32;
export const PANEL_TOP = 476;
export const PANEL_LEFT = 21;
export const PANEL_RIGHT = 443;

/** Things in the lower half are the same on both sides of this line. */
export const MIDDLE = 232;
export const mirror = (x: number): number => 2 * MIDDLE - x;

export const SLING: readonly Spot[] = [{ x: 88, y: 640 }, { x: 128, y: 726 }, { x: 88, y: 708 }];
export const GUIDE: readonly Spot[] = [{ x: 50, y: 656 }, { x: 50, y: 736.5 }, { x: 136, y: 782.2 }];

/** Under the panels the wall leans in, so that a ball rolling down it misses the way out more often than not. */
export const LIP: readonly Spot[] = [{ x: 35, y: 617 }];

export const FLIPPER = { x: 138, y: 790, long: 77, thick: 9, thin: 6, rest: 0.489, up: -0.5 } as const;

/** The two islands: the stairs are in the left one, and the verger's door is in the right one. */
export const STAIRS: readonly Spot[] = [{ x: 110, y: 398 }, { x: 110, y: 425 }, { x: 82, y: 440 }, { x: 54, y: 425 }, { x: 54, y: 232 }, { x: 107, y: 186 }, { x: 160, y: 232 }, { x: 160, y: 425 }];
export const VESTRY: readonly Spot[] = [{ x: 360, y: 425 }, { x: 360, y: 230 }, { x: 385, y: 194 }, { x: 410, y: 230 }, { x: 410, y: 425 }];
export const DOOR: Spot = { x: 385, y: 404 };
export const FOOT: Spot = { x: 135, y: 414 };
/** The lanes either side: where a ball counts as having gone up them. */
export const LANE_LINE = 270;
export const KEY: Spot = { x: 33, y: 350 };
export const GATE = { ax: 452, ay: 250, bx: 491, by: 170 } as const;
/** Stops a ball from the plunger above the four lanes. A ball coming up the left goes straight through. */
export const FLAP = { ax: 150, ay: 33, bx: 158, by: 92 } as const;

function edges(): Edge[] {
  const all: Edge[] = [];
  const line = (part: Part, a: Spot, b: Spot, bounce = 0.35, r = 3) => all.push({ part, ax: a.x, ay: a.y, bx: b.x, by: b.y, r, bounce });
  const path = (part: Part, spots: readonly Spot[], bounce?: number, r?: number) => {
    for (let i = 1; i < spots.length; i++) line(part, spots[i - 1]!, spots[i]!, bounce, r);
  };
  const arch: Spot[] = [];
  for (let i = 0; i <= 64; i++) {
    const turn = Math.PI + (Math.PI * i) / 64;
    // The ball rolls against the inside, so the rail's own thickness goes outside.
    arch.push({ x: ARCH.x + (ARCH.r + 3) * Math.cos(turn), y: ARCH.y + (ARCH.r + 3) * Math.sin(turn) });
  }
  path('wall', arch, 0.15);
  path('wall', [{ x: LEFT - 3, y: 252 }, { x: LEFT - 3, y: 442 }, { x: PANEL_LEFT - 3, y: 468 }, { x: PANEL_LEFT - 3, y: PANEL_TOP }], 0.3);
  path('wall', [{ x: PANEL_LEFT - 3, y: PANEL_TOP + PANEL * 4 }, ...LIP, { x: LEFT - 3, y: 652 }, { x: LEFT - 3, y: TALL + 60 }], 0.3);
  path('wall', [{ x: RIGHT, y: 252 }, { x: RIGHT, y: 442 }, { x: PANEL_RIGHT + 3, y: 468 }, { x: PANEL_RIGHT + 3, y: PANEL_TOP }], 0.3);
  path('wall', [{ x: PANEL_RIGHT + 3, y: PANEL_TOP + PANEL * 4 }, ...LIP.map((spot) => ({ x: mirror(spot.x) - 3, y: spot.y })), { x: RIGHT, y: 652 }, { x: RIGHT, y: TALL + 60 }], 0.3);
  // The plunger's side of the same wall is straight.
  line('wall', { x: RIGHT + 2, y: 252 }, { x: RIGHT + 2, y: TALL + 60 }, 0.2);
  line('wall', { x: SIDE + 3, y: 252 }, { x: SIDE + 3, y: TALL + 60 }, 0.2);
  line('gate', { x: GATE.ax, y: GATE.ay }, { x: GATE.bx, y: GATE.by }, 0.2, 2);
  line('gate', { x: FLAP.ax, y: FLAP.ay }, { x: FLAP.bx, y: FLAP.by }, 0.3, 2);
  for (let i = 0; i < 8; i++) {
    const x = i < 4 ? PANEL_LEFT - 3 : PANEL_RIGHT + 3;
    const y = PANEL_TOP + (i % 4) * PANEL;
    line(`panel${i}` as Part, { x, y }, { x, y: y + PANEL }, 0.5);
  }
  for (const x of PINS) line('wall', { x, y: PIN_TOP }, { x, y: PIN_END }, 0.4);
  BELLS.forEach((bell, i) => line(`bell${i}` as Part, bell, bell, 0.5, bell.r));
  path('rubber', STAIRS, 0.4);
  line('wall', { x: 110, y: 398 }, { x: 160, y: 398 }, 0.1);
  path('rubber', VESTRY, 0.4);
  line('wall', { x: 360, y: 390 }, { x: 410, y: 390 }, 0.1);
  for (const side of [0, 1] as const) {
    const at = (spot: Spot): Spot => (side ? { x: mirror(spot.x), y: spot.y } : spot);
    path('wall', GUIDE.map(at), 0.25);
    const [top, tip, back] = SLING.map(at) as [Spot, Spot, Spot];
    line('rubber', tip, back, 0.4, 4);
    line('rubber', back, top, 0.4, 4);
    line(`sling${side}`, top, tip, 0.6, 5);
  }
  return all;
}
export const EDGES: readonly Edge[] = edges();

/** The wire that carries a ball from the stairs round to the left flipper, as closely spaced points. */
const BENDS: readonly Spot[] = [FOOT, { x: 135, y: 330 }, { x: 135, y: 250 }, { x: 132, y: 190 }, { x: 116, y: 150 }, { x: 92, y: 138 }, { x: 70, y: 152 }, { x: 60, y: 190 }, { x: 57, y: 260 }, { x: 56, y: 360 }, { x: 56, y: 460 }, { x: 60, y: 540 }, { x: 67, y: 600 }, { x: 69, y: 648 }];
function smooth(bends: readonly Spot[]): Spot[] {
  const out: Spot[] = [];
  for (let i = 0; i < bends.length - 1; i++) {
    const [a, b, c, d] = [bends[Math.max(0, i - 1)]!, bends[i]!, bends[i + 1]!, bends[Math.min(bends.length - 1, i + 2)]!];
    for (let n = 0; n < 12; n++) {
      const t = n / 12;
      const mix = (p: number, q: number, r: number, s: number) => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
      out.push({ x: mix(a.x, b.x, c.x, d.x), y: mix(a.y, b.y, c.y, d.y) });
    }
  }
  out.push(bends[bends.length - 1]!);
  return out;
}
export const WIRE: readonly Spot[] = smooth(BENDS);
/** How far along the wire each point is. */
export const ALONG: readonly number[] = WIRE.reduce<number[]>((sums, spot, i) => {
  const last = WIRE[i - 1];
  sums.push(last ? sums[i - 1]! + Math.hypot(spot.x - last.x, spot.y - last.y) : 0);
  return sums;
}, []);
export const WIRE_LONG = ALONG[ALONG.length - 1]!;
/** The stairs stop climbing here, and it is downhill from then on. */
export const LANDING = 290;

export function onWire(far: number): Spot & { readonly fall: number } {
  let i = 1;
  while (i < ALONG.length - 1 && ALONG[i]! < far) i++;
  const a = WIRE[i - 1]!;
  const b = WIRE[i]!;
  const long = ALONG[i]! - ALONG[i - 1]!;
  const t = Math.min(1, Math.max(0, (far - ALONG[i - 1]!) / long));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, fall: (b.y - a.y) / long };
}
