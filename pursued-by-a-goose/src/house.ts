import { TALL, WIDE } from './cast';
import { ART } from './puppets';
import type { Reaction } from './plays';
import { paintCard, type Pen } from './rig';
import { circle, diamond, limb, row, star } from './shapes';

/** Everything that the theatre canvas shows, in stage units. */
export const VIEW = { left: -58, top: -66, wide: WIDE + 116, tall: 676 } as const;

const PLUM = '#2b1236';
const DEEP = '#1b0a24';
const GOLD = '#e9b04a';
const RED = '#b3202c';
const DARK_RED = '#7d1424';

/** The front of the theatre, which never changes. */
export function paintFront(pen: Pen): void {
  const { left, top, wide, tall } = VIEW;
  const [right, bottom] = [left + wide, top + tall];
  // The wall, with a hole in it the size of the screen.
  pen.fillStyle = PLUM;
  pen.beginPath();
  pen.rect(left, top, wide, tall);
  pen.rect(0, 0, WIDE, TALL);
  pen.fill('evenodd');
  pen.fillStyle = '#3a1a48';
  pen.fill(new Path2D(row(8, [-32, 80], [-32, 440], (x, y) => diamond(x, y, 11, 20)) + row(8, [WIDE + 32, 80], [WIDE + 32, 440], (x, y) => diamond(x, y, 11, 20))));

  // A gilt frame.
  pen.strokeStyle = GOLD;
  pen.lineWidth = 5;
  pen.strokeRect(-7, -7, WIDE + 14, TALL + 14);
  pen.lineWidth = 1.5;
  pen.strokeRect(-14, -14, WIDE + 28, TALL + 28);

  // The lip of the stage, with a shell in front of each footlight.
  pen.fillStyle = '#4a2030';
  pen.fillRect(left, TALL + 4, wide, 30);
  pen.fillStyle = GOLD;
  pen.fillRect(left, TALL + 4, wide, 3);
  for (let x = 40; x < WIDE; x += 80) {
    pen.beginPath();
    pen.arc(x, TALL + 27, 17, Math.PI, 0);
    pen.fill();
    pen.strokeStyle = '#8a5a22';
    pen.lineWidth = 1.6;
    pen.beginPath();
    for (let i = 1; i < 6; i++) {
      const angle = Math.PI + (i * Math.PI) / 6;
      pen.moveTo(x, TALL + 27);
      pen.lineTo(x + Math.cos(angle) * 16, TALL + 27 + Math.sin(angle) * 16);
    }
    pen.stroke();
  }
  const pit = pen.createLinearGradient(0, TALL + 30, 0, bottom);
  pit.addColorStop(0, '#3a1730');
  pit.addColorStop(1, DEEP);
  pen.fillStyle = pit;
  pen.fillRect(left, TALL + 27, wide, bottom - TALL - 27);

  // Side curtains and pelmet, in scallops of cut paper.
  for (const side of [-1, 1]) {
    pen.save();
    if (side > 0) {
      pen.translate(WIDE, 0);
      pen.scale(-1, 1);
    }
    pen.fillStyle = DARK_RED;
    pen.fill(new Path2D('M-20 -20H54Q46 120 8 250Q22 350 30 470H-20z'));
    pen.fillStyle = RED;
    pen.fill(new Path2D('M-20 -20H38Q32 120 0 246Q8 350 14 470H-20z'));
    pen.fillStyle = GOLD;
    pen.fill(new Path2D(`M-20 238H22v12H-20z${circle(18, 262, 6)}M12 266h12l3 26h-18z`));
    pen.restore();
  }
  const scallops = (count: number, y: number, deep: number): string => {
    const step = wide / count;
    return `M${left} ${top}H${right}V${y}${Array.from({ length: count }, (_, i) => `Q${right - (i + 0.5) * step} ${y + deep * 2} ${right - (i + 1) * step} ${y}`).join('')}z`;
  };
  pen.fillStyle = 'rgb(20 6 20 / 45%)';
  pen.fill(new Path2D(scallops(11, 14, 17)));
  pen.fillStyle = DARK_RED;
  pen.fill(new Path2D(scallops(11, 8, 16)));
  pen.fillStyle = GOLD;
  pen.fill(new Path2D(scallops(11, -7, 16)));
  pen.fillStyle = RED;
  pen.fill(new Path2D(scallops(11, -12, 16)));
  pen.fillStyle = GOLD;
  pen.fill(new Path2D(Array.from({ length: 11 }, (_, i) => star(left + ((i + 0.5) * wide) / 11, -20, 7, 6, 0.45)).join('')));

  // The management.
  pen.save();
  pen.translate(WIDE / 2, -22);
  pen.fillStyle = GOLD;
  pen.beginPath();
  pen.ellipse(0, 0, 62, 41, 0, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = '#ffd98a';
  pen.beginPath();
  pen.ellipse(0, 0, 55, 34.5, 0, 0, Math.PI * 2);
  pen.fill();
  pen.translate(2, 29);
  pen.scale(0.45, 0.45);
  pen.fillStyle = DEEP;
  for (const part of ART.goose.parts) if (part.name !== 'neck') pen.fill(new Path2D(part.card));
  const neck = ART.goose.parts.find(({ name }) => name === 'neck')!;
  pen.fill(new Path2D(neck.card));
  pen.fillStyle = RED;
  pen.fill(new Path2D(neck.glass![0]![0]));
  pen.restore();
}

/** `shut` is 0 to 1. */
export function drawCurtain(pen: Pen, shut: number): void {
  if (shut <= 0) return;
  const folds = 9;
  const half = (WIDE / 2 + 6) * shut;
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, WIDE, TALL);
  pen.clip();
  for (const side of [-1, 1]) {
    pen.save();
    if (side > 0) {
      pen.translate(WIDE, 0);
      pen.scale(-1, 1);
    }
    for (let i = 0; i < folds; i++) {
      const [x, wide] = [(half * i) / folds, half / folds];
      pen.fillStyle = i % 2 ? '#a11c2a' : RED;
      pen.fillRect(x, 0, wide + 1, TALL);
      pen.fillStyle = 'rgb(60 6 20 / 40%)';
      pen.fillRect(x + wide * 0.72, 0, wide * 0.28 + 1, TALL);
    }
    pen.fillStyle = GOLD;
    pen.fillRect(0, TALL - 40, half, 5);
    pen.fillRect(0, TALL - 28, half, 14);
    pen.fillStyle = DARK_RED;
    for (let x = 6; x < half; x += 14) pen.fillRect(x, TALL - 26, 2, 12);
    pen.fillStyle = 'rgb(30 4 16 / 55%)';
    pen.fillRect(half - 5, 0, 5, TALL);
    pen.restore();
  }
  pen.restore();
}

