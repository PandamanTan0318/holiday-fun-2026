import type { Pen } from './crayon';
import { put, type Cutout } from './cutouts';
import { bricks, COLOURS, cone, glow, GREYS, K, lamppost, moon, snow, town, type View } from './film';
import { drawMan, drawTeam, type Cast } from './puppet';
import type { Suspect } from './statements';

export type SceneName = 'title' | 'face' | 'hand' | 'coat' | 'boot' | 'beast' | 'ride' | 'parade' | 'interview' | 'flight' | 'morning';

/** Everything a scene might want to know. */
export interface Props {
  readonly cast: Cast;
  /** Men from other years, the newest last. */
  readonly before: readonly Cast[];
  readonly parade: readonly Suspect[];
  /** Which of them is being pointed at, or −1. */
  readonly picked: number;
  /** Sergeant Holt’s own drawing, once it’s out of the drawer. */
  readonly old: Cutout | null;
  readonly speaking: 'him' | 'holt' | null;
}
interface Scene {
  /** What never moves. Painted once for each size. */
  back(pen: Pen, view: View): void;
  live(pen: Pen, view: View, time: number, set: Props): void;
  /** In colour, and so not on old film. */
  readonly colour?: true;
  /** A second backdrop, shown by the scene itself. */
  over?(pen: Pen, view: View): void;
}

const ease = (part: number): number => {
  const p = Math.max(0, Math.min(1, part));
  return p * p * (3 - 2 * p);
};
/** 0 until `from`, then up to 1 by `to`. */
const between = (time: number, from: number, to: number): number => ease((time - from) / (to - from));

function at(pen: Pen, x: number, y: number, draw: () => void, turn = 0): void {
  pen.save();
  pen.translate(x, y);
  if (turn) pen.rotate(turn);
  draw();
  pen.restore();
}
function box(pen: Pen, colour: string, x: number, y: number, w: number, h: number): void {
  pen.fillStyle = colour;
  pen.fillRect(x, y, w, h);
}
function shadow(pen: Pen, x: number, y: number, wide: number, strength = 0.5): void {
  pen.fillStyle = `rgba(0,0,0,${strength})`;
  pen.beginPath();
  pen.ellipse(x, y, wide / 2, wide * 0.09, 0, 0, 7);
  pen.fill();
}
/** Somebody with their back to us, in a hat. */
function onlooker(pen: Pen, x: number, foot: number, tall: number, hat: boolean): void {
  at(pen, x, foot, () => {
    pen.scale(tall, tall);
    pen.fillStyle = K.black;
    pen.beginPath();
    pen.moveTo(-0.17, 0);
    pen.quadraticCurveTo(-0.2, -0.5, -0.17, -0.7);
    pen.quadraticCurveTo(-0.12, -0.8, 0, -0.8);
    pen.quadraticCurveTo(0.12, -0.8, 0.17, -0.7);
    pen.quadraticCurveTo(0.2, -0.5, 0.17, 0);
    pen.fill();
    pen.beginPath();
    pen.arc(0, -0.86, 0.085, 0, 7);
    pen.fill();
    if (!hat) return;
    pen.beginPath();
    pen.ellipse(0, -0.9, 0.17, 0.028, 0, 0, 7);
    pen.fill();
    pen.fillRect(-0.095, -1.01, 0.19, 0.12);
  });
}
function terrier(pen: Pen, x: number, foot: number, time: number): void {
  at(pen, x, foot, () => {
    pen.fillStyle = K.black;
    pen.fillRect(-30, -36, 56, 20);
    for (const leg of [-28, -14, 8, 20]) pen.fillRect(leg, -20, 6, 20);
    pen.beginPath();
    pen.moveTo(16, -34);
    pen.lineTo(24, -62);
    pen.lineTo(31, -56);
    pen.lineTo(52, -48);
    pen.lineTo(48, -38);
    pen.lineTo(26, -28);
    pen.fill();
    at(pen, -28, -34, () => pen.fillRect(-3, -22, 6, 24), Math.sin(time * 16) * 0.5 - 0.3);
  });
}

export const POSTER = { w: 214, h: 292 } as const;
/** WANTED, with whoever it is on it. `x`, `y` is the top middle. */
export function poster(pen: Pen, x: number, y: number, scale: number, face: Cutout | undefined, time: number, turn = 0): void {
  at(pen, x, y, () => {
    pen.scale(scale, scale);
    const { w, h } = POSTER;
    box(pen, 'rgba(0,0,0,.45)', -w / 2 + 6, 8, w, h);
    box(pen, '#e6e1d4', -w / 2, 0, w, h);
    pen.fillStyle = '#16161a';
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    pen.font = '58px Poster, Impact, sans-serif';
    pen.fillText('WANTED', 0, 58);
    pen.fillRect(-w / 2 + 14, 66, w - 28, 3);
    pen.font = '21px Poster, Impact, sans-serif';
    pen.fillText('REWARD: ONE MINCE PIE', 0, h - 14);
    if (face) at(pen, 0, 160, () => put(pen, face, time, Math.min(176 / face.w, 172 / face.h), 0.5, 0.5));
    else {
      pen.font = '170px Poster, Impact, sans-serif';
      pen.fillText('?', 0, 222);
    }
  }, turn);
}

