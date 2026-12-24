import { date } from './calendar';
import type { Lcd } from './lcd';
import { leap, type Life, month, needs } from './life';
import { ageIn, drawPet, type Face, tall } from './pet';

export type Act = 'eat' | 'yes' | 'no' | 'sweep' | 'dose' | 'party' | 'told' | 'story' | 'there' | 'flew' | 'grow';
export const LONG: Readonly<Record<Act, number>> = { eat: 2.2, yes: 1.4, no: 1, sweep: 1.5, dose: 1.5, party: 1.6, told: 1.5, story: 2.2, there: 1.6, flew: 2.2, grow: 1.6 };
const FLOOR = 70;
const SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] as const;

const SUN = ['  #  ', '# # #', ' ### ', '# # #', '  #  '];
const FLAKE = ['# # #', ' ### ', '#####', ' ### ', '# # #'];
const FLOWER = [' # # ', '#####', ' ### ', '  #  ', '  #  '];
const LEAF = ['  ## ', ' ####', '#### ', ' ##  ', '#    '];
const SEASONS = [FLAKE, FLAKE, FLOWER, FLOWER, FLOWER, SUN, SUN, SUN, LEAF, LEAF, LEAF, FLAKE] as const;
const TUM = ['### #', '### #', ' # ##', ' # # ', ' # # '];
const PEP = ['  ## ', ' ##  ', '#####', '  ## ', ' ##  '];
const FUN = [' # # ', '#####', '#####', ' ### ', '  #  '];

/** The door, for when it comes and when it goes. */
export function door(lcd: Lcd, x: number, open: boolean): void {
  lcd.frame(x, 26, 26, FLOOR - 25);
  if (open) lcd.box(x + 3, 29, 20, FLOOR - 28);
  else {
    lcd.frame(x + 3, 29, 20, FLOOR - 28);
    lcd.frame(x + 7, 33, 12, 12);
    lcd.box(x + 19, 50, 2, 2);
  }
}
export function basket(lcd: Lcd, x: number, y: number): void {
  lcd.box(x - 16, y - 12, 33, 13);
  lcd.box(x - 15, y - 11, 31, 11, 0);
  lcd.shade(x - 15, y - 9, 31, 9);
  lcd.box(x - 17, y - 13, 35, 3);
}

function top(lcd: Lcd, life: Life): void {
  const bars = [[TUM, life.tum], [PEP, life.pep], [FUN, life.fun]] as const;
  bars.forEach(([sign, amount], i) => {
    const x = 2 + i * 21;
    lcd.picture(sign, x, 2);
    lcd.frame(x + 6, 2, 13, 5);
    lcd.box(x + 7, 3, Math.round((11 * amount) / 100), 3);
  });
  const at = date(life.day, leap(life));
  lcd.text(SHORT[at.month]!, 71, 2);
  lcd.text(String(at.day), at.day < 10 ? 88 : 86, 2);
  lcd.box(0, 9, 96, 1);
}
/** A Monday. They’re grey, they’re lumpy, and they look at you. */
function monday(lcd: Lcd, x: number, wobble: number): void {
  lcd.blob(x, FLOOR - 3, 7, 4);
  lcd.blob(x + wobble, FLOOR - 7, 4, 3);
  lcd.shade(x - 5, FLOOR - 2, 11, 2);
  for (const side of [-2, 2]) lcd.box(x + wobble + side, FLOOR - 7, 1, 2);
  lcd.box(x + wobble - 1, FLOOR - 4, 3, 1);
}

export interface Showing {
  readonly act: Act | null;
  /** Seconds into it. */
  readonly at: number;
  readonly clock: number;
  readonly still: boolean;
}

