import { drawKitten, drawNutmeg, drawSoot, type Gaze, type Moment } from './cats';
import { drawFig, drawPudding } from './dogs';
import type { Find } from './finds';
import { Fire } from './fire';
import { Pet, type Habits } from './pets';
import {
  drawBiscuit,
  drawBoots,
  drawBulbs,
  drawCandles,
  drawClock,
  drawCookies,
  drawGuest,
  drawJar,
  drawOutside,
  drawPortrait,
  drawStocking,
  drawToy,
  drawTreeLights,
  drawYarn,
  EDGE,
  JAR,
  KITTEN_AT,
  MANTEL,
  paintRoom,
  STOCKINGS,
} from './room';
import { at, clamp, oval, type Pen } from './shape';
import { Toss, Yarn } from './toys';

const HABITS: Record<PetName, Habits> = {
  pudding: { asleep: ['twitch', 'dream', 'sigh', 'sigh', 'wag'], awake: ['yawn', 'wag', 'twitch', 'sigh'] },
  nutmeg: { asleep: ['twitch', 'twitch', 'yawn'], awake: ['yawn', 'twitch', 'bat', 'twitch'] },
  soot: { asleep: ['twitch', 'twitch', 'yawn'], awake: ['yawn', 'twitch'] },
  fig: { asleep: ['twitch', 'dream', 'dream', 'yawn'], awake: ['wag', 'yawn', 'twitch'] },
};

export type PetName = 'pudding' | 'nutmeg' | 'soot' | 'fig';
/** Where each pet lies, and where its mouth is from there. */
export const PETS: Record<PetName, { x: number; y: number; mouth: readonly [number, number] }> = {
  soot: { x: -186, y: MANTEL, mouth: [-52, -30] },
  pudding: { x: -168, y: 138, mouth: [-96, -62] },
  nutmeg: { x: 132, y: 126, mouth: [0, -78] },
  fig: { x: 244, y: 214, mouth: [-160, -52] },
};
const FED = ['pudding', 'nutmeg', 'fig', 'soot'] as const;
const YARN_Y = 214;
const GUEST = { x: 352, y: 128 } as const;

export type Noise = 'pop' | 'crunch' | 'thump' | 'purr' | 'woof';

/** Something that swells up and goes away again, such as a mouse in a clock. */
class Visit {
  private spent = Infinity;
  private lasts = 1;

  get here(): boolean {
    return this.spent < this.lasts;
  }

  /** From 0 to 1 over the whole visit, and 0 when nobody is there. */
  get through(): number {
    return this.here ? Math.max(0.0001, this.spent / this.lasts) : 0;
  }

  /** Quickly up to 1, a stay, and quickly back to 0. */
  get out(): number {
    if (!this.here) return 0;
    const t = clamp(Math.min(this.spent, this.lasts - this.spent) / 0.35);
    return t * t * (3 - 2 * t);
  }

  begin(seconds: number): void {
    this.spent = 0;
    this.lasts = seconds;
  }

  advance(seconds: number): void {
    this.spent += seconds;
  }
}

interface Mote {
  readonly text: '\u2665' | 'z';
  readonly size: number;
  x: number;
  y: number;
  life: number;
}

/** The living room: everything in it that changes, and how to draw it. */
export class Scene {
  readonly fire: Fire;
  readonly pets: Record<PetName, Pet>;
  readonly yarn = new Yarn({ left: -290, right: 62 });
  /** How many bulbs of the garland are lit. */
  lit = 0;
  gaze: Gaze = { x: 0, y: 0 };
  calm = false;
  cookies = 3;
  show = 1;
  private time = 0;
  private guest: number | null = null;
  private logs = 0;
  private fed = 0;
  private baking = 0;
  private yarnRest = 0;
  private untilSleigh = 25;
  private untilZ = 2;
  private tosses: { toss: Toss; to: PetName }[] = [];
  private motes: Mote[] = [];
  private readonly mouse = new Visit();
  private readonly panda = new Visit();
  private readonly sleigh = new Visit();
  private readonly boots = new Visit();
  private readonly lid = new Visit();
  private readonly glitter = new Visit();
  private readonly portrait = new Visit();
  private readonly peeks = STOCKINGS.map(() => new Visit());

