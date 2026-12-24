import type { Game } from './life';
import type { Lcd } from './lcd';
import { drawPet, type Age } from './pet';
import type { Job } from './endings';

export type Key = 0 | 1 | 2;
export type Blip = 'tick' | 'good' | 'bad' | 'low' | 'mid' | 'high';
export interface Who {
  readonly age: Age;
  readonly job: Job | null;
}
/** A game on the little screen, with three buttons and about fifteen seconds. */
export interface Play {
  readonly name: Game;
  /** What the buttons do, if they do different things. */
  readonly keys: readonly [string, string, string];
  readonly how: string;
  over: boolean;
  /** From 0 to 1. */
  readonly went: number;
  readonly skips: number;
  /** For anybody who can’t see it. */
  readonly aloud: string;
  step(seconds: number): Blip[];
  press(key: Key): Blip[];
  draw(lcd: Lcd): void;
}
const FLOOR = 70;
const AFTER = 1.3;

/** The rope comes round, a bit quicker every time. */
export class Skip implements Play {
  readonly name = 'skip';
  readonly keys = ['Jump', 'Jump', 'Jump'] as const;
  readonly aloud = '';
  readonly how = 'Jump as the rope comes round to its feet.';
  over = false;
  skips = 0;
  /** Where the rope is, in turns. It’s at the feet on every whole one. */
  turn = 0.35;
  private air = 0;
  private ending = 0;
  constructor(private readonly who: Who) {}

  get went(): number {
    return Math.min(1, this.skips / 10);
  }
  get pace(): number {
    return 0.62 + Math.min(0.75, this.skips * 0.045);
  }
  press(): Blip[] {
    if (this.air > 0 || this.ending) return [];
    this.air = 0.46;
    return ['tick'];
  }
  step(seconds: number): Blip[] {
    this.air = Math.max(0, this.air - seconds);
    if (this.ending) {
      this.ending -= seconds;
      if (this.ending <= 0) this.over = true;
      return [];
    }
    const was = Math.floor(this.turn);
    this.turn += seconds * this.pace;
    if (Math.floor(this.turn) === was) return [];
    if (this.air > 0) {
      this.skips++;
      if (this.skips >= 20) this.ending = AFTER;
      return ['good'];
    }
    this.ending = AFTER;
    return ['bad'];
  }
  private get height(): number {
    return this.air > 0 ? Math.round(11 * Math.sin((Math.PI * (0.46 - this.air)) / 0.46)) : 0;
  }
  draw(lcd: Lcd): void {
    const lost = this.ending > 0 && this.skips < 20;
    // Down at a whole turn, over the top at a half.
    const swing = Math.cos(this.turn * Math.PI * 2);
    const middle = lost ? FLOOR : 40 + swing * (swing > 0 ? 30 : 26);
    const near = Math.sin(this.turn * Math.PI * 2) < 0;
    const rope = (): void => {
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        lcd.set(18 + t * 60, 46 + (middle - 46) * Math.sin(Math.PI * t) ** 0.6);
        if (near) lcd.set(18 + t * 60, 47 + (middle - 46) * Math.sin(Math.PI * t) ** 0.6);
      }
    };
    if (!near) rope();
    drawPet(lcd, 48, FLOOR, this.who.age, this.who.job, { face: lost ? 'o' : this.skips >= 20 ? 'grin' : 'smile', up: this.height, arms: this.height > 3 ? 'up' : 'out' });
    if (near) rope();
    for (const x of [15, 78]) lcd.box(x, 43, 3, 27);
    lcd.box(0, FLOOR + 1, 96, 1);
    lcd.text(String(this.skips), 4, 4, 2);
  }
}

/** Will the next number be higher or lower? It never knows either. */
export class Rates implements Play {
  readonly name = 'rates';
  readonly keys = ['Lower', '', 'Higher'] as const;
  readonly how = 'Is the next number lower or higher?';
  readonly skips = 0;
  over = false;
  right = 0;
  round = 0;
  now: number;
  next: number;
  private showing = 0;
  private said: -1 | 1 = 1;
  private won = false;
  constructor(private readonly who: Who, private readonly random: () => number) {
    this.now = 2 + Math.floor(random() * 7);
    this.next = this.pick();
  }
  private pick(): number {
    const next = 1 + Math.floor(this.random() * 8);
    return next >= this.now ? next + 1 : next;
  }
  get aloud(): string {
    return this.showing > 0 ? `${this.won ? 'Yes' : 'No'}, ${this.next}.` : `It’s ${this.now}. Lower or higher?`;
  }
  get went(): number {
    return this.right / 5;
  }
  press(key: Key): Blip[] {
    if (key === 1 || this.showing > 0 || this.round >= 5) return [];
    this.said = key === 0 ? -1 : 1;
    this.won = Math.sign(this.next - this.now) === this.said;
    if (this.won) this.right++;
    this.showing = 1.25;
    return [this.won ? 'good' : 'bad'];
  }
  step(seconds: number): Blip[] {
    if (this.showing <= 0) return [];
    this.showing -= seconds;
    if (this.showing > 0) return [];
    this.round++;
    this.now = this.next;
    this.next = this.pick();
    if (this.round >= 5) this.over = true;
    return [];
  }
  draw(lcd: Lcd): void {
    const shown = this.showing > 0;
    drawPet(lcd, 24, FLOOR, this.who.age, this.who.job, { face: shown ? (this.won ? 'grin' : 'sad') : 'flat', arms: shown && this.won ? 'up' : 'down', up: shown && this.won ? 2 : 0 });
    lcd.frame(46, 18, 20, 28);
    lcd.text(String(this.now), 51, 24, 3);
    lcd.frame(71, 18, 20, 28);
    if (shown) lcd.text(String(this.next), 76, 24, 3);
    else lcd.shade(73, 20, 16, 24);
    if (shown) lcd.text(this.said < 0 ? '<' : '>', 66, 30);
    for (let i = 0; i < 5; i++) if (i < this.right) lcd.box(49 + i * 8, 54, 5, 5); else lcd.frame(49 + i * 8, 54, 5, 5);
    lcd.box(0, FLOOR + 1, 96, 1);
  }
}