/** An ordinary moment in its life. */
export function drawHome(lcd: Lcd, life: Life, { act, at, clock, still }: Showing): void {
  const age = ageIn(month(life));
  const beat = still ? 0 : Math.floor(clock * 2.5) % 2;
  if (act === 'flew') {
    // Pages coming off a calendar.
    lcd.middle('WHOOSH', 6, 2);
    for (let i = 0; i < 9; i++) {
      const x = ((i * 37 + (still ? 0 : at * 90)) % 116) - 10;
      const y = 24 + ((i * 23) % 44) + (still ? 0 : Math.sin(at * 6 + i) * 3);
      lcd.frame(x, y, 11, 10);
      lcd.box(x, y, 11, 3);
      lcd.text(String(1 + ((i * 7) % 28)), x + 2, y + 4);
    }
    return;
  }
  top(lcd, life);
  lcd.picture(SEASONS[month(life)]!, 3, 14);
  lcd.box(0, FLOOR + 1, 96, 1);
  for (let x = 4; x < 96; x += 12) lcd.box(x, FLOOR + 4 + ((x / 4) % 3), 5, 1);

  const wants = needs(life);
  const roam = still || act || life.asleep || life.ill ? 0 : Math.round(Math.sin(clock * 0.5) * 9);
  const x = 40 + roam;
  let face: Face = 'smile';
  let arms: 'down' | 'up' | 'out' = 'down';
  let up = beat;
  if (life.ill) face = 'ill';
  else if (life.asleep) face = 'asleep';
  else if (life.naughty) {
    face = 'cross';
    arms = beat ? 'up' : 'out';
    up = beat * 3;
  } else if (Math.min(life.tum, life.pep, life.fun) <= 0) face = 'cry';
  else if (wants.length) face = 'sad';
  if (life.asleep || life.ill) up = 0;
  if (act === 'eat') {
    face = Math.floor(at * 5) % 2 ? 'chew' : 'flat';
    arms = 'out';
    up = 0;
  } else if (act === 'yes' || act === 'party' || act === 'there' || act === 'grow') {
    face = 'grin';
    arms = Math.floor(at * 6) % 2 && !still ? 'out' : 'up';
    up = still ? 0 : Math.round(Math.abs(Math.sin(at * 8)) * 4);
  } else if (act === 'no') {
    face = 'flat';
  } else if (act === 'told' || act === 'dose') face = act === 'told' ? 'sad' : 'o';
  else if (act === 'story') {
    face = 'smile';
    up = 0;
  }
  const shake = act === 'no' && !still ? Math.round(Math.sin(at * 26) * 2) : 0;
  const blink = !still && clock % 3.7 < 0.14;
  drawPet(lcd, x + shake, FLOOR, age, life.job, { face, arms, up, foot: roam && !up ? (beat ? 1 : -1) : 0, blink });
  const head = FLOOR - tall(age);

  if (act === 'eat') {
    // The paper, a bite at a time.
    const left = Math.max(0, 4 - Math.floor(at * 2));
    lcd.frame(x + 14, 44, 3 + left * 4, 14);
    for (let j = 47; j < 56; j += 2) lcd.box(x + 16, j, Math.max(0, left * 4 - 2), 1);
  }
  if (act === 'sweep') {
    const sx = Math.round(-10 + (at / LONG.sweep) * 116);
    lcd.line(sx, 38, sx + 6, FLOOR - 6, 1, 2);
    for (let i = 0; i < 7; i++) lcd.line(sx + 5, FLOOR - 7, sx + 3 + i * 2, FLOOR);
  }
  if (act === 'dose') {
    lcd.line(x + 30, 40, x + 14, 42, 1, 2);
    lcd.blob(x + 12, 42, 4, 2);
  }
  if (act === 'story') {
    lcd.frame(x + 16, 46, 10, 13);
    lcd.frame(x + 25, 46, 10, 13);
    for (let j = 49; j < 57; j += 2) {
      lcd.box(x + 18, j, 6, 1);
      lcd.box(x + 27, j, 6, 1);
    }
  }
  if (act === 'there') for (let i = 0; i < 3; i++) lcd.picture(FUN, x - 24 + i * 22, 24 + ((i * 7 + (still ? 0 : Math.floor((1.6 - at) * 9))) % 14));
  if (act === 'told') lcd.text('!', x + 18, 26, 3);
  if (act === 'party' || act === 'grow') for (let i = 0; i < 26; i++) lcd.set((i * 29) % 96, 12 + ((i * 17 + (still ? 0 : at * 40)) % 56));

  const swept = act === 'sweep' ? (at / LONG.sweep) * 116 - 10 : -99;
  for (let i = 0; i < life.mondays; i++) {
    const mx = [84, 10, 70, 24, 56, 40][i]!;
    if (mx > swept) monday(lcd, mx, beat && i % 2 ? 1 : 0);
  }
  if (life.asleep) {
    lcd.invert();
    for (let i = 0; i < 3; i++) lcd.text('Z', x + 14 + i * 7, head + 4 - i * 6 + (still ? 0 : beat), i === 2 ? 2 : 1, 0);
  } else if (wants.length && !act && (still || clock % 1 < 0.65)) {
    // What it wants, in a bubble.
    lcd.blob(84, 22, 10, 9);
    lcd.line(76, 29, 72, 34);
    const [need] = wants;
    if (need === 'tum') lcd.picture(TUM, 82, 20);
    else if (need === 'pep') lcd.text('Z', 81, 18, 2);
    else if (need === 'fun') lcd.picture(FUN, 82, 20);
    else if (need === 'ill') lcd.picture(['  #  ', '  #  ', '#####', '  #  ', '  #  '], 82, 20);
    else if (need === 'mondays') lcd.text('M', 81, 18, 2);
    else lcd.text('!', 82, 17, 2);
  }
}

