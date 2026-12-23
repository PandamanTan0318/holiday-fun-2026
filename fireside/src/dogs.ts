import type { Moment } from './cats';
import type { Pet } from './pets';
import { at, fill, line, oval, rim, shape, type Pen } from './shape';

const CREAM = '#f6e6cf';
const RUST = '#a9592b';
const EAR = '#6f3719';
const NOSE = '#2a191d';

const BACK = shape('M-92 0C-104 -58 -58 -108 14 -112C92 -118 150 -82 152 -34Q152 0 128 0Z');
const SKULL = shape('M-50 -2C-54 -36 -32 -52 0 -52C32 -52 54 -36 50 -2C46 26 30 38 0 38C-30 38 -46 26 -50 -2Z');

/** Pudding, a Saint Bernard. 0, 0 is on the floor under the middle of the dog. */
export function drawPudding(pen: Pen, pet: Pet, moment: Moment): void {
  const { time } = moment;
  const dream = pet.swell('dream');
  const breath = Math.sin(time * 1.1) * 0.022 + pet.swell('sigh') * 0.05;
  const thump = pet.joy > 0.05 || pet.act === 'wag' ? Math.abs(Math.sin(time * 9)) : 0;

  at(pen, 138, -22, () => {
    fill(pen, CREAM, 'M-8 -13C24 -28 62 -26 84 -6C66 -8 66 4 54 6C34 14 6 16 -8 13Z');
    fill(pen, RUST, 'M-8 -13C10 -22 28 -24 42 -21C32 -8 34 4 40 10C22 15 6 16 -8 13Z');
  }, 0.12 - thump * 0.75);

  at(pen, 0, 0, () => {
    pen.fillStyle = CREAM;
    pen.fill(BACK);
    pen.save();
    pen.clip(BACK);
    fill(pen, RUST, 'M-22 -124C-30 -86 6 -52 48 -60C76 -64 82 -30 118 -32C142 -34 160 -50 166 -70L120 -140Z');
    pen.restore();
    rim(pen, BACK, -114, -12, moment.warmth);
  }, 0, 1, 1 + breath);

  // The haunch, and the paws, which run in a dream.
  fill(pen, RUST, 'M58 -4C46 -44 76 -66 108 -58C142 -50 148 -12 130 0Z');
  line(pen, EAR, 2.6, 'M59 -8C50 -42 76 -64 106 -58');
  const run = Math.sin(time * 17) * dream;
  oval(pen, CREAM, 62 + run * 9, -9, 36, 12);
  line(pen, '#c9ab8b', 2.4, `M${36 + run * 9} -10v7M${45 + run * 9} -12v8`);
  for (const [x, beat] of [[-66, 1], [-132, -1]] as const) {
    const y = -11 - Math.max(0, run * beat) * 9;
    oval(pen, '#e6d0b3', x, y + 2, 36, 13);
    oval(pen, CREAM, x, y, 35, 12);
    line(pen, '#c9ab8b', 2.4, `M${x - 26} ${y - 2}v8M${x - 17} ${y - 4}v9`);
  }

  const lift = pet.wake * 34 + pet.swell('yawn') * 8 + pet.swell('sigh') * 4;
  const tilt = pet.wake * (moment.gaze.x * 0.07 + pet.joy * Math.sin(time * 7) * 0.06) - (1 - pet.wake) * 0.05;
  if (lift > 8) {
    // The collar and its little barrel, once the chin is off the paws.
    oval(pen, CREAM, -84, -40, 42, 30);
    line(pen, '#c0303a', 11, 'M-122 -44Q-88 -16 -50 -44');
    at(pen, -87, -20, () => {
      pen.fillStyle = '#8a5230';
      pen.beginPath();
      pen.roundRect(-17, -9, 34, 20, 6);
      pen.fill();
      line(pen, '#e9bf6a', 3, 'M-9 -8V10M9 -8V10');
    }, 0, Math.min(1, lift / 30));
  }
  at(pen, -96 + moment.gaze.x * 5 * pet.wake, -52 - lift, () => drawBigHead(pen, pet, moment), tilt);
}

