import type { Pet } from './pets';
import { at, clamp, fill, line, oval, rim, shape, type Pen } from './shape';

/** Which way something is looking, from -1 to 1 each way. */
export interface Gaze {
  readonly x: number;
  readonly y: number;
}

/** What the drawing needs besides the pet itself. */
export interface Moment {
  readonly time: number;
  readonly gaze: Gaze;
  /** How strongly the fire lights fur from behind. */
  readonly warmth: number;
}

interface Coat {
  readonly fur: string;
  readonly dark: string;
  readonly pale: string;
  readonly eye: string;
  readonly nose: string;
  readonly striped: boolean;
}

const TABBY: Coat = { fur: '#e2893a', dark: '#b85d1f', pale: '#ffe3bd', eye: '#9fc25a', nose: '#d96a5f', striped: true };
const TUXEDO: Coat = { fur: '#4a475e', dark: '#33304a', pale: '#f1e8e4', eye: '#f2c14b', nose: '#d98a8a', striped: false };
const GREY: Coat = { fur: '#a9a6b4', dark: '#7d7990', pale: '#f6eeea', eye: '#6fb6c9', nose: '#e08b8b', striped: true };

interface Face {
  /** 0 is shut, 1 is wide open. */
  readonly eyes: number;
  /** Shut in a smile instead of in sleep. */
  readonly happy: boolean;
  readonly yawn: number;
  /** How far the left and the right ear are turned. */
  readonly ears: readonly [number, number];
  readonly gaze: Gaze;
  readonly chew: number;
}

const HEAD = shape('M-46 6C-52 -18 -40 -38 0 -38C40 -38 52 -18 46 6C41 29 22 36 0 36C-22 36 -41 29 -46 6Z');

/** A cat's head seen from the front, about 100 wide, with its middle at 0, 0. */
function drawCatHead(pen: Pen, coat: Coat, face: Face, warmth: number): void {
  for (const [side, turn] of [[-1, face.ears[0]], [1, face.ears[1]]] as const) {
    at(pen, side * 29, -26, () => {
      fill(pen, coat.fur, 'M-17 8C-17 -8 -13 -24 -10 -33Q-7 -38 -2 -33C8 -24 15 -10 18 4Z');
      fill(pen, '#d98873', 'M-9 4C-10 -8 -8 -18 -6 -24C1 -18 7 -8 9 2Z');
    }, side * (0.12 + turn * 0.4), side, 1);
  }
  pen.fillStyle = coat.fur;
  pen.fill(HEAD);
  pen.save();
  pen.clip(HEAD);
  if (coat.striped) {
    line(pen, coat.dark, 6, 'M0 -42V-22M-13 -42L-10 -25M13 -42L10 -25');
    line(pen, coat.dark, 5, 'M-52 0L-36 3M-52 13L-35 13M52 0L36 3M52 13L35 13');
  } else {
    fill(pen, coat.pale, 'M0 -10C6 0 10 6 22 14L30 40H-30L-22 14C-10 6 -6 0 0 -10Z');
  }
  pen.restore();
  rim(pen, HEAD, -40, 12, warmth);

  oval(pen, coat.pale, -10, 17, 14, 11);
  oval(pen, coat.pale, 10, 17, 14, 11);
  oval(pen, coat.pale, 0, 25, 11, 8);

  const open = clamp(face.eyes) * (1 - face.yawn);
  for (const side of [-1, 1]) {
    const x = side * 20;
    if (open > 0.12) {
      pen.save();
      pen.beginPath();
      pen.ellipse(x, -3, 10.5, 11 * open, side * 0.12, 0, Math.PI * 2);
      pen.fillStyle = coat.eye;
      pen.fill();
      pen.clip();
      // Wide pupils: it is dark in here.
      oval(pen, '#1d1420', x + face.gaze.x * 3.6, -3 + face.gaze.y * 3, 6.6, 9);
      oval(pen, '#fff', x + face.gaze.x * 3.6 - 2.6, -7 + face.gaze.y * 3, 2.6);
      pen.restore();
      pen.strokeStyle = coat.dark;
      pen.lineWidth = 2.4;
      pen.beginPath();
      pen.ellipse(x, -3, 10.5, 11 * open, side * 0.12, Math.PI * 1.03, Math.PI * 1.97);
      pen.stroke();
    } else {
      const arc = face.happy || face.yawn > 0.3 ? `M${x - 9} 0Q${x} -10 ${x + 9} 0` : `M${x - 9} -4Q${x} 4 ${x + 9} -4`;
      line(pen, '#3a2230', 2.8, arc);
    }
  }

  if (face.yawn > 0.08) {
    oval(pen, '#7a2836', 0, 19 + face.yawn * 6, 5 + face.yawn * 6, 3 + face.yawn * 13);
    oval(pen, '#ee8d8a', 0, 25 + face.yawn * 9, 4 + face.yawn * 3, 2 + face.yawn * 6);
    if (face.yawn > 0.5) fill(pen, '#fff', 'M-6 13l2 7l3 -6zM6 13l-2 7l-3 -6z');
  } else {
    const jaw = Math.abs(Math.sin(face.chew * 26)) * 3 * Math.sign(face.chew);
    line(pen, '#6b3a34', 2.2, `M0 12V${15 + jaw}Q-5 ${22 + jaw} -10 ${17 + jaw}M0 ${15 + jaw}Q5 ${22 + jaw} 10 ${17 + jaw}`);
  }
  fill(pen, coat.nose, 'M-5.5 6Q0 4 5.5 6Q4 11 0 12.5Q-4 11 -5.5 6Z');
  line(pen, 'rgb(255 246 228 / 0.75)', 1.3, 'M-22 14L-54 8M-22 18L-55 19M-21 22L-51 29M22 14L54 8M22 18L55 19M21 22L51 29');
}