const FLOOR = 214;
const wall = (pen: Pen, { l, r, t, b }: View): void => {
  bricks(pen, l, t, r, FLOOR, 4);
  const ground = pen.createLinearGradient(0, FLOOR, 0, b);
  ground.addColorStop(0, '#8b8a8c');
  ground.addColorStop(1, '#3a3a42');
  pen.fillStyle = ground;
  pen.fillRect(l, FLOOR, r - l, b - FLOOR);
  box(pen, K.black, l, FLOOR - 5, r - l, 6);
};

const ROOF = 92;
/** Where the ridge of the roof is at `x`. */
function ridge(x: number): number {
  return ROOF + Math.abs(x) * 0.03;
}
function rooftop(pen: Pen, { l, r, b }: View): void {
  pen.fillStyle = '#1b1b21';
  pen.beginPath();
  pen.moveTo(l, ridge(l));
  pen.lineTo(0, ridge(0));
  pen.lineTo(r, ridge(r));
  pen.lineTo(r, b);
  pen.lineTo(l, b);
  pen.fill();
  pen.strokeStyle = '#2b2b33';
  pen.lineWidth = 2;
  for (let y = ROOF + 44, row = 0; y < b; y += 34, row++) {
    pen.beginPath();
    pen.moveTo(l, y + 10);
    pen.lineTo(r, y + 10);
    for (let x = l - (l % 48) - 48 + (row % 2) * 24; x < r; x += 48) {
      pen.moveTo(x, y + 10);
      pen.lineTo(x, y + 44);
    }
    pen.stroke();
  }
  pen.fillStyle = '#b9b7b4';
  pen.beginPath();
  pen.moveTo(l, ridge(l));
  pen.lineTo(0, ridge(0));
  pen.lineTo(r, ridge(r));
  for (let x = r; x >= l - 20; x -= 22) pen.lineTo(x, ridge(x) + 34 + Math.sin(x * 0.07) * 9);
  pen.fill();
}
function chimney(pen: Pen, x: number, tall: number): void {
  bricks(pen, x - 34, ridge(x) - tall, x + 34, ridge(x) + 16, 0);
  box(pen, K.black, x - 42, ridge(x) - tall - 14, 84, 16);
  box(pen, '#c9c7c2', x - 44, ridge(x) - tall - 24, 88, 12);
  for (const pot of [-18, 18]) box(pen, K.deep, x + pot - 10, ridge(x) - tall - 52, 20, 30);
}

/** Where each of the five stands. */
export const STANDS = [-296, -148, 0, 148, 296] as const;
const PARADE_FLOOR = 226;

function suspect(pen: Pen, who: Suspect, time: number, { cast, before, parade }: Props, slot: number): void {
  if (who === 'him') return drawMan(pen, cast, 300, { time, wave: 0 });
  if (who === 'before') {
    // The newest of them first.
    const man = before[before.length - 1 - parade.slice(0, slot).filter((each) => each === 'before').length];
    if (man) return drawMan(pen, man, 300, { time: time + slot });
    who = 'stand';
  }
  const [dark, mid, light] = [K.night, K.mid, K.light];
  const sway = Math.sin(time * 1.6 + slot * 2) * 0.02;
  pen.rotate(sway);
  const dot = (colour: string, x: number, y: number, rx: number, ry = rx): void => {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.ellipse(x, y, rx, ry, 0, 0, 7);
    pen.fill();
  };
  const blob = (colour: string, points: readonly number[]): void => {
    pen.fillStyle = colour;
    pen.beginPath();
    for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!);
    pen.fill();
  };
  if (who === 'clive') {
    for (const side of [-1, 1]) box(pen, K.black, side * 22 - 15, -34, 30, 34);
    blob(mid, [-44, -190, 44, -190, 62, -28, -62, -28]);
    box(pen, light, -62, -40, 124, 14);
    box(pen, K.black, -55, -116, 110, 18);
    box(pen, light, -13, -120, 26, 26);
    dot(K.pale, 0, -224, 31, 36);
    blob(mid, [-34, -238, 0, -300, 36, -238]);
    box(pen, light, -37, -246, 74, 14);
    dot(light, 34, -292, 9);
    // It’s come down on one side.
    at(pen, 4, -206, () => {
      blob(K.white, [-34, -6, 34, -6, 22, 44, 0, 56, -24, 40]);
    }, 0.28);
    pen.strokeStyle = K.black;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(-31, -216);
    pen.lineTo(-20, -262);
    pen.stroke();
    for (const side of [-1, 1]) dot(K.black, side * 11, -232, 3.5);
  } else if (who === 'gnome') {
    for (const side of [-1, 1]) box(pen, K.black, side * 15 - 13, -12, 26, 12);
    blob(mid, [-26, -66, 26, -66, 34, -10, -34, -10]);
    dot(light, 0, -78, 21, 20);
    blob(K.white, [-23, -76, 23, -76, 0, -30]);
    blob(dark, [-25, -86, 25, -86, 4, -150]);
    for (const side of [-1, 1]) dot(K.black, side * 7, -82, 2.6);
    pen.strokeStyle = light;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(34, -46);
    pen.lineTo(64, -128);
    pen.moveTo(64, -128);
    pen.lineTo(72, -60);
    pen.stroke();
  } else if (who === 'kevin') {
    const melt = Math.min(1, time / 40) * 0.12;
    pen.scale(1 + melt, 1 - melt);
    dot('rgba(147,147,156,.5)', 0, 0, 78, 9);
    dot(K.white, 0, -58, 62, 60);
    dot(K.white, 0, -148, 44, 43);
    pen.lineWidth = 15;
    pen.strokeStyle = dark;
    pen.beginPath();
    pen.moveTo(-32, -112);
    pen.quadraticCurveTo(0, -98, 32, -112);
    pen.lineTo(38, -66);
    pen.stroke();
    for (const side of [-1, 1]) dot(K.black, side * 14, -160, 5);
    blob(mid, [-2, -152, 46, -140, -2, -140]);
    for (let i = 0; i < 3; i++) dot(K.black, 0, -76 + i * 22, 4.5);
  } else {
    box(pen, K.pale, -4, -250, 8, 244);
    blob(K.pale, [-34, 0, 0, -26, 34, 0, 26, 0, 0, -14, -26, 0]);
    blob(mid, [-46, -206, 46, -206, 40, -60, -40, -60]);
    box(pen, dark, -2, -206, 4, 146);
    dot(dark, 0, -250, 48, 8);
    box(pen, dark, -28, -288, 56, 38);
    box(pen, light, -28, -262, 56, 8);
  }
}

