import { FLOOR, kindOf, type Id } from './cast';
import { ART, type Move, type Part } from './puppets';
import { ACT, type Actor } from './stage';

export type Pen = CanvasRenderingContext2D;

export const CARD = '#1d0a11';
/** How see-through cellophane is. */
const CELLOPHANE = 0.86;
/** What a sprite may cover, in stage units round the feet of a puppet. */
const BOX = { left: -112, top: -232, wide: 224, tall: 252 } as const;
/** Softness of a shadow's edge, in stage units. */
const SOFT = 2.2;

interface Sprite {
  readonly picture: HTMLCanvasElement;
  /** In stage units. */
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly tall: number;
  /** From the pin to the middle, as a direction. */
  readonly hang: readonly [number, number];
}

function canvas(wide: number, tall: number): [HTMLCanvasElement, Pen] {
  const element = document.createElement('canvas');
  element.width = Math.max(1, Math.ceil(wide));
  element.height = Math.max(1, Math.ceil(tall));
  return [element, element.getContext('2d')!];
}

/** Card, with its holes cut and its cellophane stuck on. Also used for scenery. */
export function paintCard(pen: Pen, piece: Pick<Part, 'card' | 'holes' | 'glass' | 'over'>, soft: number, lit = true, card: string = CARD): void {
  pen.save();
  pen.fillStyle = card;
  pen.shadowColor = card;
  pen.shadowBlur = soft;
  pen.fill(new Path2D(piece.card));
  pen.shadowBlur = 0;
  pen.globalCompositeOperation = 'destination-out';
  if (piece.holes) pen.fill(new Path2D(piece.holes));
  for (const [shape] of piece.glass ?? []) pen.fill(new Path2D(shape));
  pen.globalCompositeOperation = 'source-over';
  for (const [shape, colour] of piece.glass ?? []) {
    pen.globalAlpha = CELLOPHANE;
    pen.fillStyle = colour;
    pen.fill(new Path2D(shape));
    if (lit) continue;
    pen.globalAlpha = 0.72;
    pen.fillStyle = card;
    pen.fill(new Path2D(shape));
  }
  pen.globalAlpha = 1;
  pen.fillStyle = card;
  if (piece.over) pen.fill(new Path2D(piece.over));
  pen.restore();
}

/** Every puppet, cut out once for the size of the screen and then copied. */
export class Workshop {
  private scale = 0;
  private readonly made = new Map<string, readonly Sprite[]>();

  sized(scale: number): this {
    if (scale !== this.scale) this.made.clear();
    this.scale = scale;
    return this;
  }

  sprites(id: Id, lit: boolean): readonly Sprite[] {
    const key = `${id}${lit ? '' : ' dim'}`;
    let sprites = this.made.get(key);
    if (!sprites) {
      sprites = ART[id].parts.map((part) => this.cut(part, lit));
      this.made.set(key, sprites);
    }
    return sprites;
  }

  private cut(part: Part, lit: boolean): Sprite {
    const box = extent(part);
    const { scale } = this;
    const [picture, pen] = canvas(box.wide * scale, box.tall * scale);
    pen.scale(scale, scale);
    pen.translate(-box.x, -box.y);
    paintCard(pen, part, SOFT * scale, lit);
    const pin = part.pin ?? [0, 0];
    const [x, y] = [box.x + box.wide / 2 - pin[0], box.y + box.tall / 2 - pin[1]];
    const long = Math.hypot(x, y) || 1;
    return { picture, ...box, hang: [x / long, y / long] };
  }
}

const extents = new Map<Part, { x: number; y: number; wide: number; tall: number }>();

