import { ACROSS, extras, gather, gatherEnding, HOUSE, type Actor } from './crowd';
import { DAYS } from './gifts';
import { LOOKOUT, paintFront, paintHouse, paintSky, type Look } from './house';
import { fill, INK, line, oval, SPRITES, wing, type Name, type Pen } from './sprites';

/** What has to be on the screen, in scene units. */
const VIEW = { left: 160, top: 34, right: 1056, bottom: 786 } as const;
/** Seconds that a delivery may take to come in. */
const RUSH = 3.4;
const POP = 0.45;
const FLAKES = 90;
/** A beat of the concert. */
export const BEAT = 0.46;
const DOOR = { x: 838, y: HOUSE.ground + 40 } as const;

interface Member {
  readonly actor: Actor;
  /** When it comes in, in the scene's own time. */
  readonly born: number;
  /** When it was last poked. */
  poked: number;
}
interface Pose {
  x: number;
  y: number;
  turn: number;
  step: number;
  left: boolean;
}

/** Draws the house and moves whoever is in it. */
export class Scene {
  private readonly pen: Pen;
  private readonly sky = document.createElement('canvas');
  private readonly house = document.createElement('canvas');
  private readonly stamps = new Map<string, HTMLCanvasElement>();
  private members: Member[] = [];
  private look: Look = { day: 0, marks: [], ending: null };
  private scale = 1;
  private origin = { x: 0, y: 0 };
  private time = 0;
  private stale = true;
  /** The panda is at the door from this time. */
  private knock = -Infinity;
  /** When the first note of the concert sounds. */
  private downbeat = 0;
  /** One picture instead of a moving one. */
  private still = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const pen = canvas.getContext('2d');
    if (!pen) throw new Error('This browser cannot draw');
    this.pen = pen;
  }

  /** Show the house as it is. With `arrive`, what is new comes in through the door. Returns who does, and when. */
  show(look: Look, arrive: boolean): { readonly name: Name; readonly after: number }[] {
    this.look = look;
    this.stale = true;
    const actors = [...(look.ending ? gatherEnding(look.ending) : gather(look.day))];
    if (!look.ending || look.ending === 'yes' || look.ending === 'deeds' || look.ending === 'concert' || look.ending === 'farm') actors.push(...extras(look.marks));
    const fresh = (actor: Actor): boolean => arrive && !this.still && actor.day === look.day && !look.ending;
    const coming = actors.filter(fresh).reverse();
    const gap = Math.min(0.22, RUSH / Math.max(1, coming.length));
    const start = this.time + 0.7;
    const order = new Map(coming.map((actor, i) => [actor, i]));
    this.members = actors
      .map((actor) => ({ actor, born: order.has(actor) ? start + order.get(actor)! * gap : -Infinity, poked: -Infinity }))
      .sort((a, b) => a.actor.y - b.actor.y);
    // On its way in for the last day, and still there when it is over.
    this.knock = arrive && !look.ending && !this.still ? this.time : -Infinity;
    return coming.map(({ name }, i) => ({ name, after: 0.7 + i * gap }));
  }

  /** How many presents have still to come through the door. */
  get waiting(): number {
    return this.members.filter(({ actor, born }) => born > this.time && actor.name !== 'cow').length;
  }

  /** Stand still, or stop doing so. Whoever was on the way in is in. */
  rest(still: boolean): void {
    this.still = still;
    if (!still) return;
    this.members = this.members.map((member) => ({ ...member, born: -Infinity }));
    this.knock = -Infinity;
  }

  /** The band starts in this many seconds. */
  cue(seconds: number): void {
    this.downbeat = this.time + seconds;
  }

  resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    const dense = Math.min(2, devicePixelRatio || 1);
    const wide = Math.max(1, Math.round(clientWidth * dense));
    const tall = Math.max(1, Math.round(clientHeight * dense));
    this.scale = Math.min(wide / (VIEW.right - VIEW.left), tall / (VIEW.bottom - VIEW.top));
    this.origin = {
      x: wide / 2 - ((VIEW.left + VIEW.right) / 2) * this.scale,
      y: tall - VIEW.bottom * this.scale - (tall - (VIEW.bottom - VIEW.top) * this.scale) * 0.4,
    };
    for (const canvas of [this.canvas, this.sky, this.house]) {
      canvas.width = wide;
      canvas.height = tall;
    }
    this.stamps.clear();
    this.stale = true;
  }

  /** The letters on the signs change once the font has loaded. */
  refresh(): void {
    this.stale = true;
  }

  advance(seconds: number): void {
    this.time += seconds;
  }

  /** Somebody at this point of the canvas, in CSS pixels. They notice. */
  poke(x: number, y: number): { readonly name: Name; readonly look: number } | null {
    const dense = this.canvas.width / Math.max(1, this.canvas.clientWidth);
    const at = { x: (x * dense - this.origin.x) / this.scale, y: (y * dense - this.origin.y) / this.scale };
    if (this.pandaHere() && Math.abs(at.x - DOOR.x) < 30 && at.y > DOOR.y - 98 && at.y < DOOR.y + 6) return { name: 'panda', look: 0 };
    for (const member of [...this.members].reverse()) {
      if (member.born > this.time) continue;
      const { side, up, down } = SPRITES[member.actor.name];
      const pose = this.pose(member);
      if (Math.abs(at.x - pose.x) > side * 0.8 || at.y < pose.y - up || at.y > pose.y + down + 4) continue;
      member.poked = this.time;
      return member.actor;
    }
    return null;
  }

  draw(): void {
    const { pen, canvas } = this;
    if (this.stale) this.paint();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(this.sky, 0, 0);
    this.aim(pen);
    this.snow(pen);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(this.house, 0, 0, canvas.width, canvas.height);
    this.aim(pen);
    if (this.look.ending !== 'walruses') this.lookout(pen);
    for (const member of this.members) this.drawMember(pen, member);
    this.water(pen);
    paintFront(pen, this.look);
    if (this.pandaHere()) this.drawPanda(pen);
    this.ending(pen);
  }

  private aim(pen: Pen): void {
    pen.setTransform(this.scale, 0, 0, this.scale, this.origin.x, this.origin.y);
  }

  private paint(): void {
    this.stale = false;
    const sky = this.sky.getContext('2d')!;
    this.aim(sky);
    paintSky(sky);
    const house = this.house.getContext('2d')!;
    house.setTransform(1, 0, 0, 1, 0, 0);
    house.clearRect(0, 0, this.house.width, this.house.height);
    this.aim(house);
    paintHouse(house, this.look);
  }

  /** Each sprite is painted once for each size, and then only copied. */
  private stamp(name: Name, look: number, step: number): HTMLCanvasElement {
    const sprite = SPRITES[name];
    const key = `${name} ${look % sprite.looks} ${step}`;
    let stamp = this.stamps.get(key);
    if (!stamp) {
      stamp = document.createElement('canvas');
      stamp.width = Math.ceil(sprite.side * 2 * this.scale);
      stamp.height = Math.ceil((sprite.up + sprite.down) * this.scale);
      const pen = stamp.getContext('2d')!;
      pen.setTransform(this.scale, 0, 0, this.scale, sprite.side * this.scale, sprite.up * this.scale);
      sprite.paint(pen, look % sprite.looks, step);
      if (step > 1) wing(pen, sprite.up, step);
      this.stamps.set(key, stamp);
    }
    return stamp;
  }

  private put(pen: Pen, name: Name, look: number, { x, y, turn, step, left }: Pose, size = 1): void {
    const { side, up, down } = SPRITES[name];
    pen.save();
    pen.translate(x, y);
    if (turn) pen.rotate(turn);
    pen.scale(left ? -size : size, size);
    pen.drawImage(this.stamp(name, look, step), -side, -up, side * 2, up + down);
    pen.restore();
  }

  /** Where somebody is now, and how they are standing. */
  private pose({ actor, poked }: Member): Pose {
    const { x, y, phase, habit, left } = actor;
    const pose: Pose = { x, y, turn: 0, step: 0, left };
    if (this.still) {
      // One good picture, with the lords in the air.
      if (habit === 'leap') return { ...pose, y: y - 14 - phase * 24, step: 1 };
      return habit === 'fly' ? this.flight(actor, 6) : { ...pose, step: phase > 0.5 ? 1 : 0 };
    }
    const concert = this.look.ending === 'concert';
    const t = this.time + phase * 40;
    if (habit === 'fly') return this.flight(actor, this.time);
    if (concert) {
      const beat = (this.time - this.downbeat) / BEAT + (actor.name === 'cow' || actor.name === 'drummer' ? 0 : 0.5);
      pose.y -= Math.abs(Math.sin(beat * Math.PI)) * (habit === 'hang' ? 2 : 7);
      pose.step = Math.abs(Math.floor(beat)) % 2;
      pose.left = habit === 'dance' ? Math.floor(beat / 4) % 2 === 0 : left;
      if (habit !== 'leap') return pose;
      pose.y = y;
    }
    switch (habit) {
      case 'perch':
        pose.step = t % 4.6 < 0.5 ? 1 : 0;
        pose.y -= t % 7.3 < 0.3 ? 5 : 0;
        pose.left = Math.floor(t / 11) % 2 === 0;
        break;
      case 'hang':
        pose.turn = Math.sin(t * 1.7) * 0.16;
        break;
      case 'potter': {
        // Walks a little, stops to look at something, and walks back.
        const part = (t * 0.16) % 2;
        const there = Math.min(1, (part % 1) * 2.2);
        const far = 11;
        pose.x += (part < 1 ? there : 1 - there) * far - far / 2;
        pose.left = part >= 1;
        const walking = there < 1;
        pose.step = walking && Math.floor(t * 7) % 2 ? 1 : 0;
        if (walking) pose.y -= Math.abs(Math.sin(t * 11)) * 2;
        break;
      }
      case 'float':
        pose.x += Math.sin(t * 0.4) * 16;
        pose.y += Math.sin(t * 1.5) * 2;
        pose.left = Math.cos(t * 0.4) < 0;
        break;
      case 'stand':
        pose.step = t % 3.2 < 0.6 ? 1 : 0;
        break;
      case 'dance':
        pose.x += Math.sin(t * 1.9) * 9;
        pose.y -= Math.abs(Math.sin(t * 3.8)) * 4;
        pose.step = Math.floor(t * 1.2) % 2;
        pose.left = Math.floor(t / 1.65) % 2 === 0;
        break;
      case 'leap': {
        const part = (t * 0.75) % 1.35;
        if (part < 1) {
          pose.y -= Math.sin(part * Math.PI) * (26 + phase * 40);
          pose.step = part > 0.12 && part < 0.88 ? 1 : 0;
        }
        break;
      }
      case 'play':
        pose.step = Math.floor(t * (actor.name === 'drummer' ? 6 : 2.4)) % 2;
        pose.y -= pose.step * 1.5;
        break;
    }
    const since = this.time - poked;
    if (since < 0.5) pose.y -= Math.sin((since / 0.5) * Math.PI) * 18;
    return pose;
  }

  /** Up through the roof and round over the chimney, in a long ribbon. */
  private flight({ phase, look, name }: Actor, time: number): Pose {
    const angle = time * (0.5 + phase * 0.12) + phase * Math.PI * 2 * 7;
    const wide = 120 + ((phase * 977) % 1) * 420;
    const x = 590 + Math.cos(angle) * wide;
    const y = 170 - ((phase * 613) % 1) * 150 + Math.sin(angle) * 90 + (name === 'swan' ? 40 : 0);
    return { x, y, turn: Math.sin(time * 3 + look) * 0.12, step: 2 + (Math.floor(time * 6 + phase * 9) % 2), left: Math.sin(angle) > 0 };
  }

  private drawMember(pen: Pen, member: Member): void {
    const { actor, born } = member;
    const age = this.time - born;
    if (age < 0) return;
    const pose = this.pose(member);
    if (age < POP) {
      const part = age / POP;
      // Lands a little too big, and settles.
      const size = 1 + 2.7 * (part - 1) ** 3 + 1.7 * (part - 1) ** 2;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + actor.phase * 6;
        oval(pen, INK.white, actor.x + Math.cos(angle) * 34 * part, actor.y - 18 + Math.sin(angle) * 26 * part, 6 * (1 - part));
      }
      pose.y -= (1 - part) * 26;
      this.put(pen, actor.name, actor.look, pose, Math.max(0, size));
    } else this.put(pen, actor.name, actor.look, pose, actor.habit === 'fly' ? 0.72 : 1);
  }

  private snow(pen: Pen): void {
    const wide = 1800;
    const tall = 1100;
    pen.fillStyle = INK.white;
    for (let i = 0; i < FLAKES; i++) {
      const size = 2 + (i % 4) * 0.9;
      const y = (i * 137.5 + this.time * (18 + size * 9)) % tall;
      const x = (i * 311.7 + Math.sin(this.time * 0.6 + i) * 14) % wide;
      pen.beginPath();
      pen.arc(x - 320, y - 330, size, 0, Math.PI * 2);
      pen.fill();
    }
  }

  /** The green hat across the road, watching for the post. */
  private lookout(pen: Pen): void {
    const { x, y, wide, tall } = LOOKOUT;
    pen.fillStyle = INK.yellow;
    pen.fillRect(x, y, wide, tall);
    if (this.look.ending !== 'twenty-one') {
      pen.save();
      pen.beginPath();
      pen.rect(x, y, wide, tall);
      pen.clip();
      this.put(pen, 'hat', 0, { x: x + wide / 2 + Math.sin(this.time * 0.35) * 9, y: y + tall + 26, turn: 0, step: 0, left: true });
      pen.restore();
    }
    pen.strokeStyle = INK.white;
    pen.lineWidth = 6;
    pen.strokeRect(x, y, wide, tall);
    pen.fillStyle = INK.white;
    pen.fillRect(x - 8, y + tall, wide + 16, 8);
  }

  private water(pen: Pen): void {
    if (this.look.day < 7 || this.look.ending === 'walruses') return;
    const { water, bottom } = HOUSE;
    pen.globalAlpha = 0.45;
    pen.fillStyle = INK.blue;
    pen.fillRect(210, water + 62, 540, bottom - water - 62);
    pen.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
      const x = 226 + ((i * 97 + (this.still ? 0 : this.time * 9)) % 470);
      pen.save();
      pen.translate(x, water + 14 + i * 12);
      line(pen, INK.white, 2, 'M0 0q8-5 16 0t16 0');
      pen.restore();
    }
  }

  private pandaHere(): boolean {
    const { day, ending } = this.look;
    if (ending) return ending === 'concert';
    return day === DAYS || (this.time - this.knock < 6 && !this.still);
  }

  private drawPanda(pen: Pen): void {
    const since = this.time - this.knock;
    const { day, ending } = this.look;
    const stays = day === DAYS || ending !== null;
    // In from the right, and off again once everything is inside.
    const away = Math.max(0, 1 - since / 0.6) + (stays ? 0 : Math.max(0, since - 4.6) / 1.2);
    const walking = away > 0;
    const x = DOOR.x + away * 420;
    const step = this.still ? 0 : walking ? Math.floor(this.time * 8) % 2 : this.time % 2.4 < 0.5 ? 1 : 0;
    this.put(pen, 'panda', 0, { x, y: DOOR.y - (walking ? Math.abs(Math.sin(this.time * 13)) * 4 : 0), turn: 0, step, left: since < 4.6 || stays });
  }

  private ending(pen: Pen): void {
    const { ending } = this.look;
    if (ending !== 'yes' && ending !== 'twenty-one' && ending !== 'concert') return;
    const x = ending === 'yes' ? 858 : (ACROSS.left + ACROSS.right) / 2;
    for (let i = 0; i < (ending === 'concert' ? 14 : 5); i++) {
      const age = ((this.still ? 0.3 : this.time * 0.35) + i * 0.217) % 1;
      pen.save();
      pen.globalAlpha = Math.min(1, (1 - age) * 3);
      if (ending === 'concert') {
        pen.translate(230 + ((i * 137) % 520) + Math.sin(age * 6 + i) * 14, 240 - age * 250);
        const colour = [INK.yellow, INK.white, INK.pink][i % 3]!;
        oval(pen, colour, -5, 0, 7, 5, -0.4);
        line(pen, colour, 3, 'M1-1v-26q10 3 9 12');
      } else {
        pen.translate(x + Math.sin(age * 5 + i * 2) * 22, HOUSE.ground - 44 - age * 90);
        pen.scale(1.1, 1.1);
        fill(pen, INK.red, 'M0 8q-13-9-10-17 6-6 10 1 4-7 10-1 3 8-10 17z');
      }
      pen.restore();
    }
  }
}
