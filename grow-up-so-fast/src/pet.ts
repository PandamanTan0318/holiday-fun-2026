import type { Job } from './endings';
import type { Lcd } from './lcd';

export type Age = 'baby' | 'toddler' | 'child' | 'teen' | 'grown' | 'middling' | 'old' | 'ancient';
const AGES: readonly Age[] = ['baby', 'toddler', 'toddler', 'child', 'child', 'teen', 'teen', 'grown', 'grown', 'middling', 'old', 'ancient'];
export const ageIn = (month: number): Age => AGES[month]!;

export type Face = 'smile' | 'grin' | 'flat' | 'sad' | 'cry' | 'cross' | 'asleep' | 'ill' | 'chew' | 'o';
export interface Pose {
  readonly face: Face;
  /** Arms, from the shoulder: down, up, or out in front. */
  readonly arms?: 'down' | 'up' | 'out';
  /** Dots off the ground. */
  readonly up?: number;
  /** Which foot’s forward, for walking. */
  readonly foot?: -1 | 0 | 1;
  readonly tilt?: number;
  readonly blink?: boolean;
}

/** How big each age is: half the head, the body’s height and half its width, and the legs. */
const SIZES: Readonly<Record<Age, { hx: number; hy: number; body: number; wide: number; legs: number }>> = {
  baby: { hx: 13, hy: 12, body: 9, wide: 8, legs: 2 },
  toddler: { hx: 12, hy: 11, body: 10, wide: 7, legs: 4 },
  child: { hx: 11, hy: 10, body: 11, wide: 6, legs: 7 },
  teen: { hx: 9, hy: 10, body: 14, wide: 5, legs: 11 },
  grown: { hx: 9, hy: 10, body: 15, wide: 8, legs: 10 },
  middling: { hx: 10, hy: 10, body: 15, wide: 11, legs: 9 },
  old: { hx: 9, hy: 10, body: 14, wide: 8, legs: 8 },
  ancient: { hx: 9, hy: 10, body: 17, wide: 8, legs: 3 },
};
export const tall = (age: Age): number => {
  const size = SIZES[age];
  return size.hy * 2 + size.body + size.legs - 1;
};

/** The year itself, standing with its feet at x, y. */
export function drawPet(lcd: Lcd, x: number, y: number, age: Age, job: Job | null, pose: Pose): void {
  const { hx, hy, body, wide, legs } = SIZES[age];
  const ground = y - (pose.up ?? 0);
  const hip = ground - legs;
  const lean = pose.tilt ?? (age === 'teen' ? 1 : age === 'old' ? 2 : age === 'ancient' ? 3 : 0);
  const neck = hip - body + 1;
  const [cx, cy] = [x + lean, neck - hy + 2];
  const foot = pose.foot ?? 0;

  // Hair that goes behind.
  if (age === 'grown' && job === 'wild') for (let i = -4; i <= 4; i++) lcd.line(cx + i, cy - hy + 1, cx + i * 1.7, cy - hy - 8 + Math.abs(i), 1);
  // Legs.
  for (const side of [-1, 1]) {
    const step = foot === side ? 2 : 0;
    const at = x + side * Math.max(3, wide - 4);
    lcd.box(at - 1, hip, 3, Math.max(1, legs - step));
    lcd.box(at - 1 + (side < 0 ? -1 : 0), ground - 1 - step, 4, 2);
  }
  // Body.
  if (age === 'ancient') {
    for (let j = 0; j < body + 2; j++) {
      const half = 5 + Math.round((j / body) * 5);
      lcd.box(x - half + Math.round((lean * (body - j)) / body), neck + j, half * 2 + 1, 1);
      if (j > 0 && j < body + 1) lcd.box(x - half + 1 + Math.round((lean * (body - j)) / body), neck + j, half * 2 - 1, 1, 0);
    }
  } else lcd.blob(x + lean / 2, neck + body / 2, wide, body / 2 + 1);
  dress(lcd, x, neck, hip, wide, age, job);

  // The sash, because it’s a year and people should know.
  if (age === 'baby' || age === 'toddler' || age === 'ancient') {
    lcd.line(x - wide + 3, neck + 2, x + wide - 3, hip - 1, 0, 4);
    lcd.line(x - wide + 3, neck + 1, x + wide - 2, hip - 2);
    lcd.line(x - wide + 2, neck + 4, x + wide - 4, hip);
  }

  // Head, ears and face.
  lcd.blob(cx - hx, cy + 1, 2, 3);
  lcd.blob(cx + hx, cy + 1, 2, 3);
  lcd.blob(cx, cy, hx, hy);
  hair(lcd, cx, cy, hx, hy, age, job);
  face(lcd, cx, cy + (age === 'baby' ? 2 : 1), hx, age, job, pose);

  // Arms, over everything.
  const shoulder = neck + 4;
  const reach = Math.max(4, Math.round(body * 0.55));
  for (const side of [-1, 1]) {
    const from = x + side * (wide - 1) + lean / 2;
    const [ax, ay] = pose.arms === 'up' ? [side * (reach - 1), -reach - 1] : pose.arms === 'out' ? [side * (reach + 1), -1] : [side * 3, reach];
    lcd.line(from, shoulder, from + ax, shoulder + ay, 1, 3);
    lcd.line(from, shoulder, from + ax * 0.8, shoulder + ay * 0.8, 0, 1);
  }
  holding(lcd, x, shoulder, ground, wide, reach, age, job, pose);
}