interface Guest {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly beat: number;
  readonly hat: string;
  /** Told off, and sulking for this long. */
  shushed: number;
}

const HEAD = `${circle(0, -36, 17)}M-34 60V8Q-32 -12 -12 -14V-24H12V-14Q32 -12 34 8V60z`;
const HATS: Readonly<Record<string, string>> = {
  bobble: `M-18 -39Q-17 -62 0 -62Q17 -62 18 -39z${circle(0, -66, 7)}`,
  bun: `${circle(0, -58, 9)}${circle(0, -40, 18.5)}`,
  topper: 'M-25 -48H25V-43H-25zM-16 -46L-18 -82H18L16 -46z',
  cat: 'M-17 -42L-19 -66L-5 -52H5L19 -66L17 -42z',
  bear: `${circle(-15, -52, 8)}${circle(15, -52, 8)}`,
  owl: 'M-18 -40L-20 -62L-8 -54H8L20 -62L18 -40z',
  plaits: `${circle(-20, -28, 6)}${circle(-23, -18, 5)}${circle(20, -28, 6)}${circle(23, -18, 5)}M-18 -40Q0 -64 18 -40z`,
  crown: 'M-14 -48L-17 -66L-7 -57L0 -70L7 -57L17 -66L14 -48z',
  rabbit: 'M-12 -48Q-22 -86 -10 -86Q-2 -84 -3 -50zM12 -48Q18 -76 26 -78Q30 -64 3 -50z',
  santa: `M-19 -42Q-14 -72 8 -70Q26 -66 26 -50Q14 -58 19 -42z${circle(26, -46, 6)}`,
  bald: `${limb([[-15, -50], [-19, -56]], 1.6)}${limb([[15, -50], [19, -56]], 1.6)}`,
};
const WORDS: Readonly<Record<Reaction, readonly string[]>> = {
  laugh: ['Ha!', 'Ha ha!', 'Hee hee', 'HA!'],
  gasp: ['Oh!', 'Ooh!', 'No!', 'Eek!'],
  aww: ['Aww', 'Ahh', 'Bless'],
  clap: ['Clap clap', 'Bravo', 'Lovely'],
  cheer: ['Hooray!', 'Bravo!', 'More!', 'Goose!'],
  cough: ['Ahem', 'Achoo', 'Psst…'],
};
const LASTS: Readonly<Record<Reaction, number>> = { laugh: 1.5, gasp: 1.1, aww: 1.7, clap: 2, cheer: 3, cough: 1.2 };

