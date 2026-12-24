import type { State, Way } from './house';
import { at, chance, COBALT, CRUST, DEEP, flat, GLAZE, GOLD, MID, oval, PALE, path, type Pen, PINK, RED, trace, WASH } from './ink';
import { PEERS } from './lords';
import type { TitleId } from './titles';

const HATS = ['#e8a91c', '#2f9d63', '#7b4bb3', '#e0602b', '#2f86c9'];

export interface Look {
  readonly state: State;
  readonly way: Way;
  /** Seconds, for whatever moves. */
  readonly time: number;
  readonly falling?: boolean;
  readonly robes?: boolean;
  readonly bath?: boolean;
  readonly rod?: boolean;
  /** Out of a cracker. */
  readonly paper?: boolean;
}

export function drawRoll(pen: Pen, x: number, y: number): void {
  pen.lineWidth = 0.5;
  oval(pen, x, y - 1.1, 4.7, 1.5, CRUST, '#7a4316');
  oval(pen, x - 0.8, y - 1.7, 2.4, 0.5, '#f2c07c');
}
export function drawSeal(pen: Pen, x: number, y: number, time: number): void {
  const nod = Math.sin(time * 3) * 0.5;
  pen.lineWidth = 0.6;
  path(pen, `M${x - 8} ${y - 3} q3 -1 5 0 q2 -5 5 -8 q3 -2 4 1 q0 4 -1 6 q0 3 -3 4 h-7 q-2 -1 -3 -3z`, '#8f9db8', DEEP);
  oval(pen, x + 4.4, y - 11 + nod, 2.7, 2.4, '#8f9db8', DEEP);
  oval(pen, x + 5.4, y - 11.6 + nod, 0.5, 0.6, DEEP);
  oval(pen, x + 7, y - 10.6 + nod, 0.7, 0.5, DEEP);
  oval(pen, x + 6.6, y - 14.6 + nod * 2, 1.9, 1.9, RED, DEEP);
}
export function drawStool(pen: Pen, x: number, y: number, squash = 0): void {
  pen.lineWidth = 0.6;
  trace(pen, DEEP, 1.6, x - 3.4, y - 5, x - 4.6, y);
  trace(pen, DEEP, 1.6, x + 3.4, y - 5, x + 4.6, y);
  trace(pen, GOLD, 0.8, x - 3.4, y - 5, x - 4.6, y);
  trace(pen, GOLD, 0.8, x + 3.4, y - 5, x + 4.6, y);
  oval(pen, x, y - 6 + squash, 6, 1.9, RED, DEEP);
  oval(pen, x - 1.4, y - 6.7 + squash, 2.6, 0.5, '#f0808a');
}
export function drawSack(pen: Pen, x: number, y: number, squash = 0): void {
  pen.lineWidth = 0.7;
  path(pen, `M${x - 17} ${y} q-3 -4 1 -7 q3 -${4 - squash} 9 -${2.5 - squash} q7 -2 14 0 q7 -1 9 3 q4 3 1 6.500z`, RED, DEEP);
  for (let i = 0; i < 9; i++) oval(pen, x - 13 + i * 3.3, y - 6.5 - chance(i) * 2.4 + squash, 2.3, 1.7, GLAZE, WASH);
  trace(pen, '#8f1523', 0.6, x - 12, y - 2, x + 12, y - 2);
}
export function drawBath(pen: Pen, x: number, y: number): void {
  pen.lineWidth = 0.7;
  path(pen, `M${x - 10} ${y - 5} q0 7 5 7 h10 q5 0 5 -7z`, GLAZE, DEEP);
  path(pen, `M${x - 11.5} ${y - 5.5} h23`, null, DEEP);
  oval(pen, x - 7, y + 2.4, 1.3, 1, GOLD, DEEP);
  oval(pen, x + 7, y + 2.4, 1.3, 1, GOLD, DEEP);
}
export function drawCandle(pen: Pen, x: number, y: number, lit: boolean, time: number): void {
  pen.lineWidth = 0.6;
  path(pen, `M${x - 5} ${y} q0 -2.400 3 -2.400 h4 q3 0 3 2.400z`, GOLD, DEEP);
  pen.fillStyle = GLAZE;
  pen.fillRect(x - 1.8, y - 11, 3.6, 8.8);
  pen.strokeStyle = DEEP;
  pen.strokeRect(x - 1.8, y - 11, 3.6, 8.8);
  trace(pen, DEEP, 0.5, x, y - 11, x, y - 12.5);
  if (lit) {
    const sway = Math.sin(time * 9) * 0.5;
    pen.globalAlpha = 0.25;
    oval(pen, x, y - 15, 8 + sway, 8 + sway, '#ffb52e');
    pen.globalAlpha = 1;
    path(pen, `M${x - 2} ${y - 13.5} q0 -3 ${2 + sway} -6 q${2 - sway} 3 2 6 q-2 2.400 -4 0z`, '#ff8a1e', '#b34a00');
    oval(pen, x, y - 13.4, 0.9, 1.4, '#ffe58a');
  } else {
    pen.globalAlpha = 0.6;
    trace(pen, MID, 0.6, x, y - 13, x + 1, y - 15, x - 1, y - 17, x + 0.6, y - 19);
    pen.globalAlpha = 1;
  }
}
/** Two inches of robe, a yard of opinion. Stands on `x`, `y`. */
export function drawLord(pen: Pen, id: number, x: number, y: number, look: Look): void {
  const peer = PEERS[id]!;
  const { state, time } = look;
  const step = state === 'walking' ? Math.sin(time * 11 + id) : 0;
  const up = state === 'leaping';
  const sat = state === 'sealed';
  const w = peer.wide;
  const h = peer.tall;
  pen.save();
  pen.translate(x, y);
  pen.scale(look.way, 1);
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  if (state === 'bathing') pen.translate(0, 4 + Math.sin(time * 2) * 0.6);
  if (sat) pen.translate(-3, 2.5);
  if (state === 'walking') pen.translate(0, -Math.abs(step) * 0.7);
  if (look.robes && up && look.falling) {
    // Everything he owns, filling with air.
    pen.lineWidth = 0.7;
    const flap = Math.sin(time * 7) * 0.8;
    path(pen, `M-15 ${-13 + flap} q2 -13 15 -13.500 q13 0.500 15 ${13.5 - flap} q-4 -3 -7.500 0 q-3.500 -3 -7.500 0 q-4 -3 -7.500 0 q-3.500 -3 -7.500 0z`, RED, DEEP);
    path(pen, `M-15 ${-13 + flap} q4 -3 7.500 0 q3.500 -3 7.500 0 q4 -3 7.500 0 q3.500 -3 7.500 0 l0 -1.800 q-4 -3 -7.500 0 q-3.500 -3 -7.500 0 q-4 -3 -7.500 0 q-3.500 -3 -7.500 0z`, GLAZE, DEEP);
    trace(pen, DEEP, 0.5, -13, -13, -2, -8);
    trace(pen, DEEP, 0.5, 13, -13, 2, -8);
  }
  // Stockings.
  if (!sat && state !== 'bathing') {
    const spread = up ? 4 : 0;
    trace(pen, DEEP, 2.4, -1.4 * w, -4, -1.6 * w - step * 1.8 - spread, -0.7);
    trace(pen, DEEP, 2.4, 1.4 * w, -4, 1.6 * w + step * 1.8 + spread, up ? -2.4 : -0.7);
    trace(pen, GLAZE, 1.2, -1.4 * w, -4, -1.6 * w - step * 1.8 - spread, -1.3);
    trace(pen, GLAZE, 1.2, 1.4 * w, -4, 1.6 * w + step * 1.8 + spread, up ? -3 : -1.3);
  }
  pen.lineWidth = 0.7;
  const top = -10.5 * h;
  const hem = up ? 5.6 : 4.2;
  const drag = up ? 2 : 0.8;
  path(pen, `M${-2 * w} ${top} Q${-3.2 * w} -5 ${-hem * w - drag} -2 Q0 -0.800 ${(hem - 0.6) * w} -2.400 Q${2.8 * w} -6 ${2 * w} ${top}z`, RED, DEEP);
  trace(pen, GLAZE, 1.3, -hem * w - drag + 0.8, -2.2, 0, -1.6, (hem - 1.1) * w, -2.6);
  // Ermine, which is a stoat in its best.
  path(pen, `M${-2.2 * w} ${top - 0.4} Q${-3.8 * w} ${top + 2} ${-3.4 * w} ${top + 3.6} Q0 ${top + 5.4} ${3.2 * w} ${top + 3.4} Q${3.4 * w} ${top + 1.6} ${2 * w} ${top - 0.4}z`, GLAZE, DEEP);
  for (const [dx, dy] of [[-1.9, 2.4], [0.1, 3.4], [2, 2.2], [-0.4, 1.3]] as const) oval(pen, dx * w, top + dy, 0.33, 0.5, DEEP);
  // Arms, and what’s in them.
  const hand = top + 5;
  if (state === 'knocking') {
    const swing = Math.sin(time * 16) * 0.7;
    at(pen, 2.4 * w, hand - 1, 1, 0.9 + swing, () => {
      trace(pen, '#0d0d14', 1.3, 0, 3, 0, -9);
      oval(pen, 0, -9.6, 1.3, 1.3, GOLD, DEEP);
    });
  } else if (state === 'mining') {
    const swing = Math.sin(time * 13) * 0.8;
    at(pen, 2 * w, hand - 1, 1, 0.8 + swing, () => {
      trace(pen, '#6b4320', 1.2, 0, 3, 0, -7);
      pen.lineWidth = 0.6;
      path(pen, 'M-4 -5.500 Q0 -9.500 4 -5.500 Q0 -7.500 -4 -5.500z', '#aab6cc', DEEP);
    });
  } else if (state === 'baking') {
    at(pen, 3 * w, hand + Math.sin(time * 13) * 0.8, 0.62, 0, () => drawRoll(pen, 3, 1));
  } else if (up && !look.robes) {
    trace(pen, DEEP, 2, -2 * w, top + 2, -5 * w, top - 2);
    trace(pen, DEEP, 2, 2 * w, top + 2, 5 * w, top - 2);
    trace(pen, RED, 1.1, -2 * w, top + 2, -5 * w, top - 2);
    trace(pen, RED, 1.1, 2 * w, top + 2, 5 * w, top - 2);
  } else if (look.rod) {
    trace(pen, '#0d0d14', 1, 3.2 * w, -1, 3.2 * w, top - 1);
    oval(pen, 3.2 * w, top - 1.5, 0.9, 0.9, GOLD, DEEP);
  }
  // The head, held as high as it’ll go.
  const face = top - 2.4;
  pen.lineWidth = 0.6;
  if (peer.head === 'wig' || peer.head === 'bob') {
    const low = peer.head === 'wig' ? 4.2 : 2;
    path(pen, `M-3 ${face + low} Q-4.200 ${face - 3.6} 0 ${face - 3.6} Q3.200 ${face - 3.4} 2.600 ${face - 0.6} L0 ${face} L-0.400 ${face + low}z`, peer.head === 'wig' ? GLAZE : '#7b5a3a', DEEP);
  }
  oval(pen, 0.5, face, 2.5, 2.6, PINK, DEEP);
  if (peer.head === 'wig') for (const dy of [-1, 1, 3]) oval(pen, -2.4, face + dy, 1.1, 1.1, GLAZE, DEEP);
  if (peer.head === 'wig' || peer.head === 'bob') path(pen, `M-2.400 ${face - 0.6} Q-1.500 ${face - 3.6} 1 ${face - 3.2} Q3 ${face - 2.6} 2.700 ${face - 1.4} Q0 ${face - 1.8} -1 ${face - 0.2}z`, peer.head === 'wig' ? GLAZE : '#7b5a3a', DEEP);
  oval(pen, 3.1, face + 0.4, 0.9, 0.7, '#e58f7c', DEEP);
  oval(pen, 1.7, face - 0.5, 0.32, 0.45, DEEP);
  if (peer.tash) trace(pen, '#5d4632', 0.9, 0.9, face + 1.5, 2.9, face + 1.3);
  const crown = face - 2.6;
  if (look.paper) {
    flat(pen, HATS[id % HATS.length]!, DEEP, -2.8, crown + 1, -3.2, crown - 2.6, -1.6, crown - 1, -0.2, crown - 3, 1.2, crown - 1, 2.8, crown - 2.6, 2.6, crown + 0.8);
  } else if (peer.head === 'coronet') {
    path(pen, `M-2.700 ${crown + 1} L-3 ${crown - 1.6} L-1.400 ${crown - 0.4} L0 ${crown - 2} L1.500 ${crown - 0.4} L3 ${crown - 1.6} L2.700 ${crown + 1}z`, GOLD, DEEP);
    for (const dx of [-3, 0, 3]) oval(pen, dx, crown - 2, 0.7, 0.7, GLAZE, DEEP);
  } else if (peer.head === 'topper') {
    path(pen, `M-3.800 ${crown + 0.8} h7.600 M-2.300 ${crown + 0.6} l-0.300 -5 h5 l-0.300 5z`, '#2a2a3c', DEEP);
  } else if (peer.head === 'nightcap') {
    path(pen, `M-2.500 ${crown + 1} Q-2 ${crown - 3.4} -5 ${crown + 1.4} Q-1 ${crown - 6} 2.700 ${crown + 0.8}z`, GLAZE, DEEP);
    oval(pen, -5, crown + 2, 1, 1, RED, DEEP);
  } else if (peer.head === 'bald') {
    trace(pen, DEEP, 0.4, -0.4, crown + 0.2, 0.3, crown - 1);
  }
  if (look.bath && state !== 'bathing') at(pen, -4.5 * w, top + 1, 0.42, -1.2, () => drawBath(pen, 0, 0));
  if (look.robes && !(up && look.falling)) path(pen, `M${-2.4 * w} ${top + 1} Q${-7 * w} -4 -10 -0.200 L${-4 * w} -0.600z`, '#a91a29', DEEP);
  pen.restore();
  if (state === 'bathing') drawBath(pen, x, y + 1);
  if (sat) drawSeal(pen, x + 5 * look.way, y, time);
}