/** The box that a part fits in, found by looking at a small picture of it. */
function extent(part: Part): { x: number; y: number; wide: number; tall: number } {
  const known = extents.get(part);
  if (known) return known;
  const small = 0.5;
  const [{ width, height }, pen] = canvas(BOX.wide * small, BOX.tall * small);
  pen.scale(small, small);
  pen.translate(-BOX.left, -BOX.top);
  for (const shape of [part.card, part.over ?? '', ...(part.glass ?? []).map(([each]) => each)]) pen.fill(new Path2D(shape));
  const { data } = pen.getImageData(0, 0, width, height);
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  const spare = 5;
  const box = { x: left / small + BOX.left - spare, y: top / small + BOX.top - spare, wide: (right - left) / small + spare * 2, tall: (bottom - top) / small + spare * 2 };
  extents.set(part, box);
  return box;
}

interface Joint {
  turn: number;
  speed: number;
}

const clamp = (value: number, most: number): number => Math.min(most, Math.max(-most, value));

function moved({ beats }: Move, part: number): number {
  if (beats === undefined) return Math.sin(Math.PI * part);
  if (beats === 0) return part * part * (3 - 2 * part);
  return (1 - Math.cos(2 * Math.PI * beats * part)) / 2;
}

/** How one puppet hangs together: it follows an actor, and everything loose follows it. */
export class Rig {
  private readonly joints = new Map<string, Joint>();
  private lean = 0;
  private leaning = 0;
  private stride = 0;
  private pace = 0;
  private facing: number;
  private last: { x: number; y: number; vx: number; vy: number };
  /** 0 when well, 1 when melted. */
  private melt = 0;
  private time = 0;

  constructor(private readonly actor: Actor) {
    this.last = { x: actor.x, y: actor.y, vx: 0, vy: 0 };
    this.facing = actor.dir;
  }

  step(seconds: number): void {
    if (seconds <= 0) return;
    const { actor, last } = this;
    this.time += seconds;
    const vx = clamp((actor.x - last.x) / seconds, 1100);
    const vy = clamp((actor.y - last.y) / seconds, 1100);
    const ax = clamp((vx - last.vx) / seconds, 9000) * actor.dir;
    const ay = clamp((vy - last.vy) / seconds, 9000);
    this.last = { x: actor.x, y: actor.y, vx, vy };

    const grounded = actor.y > FLOOR - 4;
    this.pace += ((grounded ? Math.min(1, Math.abs(vx) / 130) : 0.25) - this.pace) * (1 - Math.exp(-12 * seconds));
    this.stride += grounded ? Math.abs(vx) * seconds * 0.075 : seconds * 9 * Math.min(1, Math.hypot(vx, vy) / 200);
    this.facing += (actor.dir - this.facing) * (1 - Math.exp(-18 * seconds));
    this.melt += ((actor.poorly && actor.id === 'snowman' ? 1 : 0) - this.melt) * (1 - Math.exp(-2.4 * seconds));

    // Swinging on its rod.
    const wanted = clamp(vx * actor.dir * 0.00055, 0.32) + (grounded ? Math.sin(this.stride) * 0.045 * this.pace : 0);
    this.leaning += ((wanted - this.lean) * 130 - this.leaning * 9) * seconds;
    this.lean = clamp(this.lean + this.leaning * seconds, 0.7);

    const { parts, act } = ART[actor.id];
    for (const [i, part] of parts.entries()) {
      if (!part.pin) continue;
      const joint = this.joints.get(part.name) ?? { turn: 0, speed: 0 };
      this.joints.set(part.name, joint);
      const loose = part.loose ?? 0.05;
      const spring = 40 + 260 * (1 - loose);
      const [hx, hy] = this.hangs(i);
      const push = loose * 0.016 * (hy * ax - hx * ay) - loose * this.lean * 40;
      const move = act[part.name];
      const swing = move?.turn && actor.acting > 0 ? move.turn * moved(move, 1 - actor.acting / ACT) : 0;
      // A turn all the way round is not a swing, and would take for ever to come back from.
      const target = (move?.beats === 0 ? 0 : swing) + (part.stride ?? 0) * Math.sin(this.stride) * this.pace;
      joint.speed += ((target - joint.turn) * spring - joint.speed * Math.sqrt(spring) * 0.55 + push) * seconds;
      joint.speed = clamp(joint.speed, 40);
      joint.turn = clamp(joint.turn + joint.speed * seconds, 1.9);
    }
  }