interface Word {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  age: number;
}
interface Rose {
  readonly from: number;
  readonly to: number;
  readonly land: number;
  readonly turn: number;
  /** Seconds since it was thrown. Below 0 it is still in somebody's hand. */
  age: number;
}
const FLIGHT = 0.95;

/** Two rows of people who have paid to be here. */
export class Audience {
  private readonly guests: Guest[] = [];
  private mood: Reaction | null = null;
  private left = 0;
  private time = 0;
  private words: Word[] = [];
  private roses: Rose[] = [];

  constructor(private readonly random: () => number = Math.random) {
    const hats = ['bobble', 'topper', 'bun', 'cat', 'bald', 'plaits', 'owl', 'santa', 'bear', 'rabbit', 'crown', 'bun', 'bobble', 'bald', 'plaits', 'topper', 'cat', 'santa', 'bear'];
    for (const [r, count, y, size] of [[0, 10, 578, 0.92], [1, 9, 612, 1.16]] as const) {
      for (let i = 0; i < count; i++) {
        const n = r * 10 + i;
        const hat = hats[n]!;
        this.guests.push({ x: VIEW.left + ((i + 0.5) * VIEW.wide) / count + Math.sin(n * 7) * 9, y: y + Math.sin(n * 4) * 5, size: size * (0.94 + 0.1 * Math.sin(n * 3)), beat: (n * 0.37) % 1, hat: HATS[hat]!, shushed: 0 });
      }
    }
  }

  react(mood: Reaction): void {
    this.mood = mood;
    this.left = LASTS[mood];
    const speakers = [...this.guests].sort(() => this.random() - 0.5).slice(0, mood === 'cough' ? 1 : mood === 'cheer' ? 6 : 3);
    const words = WORDS[mood];
    this.words = speakers.map(({ x, y, size }, i) => ({ text: words[Math.floor(this.random() * words.length)]!, x: Math.max(VIEW.left + 50, Math.min(VIEW.left + VIEW.wide - 50, x)), y: y - 78 * size, tilt: (this.random() - 0.5) * 0.3, age: -i * 0.12 }));
  }

  /** For those who cannot point: somebody in the front row. */
  shushAnybody(): void {
    const guest = this.guests[10 + Math.floor(this.random() * 9)]!;
    this.shush(guest.x, guest.y - 34 * guest.size);
  }

  /** Whoever sits at a point, told to be quiet. */
  shush(x: number, y: number): boolean {
    const guest = [...this.guests].reverse().find((each) => Math.hypot(x - each.x, y - (each.y - 34 * each.size)) < 30 * each.size);
    if (!guest) return false;
    guest.shushed = 1.6;
    this.words = [{ text: 'Sorry…', x: Math.max(VIEW.left + 50, Math.min(VIEW.left + VIEW.wide - 50, guest.x)), y: guest.y - 78 * guest.size, tilt: 0, age: 0 }];
    return true;
  }

  throwRoses(count: number): void {
    this.roses = Array.from({ length: count }, (_, i) => ({ from: VIEW.left + 60 + this.random() * (VIEW.wide - 120), to: 90 + ((i + 0.5) / count) * (WIDE - 180) + (this.random() - 0.5) * 30, land: 440 + this.random() * 18, turn: (this.random() - 0.5) * 9, age: -0.2 - i * 0.16 }));
  }

  sweep(): void {
    this.roses = [];
  }

  /** How many have landed. */
  get landed(): number {
    return this.roses.filter(({ age }) => age >= FLIGHT).length;
  }