function desk(pen: Pen, { l, r, b }: View, top: number, light: string, dark: string): void {
  const wood = pen.createLinearGradient(0, top, 0, b);
  wood.addColorStop(0, light);
  wood.addColorStop(1, dark);
  pen.fillStyle = wood;
  pen.fillRect(l, top, r - l, b - top);
}

const SCENES: Readonly<Record<SceneName, Scene>> = {
  title: {
    back(pen, view) {
      wall(pen, view);
      cone(pen, 232, -196, FLOOR + 52, 460, 0.42);
      glow(pen, 232, -206, 210, 0.5);
      lamppost(pen, 232, FLOOR + 44, 396);
    },
    live(pen, view, time, { cast, before }) {
      // The title’s written down the left, unless there’s only room for it underneath.
      const clear = view.r - view.l > view.b - view.t ? view.l + (view.r - view.l) * 0.5 : view.l - 200;
      const faces = [cast, ...[...before].reverse()].map(({ face }) => face).filter((face) => !!face);
      const spots = [[232, -86, 0.92, -0.03], [68, -52, 0.62, 0.04], [404, -70, 0.66, 0.03], [-40, -96, 0.56, -0.05], [530, -40, 0.6, -0.04], [-140, -30, 0.54, 0.05]] as const;
      spots.forEach(([x, y, scale, turn], i) => {
        if (i === 0 || (faces[i] && x - 107 * scale > clear)) poster(pen, x, y, scale, faces[i], time, turn);
      });
      // Everybody in town’s stopped to look, which is one person and a dog.
      onlooker(pen, 128, FLOOR + 54, 188, true);
      terrier(pen, 60, FLOOR + 58, time);
      snow(pen, view, time);
    },
  },
  face: {
    back(pen, view) {
      wall(pen, view);
      cone(pen, 0, view.t - 40, FLOOR + 40, 620, 0.4, 40);
    },
    live(pen, view, time, { cast }) {
      const spots = [[0, -262, 1.32, -0.02], [-268, -214, 0.92, 0.05], [270, -226, 0.96, -0.05], [-470, -200, 0.92, -0.04], [480, -190, 0.92, 0.04]] as const;
      spots.forEach(([x, y, scale, turn], i) => {
        // Pasted up one after another.
        const up = between(time, 0.2 + i * 0.55, 0.5 + i * 0.55);
        if (up > 0) poster(pen, x, y, scale * (1.25 - up * 0.25), cast.face, time + i * 0.2, turn);
      });
      onlooker(pen, -128, FLOOR + 72, 236, true);
      onlooker(pen, 158, FLOOR + 72, 206, false);
      terrier(pen, 224, FLOOR + 74, time);
      snow(pen, view, time);
    },
  },
  hand: {
    back(pen, { l, r, t, b }) {
      box(pen, '#26262d', l, t, r - l, b - t);
      pen.fillStyle = '#2e2e36';
      for (let x = -600; x < 600; x += 60) pen.fillRect(x, t, 24, b - t);
      box(pen, '#17171c', l, 214, r - l, b);
      bricks(pen, -216, t, 216, 216, 10);
      // The opening, with the last of the fire in it.
      box(pen, K.black, -128, -56, 256, 276);
      glow(pen, 0, 214, 150, 0.35);
      for (const [x, turn] of [[-30, 0.2], [26, -0.16]] as const) at(pen, x, 204, () => box(pen, K.night, -56, -11, 112, 22), turn);
      box(pen, '#0e0e12', -262, -118, 524, 26);
      box(pen, K.mid, -262, -120, 524, 4);
      // A clock, with half of Constable Nibs behind it.
      pen.fillStyle = '#0c0c10';
      pen.beginPath();
      pen.arc(132, -166, 28, Math.PI, 0);
      pen.lineTo(162, -156);
      pen.lineTo(102, -156);
      pen.fill();
      box(pen, K.pale, 126, -200, 12, 8);
      pen.fillStyle = K.light;
      pen.beginPath();
      pen.arc(132, -142, 15, 0, 7);
      pen.fill();
      box(pen, K.deep, 92, -184, 80, 66);
      pen.fillStyle = K.white;
      pen.beginPath();
      pen.arc(132, -151, 25, 0, 7);
      pen.fill();
      pen.strokeStyle = K.black;
      pen.lineWidth = 4;
      pen.beginPath();
      pen.moveTo(132, -169);
      pen.lineTo(132, -151);
      pen.lineTo(126, -163);
      pen.stroke();
      for (const [x, tall] of [[-190, 84], [-138, 100], [-86, 74]] as const) {
        pen.fillStyle = K.mid;
        pen.beginPath();
        pen.moveTo(x - 14, -92);
        pen.lineTo(x + 14, -92);
        pen.lineTo(x + 14, -92 + tall * 0.6);
        pen.quadraticCurveTo(x + 38, -92 + tall, x + 14, -92 + tall);
        pen.quadraticCurveTo(x - 14, -92 + tall, x - 14, -92 + tall * 0.6);
        pen.fill();
        box(pen, K.light, x - 17, -94, 34, 12);
      }
      const hearth = pen.createLinearGradient(0, 214, 0, 300);
      hearth.addColorStop(0, '#77777f');
      hearth.addColorStop(1, '#3a3a42');
      pen.fillStyle = hearth;
      pen.fillRect(-250, 214, 500, 34);
      box(pen, '#26262c', -250, 246, 500, 14);
    },
    live(pen, view, time, { cast }) {
      // Down for the pie, up with it, and back down for the carrot.
      const loop = time % 9;
      const trip = loop < 4.5 ? loop : loop - 4.5;
      const taking = loop < 4.5 ? -34 : 44;
      const [down, grab, up] = [between(trip, 0.5, 1.7), between(trip, 1.7, 2.1), between(trip, 2.2, 3.1)];
      const low = -250 + (down - up) * 400 + Math.sin(time * 3) * 4;
      pen.fillStyle = K.light;
      pen.beginPath();
      pen.ellipse(6, 224, 98, 14, 0, 0, 7);
      pen.fill();
      const pie = (x: number, y: number): void => {
        pen.fillStyle = '#7b7b85';
        pen.beginPath();
        pen.moveTo(x - 30, y - 22);
        pen.lineTo(x + 30, y - 22);
        pen.lineTo(x + 21, y);
        pen.lineTo(x - 21, y);
        pen.fill();
        pen.fillStyle = K.white;
        pen.beginPath();
        pen.ellipse(x, y - 23, 33, 9, 0, 0, 7);
        pen.fill();
      };
      const carrot = (x: number, y: number): void => {
        pen.fillStyle = K.pale;
        pen.beginPath();
        pen.moveTo(x - 30, y - 16);
        pen.lineTo(x + 40, y - 5);
        pen.lineTo(x - 28, y);
        pen.fill();
        box(pen, K.deep, x - 46, y - 14, 18, 5);
        box(pen, K.deep, x - 44, y - 7, 16, 4);
      };
      const second = loop >= 4.5;
      const held = trip > 2.1;
      if (!second && !held) pie(-34, 222);
      if (!second || !held) carrot(44, 224);
      pen.save();
      pen.beginPath();
      pen.rect(-128, -56, 256, 300);
      pen.clip();
      const x = taking * down;
      pen.strokeStyle = '#f7f1e3';
      pen.lineCap = 'round';
      pen.lineWidth = 50;
      pen.beginPath();
      pen.moveTo(x * 0.3, -160);
      pen.lineTo(x, low - 66);
      pen.stroke();
      pen.strokeStyle = K.night;
      pen.lineWidth = 39;
      pen.stroke();
      if (held && low > -100) (second ? carrot : pie)(x, low + 32);
      const { hand } = cast;
      if (hand) at(pen, x, low - 78, () => {
        pen.rotate(Math.PI + Math.sin(time * 5) * 0.05 * (1 - grab));
        put(pen, hand, time, Math.min(150 / hand.w, (128 - grab * 14) / hand.h), 0.5, 1);
      });
      pen.restore();
      // Nibs has a look, and thinks better of it.
      if (Math.sin(time * 0.8) > 0.1) for (const side of [-1, 1]) box(pen, K.black, 132 + side * 6 - 2, -190, 4, 5);
      glow(pen, 0, view.b, 260, 0.08);
    },
  },
  coat: {
    back(pen, view) {
      const { l, r, t, b } = view;
      const sky = pen.createLinearGradient(0, t, 0, 120);
      sky.addColorStop(0, '#0b0b0e');
      sky.addColorStop(1, '#474750');
      pen.fillStyle = sky;
      pen.fillRect(l, t, r - l, b - t);
      // Gasometers.
      for (const [x, wide, tall] of [[-260, 260, 270], [210, 320, 340]] as const) {
        box(pen, '#202027', x - wide / 2, 130 - tall * 0.66, wide, tall);
        pen.strokeStyle = '#17171c';
        pen.lineWidth = 7;
        pen.beginPath();
        for (let i = 0; i <= 5; i++) {
          pen.moveTo(x - wide / 2 + (wide * i) / 5, 130);
          pen.lineTo(x - wide / 2 + (wide * i) / 5, 130 - tall);
        }
        for (const high of [0.35, 0.68, 1]) {
          pen.moveTo(x - wide / 2, 130 - tall * high);
          pen.lineTo(x + wide / 2, 130 - tall * high);
        }
        pen.stroke();
      }
    },
    live(pen, view, time, { cast }) {
      const { l, r, b } = view;
      const span = r - l + 420;
      const x = l - 210 + ((time * 92 + span * 0.36) % span);
      // The searchlight’s late, and then it isn’t.
      const spot = x + Math.sin(time * 0.9) * 50;
      glow(pen, spot, -70, 270, 0.6);
      at(pen, x, 196, () => drawMan(pen, cast, 390, { time, walk: 1, sideways: true }));
      const top = 70;
      bricks(pen, l, top, r, b, 0);
      box(pen, K.black, l, top - 10, r - l, 14);
      box(pen, K.light, l, top - 21, r - l, 13);
      pen.fillStyle = K.light;
      pen.font = '64px Poster, Impact, sans-serif';
      pen.textAlign = 'center';
      pen.textBaseline = 'alphabetic';
      pen.globalAlpha = 0.5;
      pen.fillText('DITHERING GAS', 0, 196);
      pen.globalAlpha = 1;
      snow(pen, view, time);
    },
  },
  boot: {
    back(pen, view) {
      const { l, r, t, b } = view;
      box(pen, '#0d0d11', l, t, r - l, b - t);
      moon(pen, 60, -150, 150);
      rooftop(pen, view);
      for (const x of [-330, 300, -640, 620]) chimney(pen, x, 120);
    },
    live(pen, view, time, { cast }) {
      // Along the roof to the chimney, and then there’s only footprints.
      const loop = time % 9;
      const x = -285 + Math.min(1, loop / 5.4) * 500;
      const gone = between(loop, 5.6, 6.8);
      pen.fillStyle = 'rgba(30,30,36,.75)';
      for (let step = 0; step < 16; step++) {
        const at = -270 + step * 32;
        if (at > x - 12) break;
        pen.beginPath();
        pen.ellipse(at, ridge(at) + 13 + (step % 2) * 9, 11, 4.500, 0, 0, 7);
        pen.fill();
      }
      const hop = Math.sin(gone * Math.PI) * 90;
      if (gone < 1) {
        pen.save();
        pen.beginPath();
        // Whatever’s below the top of the chimney is inside it.
        if (gone > 0.4) pen.rect(view.l, view.t, view.r - view.l, ridge(300) - 134 - view.t);
        else pen.rect(view.l, view.t, view.r - view.l, view.b - view.t);
        pen.clip();
        const into = Math.max(0, gone - 0.4) / 0.6;
        const [toX, toY] = [x + (300 - x) * Math.min(1, gone / 0.4), ridge(x) + 16 - hop - Math.min(1, gone / 0.4) * 120 + into * 420];
        at(pen, toX, toY, () => drawMan(pen, cast, 290, { time, walk: loop < 5.4 ? 1 : 0, wave: gone > 0 ? 1 : 0, sideways: loop < 5.4 }));
        pen.restore();
      }
      snow(pen, view, time);
    },
  },
  beast: {
    back(pen, view) {
      const { l, r, t, b } = view;
      box(pen, '#0d0d11', l, t, r - l, b - t);
      moon(pen, 0, -120, 190);
      rooftop(pen, view);
      chimney(pen, -520, 130);
      chimney(pen, 540, 130);
    },
    live(pen, view, time, { cast }) {
      const { beast } = cast;
      if (beast) {
        for (let i = 0; i < 8; i++) {
          const far = i < 4;
          const x = -278 + (i % 4) * 176 + (far ? 54 : -12);
          // They all look round, one after another, at the same noise.
          const look = Math.sin(time * 0.7 - i * 0.35) > 0.86 ? -1 : 1;
          const hop = Math.max(0, Math.sin(time * 2.4 + i * 1.7) - 0.6) * 26;
          const scale = Math.min(168 / beast.w, 176 / beast.h) * (far ? 0.9 : 1);
          if (!far) shadow(pen, x, ridge(x) + 22, 120, 0.35);
          at(pen, x, ridge(x) + (far ? 2 : 26) - hop, () => {
            pen.scale(look, 1);
            put(pen, beast, time + i * 0.37, scale, 0.5, 1);
          });
        }
      }
      snow(pen, view, time);
    },
  },
  ride: {
    back(pen, view) {
      town(pen, view, GREYS, 190);
      // The camera, on its pole.
      box(pen, K.black, 292, -30, 10, 330);
      box(pen, K.black, 262, -72, 70, 46);
      box(pen, K.pale, 254, -62, 10, 26);
      box(pen, K.white, 270, 60, 54, 54);
      pen.fillStyle = K.black;
      pen.font = '40px Poster, Impact, sans-serif';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillText('30', 297, 89);
    },
    live(pen, view, time, { cast }) {
      const { l, r, t, b } = view;
      snow(pen, view, time);
      const pass = (time - 1.1) / 0.5;
      if (pass > 0 && pass < 1) at(pen, l - 900 + pass * (r - l + 1600), -40, () => drawTeam(pen, cast, 210, time, 4));
      if (time < 1.4) return;
      const developed = between(time, 1.6, 2.6);
      if (developed > 0) {
        box(pen, `rgba(8,8,10,${developed * 0.82})`, l, t, r - l, b - t);
        at(pen, 0, 0, () => {
          pen.scale(0.8 + developed * 0.2, 0.8 + developed * 0.2);
          pen.globalAlpha = developed;
          box(pen, '#efece4', -330, -232, 660, 464);
          pen.save();
          pen.beginPath();
          pen.rect(-314, -216, 628, 380);
          pen.clip();
          const flash = pen.createRadialGradient(-20, -40, 60, 0, 0, 420);
          flash.addColorStop(0, '#a5a5ae');
          flash.addColorStop(1, '#1b1b21');
          pen.fillStyle = flash;
          pen.fillRect(-314, -216, 628, 380);
          // The town, at four thousand miles an hour.
          for (let y = 60; y < 170; y += 7) box(pen, `rgba(239,236,228,${0.06 + ((y * 37) % 23) / 130})`, -314, y, 628, 3);
          at(pen, -72, 120, () => drawTeam(pen, cast, 300, time * 0.4, 1));
          pen.restore();
          pen.strokeStyle = 'rgba(239,236,228,.8)';
          pen.lineWidth = 2;
          pen.beginPath();
          for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
            pen.moveTo(x * 294, -26 + y * 130);
            pen.lineTo(x * 294, -26 + y * 170);
            pen.lineTo(x * 250, -26 + y * 170);
          }
          pen.stroke();
          pen.fillStyle = K.black;
          pen.textBaseline = 'alphabetic';
          pen.textAlign = 'left';
          pen.font = '36px Poster, Impact, sans-serif';
          pen.fillText('4011 MPH', -312, 210);
          pen.textAlign = 'center';
          pen.fillText('LIMIT 30', 0, 210);
          pen.textAlign = 'right';
          pen.fillText('03:35:07', 312, 210);
        }, -0.025);
      }
      const flash = 1 - between(time, 1.4, 2.1);
      if (flash > 0) box(pen, `rgba(255,255,255,${flash * 0.85})`, l, t, r - l, b - t);
    },
  },
  parade: {
    back(pen, view) {
      const { l, r, t, b } = view;
      box(pen, '#8d8d95', l, t, r - l, b - t);
      pen.fillStyle = '#2b2b32';
      pen.font = '24px Poster, Impact, sans-serif';
      pen.textAlign = 'left';
      pen.textBaseline = 'middle';
      for (let foot = 0; foot < 14; foot++) {
        const y = PARADE_FLOOR - 26 - foot * 48;
        box(pen, foot % 2 ? 'rgba(43,43,50,.4)' : '#2b2b32', l, y, r - l, foot % 2 ? 2 : 4);
        if (foot % 2 === 0 && foot) for (const x of [-372, 356]) pen.fillText(String(foot / 2 + 1), x, y - 15);
      }
      const ground = pen.createLinearGradient(0, PARADE_FLOOR - 24, 0, b);
      ground.addColorStop(0, '#3a3a42');
      ground.addColorStop(1, '#0e0e12');
      pen.fillStyle = ground;
      pen.fillRect(l, PARADE_FLOOR - 24, r - l, b);
      const dark = pen.createLinearGradient(0, t, 0, PARADE_FLOOR);
      dark.addColorStop(0, 'rgba(8,8,10,.85)');
      dark.addColorStop(0.7, 'rgba(8,8,10,.1)');
      pen.fillStyle = dark;
      pen.fillRect(l, t, r - l, b - t);
      for (const x of STANDS) cone(pen, x, t - 30, PARADE_FLOOR, 170, 0.35, 22);
    },
    live(pen, view, time, set) {
      set.parade.forEach((who, i) => {
        const x = STANDS[i]!;
        // Forward a step, for whoever’s being asked about.
        const step = set.picked === i ? 1 : 0;
        shadow(pen, x, PARADE_FLOOR + step * 16, 130, 0.55);
        at(pen, x, PARADE_FLOOR + step * 16, () => {
          // Five of them have to fit side by side, however wide they’ve been drawn.
          pen.scale(0.8 + step * 0.08, 0.8 + step * 0.08);
          suspect(pen, who, time, set, i);
        });
      });
      // Seen from behind the glass.
      pen.fillStyle = 'rgba(239,236,228,.05)';
      pen.beginPath();
      pen.moveTo(view.l + 200, view.t);
      pen.lineTo(view.l + 420, view.t);
      pen.lineTo(view.l + 60, view.b);
      pen.lineTo(view.l - 160, view.b);
      pen.fill();
    },
  },
  interview: {
    back(pen, view) {
      const { l, r, t, b } = view;
      const back = pen.createLinearGradient(0, t, 0, b);
      back.addColorStop(0, '#0c0c10');
      back.addColorStop(1, '#2c2c34');
      pen.fillStyle = back;
      pen.fillRect(l, t, r - l, b - t);
      // Blinds, thrown across the wall by the street lamp.
      pen.fillStyle = 'rgba(207,204,198,.13)';
      for (let y = -240; y < 130; y += 30) {
        pen.beginPath();
        pen.moveTo(60, y);
        pen.lineTo(360, y - 34);
        pen.lineTo(360, y - 18);
        pen.lineTo(60, y + 16);
        pen.fill();
      }
    },
    live(pen, view, time, { cast, old, speaking }) {
      const swing = Math.sin(time * 1.1) * 0.05;
      const nod = speaking === 'him' ? Math.sin(time * 9) * 3 : 0;
      glow(pen, 60, -60, 330, 0.32);
      at(pen, 60, view.t - 10, () => {
        const long = Math.max(40, -262 - view.t);
        cone(pen, 0, long, long + 420, 560, 0.24, 44);
        pen.strokeStyle = K.black;
        pen.lineWidth = 4;
        pen.beginPath();
        pen.moveTo(0, 0);
        pen.lineTo(0, long);
        pen.stroke();
        pen.fillStyle = K.black;
        pen.beginPath();
        pen.moveTo(-16, long - 34);
        pen.lineTo(16, long - 34);
        pen.lineTo(64, long + 6);
        pen.lineTo(-64, long + 6);
        pen.fill();
        box(pen, K.white, -50, long + 4, 100, 6);
      }, swing);
      at(pen, 66, 150 + nod, () => drawMan(pen, cast, 455, { time, sitting: true, wave: speaking === 'him' ? 0.35 : 0 }));
      desk(pen, view, 128, '#6d6d76', '#131318');
      box(pen, K.light, view.l, 126, view.r - view.l, 4);
      glow(pen, 60, 150, 260, 0.35);
      // Tea, and the evidence.
      pen.fillStyle = K.white;
      pen.beginPath();
      pen.ellipse(212, 190, 38, 11, 0, 0, 7);
      pen.fill();
      box(pen, K.white, 190, 152, 44, 34);
      pen.strokeStyle = K.white;
      pen.lineWidth = 6;
      pen.beginPath();
      pen.arc(236, 168, 11, -1.4, 1.4);
      pen.stroke();
      if (old) {
        const up = Math.min(1, time / 0.8);
        at(pen, -36, 214 + (1 - up) * 160, () => {
          box(pen, 'rgba(0,0,0,.4)', -122, -262, 252, 296);
          // Fifty-odd years in a drawer.
          box(pen, '#e9d9ae', -128, -270, 252, 296);
          pen.strokeStyle = 'rgba(134,100,50,.35)';
          pen.lineWidth = 2;
          pen.beginPath();
          pen.moveTo(-128, -122);
          pen.lineTo(124, -122);
          pen.moveTo(-2, -270);
          pen.lineTo(-2, 26);
          pen.stroke();
          at(pen, -2, 10, () => put(pen, old, time, Math.min(230 / old.w, 262 / old.h), 0.5, 1));
        }, -0.06);
      }
      // Sergeant Holt, from behind.
      at(pen, -262, 330 + (speaking === 'holt' ? Math.sin(time * 9) * 2 : 0), () => {
        pen.fillStyle = K.black;
        pen.beginPath();
        pen.moveTo(-190, 40);
        pen.quadraticCurveTo(-180, -150, -60, -176);
        pen.lineTo(46, -176);
        pen.quadraticCurveTo(150, -146, 160, 40);
        pen.lineTo(160, 900);
        pen.lineTo(-190, 900);
        pen.fill();
        pen.beginPath();
        pen.ellipse(-6, -236, 68, 82, 0, 0, 7);
        pen.ellipse(-20, -330, 36, 32, 0, 0, 7);
        pen.fill();
        pen.strokeStyle = 'rgba(239,236,228,.75)';
        pen.lineWidth = 3;
        pen.beginPath();
        pen.moveTo(48, -176);
        pen.quadraticCurveTo(148, -146, 159, 20);
        pen.moveTo(30, -306);
        pen.quadraticCurveTo(76, -240, 38, -178);
        pen.moveTo(2, -356);
        pen.quadraticCurveTo(20, -336, 14, -314);
        pen.stroke();
      });
    },
  },
  flight: {
    colour: true,
    back: (pen, view) => town(pen, view, GREYS),
    over: (pen, view) => {
      town(pen, view, COLOURS);
      pen.fillStyle = '#fff3c2';
      pen.beginPath();
      pen.arc(230, -170, 58, 0, 7);
      pen.fill();
      glow(pen, 230, -170, 200, 0.4, '255,243,194');
    },
    live(pen, view, time, { cast }) {
      const wide = view.r - view.l + 1500;
      const turn = Math.floor(time / 11);
      const part = (time % 11) / 9;
      if (part < 1.1) {
        const x = view.l - 700 + part * wide;
        // The second time round he’s further off.
        const size = turn ? 110 : 190;
        const y = (turn ? -90 : 40) - Math.sin(part * Math.PI) * 105;
        for (let i = 0; i < 34; i++) {
          const back = i * 15 + ((time * 60) % 15);
          pen.fillStyle = ['#ffe98a', '#ff9db0', '#9ff0dd', '#fff'][i % 4]!;
          pen.globalAlpha = 1 - i / 34;
          pen.beginPath();
          pen.arc(x - size * 0.4 - back, y + Math.sin(i * 1.7 + time * 2) * 14 + i * 1.2, 5.500 - i * 0.12, 0, 7);
          pen.fill();
        }
        pen.globalAlpha = 1;
        at(pen, x, y, () => drawTeam(pen, cast, size, time), Math.cos(part * Math.PI) * -0.16);
      }
      snow(pen, view, time, 90, '#ffffff');
    },
  },
  morning: {
    colour: true,
    back(pen, view) {
      const { l, r, t, b } = view;
      box(pen, '#f6c667', l, t, r - l, b - t);
      pen.fillStyle = '#f2b750';
      for (let x = -720; x < 720; x += 72) pen.fillRect(x, t, 30, b - t);
      pen.save();
      pen.beginPath();
      pen.rect(-250, -286, 500, 330);
      pen.clip();
      pen.translate(0, -40);
      pen.scale(0.56, 0.56);
      town(pen, { l: -460, r: 460, t: -460, b: 260 }, { ...COLOURS, sky: ['#7cc7ee', '#ffe3b0'] }, 90);
      pen.restore();
      pen.strokeStyle = '#ffffff';
      pen.lineWidth = 16;
      pen.strokeRect(-250, -286, 500, 330);
      pen.lineWidth = 8;
      pen.beginPath();
      pen.moveTo(0, -286);
      pen.lineTo(0, 44);
      pen.moveTo(-250, -120);
      pen.lineTo(250, -120);
      pen.stroke();
      desk(pen, view, 132, '#b8683c', '#6f3524');
      box(pen, '#d88a55', l, 130, r - l, 7);
      // Your tea, and your crayons.
      box(pen, '#e8483f', -300, 112, 56, 56);
      pen.strokeStyle = '#e8483f';
      pen.lineWidth = 9;
      pen.beginPath();
      pen.arc(-302, 138, 14, 1.4, 4.9);
      pen.stroke();
      ['#2f72c8', '#f8c928', '#3b9a50', '#d9352b'].forEach((colour, i) => at(pen, 262 + i * 24, 196 + (i % 2) * 22, () => {
        box(pen, colour, -9, -34, 18, 56);
        pen.beginPath();
        pen.moveTo(-9, -34);
        pen.lineTo(0, -52);
        pen.lineTo(9, -34);
        pen.fill();
      }, i * 0.5 - 0.7));
    },
    live(pen, _view, time, { cast }) {
      const { wish } = cast;
      const open = between(time, 1.6, 2.4);
      const out = between(time, 2, 3.4);
      // He’s stayed to see it opened. He never does that.
      const peek = between(time, 3.8, 4.8);
      if (peek > 0) {
        pen.save();
        pen.beginPath();
        pen.rect(-242, -278, 484, 314);
        pen.clip();
        at(pen, 148, 36 + (1 - peek) * 260, () => drawMan(pen, cast, 340, { time, sitting: true, wave: 1 }));
        pen.restore();
        pen.strokeStyle = '#ffffff';
        pen.lineWidth = 8;
        pen.beginPath();
        pen.moveTo(0, -120);
        pen.lineTo(242, -120);
        pen.stroke();
      }
      const shake = open === 0 ? Math.sin(time * 26) * 0.03 * (Math.sin(time * 4) > 0 ? 1 : 0) : 0;
      if (wish && out > 0) {
        glow(pen, 0, 40, 260 * out, 0.65, '255,244,200');
        at(pen, 0, 170 - out * 34, () => {
          pen.rotate(Math.sin(time * 1.7) * 0.03);
          put(pen, wish, time, Math.min(300 / wish.w, 290 / wish.h) * (0.25 + out * 0.75), 0.5, 1);
        });
      }
      at(pen, 0, 226, () => {
        box(pen, '#f7f1e3', -92, -104, 184, 104);
        // It’s only wrapped in the last page.
        pen.strokeStyle = 'rgba(47,114,200,.4)';
        pen.lineWidth = 2;
        pen.beginPath();
        for (let y = -88; y < -6; y += 16) {
          pen.moveTo(-92, y);
          pen.lineTo(92, y);
        }
        pen.stroke();
        box(pen, '#d9352b', -13, -104, 26, 104);
        const lid = (side: number): void => at(pen, side * 96, -104, () => {
          box(pen, '#e9dfc9', side > 0 ? -96 : 0, -7, 96, 14);
          box(pen, '#d9352b', side > 0 ? -96 : 83, -7, 13, 14);
        }, side * open * 2.1);
        lid(-1);
        lid(1);
        if (open < 1) {
          pen.globalAlpha = 1 - open;
          pen.strokeStyle = '#d9352b';
          pen.lineWidth = 11;
          pen.beginPath();
          pen.ellipse(-24, -126, 24, 14, 0.5, 0, 7);
          pen.moveTo(48, -126);
          pen.ellipse(24, -126, 24, 14, -0.5, 0, 7);
          pen.stroke();
          pen.globalAlpha = 1;
        }
      }, shake);
      if (open > 0) {
        for (let i = 0; i < 44; i++) {
          const t = time - 1.9 - (i % 5) * 0.03;
          if (t < 0 || t > 4) continue;
          pen.fillStyle = ['#d9352b', '#f8c928', '#3b9a50', '#2f72c8', '#f29ba4'][i % 5]!;
          at(pen, Math.sin(i * 2.4) * (90 + (i % 7) * 34) * Math.min(1.4, t), 110 - (330 + (i % 6) * 40) * t + 270 * t * t, () => pen.fillRect(-6, -3, 12, 6), t * 5 + i);
        }
      }
    },
  },
};
export const scene = (name: SceneName): Scene => SCENES[name];
/** How far into each scene to stop, for anybody who’d rather it kept still. */
export const STILL: Readonly<Record<SceneName, number>> = { title: 1, face: 4, hand: 1.9, coat: 2, boot: 3, beast: 1, ride: 3.2, parade: 1, interview: 1, flight: 5, morning: 6 };

/** Where the colour’s got to in the flight, or null once it’s everywhere. */
export function colourTo(view: View, time: number): number | null {
  const part = time / 9;
  return part > 1.05 ? null : view.l - 700 + part * (view.r - view.l + 1500) - 60;
}