/** On the step, in a basket, making a noise. Or not quite here yet. */
export function drawStep(lcd: Lcd, clock: number, still: boolean): void {
  door(lcd, 62, false);
  const wail = !still && clock % 2.4 < 0.9;
  drawPet(lcd, 32, FLOOR - 1, 'baby', null, { face: wail ? 'cry' : 'smile', up: wail ? Math.floor(clock * 9) % 2 : 0, blink: !still && clock % 3.1 < 0.15 });
  basket(lcd, 32, FLOOR);
  lcd.box(0, FLOOR + 1, 96, 1);
  for (let i = 0; i < 16; i++) lcd.set((i * 31 + (still ? 0 : Math.sin(clock + i) * 3)) % 96, 4 + ((i * 19 + (still ? 0 : clock * 9)) % 62));
}

/** Off it goes. From 0 to 1 it walks out of the door, and then there’s somebody on the step. */
export function drawLeaving(lcd: Lcd, life: Life, at: number, clock: number, still: boolean): void {
  door(lcd, 68, true);
  lcd.box(0, FLOOR + 1, 96, 1);
  if (at < 1) {
    const x = 22 + at * 62;
    if (x < 80) drawPet(lcd, x, FLOOR, 'ancient', life.job, { face: 'smile', foot: still ? 0 : Math.floor(clock * 4) % 2 ? 1 : -1 });
    lcd.box(94, 20, 2, 50, 0);
  } else {
    drawPet(lcd, 34, FLOOR - 1, 'baby', null, { face: 'grin', up: still ? 0 : Math.floor(clock * 5) % 2 });
    basket(lcd, 34, FLOOR);
  }
}
/** Ten, nine, and so on. Nothing left is midnight. */
export function drawCount(lcd: Lcd, left: number, at: number): void {
  if (left > 0) {
    lcd.middle(String(left), 20, 8);
    lcd.box(8, 72, Math.round(80 * (1 - at)), 3);
    return;
  }
  for (const [x, y, start] of [[24, 30, 0], [70, 24, 0.35], [48, 44, 0.7]] as const) {
    const size = ((at + 1 - start) % 1) * 22;
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      lcd.line(x + Math.cos(angle) * size * 0.6, y + Math.sin(angle) * size * 0.6, x + Math.cos(angle) * size, y + Math.sin(angle) * size);
    }
  }
  lcd.middle('HAPPY NEW YEAR', 72);
}