  /** `heard` is told about sounds as they happen. */
  constructor(
    private readonly heard: (noise: Noise, loud: number) => void = () => undefined,
    private readonly random: () => number = Math.random,
  ) {
    this.fire = new Fire(random);
    const pet = (name: PetName): Pet => new Pet(HABITS[name], random);
    this.pets = { pudding: pet('pudding'), nutmeg: pet('nutmeg'), soot: pet('soot'), fig: pet('fig') };
    this.pets.nutmeg.rouse(12);
  }

  get guestHere(): boolean {
    return this.guest !== null;
  }

  /** The panda joins the nap, on foot or as if it had been here all along. */
  welcome(walking: boolean): void {
    this.guest = walking ? 0 : 1;
    if (walking) for (const pet of Object.values(this.pets)) pet.rouse(6);
  }

  farewell(): void {
    this.guest = null;
  }

  pat(name: PetName): void {
    const pet = this.pets[name];
    pet.pat(name === 'fig' ? 'roll' : name === 'pudding' ? 'wag' : 'twitch');
    const { x, y, mouth } = PETS[name];
    for (let i = 0; i < 3; i++) this.float('\u2665', x + mouth[0] + (i - 1) * 24, y + mouth[1] - 50 - i * 9, 17 + this.random() * 9);
  }

  /** Toss a biscuit to whoever is next. */
  treat(): PetName {
    const to = FED[this.fed++ % FED.length]!;
    const { x, y, mouth } = PETS[to];
    this.lid.begin(0.9);
    this.pets[to].rouse(9);
    // Aimed at where the mouth will be once the head is up.
    this.tosses.push({ toss: new Toss({ x: JAR.x, y: JAR.y - 58 }, { x: x + mouth[0], y: y + mouth[1] }), to });
    return to;
  }

  /** Every fourth log is one too many for somebody. True when it is. */
  feedFire(): boolean {
    this.fire.feed();
    for (const pet of Object.values(this.pets)) if (this.random() < 0.6) pet.rouse(4);
    if (++this.logs % 4 || this.boots.here) return false;
    this.boots.begin(2.6);
    return true;
  }

  rollYarn(): void {
    this.yarn.push(230);
    this.pets.nutmeg.rouse(8);
  }

  /** Take a cookie. False when there are none, though more are always on the way. */
  eatCookie(): boolean {
    if (this.cookies === 0) return false;
    this.cookies--;
    this.baking = 7;
    return true;
  }

  peek(i: number): void {
    this.peeks[i]?.begin(i === KITTEN_AT ? 4.5 : 2.6);
  }

  strike(times: number): void {
    this.mouse.begin(times * 0.85 + 1);
  }

  passBy(): void {
    if (!this.panda.here) this.panda.begin(3.2);
  }

  nextShow(): void {
    this.show++;
    this.glitter.begin(1.6);
  }

  blink(): void {
    this.portrait.begin(1.6);
  }

  advance(seconds: number): void {
    const step = seconds * (this.calm ? 0.5 : 1);
    this.time += step;
    const pop = this.fire.advance(seconds);
    if (pop) this.heard('pop', pop);
    for (const pet of Object.values(this.pets)) pet.advance(seconds);
    for (const visit of [this.mouse, this.panda, this.sleigh, this.boots, this.lid, this.glitter, this.portrait, ...this.peeks]) visit.advance(seconds);

    for (const { toss, to } of this.tosses) {
      toss.advance(seconds);
      if (toss.landed) {
        this.pets[to].eat();
        this.heard('crunch', 1);
      }
    }
    this.tosses = this.tosses.filter(({ toss }) => !toss.landed);
    this.advanceYarn(seconds);

    if (this.cookies < 3) {
      this.baking -= seconds;
      if (this.baking <= 0) {
        this.cookies++;
        this.baking = 1.2;
      }
    }
    if (this.guest !== null && this.guest < 1) this.guest = Math.min(1, this.guest + seconds / 2.6);

    this.untilSleigh -= seconds;
    if (this.untilSleigh <= 0) {
      this.untilSleigh = 70 + this.random() * 80;
      this.sleigh.begin(9);
    }
    this.advanceMotes(seconds);
  }