function drawBigHead(pen: Pen, pet: Pet, moment: Moment): void {
  const { time, gaze } = moment;
  const yawn = pet.swell('yawn') ** 1.4;
  const flap = Math.sin(pet.through('twitch') * Math.PI * 5) * pet.swell('twitch') * 0.5;
  for (const side of [-1, 1]) {
    at(pen, side * 42, -36, () => {
      fill(pen, EAR, 'M-6 -8C14 -14 28 4 27 32C26 52 8 56 2 40C-2 26 -10 12 -6 -8Z');
    }, side * (0.05 + (side < 0 ? flap : 0)), side, 1);
  }
  pen.fillStyle = RUST;
  pen.fill(SKULL);
  pen.save();
  pen.clip(SKULL);
  // The white blaze, wide at the muzzle.
  fill(pen, CREAM, 'M-5 -56C-8 -34 -10 -20 -22 -6C-40 4 -46 20 -44 44H44C46 20 40 4 22 -6C10 -20 8 -34 5 -56Z');
  pen.restore();
  rim(pen, SKULL, -54, 0, moment.warmth);

  const chewing = pet.through('chew');
  const jaw = chewing > 0 && chewing < 0.85 ? Math.abs(Math.sin(time * 13)) * 4 : 0;
  if (yawn > 0.08) {
    oval(pen, '#7a2836', 0, 30 + yawn * 10, 15 + yawn * 5, 5 + yawn * 18);
    oval(pen, '#ee8d8a', 0, 38 + yawn * 14, 10, 3 + yawn * 9);
  } else if (pet.joy > 0.12 && !jaw) {
    const pant = Math.sin(time * 11) * 2;
    fill(pen, '#e8807f', `M-9 30H9V${42 + pant}Q0 ${54 + pant} -9 ${42 + pant}Z`);
    line(pen, '#c35d62', 1.8, `M0 34V${43 + pant}`);
  }
  // Jowls.
  fill(pen, '#fff4e2', `M0 6C-14 -2 -34 6 -35 24C-36 40 -14 ${42 + jaw} 0 ${29 + jaw}C14 ${42 + jaw} 36 40 35 24C34 6 14 -2 0 6Z`);
  line(pen, '#7c5846', 2.4, `M0 14V${28 + jaw}Q-10 ${37 + jaw} -24 33M0 ${28 + jaw}Q10 ${37 + jaw} 24 33`);
  for (const [x, y] of [[-20, 20], [-14, 25], [20, 20], [14, 25]] as const) oval(pen, '#b48f78', x, y, 1.6);
  fill(pen, NOSE, 'M-13 2Q0 -7 13 2Q13 12 0 16Q-13 12 -13 2Z');
  oval(pen, 'rgb(255 255 255 / 0.55)', -4, 1, 4, 2, -0.2);

  const blink = (time + 2.2) % 5.1 < 0.15 ? 0 : 1;
  const open = pet.wake * blink * (1 - yawn) * (pet.joy > 0.55 ? 0 : 1);
  for (const side of [-1, 1]) {
    const x = side * 24;
    if (open > 0.15) {
      oval(pen, NOSE, x + gaze.x * 1.6, -12 + gaze.y * 1.4, 6.6, 7.4 * open);
      oval(pen, '#fff', x + gaze.x * 3 - 2, -15 + gaze.y * 2, 2.3, 2.3 * open);
    } else {
      line(pen, NOSE, 3, pet.joy > 0.1 ? `M${x - 8} -9Q${x} -18 ${x + 8} -9` : `M${x - 8} -13Q${x} -6 ${x + 8} -13`);
    }
    // Eyebrows do most of the talking.
    line(pen, '#d08a4e', 5, `M${x - 6} ${-28 - pet.wake * 3 + side * gaze.x * 2}Q${x} ${-33 - pet.wake * 4} ${x + 6} ${-28 - pet.wake * 3 - side * gaze.x * 2}`);
  }
}

const SAUSAGE = shape('M-84 -2C-108 -8 -106 -56 -76 -58C-30 -64 40 -62 82 -56C112 -50 112 -4 84 -2Z');
const TAN = '#c57f45';
const BROWN = '#8d4624';

/** Fig, a dachshund in a jumper. 0, 0 is on the floor under the middle of the dog. */
export function drawFig(pen: Pen, pet: Pet, moment: Moment): void {
  const { time } = moment;
  const through = pet.through('roll');
  // Over in a moment, a good long wriggle, and back.
  const over = Math.min(1, Math.min(through, 1 - through) * 9);
  const flip = through > 0 ? Math.cos(over * Math.PI) : 1;
  const wriggle = over * Math.sin(time * 9);
  const breath = Math.sin(time * 1.9 + 1) * 0.02;
  const wag = pet.joy > 0.05 || pet.act === 'wag' ? Math.sin(time * 22) * 0.4 : Math.sin(time * 0.8) * 0.05;
  const dream = Math.sin(time * 19) * pet.swell('dream');

  at(pen, 0, -30, () => {
    at(pen, 96, -8, () => {
      line(pen, BROWN, 9, 'M0 0Q26 -4 44 -24');
      line(pen, BROWN, 6, 'M26 -8Q38 -16 48 -32');
    }, wag);
    at(pen, 0, 30, () => {
      // The body is round, so only what is on it goes round: legs, belly and wool.
      at(pen, 0, -30, () => {
        pen.translate(0, 30);
        drawLegs(pen, -52, dream, over, wriggle);
        drawLegs(pen, 74, -dream, over, -wriggle);
      }, 0, 1, flip || 0.01);
      pen.fillStyle = BROWN;
      pen.fill(SAUSAGE);
      pen.save();
      pen.clip(SAUSAGE);
      line(pen, TAN, 13, `M-94 ${-30 + flip * 30}H94`);
      drawJumper(pen, over * 46);
      pen.restore();
      rim(pen, SAUSAGE, -62, -14, moment.warmth);
    }, 0, 1, 1 + breath);
  }, wriggle * 0.04);

  const lift = pet.wake * 27 * (1 - over) + pet.swell('yawn') * 8;
  const nod = pet.wake * (moment.gaze.y * 0.08 + 0.05) + pet.swell('yawn') * 0.35 + wriggle * 0.09;
  if (lift > 4) line(pen, BROWN, 32, `M-84 -34L-96 ${-30 - lift * 0.8}`);
  at(pen, -100, -28 - lift, () => drawLongHead(pen, pet, moment, over), nod, 1, over > 0.5 ? -1 : 1);
}