  private hung: readonly (readonly [number, number])[] | null = null;
  private hangs(i: number): readonly [number, number] {
    this.hung ??= ART[this.actor.id].parts.map((part) => {
      const { x, y, wide, tall } = extent(part);
      const pin = part.pin ?? [0, 0];
      const [dx, dy] = [x + wide / 2 - pin[0], y + tall / 2 - pin[1]];
      const long = Math.hypot(dx, dy) || 1;
      return [dx / long, dy / long] as const;
    });
    return this.hung[i]!;
  }

  draw(pen: Pen, workshop: Workshop, shake: number): void {
    const { actor } = this;
    const { flies } = kindOf(actor.id);
    const { parts, act, rod } = ART[actor.id];
    const sprites = workshop.sprites(actor.id, !actor.poorly || actor.id !== 'star');
    const grounded = actor.y > FLOOR - 4;
    const hop = grounded ? Math.abs(Math.sin(this.stride)) * 7 * this.pace : 0;
    const y = actor.y - hop;
    const part = 1 - actor.acting / ACT;

    pen.save();
    pen.translate(actor.x + (actor.pinned && actor.acting > 0 ? Math.sin(this.time * 50) * 3 : 0), y);
    const across = Math.abs(this.facing) < 0.12 ? 0.12 * actor.dir : this.facing;
    pen.scale(across * (1 + this.melt * 0.34), 1 - this.melt * 0.42);

    // What it hangs from, or stands on the end of.
    pen.strokeStyle = CARD;
    pen.globalAlpha = 0.4;
    pen.lineWidth = flies ? 1.4 : 3;
    pen.beginPath();
    if (flies) {
      pen.moveTo(rod[0], rod[1]);
      pen.lineTo(rod[0] * 0.4, -y - 40);
    } else if (actor.held || !grounded) {
      pen.moveTo(rod[0], rod[1]);
      pen.lineTo(rod[0] - this.lean * 60, FLOOR - y + 90);
    }
    pen.stroke();
    pen.globalAlpha = 1;

    pen.translate(rod[0], rod[1]);
    pen.rotate(this.lean + shake * Math.sin(this.time * 34) * 0.03);
    pen.translate(-rod[0], -rod[1]);

    const base = pen.getTransform();
    const placed = new Map<string, DOMMatrix>();
    const names = new Map(parts.map((each) => [each.name, each]));
    const place = (each: Part): DOMMatrix => {
      const known = placed.get(each.name);
      if (known) return known;
      const parent = each.to ? names.get(each.to) : each.name === 'body' ? undefined : names.get('body');
      // Legs stay on the ground when the body bobs.
      let at = parent && !each.stride ? place(parent) : base;
      const move = act[each.name];
      const acting = move && actor.acting > 0;
      if (acting && (move.across || move.up)) at = at.translate((move.across ?? 0) * moved(move, part), -(move.up ?? 0) * moved({ ...move, beats: move.beats || undefined }, part));
      const turn = (this.joints.get(each.name)?.turn ?? 0) + (acting && move.beats === 0 ? (move.turn ?? 0) * moved(move, part) : 0);
      if (each.pin && turn) at = at.translate(each.pin[0], each.pin[1]).rotate((turn * 180) / Math.PI).translate(-each.pin[0], -each.pin[1]);
      placed.set(each.name, at);
      return at;
    };
    for (const [i, each] of parts.entries()) {
      const sprite = sprites[i]!;
      pen.setTransform(place(each));
      pen.drawImage(sprite.picture, sprite.x, sprite.y, sprite.wide, sprite.tall);
    }
    pen.restore();
  }
}