  private advanceYarn(seconds: number): void {
    const { yarn } = this;
    const wasRolling = yarn.rolling;
    yarn.advance(seconds);
    if (yarn.rolling && yarn.x > 32 && yarn.turn !== 0 && this.pets.nutmeg.act !== 'bat') {
      this.pets.nutmeg.do('bat');
      this.heard('thump', 1);
      yarn.push(-290);
    }
    if (yarn.rolling) this.yarnRest = 4;
    else if (Math.abs(yarn.x - Yarn.HOME) > 12) {
      if (wasRolling) this.yarnRest = 4;
      this.yarnRest -= seconds;
      // Uneven floorboards bring it home by itself, just fast enough to get there.
      if (this.yarnRest <= 0) yarn.push((Yarn.HOME - yarn.x) * 1.1);
    }
  }

  private advanceMotes(seconds: number): void {
    for (const mote of this.motes) {
      mote.life += seconds / 3;
      mote.y -= seconds * 22;
      mote.x += Math.sin(this.time * 2 + mote.size) * seconds * 9;
    }
    this.motes = this.motes.filter((mote) => mote.life < 1);
    this.untilZ -= seconds;
    if (this.untilZ > 0) return;
    this.untilZ = 1.6 + this.random() * 2;
    const names = (Object.keys(PETS) as PetName[]).filter((name) => this.pets[name].wake < 0.1);
    const name = names[Math.floor(this.random() * names.length)];
    if (!name) return;
    const { x, y, mouth } = PETS[name];
    this.float('z', x + mouth[0] + 20, y + mouth[1] - 40, 16 + this.random() * 10);
  }

  private float(text: Mote['text'], x: number, y: number, size: number): void {
    if (this.motes.length < 24) this.motes.push({ text, x, y, size, life: 0 });
  }

  /** Everything that moves, over the painted room. */
  drawLife(pen: Pen, now: Date): void {
    const { time, pets, fire } = this;
    const warmth = clamp(0.75 * fire.glow);
    const moment: Moment = { time, gaze: this.gaze, warmth };
    drawPortrait(pen, time, this.portrait.here ? 1 : 0.3, this.guestHere);
    if (this.boots.here) drawBoots(pen, this.boots.out, time);
    at(pen, 0, 0, () => fire.draw(pen));
    drawClock(pen, now, this.mouse.out, time);
    STOCKINGS.forEach((_, i) => {
      const { out, through } = this.peeks[i]!;
      // Now and then the lumpy one gives itself away.
      const fidget = i === KITTEN_AT && time % 13 < 0.8 ? Math.sin(time * 30) * 0.045 : 0;
      drawStocking(pen, i, Math.sin(time * 0.9 + i) * 0.012 + fidget + Math.sin(through * 40) * 0.1 * (1 - through), () => {
        if (!out) return;
        if (i === KITTEN_AT) drawKitten(pen, out, moment);
        else drawToy(pen, i > KITTEN_AT ? 2 : i, out);
      });
    });
    at(pen, PETS.soot.x, PETS.soot.y, () => drawSoot(pen, pets.soot, moment));
    drawJar(pen, this.lid.out);
    drawCookies(pen, this.cookies);

    const sway = (fire.glow - 1) * 60;
    for (const [x, y, wide] of [
      [PETS.pudding.x, PETS.pudding.y, 168],
      [PETS.nutmeg.x, PETS.nutmeg.y, 82],
      ...(this.guestHere ? ([[GUEST.x, GUEST.y, 70]] as const) : []),
      [PETS.fig.x - 12, PETS.fig.y, 128],
    ] as const) {
      // Shadows reach away from the fire, and jump about with it.
      pen.globalAlpha = 0.34;
      oval(pen, '#2a1020', x + x * 0.05, y + 8 + sway * 0.08, wide + sway * 0.4, 19 + sway * 0.25);
      pen.globalAlpha = 1;
    }
    if (this.guest !== null) at(pen, GUEST.x, GUEST.y, () => drawGuest(pen, time, this.guest ?? 1));
    at(pen, PETS.pudding.x, PETS.pudding.y, () => drawPudding(pen, pets.pudding, moment));
    at(pen, PETS.nutmeg.x, PETS.nutmeg.y, () => drawNutmeg(pen, pets.nutmeg, moment));
    at(pen, PETS.fig.x, PETS.fig.y, () => drawFig(pen, pets.fig, moment));
    drawYarn(pen, this.yarn.x, YARN_Y, this.yarn.turn, Yarn.RADIUS, Yarn.HOME);
    for (const { toss } of this.tosses) {
      const { x, y, turn } = toss.place;
      at(pen, x, y, () => drawBiscuit(pen), turn);
    }
  }