function drawLegs(pen: Pen, x: number, run: number, over: number, wriggle: number): void {
  const down = 5 + over * 20;
  for (const [dx, beat] of [[-13, 1], [13, -1]] as const) {
    const foot = x + dx + (run + wriggle * 0.8) * beat * 9;
    line(pen, beat > 0 ? BROWN : '#74371b', 15, `M${x + dx} -10L${foot} ${down - 7}`);
    oval(pen, TAN, foot - 3, down - 6, 11, 7);
  }
}

/** Red wool with a band of white fir trees, and ribbing at both ends. */
function drawJumper(pen: Pen, turned: number): void {
  pen.fillStyle = '#b8323c';
  pen.fillRect(-62, -70, 116, 80);
  pen.fillStyle = CREAM;
  pen.fillRect(-28, -70, 50, 80);
  for (let y = -112 + turned; y < 4; y += 23) fill(pen, '#2f6b57', `M-3 ${y}l12 16h-7v5h-10v-5h-7z`);
  for (let y = -110 + turned; y < 4; y += 11) {
    oval(pen, '#e9bf6a', -36, y, 2.6);
    oval(pen, '#e9bf6a', 30, y + 5, 2.6);
  }
  for (const x of [-62, 44]) {
    pen.fillStyle = '#8f2230';
    pen.fillRect(x, -70, 11, 80);
    line(pen, '#b8323c', 1.6, `M${x} -54h11M${x} -44h11M${x} -34h11M${x} -24h11M${x} -14h11`);
  }
}

/** Seen from the side, as a dachshund should be. */
function drawLongHead(pen: Pen, pet: Pet, moment: Moment, over: number): void {
  const yawn = pet.swell('yawn') ** 1.4;
  const chewing = pet.through('chew');
  const jaw = yawn * 0.5 + (chewing > 0 && chewing < 0.85 ? Math.abs(Math.sin(moment.time * 14)) * 0.16 : 0);
  at(pen, -12, 9, () => {
    if (pet.joy > 0.12 || yawn > 0.2) fill(pen, '#e8807f', 'M-24 1C-34 2 -42 8 -40 13C-30 14 -18 10 -12 4Z');
    fill(pen, TAN, 'M6 -4C-10 -2 -36 1 -46 4Q-50 9 -42 11C-20 15 2 14 10 8Z');
  }, -jaw);
  fill(pen, BROWN, 'M22 2C24 -20 6 -30 -12 -26C-26 -23 -30 -13 -44 -9C-58 -6 -68 -5 -70 1C-71 9 -58 10 -46 11C-24 14 14 24 22 2Z');
  fill(pen, TAN, 'M-70 1C-71 9 -58 10 -46 11C-34 12 -22 13 -12 13C-26 8 -46 2 -58 -3Q-69 -3 -70 1Z');
  oval(pen, NOSE, -67, -3, 6.5, 5.4);
  oval(pen, 'rgb(255 255 255 / 0.6)', -69, -5, 2, 1.4);
  const open = pet.wake * ((moment.time + 0.8) % 3.7 < 0.13 ? 0 : 1) * (1 - yawn) * (pet.joy > 0.5 || over > 0.5 ? 0 : 1);
  oval(pen, TAN, -23, -20, 5, 3, -0.4);
  if (open > 0.15) {
    oval(pen, NOSE, -21, -11, 4.6, 5.2 * open);
    oval(pen, '#fff', -22.6, -13, 1.7);
  } else {
    line(pen, NOSE, 2.6, pet.joy > 0.1 ? 'M-28 -8Q-21 -16 -15 -9' : 'M-28 -11Q-21 -5 -15 -11');
  }
  const flop = Math.sin(pet.through('twitch') * Math.PI * 5) * pet.swell('twitch') * 0.4 + over * 0.5;
  at(pen, 2, -20, () => {
    fill(pen, '#64300f', 'M-7 -2C4 -10 18 -4 21 12C24 34 18 48 6 46C-6 44 -4 16 -7 -2Z');
  }, flop);
}