  advance(seconds: number): void {
    this.time += seconds;
    this.left -= seconds;
    if (this.left <= 0) this.mood = null;
    for (const guest of this.guests) guest.shushed = Math.max(0, guest.shushed - seconds);
    for (const word of this.words) word.age += seconds;
    this.words = this.words.filter(({ age }) => age < 1.5);
    for (const rose of this.roses) rose.age += seconds;
  }

  draw(pen: Pen, still: boolean): void {
    for (const [i, { x, y, size, beat, hat, shushed }] of this.guests.entries()) {
      const wave = Math.sin(this.time * 14 + beat * 6.3);
      const ease = this.mood ? Math.min(1, this.left * 3, (LASTS[this.mood] - this.left) * 8) : 0;
      let [up, turn, arms] = [still ? 0 : Math.sin(this.time * 0.9 + beat * 9) * 1.2, still ? 0 : Math.sin(this.time * 0.5 + beat * 12) * 0.03, 0];
      if (shushed) up -= 16 * Math.min(1, shushed * 3);
      else if (this.mood && !still) {
        if (this.mood === 'laugh') up += Math.abs(wave) * 7 * ease;
        else if (this.mood === 'gasp') up += 17 * ease * (0.6 + beat * 0.5);
        else if (this.mood === 'aww') turn += (i % 2 ? 0.2 : -0.2) * ease;
        else if (this.mood === 'cough') up += i === 4 ? Math.abs(wave) * 12 * ease : 0;
        else {
          arms = ease;
          up += Math.abs(wave) * (this.mood === 'cheer' ? 13 : 4) * ease;
        }
      }
      pen.save();
      pen.translate(x, y - up);
      pen.scale(size, size);
      pen.rotate(turn);
      // The light from the stage catches the tops of them.
      for (const [colour, dy] of [['#8a4a3c', -1.8], [i < 10 ? '#231031' : '#150821', 0]] as const) {
        pen.fillStyle = colour;
        pen.save();
        pen.translate(0, dy);
        pen.fill(new Path2D(HEAD));
        pen.fill(new Path2D(hat));
        if (arms) {
          const gap = this.mood === 'cheer' ? 26 : 8 + 9 * wave;
          pen.fill(new Path2D(`${limb([[-26, 10], [-34, -24], [-gap, -58 * arms]], 11, 7)}${limb([[26, 10], [34, -24], [gap, -58 * arms]], 11, 7)}${circle(-gap, -60 * arms, 7)}${circle(gap, -60 * arms, 7)}`));
        }
        pen.restore();
      }
      pen.restore();
    }
    for (const { text, x, y, tilt, age } of this.words) {
      if (age < 0) continue;
      pen.save();
      pen.globalAlpha = Math.min(1, age * 8, (1.5 - age) * 3);
      pen.translate(x, y - (still ? 0 : age * 16));
      pen.rotate(tilt);
      pen.font = "italic 400 27px 'Old Standard TT', Georgia, serif";
      pen.textAlign = 'center';
      pen.lineWidth = 6;
      pen.lineJoin = 'round';
      pen.strokeStyle = DEEP;
      pen.strokeText(text, 0, 0);
      pen.fillStyle = '#ffdf9e';
      pen.fillText(text, 0, 0);
      pen.restore();
    }
  }

  drawRoses(pen: Pen): void {
    for (const { from, to, land, turn, age } of this.roses) {
      if (age < 0) continue;
      const part = Math.min(1, age / FLIGHT);
      pen.save();
      pen.translate(from + (to - from) * part, 600 + (land - 600) * part - Math.sin(Math.PI * part) * 250);
      pen.rotate(turn * part + 0.6);
      paintCard(pen, { card: limb([[0, 0], [2, 26], [-2, 44]], 3, 2) + 'M1 20Q14 10 18 20Q10 28 1 24z' }, 0, true, '#1f5c3a');
      pen.fillStyle = '#d8203a';
      pen.beginPath();
      pen.arc(0, -4, 11, 0, Math.PI * 2);
      pen.fill();
      pen.strokeStyle = '#7d0f26';
      pen.lineWidth = 2;
      pen.beginPath();
      pen.arc(0, -4, 6.5, 0.4, 4.4);
      pen.arc(1, -4, 2.6, 4, 8);
      pen.stroke();
      pen.restore();
    }
  }
}