  /** What gives light, drawn after the dark. */
  drawLight(pen: Pen, now: Date): void {
    drawOutside(pen, this.time, this.panda.through, this.sleigh.through, now);
    drawCandles(pen, this.time);
    drawTreeLights(pen, this.time, this.show, this.calm ? 0 : this.glitter.out);
    drawBulbs(pen, this.lit, this.time, this.guestHere, (x) => STOCKINGS.some((hook, i) => Math.abs(x - hook) < 30 && this.peeks[i]!.out > 0.3));
    pen.save();
    pen.beginPath();
    pen.rect(-EDGE, -900, EDGE * 2, 900);
    pen.clip();
    this.fire.drawSparks(pen);
    pen.restore();
    pen.textAlign = 'center';
    for (const mote of this.motes) {
      pen.globalAlpha = Math.min(1, mote.life * 6, (1 - mote.life) * 2) * 0.9;
      pen.fillStyle = mote.text === 'z' ? '#ffe9c4' : '#ff8f86';
      pen.font = `italic ${mote.size * (0.7 + mote.life * 0.5)}px Fondamento, Georgia, serif`;
      pen.fillText(mote.text, mote.x, mote.y);
    }
    pen.globalAlpha = 1;
  }
}

const SHADE = 256;
/** How far from the fire the picture of its light reaches, in room units. */
const REACH = 1300;
const HEART = { x: 0, y: -90 } as const;