/** It hits the pans, and you hit them back in the same order. */
export class Pans implements Play {
  readonly name = 'pans';
  readonly keys = ['Pot', 'Pan', 'Lid'] as const;
  readonly how = 'Listen, then bang them in the same order.';
  readonly skips = 0;
  over = false;
  readonly order: Key[] = [];
  private at = 0;
  private heard = -1;
  private wait = 0.7;
  private lit: Key | -1 = -1;
  private glow = 0;
  private lost = false;
  constructor(private readonly who: Who, private readonly random: () => number) {
    for (let i = 0; i < 2; i++) this.add();
  }
  private add(): void {
    this.order.push(Math.min(2, Math.floor(this.random() * 3)) as Key);
  }
  get aloud(): string {
    if (this.ending) return this.lost ? 'Oops.' : 'Bravo.';
    return this.yours ? `${this.order.map((key) => this.keys[key]).join(', ')}.` : 'Listen.';
  }
  get went(): number {
    return (this.order.length - 2) / 4;
  }
  /** Whether it’s your turn. */
  get yours(): boolean {
    return this.heard >= this.order.length && !this.ending;
  }
  private ending = 0;
  private hit(key: Key): Blip {
    this.lit = key;
    this.glow = 0.22;
    return (['low', 'mid', 'high'] as const)[key];
  }
  press(key: Key): Blip[] {
    if (!this.yours) return [];
    const blip = this.hit(key);
    if (this.order[this.at] !== key) {
      this.lost = true;
      this.ending = AFTER;
      return ['bad'];
    }
    this.at++;
    if (this.at < this.order.length) return [blip];
    if (this.order.length >= 5) {
      this.add();
      this.ending = AFTER;
      return [blip, 'good'];
    }
    this.add();
    this.at = 0;
    this.heard = -1;
    this.wait = 0.8;
    return [blip];
  }
  step(seconds: number): Blip[] {
    this.glow = Math.max(0, this.glow - seconds);
    if (this.ending) {
      this.ending -= seconds;
      if (this.ending <= 0) this.over = true;
      return [];
    }
    if (this.heard >= this.order.length) return [];
    this.wait -= seconds;
    if (this.wait > 0) return [];
    this.heard++;
    this.wait = 0.42;
    const next = this.order[this.heard];
    return next === undefined ? [] : [this.hit(next)];
  }
  draw(lcd: Lcd): void {
    const won = this.ending > 0 && !this.lost;
    const banging = this.glow > 0.1;
    drawPet(lcd, 48, 52, this.who.age, this.who.job, { face: this.lost ? 'cross' : won ? 'grin' : 'smile', arms: banging ? 'out' : 'up' });
    lcd.box(0, 50, 96, 30, 0);
    lcd.box(0, 50, 96, 1);
    for (const i of [0, 1, 2]) {
      const [x, lift] = [18 + i * 30, this.lit === i && this.glow > 0 ? 2 : 0];
      if (i === 0) {
        lcd.frame(x - 9, 56 - lift, 19, 14);
        lcd.box(x - 12, 59 - lift, 3, 2);
        lcd.box(x + 10, 59 - lift, 3, 2);
      } else if (i === 1) {
        lcd.blob(x - 2, 63 - lift, 9, 6);
        lcd.box(x + 7, 62 - lift, 9, 3);
      } else {
        lcd.blob(x, 65 - lift, 11, 5);
        lcd.box(x - 12, 66 - lift, 25, 6, 0);
        lcd.box(x - 12, 66 - lift, 25, 2);
        lcd.box(x - 1, 57 - lift, 3, 3);
      }
      if (lift) {
        lcd.line(x - 12, 53, x - 9, 56);
        lcd.line(x + 12, 53, x + 9, 56);
      }
    }
    lcd.middle(this.lost ? 'OOPS' : won ? 'BRAVO' : this.yours ? 'YOU' : 'LISTEN', 74);
  }
}