/** Eyes shut for a moment now and then, and half shut by the fire. */
function lids(pet: Pet, time: number, offset: number): number {
  const blink = (time + offset) % 4.3 < 0.14 ? 0 : 1;
  // Halfway through a slow blink, which is a cat's way of saying it likes you.
  const slow = 1 - pet.joy * 0.95;
  return pet.wake * blink * slow * 0.95;
}

function faceOf(pet: Pet, moment: Moment, offset: number): Face {
  const twitch = Math.sin(pet.through('twitch') * Math.PI * 6) * pet.swell('twitch');
  const chewing = pet.through('chew');
  return {
    eyes: lids(pet, moment.time, offset),
    happy: pet.joy > 0.1,
    yawn: pet.swell('yawn') ** 1.5,
    ears: [twitch, pet.swell('yawn') * 0.6],
    gaze: moment.gaze,
    chew: chewing < 0.8 ? chewing : 0,
  };
}

const LOAF = shape('M-64 0C-88 -38 -68 -104 -4 -106C66 -108 90 -40 64 0Q0 9 -64 0Z');

/** Nutmeg, a loaf of tabby. 0, 0 is the middle of the paws, on the floor. */
export function drawNutmeg(pen: Pen, pet: Pet, moment: Moment): void {
  const breath = Math.sin(moment.time * (1.5 + pet.joy * 2)) * 0.014;
  const flick = Math.sin(moment.time * 1.3) * 5 + pet.wake * Math.sin(moment.time * 4.2) * 7;
  const bat = pet.swell('bat');
  at(pen, 0, 0, () => {
    pen.fillStyle = TABBY.fur;
    pen.fill(LOAF);
    pen.save();
    pen.clip(LOAF);
    line(pen, TABBY.dark, 9, 'M-84 -62Q-62 -66 -52 -54M-88 -38Q-64 -42 -54 -30M84 -62Q62 -66 52 -54M88 -38Q64 -42 54 -30M-86 -15Q-66 -18 -58 -8');
    oval(pen, TABBY.pale, 0, -26, 33, 34);
    pen.restore();
    rim(pen, LOAF, -108, -20, moment.warmth);
  }, 0, 1 - breath * 0.6, 1 + breath);
  oval(pen, TABBY.pale, -19, -6, 18, 9);
  if (bat < 0.05) oval(pen, TABBY.pale, 19, -6, 18, 9);
  // The tail comes round the front. Its tip never quite keeps still.
  const tail = `M66 -16C96 -4 74 8 44 6Q30 5 ${22 + flick * 0.3} ${2 - Math.abs(flick)}`;
  line(pen, TABBY.dark, 19, tail);
  line(pen, TABBY.fur, 15, tail);

  const nod = (1 - pet.wake) * 13 + pet.through('chew') * 3 - pet.swell('yawn') * 10;
  const lean = pet.joy * 0.13 * Math.sin(moment.time * 1.8) + (1 - pet.wake) * 0.07;
  at(pen, moment.gaze.x * 5 * pet.wake, -98 + nod, () => drawCatHead(pen, TABBY, faceOf(pet, moment, 0), moment.warmth), lean);
  if (bat >= 0.05) {
    const reach = `M-26 -22Q${-44 - bat * 20} ${-16 - bat * 26} ${-50 - bat * 40} ${-8 - bat * 6}`;
    line(pen, TABBY.dark, 21, reach);
    line(pen, TABBY.fur, 18, reach);
    oval(pen, TABBY.pale, -52 - bat * 40, -8 - bat * 6, 12, 10);
  }
}