/** What goes on a place card. Forty square. */
export function drawIcon(pen: Pen, id: TitleId): void {
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  const big = (scale: number, x: number, y: number, draw: () => void): void => at(pen, x, y, scale, 0, draw);
  if (id === 'rolls') for (const [x, y] of [[13, 34], [20, 26], [27, 18]] as const) big(2, x, y, () => drawRoll(pen, 0, 0));
  else if (id === 'seal') big(2, 18, 37, () => drawSeal(pen, 0, 0, 0));
  else if (id === 'stool') big(2.7, 20, 33, () => drawStool(pen, 0, 0));
  else if (id === 'sack') big(1.1, 20, 30, () => drawSack(pen, 0, 0));
  else if (id === 'bath') big(1.6, 20, 27, () => drawBath(pen, 0, 0));
  else if (id === 'rod') {
    trace(pen, '#0d0d14', 4.5, 11, 34, 28, 11);
    oval(pen, 30, 9, 4.5, 4.5, GOLD, DEEP);
    trace(pen, GOLD, 4.5, 18.5, 24, 20, 22);
  } else if (id === 'tin') {
    trace(pen, '#6b4320', 4, 12, 35, 24, 12);
    pen.lineWidth = 1.4;
    path(pen, 'M9 10 Q26 2 36 22 Q24 11 9 10z', '#aab6cc', DEEP);
  } else {
    pen.lineWidth = 1.3;
    path(pen, 'M4 27 Q6 6 20 5 Q34 6 36 27 q-4 -4 -8 0 q-4 -4 -8 0 q-4 -4 -8 0 q-4 -4 -8 0z', RED, DEEP);
    path(pen, 'M4 27 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0 l0 4 q-4 -4 -8 0 q-4 -4 -8 0 q-4 -4 -8 0 q-4 -4 -8 0z', GLAZE, DEEP);
  }
}