function dress(lcd: Lcd, x: number, neck: number, hip: number, wide: number, age: Age, job: Job | null): void {
  if (age === 'baby') {
    // A nappy, and its pin.
    lcd.box(x - wide + 1, hip - 2, wide * 2 - 1, 1);
    lcd.box(x, hip, 2, 1);
  } else if (age === 'child') {
    for (let j = neck + 3; j < hip - 3; j += 2) lcd.box(x - wide + 1, j, wide * 2 - 1, 1);
  } else if (age === 'teen') {
    lcd.shade(x - wide + 1, neck + 2, wide * 2 - 1, hip - neck - 3);
    lcd.box(x, neck + 2, 1, hip - neck - 2, 0);
  } else if (age === 'grown' || age === 'middling') {
    if (job === 'proper') {
      lcd.box(x - wide + 1, neck + 3, wide * 2 - 1, hip - neck - 4);
      lcd.box(x - 2, neck + 2, 5, 8, 0);
      lcd.box(x, neck + 2, 1, 7);
    } else if (job === 'merry') {
      for (const [i, j] of [[-4, 4], [0, 6], [4, 4], [-3, 10], [3, 10]] as const) lcd.box(x + i, neck + j, 2, 2);
    } else if (job === 'wise') {
      lcd.shade(x - wide + 1, neck + 3, wide * 2 - 1, hip - neck - 4, 4);
      for (let j = neck + 4; j < hip; j += 3) lcd.set(x, j);
    } else if (job === 'wild') {
      lcd.shade(x - wide + 1, neck + 3, wide * 2 - 1, hip - neck - 4);
      lcd.line(x - 5, neck + 2, x + 1, neck + 11, 0, 2);
    } else if (job === 'kind') {
      lcd.frame(x - 4, neck + 6, 9, hip - neck - 6);
      lcd.line(x - 4, neck + 6, x - 5, neck + 2);
      lcd.line(x + 4, neck + 6, x + 5, neck + 2);
    } else for (let j = neck + 5; j < hip - 1; j += 4) lcd.box(x - wide + 2, j, wide * 2 - 3, 1);
  } else if (age === 'old') {
    lcd.line(x, neck + 2, x, hip);
    lcd.shade(x - wide + 1, neck + 4, 5, hip - neck - 5, 4);
  }
}