function gradient(stops: readonly (readonly [number, string])[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHADE;
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  const round = pen.createRadialGradient(SHADE / 2, SHADE / 2, 0, SHADE / 2, SHADE / 2, SHADE / 2);
  for (const [stop, colour] of stops) round.addColorStop(stop, colour);
  pen.fillStyle = round;
  pen.fillRect(0, 0, SHADE, SHADE);
  return canvas;
}

/** The room as a picture: painted once, lit again for every frame. */
export class Stage {
  private readonly painted = document.createElement('canvas');
  private key = '';
  private readonly dark = gradient([
    [0, '#ffffff'],
    [0.14, '#fff6e6'],
    [0.26, '#f2c79c'],
    [0.42, '#b98078'],
    [0.62, '#7f5c78'],
    [0.85, '#57466f'],
    [1, '#4a3d68'],
  ]);
  private readonly warm = gradient([
    [0, 'rgb(255 170 80 / 0.42)'],
    [0.12, 'rgb(255 140 60 / 0.24)'],
    [0.32, 'rgb(255 110 50 / 0.09)'],
    [0.6, 'rgb(255 90 50 / 0)'],
  ]);

  /**
   * Draw the part of the room from `left`, `top` that is `w` by `h` units.
   * `scale` is device pixels to a unit.
   */
  draw(pen: Pen, scene: Scene, left: number, top: number, w: number, h: number, scale: number, now: Date): void {
    const from = Math.min(-EDGE, -w / 2) - 10;
    const key = `${top} ${w} ${h} ${scale}`;
    if (key !== this.key) {
      this.key = key;
      this.painted.width = Math.ceil(-from * 2 * scale);
      this.painted.height = Math.ceil(h * scale);
      const brush = this.painted.getContext('2d');
      brush?.setTransform(scale, 0, 0, scale, -from * scale, -top * scale);
      if (brush) paintRoom(brush, from, top, -from, top + h);
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(this.painted, Math.round((from - left) * scale), 0);
    pen.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
    scene.drawLife(pen, now);

    const reach = REACH * (0.94 + (scene.fire.glow - 1) * 0.5);
    pen.globalCompositeOperation = 'multiply';
    pen.drawImage(this.dark, HEART.x - reach, HEART.y - reach, reach * 2, reach * 2);
    // Past the reach of the light it is as dark as at its edge.
    pen.fillStyle = '#4a3d68';
    const right = left + w;
    const bottom = top + h;
    if (left < -reach) pen.fillRect(left, top, -reach - left, h);
    if (right > reach) pen.fillRect(reach, top, right - reach, h);
    if (top < HEART.y - reach) pen.fillRect(Math.max(left, -reach), top, Math.min(right, reach) - Math.max(left, -reach), HEART.y - reach - top);
    if (bottom > HEART.y + reach) pen.fillRect(left, HEART.y + reach, w, bottom - HEART.y - reach);
    pen.globalCompositeOperation = 'lighter';
    pen.globalAlpha = clamp(0.6 + (scene.fire.glow - 1) * 1.1);
    pen.drawImage(this.warm, HEART.x - REACH, HEART.y - REACH, REACH * 2, REACH * 2);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
    scene.drawLight(pen, now);
  }
}

/** Clickable things, from the back of the room to the front, as boxes in the room. */
export interface Spot {
  readonly id: Find | 'portrait' | `stocking-${number}`;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const SPOTS: readonly Spot[] = [
  { id: 'window', name: 'Look out of the window', x: -704, y: -460, w: 224, h: 220 },
  { id: 'tree', name: 'Change the tree lights', x: 400, y: -540, w: 320, h: 560 },
  { id: 'portrait', name: 'Look at the painting', x: -100, y: -586, w: 200, h: 156 },
  { id: 'clock', name: 'Strike the clock', x: 82, y: -440, w: 100, h: 88 },
  { id: 'soot', name: 'Pet Soot the cat', x: -284, y: -430, w: 188, h: 88 },
  { id: 'stocking-0', name: 'Feel the first stocking', x: -326, y: -314, w: 62, h: 104 },
  { id: 'stocking-1', name: 'Feel the second stocking', x: -262, y: -314, w: 62, h: 104 },
  { id: 'kitten', name: 'Feel the lumpy stocking', x: 194, y: -314, w: 62, h: 104 },
  { id: 'stocking-3', name: 'Feel the last stocking', x: 258, y: -314, w: 62, h: 104 },
  { id: 'fire', name: 'Put a log on the fire', x: -160, y: -262, w: 320, h: 262 },
  { id: 'treats', name: 'Toss a biscuit from the jar', x: 198, y: -44, w: 76, h: 78 },
  { id: 'cookies', name: 'Take a cookie', x: -412, y: -92, w: 126, h: 76 },
  { id: 'pudding', name: 'Pet Pudding the dog', x: -322, y: 18, w: 330, h: 126 },
  { id: 'nutmeg', name: 'Pet Nutmeg the cat', x: 60, y: -26, w: 144, h: 158 },
  { id: 'fig', name: 'Pet Fig the dog', x: 72, y: 142, w: 300, h: 78 },
  { id: 'yarn', name: 'Roll the yarn', x: Yarn.HOME - 28, y: YARN_Y - 28, w: 56, h: 56 },
];