const LOUNGE = shape('M-62 2C-78 -40 -40 -58 6 -56C52 -56 90 -40 86 -8Q84 2 70 2Z');

/** Soot, draped along the mantel with a tail for a pendulum. 0, 0 is on the shelf. */
export function drawSoot(pen: Pen, pet: Pet, moment: Moment): void {
  const breath = Math.sin(moment.time * 1.25 + 2) * 0.02;
  // One swing a second each way, like the clock beside it.
  const swing = Math.sin(moment.time * Math.PI) * (13 + pet.wake * 8 + pet.joy * 14);
  const tail = `M70 -14C98 -8 92 26 ${84 + swing * 0.5} 52Q${80 + swing} 82 ${90 + swing * 1.5} 94`;
  line(pen, TUXEDO.dark, 17, tail);
  line(pen, TUXEDO.fur, 13, tail);
  at(pen, 0, 0, () => {
    pen.fillStyle = TUXEDO.fur;
    pen.fill(LOUNGE);
    rim(pen, LOUNGE, -58, 0, moment.warmth * 0.8);
    line(pen, TUXEDO.dark, 3, 'M34 -2C22 -22 40 -38 58 -34');
  }, 0, 1, 1 + breath);
  oval(pen, TUXEDO.pale, 34, -4, 17, 7);
  const dangle = Math.sin(moment.time * 0.9) * 2;
  line(pen, TUXEDO.fur, 17, `M-22 -8Q-20 8 ${-21 + dangle} 22`);
  line(pen, TUXEDO.pale, 16, `M${-21 + dangle} 24V29`);
  const nod = (1 - pet.wake) * 12 - pet.swell('yawn') * 8;
  at(pen, -52, -44 + nod, () => drawCatHead(pen, TUXEDO, faceOf(pet, moment, 1.7), moment.warmth), (1 - pet.wake) * -0.12 + pet.joy * 0.1, 0.8);
}

/** Button, who lives in a stocking. `up` is how far out, from 0 to 1. 0, 0 is the cuff. */
export function drawKitten(pen: Pen, up: number, moment: Moment): void {
  at(pen, 0, 26 - up * 46, () => {
    drawCatHead(
      pen,
      GREY,
      { eyes: moment.time % 2.7 < 0.13 ? 0 : 1.1, happy: false, yawn: 0, ears: [Math.sin(moment.time * 9) * 0.2, 0], gaze: moment.gaze, chew: 0 },
      moment.warmth * 0.5,
    );
    oval(pen, GREY.pale, -24, 39, 11, 9);
    oval(pen, GREY.pale, 24, 39, 11, 9);
  }, Math.sin(moment.time * 2) * 0.05, 0.56);
}