function hair(lcd: Lcd, cx: number, cy: number, hx: number, hy: number, age: Age, job: Job | null): void {
  const top = cy - hy;
  if (age === 'baby') {
    lcd.line(cx, top, cx + 1, top - 3);
    lcd.line(cx + 1, top - 3, cx + 3, top - 2);
    lcd.set(cx + 3, top - 1);
  } else if (age === 'toddler') {
    for (const i of [-3, 0, 3]) lcd.line(cx + i, top, cx + i * 1.4, top - 3);
  } else if (age === 'child') {
    // A cap with a propeller on.
    for (let j = 0; j < 6; j++) {
      const half = Math.round(hx * Math.sqrt(1 - ((hy - j) / (hy + 0.4)) ** 2));
      lcd.box(cx - half, top + j, half * 2 + 1, 1);
    }
    lcd.box(cx - hx - 2, top + 6, hx * 2 + 5, 1);
    lcd.box(cx, top - 2, 1, 2);
    lcd.box(cx - 4, top - 3, 9, 1);
  } else if (age === 'teen') {
    // A fringe, and it isn’t coming out from behind it.
    for (let i = -hx; i <= hx; i++) lcd.line(cx + i, cy - hy * Math.sqrt(1 - (i / (hx + 0.5)) ** 2) - 1, cx + i, cy - 3 + (i < 2 ? 4 : 0) + (i % 2));
    lcd.line(cx - hx - 1, cy - 4, cx - hx - 1, cy + 6, 1, 2);
  } else if (age === 'grown' || age === 'middling') {
    const thin = age === 'middling';
    if (job === 'merry') {
      for (let j = 0; j < 11; j++) lcd.box(cx - Math.floor(j / 2), top - 9 + j, Math.floor(j / 2) * 2 + 1, 1);
      for (const j of [3, 7]) lcd.box(cx - Math.floor(j / 2) + 1, top - 9 + j, 2, 1, 0);
      lcd.blob(cx, top - 10, 2, 1);
    } else if (job === 'wise') {
      lcd.box(cx - 5, top - 1, 11, 4);
      lcd.box(cx - 10, top - 3, 21, 2);
      lcd.line(cx + 9, top - 2, cx + 10, top + 5);
    } else if (job === 'proper') {
      lcd.oval(cx, top - 1, 7, 5);
      lcd.box(cx - 10, top + 2, 21, 2);
      lcd.box(cx - 7, top, 15, 1, 0);
    } else if (job === 'kind') {
      lcd.blob(cx, top, 6, 4);
      lcd.oval(cx, top + 2, 13, 1);
    } else if (job === 'ordinary') {
      lcd.oval(cx, top + 2, hx - 1, 3);
      lcd.box(cx, top + 4, hx + 4, 2);
    } else if (thin) for (const i of [-3, 0, 3]) lcd.line(cx + i, top, cx + i * 2, top - 4);
    if (!job || thin) for (const side of [-1, 1]) lcd.box(cx + side * (hx - 1) - 1, cy - 3, 3, 4);
  } else {
    // Not much on top, and all of it at the sides.
    for (const side of [-1, 1]) lcd.blob(cx + side * (hx + 1), cy - 1, 3, 3);
    if (age === 'ancient') lcd.line(cx, top, cx + 2, top - 2);
  }
}

function face(lcd: Lcd, cx: number, cy: number, hx: number, age: Age, job: Job | null, pose: Pose): void {
  const apart = Math.round(hx * 0.45);
  const { face: now } = pose;
  const eyes = cy - 1;
  const shades = age === 'middling' && now !== 'asleep' && now !== 'cry';
  for (const side of [-1, 1]) {
    const ex = cx + side * apart;
    if (shades) {
      lcd.box(ex - 3, eyes - 2, 7, 4);
      lcd.set(ex - 1, eyes - 1, 0);
    } else if (now === 'asleep' || pose.blink) lcd.box(ex - 1, eyes + 1, 3, 1);
    else if (now === 'grin') {
      lcd.set(ex - 1, eyes + 1);
      lcd.set(ex, eyes);
      lcd.set(ex + 1, eyes + 1);
    } else if (now === 'ill') {
      for (const i of [-1, 0, 1]) {
        lcd.set(ex + i, eyes + i);
        lcd.set(ex + i, eyes - i);
      }
    } else if (now === 'cry') {
      lcd.box(ex - 1, eyes, 3, 1);
      lcd.box(ex, eyes + 2, 1, 3);
    } else lcd.box(ex - (hx > 10 ? 1 : 0), eyes - 1, 2, 3);
    if (now === 'cross') lcd.line(ex - side * -2, eyes - 3 - 1, ex - side * 1, eyes - 3 + 1);
    if ((age === 'old' || age === 'ancient') && now !== 'cross') lcd.box(ex - 1, eyes - 4, 4, 1);
  }
  if (shades) lcd.box(cx - 1, eyes - 1, 3, 1);
  if (job === 'wise' && age === 'grown') {
    for (const side of [-1, 1]) for (const [i, j] of [[-2, -3], [-1, -3], [0, -3], [1, -3], [2, -3], [-3, -2], [-3, 0], [3, -2], [3, 0], [-2, 2], [0, 2], [2, 2]] as const) lcd.set(cx + side * apart + i, eyes + j);
  }
  const mouth = cy + 5;
  if (age === 'ancient' || age === 'old') {
    // A beard, down to wherever it’s got to by now.
    const long = age === 'ancient' ? 20 : 7;
    for (let j = 0; j < long; j++) {
      const half = Math.max(0, Math.round((hx - 1) * (1 - (j / long) ** 1.8)));
      lcd.box(cx - half, mouth - 2 + j, half * 2 + 1, 1);
      if (half > 1) lcd.box(cx - half + 1, mouth - 2 + j, half * 2 - 1, 1, 0);
    }
    for (let j = 3; j < long - 5; j += 4) lcd.line(cx - 2, mouth + j, cx - 1, mouth + j + 2);
    lcd.oval(cx - 3, mouth - 2, 3, 1);
    lcd.oval(cx + 3, mouth - 2, 3, 1);
    if (now === 'chew' || now === 'o' || now === 'grin') lcd.box(cx - 1, mouth, 3, 2);
    return;
  }
  if (now === 'smile' || now === 'grin') {
    lcd.box(cx - 2, mouth, 5, 1);
    lcd.set(cx - 3, mouth - 1);
    lcd.set(cx + 3, mouth - 1);
    if (now === 'grin') lcd.box(cx - 1, mouth + 1, 3, 1);
  } else if (now === 'sad' || now === 'ill') {
    lcd.box(cx - 2, mouth, 5, 1);
    lcd.set(cx - 3, mouth + 1);
    lcd.set(cx + 3, mouth + 1);
  } else if (now === 'cry' || now === 'cross') lcd.blob(cx, mouth, 4, 2);
  else if (now === 'o' || now === 'chew') lcd.blob(cx, mouth, 2, 1);
  else lcd.box(cx - 1, mouth, now === 'asleep' ? 2 : 4, 1);
}