/** The way out. */
export function drawDoor(pen: Pen, x: number, y: number, time: number, full: boolean): void {
  pen.lineWidth = 0.8;
  pen.lineJoin = 'round';
  path(pen, `M${x - 11} ${y} v-19 q0 -10 11 -10 q11 0 11 10 v19z`, GLAZE, DEEP);
  path(pen, `M${x - 7.5} ${y} v-18 q0 -7.500 7.500 -7.500 q7.500 0 7.500 7.500 v18z`, '#ffdf8e', DEEP);
  // It stands open, for as long as anybody’s coming.
  path(pen, `M${x + 7.5} ${y} v-18 q0 -4 -2 -6 l7 -1.500 v27z`, RED, DEEP);
  oval(pen, x + 9, y - 10, 0.7, 0.7, GOLD, DEEP);
  pen.globalAlpha = 0.35 + Math.sin(time * 2) * 0.08;
  flat(pen, '#ffdf8e', null, x - 7.5, y, x + 7.5, y, x + 2, y + 3, x - 14, y + 3);
  pen.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    const turn = Math.PI + (i / 8) * Math.PI;
    oval(pen, x + Math.cos(turn) * 10, y - 19 + Math.sin(turn) * 9.4, 1.5, 1.5, '#2c7a4b', DEEP);
    if (i % 2) oval(pen, x + Math.cos(turn) * 10, y - 19 + Math.sin(turn) * 9.4, 0.6, 0.6, RED);
  }
  if (full) oval(pen, x, y - 32, 2, 2, GOLD, DEEP);
}
/** Where they come from: a soup tureen, on a bracket, with a lid that lifts. */
export function drawTureen(pen: Pen, x: number, y: number, open: number): void {
  pen.lineWidth = 0.8;
  pen.lineJoin = 'round';
  at(pen, x, y - 12 - open * 6, 1, open * 0.35, () => {
    path(pen, 'M-14 0 Q-13 -9 0 -9.500 Q13 -9 14 0z', GLAZE, DEEP);
    path(pen, 'M-9 -2.500 Q0 -7 9 -2.500', null, COBALT);
    oval(pen, 0, -10.8, 2, 1.8, GOLD, DEEP);
  });
  path(pen, `M${x - 14} ${y - 11} Q${x - 13} ${y + 1} ${x} ${y + 1} Q${x + 13} ${y + 1} ${x + 14} ${y - 11}z`, GLAZE, DEEP);
  path(pen, `M${x - 14} ${y - 9} q-6 -1 -5 3 q1 3 7 3 M${x + 14} ${y - 9} q6 -1 5 3 q-1 3 -7 3`, null, GOLD);
  for (const dx of [-7, 0, 7]) oval(pen, x + dx, y - 5.5, 1.8, 1.8, PALE, COBALT);
  path(pen, `M${x - 6} ${y + 1} h12 l2 3 h-16z`, GOLD, DEEP);
}