function holding(lcd: Lcd, x: number, shoulder: number, ground: number, wide: number, reach: number, age: Age, job: Job | null, pose: Pose): void {
  if (pose.face === 'asleep' || pose.arms === 'out') return;
  const up = pose.arms === 'up' ? -reach - 1 : reach;
  const hand = x + wide + (pose.arms === 'up' ? reach - 1 : 2);
  if (age === 'old' || age === 'ancient') {
    // A stick. In December it has an hourglass on it.
    const at = x + wide + 5;
    lcd.line(at, shoulder - (age === 'ancient' ? 12 : 0), at, ground, 1, 2);
    if (age === 'old') lcd.line(at - 3, shoulder, at, shoulder, 1, 2);
    else {
      const top = shoulder - 24;
      lcd.box(at - 5, top, 10, 2);
      lcd.box(at - 5, top + 11, 10, 2);
      for (let j = 0; j < 9; j++) {
        const half = Math.abs(j - 4);
        lcd.box(at - 1 - half, top + 2 + j, half * 2 + 2, 1);
        if (half > 1 && j < 6) lcd.box(at - half, top + 2 + j, half * 2, 1, 0);
      }
    }
  } else if (age === 'grown') {
    if (job === 'proper') lcd.box(hand - 3, shoulder + up + 1, 10, 7);
    if (job === 'wise') {
      lcd.frame(hand - 1, shoulder + up - 3, 8, 7);
      lcd.box(hand + 1, shoulder + up - 1, 4, 1);
    }
    if (job === 'kind') {
      lcd.frame(hand - 1, shoulder + up, 7, 6);
      lcd.line(hand + 6, shoulder + up + 3, hand + 9, shoulder + up);
    }
    if (job === 'merry') {
      lcd.line(hand, shoulder + up, hand + 2, shoulder + up - 14);
      lcd.oval(hand + 2, shoulder + up - 18, 4, 5);
      lcd.box(hand + 3, shoulder + up - 20, 1, 2, 0);
    }
    if (job === 'ordinary') {
      lcd.frame(hand - 1, shoulder + up - 2, 5, 5);
      lcd.set(hand + 4, shoulder + up);
    }
    if (job === 'wild') {
      lcd.line(x - 9, ground - 8, x + 12, shoulder + 2, 1, 2);
      lcd.oval(x - 7, ground - 10, 5, 4);
      lcd.oval(x - 8, ground - 9, 1, 1, 0);
    }
  }
}
