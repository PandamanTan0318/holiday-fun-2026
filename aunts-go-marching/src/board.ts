import type { Battle, Happening, Placed, Visitor } from './battle';
import { BABY_HOLD, BABY_REST } from './battle';
import { Crayon, INK, type Pen } from './crayon';
import { drawBaby, drawHide, drawKiss } from './figures';
import { ACROSS, along, DOWN, lengthOf, type House, type Spot } from './houses';
import { drawShot, drawStuff, drawThing } from './props';
import { Sprites } from './sprites';
import { at, type ThingId } from './things';

const GREETINGS = ['Haven’t you grown!', 'Give us a kiss!', 'Look at you!', 'Come here, you!', 'Where’s my favourite?', 'Coo-ee!', 'Only us!', 'Let me see you!', 'Ooh, those cheeks!', 'Is that you hiding?'];

interface Effect {
  readonly what: 'gone' | 'words' | 'splat' | 'kiss';
  readonly x: number;
  readonly y: number;
  readonly lasts: number;
  readonly who?: Visitor;
  readonly text?: string;
  readonly colour?: string;
  readonly size?: number;
  age: number;
}
export interface Hand {
  readonly armed: ThingId | null;
  readonly over: Spot | null;
  readonly picked: Placed | null;
  /** Where the arrow keys have got to. */
  readonly cursor: Spot | null;
}

/** The plan of the house, in felt-tip on squared paper. */
export class Board {
  private readonly pen: Pen;
  private readonly sprites = new Sprites();
  private readonly paper = document.createElement('canvas');
  private house!: House;
  private tall = false;
  private tile = 40;
  private left = 0;
  private top = 0;
  private effects: Effect[] = [];
  private greeting: { who: Visitor; text: string; age: number } | null = null;
  private greeted = 0;
  private time = 0;
  /** Off when somebody has asked for less movement. */
  lively = true;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
  }

  show(house: House): void {
    this.house = house;
    this.effects = [];
    this.greeting = null;
    this.fit();
  }

  fit(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h || !this.house) return;
    const size = (across: number, down: number): number => Math.min(w / (across + 0.7), h / (down + 0.9));
    this.tall = size(DOWN, ACROSS) > size(ACROSS, DOWN);
    const [across, down] = this.tall ? [DOWN, ACROSS] : [ACROSS, DOWN];
    this.tile = size(across, down);
    this.left = (w - across * this.tile) / 2;
    this.top = (h - down * this.tile) / 2 + this.tile * 0.12;
    const sharp = Math.min(2.5, devicePixelRatio || 1);
    for (const canvas of [this.canvas, this.paper]) {
      canvas.width = Math.round(w * sharp);
      canvas.height = Math.round(h * sharp);
    }
    this.sprites.resize(this.tile, sharp);
    this.plan(w, h, sharp);
  }
  /** The lettering has arrived. */
  relabel(): void {
    this.sprites.forget();
    this.fit();
  }

  /** The middle of a tile on the screen. */
  private at(x: number, y: number): [number, number] {
    const [across, down] = this.tall ? [y, x] : [x, y];
    return [this.left + (across + 0.5) * this.tile, this.top + (down + 0.5) * this.tile];
  }
  /** The tile under a point on the page, and how far down it that is. */
  tileAt(clientX: number, clientY: number): { spot: Spot; down: number; under: Spot } | null {
    const { left, top } = this.canvas.getBoundingClientRect();
    const across = (clientX - left - this.left) / this.tile;
    const down = (clientY - top - this.top) / this.tile;
    const [columns, rows] = this.tall ? [DOWN, ACROSS] : [ACROSS, DOWN];
    if (across < 0 || down < 0 || across >= columns || down >= rows) return null;
    const turn = (a: number, d: number): Spot => (this.tall ? [d, a] : [a, d]);
    return { spot: turn(Math.floor(across), Math.floor(down)), down: down % 1, under: turn(Math.floor(across), Math.floor(down) + 1) };
  }
  /** One step on the screen, as one on the plan. */
  turn(dx: number, dy: number): Spot {
    return this.tall ? [dy, dx] : [dx, dy];
  }

  private plan(w: number, h: number, sharp: number): void {
    const { house, tile } = this;
    const pen = this.paper.getContext('2d')!;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.fillStyle = '#fdfeff';
    pen.fillRect(0, 0, w, h);
    pen.strokeStyle = '#bcd6f2';
    pen.lineWidth = 1;
    pen.beginPath();
    for (let x = this.left % (tile / 2); x < w; x += tile / 2) {
      pen.moveTo(x, 0);
      pen.lineTo(x, h);
    }
    for (let y = this.top % (tile / 2); y < h; y += tile / 2) {
      pen.moveTo(0, y);
      pen.lineTo(w, y);
    }
    pen.stroke();
    pen.save();
    pen.translate(this.left, this.top);
    pen.scale(tile / 100, tile / 100);
    this.carpet(new Crayon(pen, 5));
    this.walls(new Crayon(pen, 9));
    pen.restore();
    // The name goes at the top, if the picture has left any room there.
    const size = Math.min(52, this.top * 0.62);
    if (size > 20) {
      const c = new Crayon(pen, 3);
      c.words(house.name, w / 2, this.top / 2 - 2, size, '#d42f2a', -0.012);
    }
    // Which way they come, and who is at the end of it.
    for (const way of house.ways) {
      for (let gone = 1.5; gone < lengthOf(way) - 1; gone += 2) {
        const { x, y, dx, dy } = along(way, gone);
        const [px, py] = this.at(x, y);
        const [ax, ay] = this.turn(dx, dy);
        pen.save();
        pen.translate(px, py);
        pen.rotate(Math.atan2(ay, ax));
        pen.scale(tile / 100, tile / 100);
        pen.globalAlpha = 0.32;
        new Crayon(pen, gone).line([[-8, -14], [7, 0], [-8, 14]], INK, 5, true);
        pen.restore();
      }
    }
  }

  private carpet(c: Crayon): void {
    const tiles = new Set<string>();
    for (const way of this.house.ways) {
      for (let gone = 0; gone <= lengthOf(way); gone++) {
        const { x, y } = along(way, gone);
        tiles.add(this.tall ? `${y},${x}` : `${x},${y}`);
      }
    }
    for (const key of tiles) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      c.box(x * 100 - 1, y * 100 - 1, 102, 102, this.house.carpet, { line: 0, lean: (x + y) % 2 ? 0.12 : 0.38 });
    }
    for (const key of tiles) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      const edges = [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]] as const;
      for (const [dx, dy, ax, ay, bx, by] of edges) {
        if (tiles.has(`${x + dx},${y + dy}`)) continue;
        c.line([[(x + ax) * 100, (y + ay) * 100], [(x + bx) * 100, (y + by) * 100]], INK, 4);
      }
    }
  }

  private walls(c: Crayon): void {
    const [w, h] = this.tall ? [DOWN * 100, ACROSS * 100] : [ACROSS * 100, DOWN * 100];
    // Gaps where the doors are.
    const doors = this.house.ways.map((way): Spot => {
      const [x, y] = way[0]!;
      return this.tall ? [y, x] : [x, y];
    });
    const wall = (ax: number, ay: number, bx: number, by: number): void => {
      c.line([[ax, ay], [(ax + bx) / 2, (ay + by) / 2], [bx, by]], INK, 9, true);
      c.line([[ax + 3, ay + 3], [(ax + bx) / 2, (ay + by) / 2 - 2], [bx - 2, by + 2]], INK, 3, true);
    };
    const side = (long: number, gaps: readonly number[], draw: (from: number, to: number) => void): void => {
      let from = -6;
      for (const gap of [...gaps].sort((a, b) => a - b)) {
        draw(from, gap * 100);
        from = gap * 100 + 100;
      }
      draw(from, long + 6);
    };
    side(w, doors.filter(([, y]) => y < 0).map(([x]) => x), (a, b) => wall(a, -6, b, -6));
    side(w, doors.filter(([, y]) => y * 100 >= h).map(([x]) => x), (a, b) => wall(a, h + 6, b, h + 6));
    side(h, doors.filter(([x]) => x < 0).map(([, y]) => y), (a, b) => wall(-6, a, -6, b));
    side(h, doors.filter(([x]) => x * 100 >= w).map(([, y]) => y), (a, b) => wall(w + 6, a, w + 6, b));
  }

  /** Something has happened that is worth a scribble. */
  note(news: Happening): void {
    switch (news.what) {
      case 'arrive':
        if (this.time - this.greeted < 3.5 || news.who.kind === 'bitsy') break;
        this.greeted = this.time;
        this.greeting = { who: news.who, text: news.who.kind === 'nana' ? 'Hello, love.' : GREETINGS[news.who.key % GREETINGS.length]!, age: 0 };
        break;
      case 'content':
        this.effects.push({ what: 'gone', who: news.who, x: news.who.x, y: news.who.y, lasts: 1.1, age: 0 });
        break;
      case 'kiss':
        this.effects.push({ what: 'kiss', x: news.who.x, y: news.who.y, lasts: 1.2, age: 0 });
        break;
      case 'land':
        if (news.shot.stats.splash) this.effects.push({ what: 'splat', x: news.shot.x, y: news.shot.y, lasts: 0.45, age: 0, size: news.shot.stats.splash, colour: news.shot.from.kind === 'album' ? '#7fb8e6' : '#d6336c' });
        break;
      case 'waltz':
        this.effects.push({ what: 'words', x: news.thing.x, y: news.thing.y, lasts: 1.2, age: 0, text: 'one two three', colour: '#8b5bc4' });
    }
    if (this.effects.length > 60) this.effects.splice(0, this.effects.length - 60);
  }
  say(x: number, y: number, text: string, colour = INK): void {
    this.effects.push({ what: 'words', x, y, lasts: 1.2, age: 0, text, colour });
  }

  draw(battle: Battle, hand: Hand, seconds: number): void {
    const { pen, tile, sprites } = this;
    this.time += seconds;
    const sharp = sprites.sharp;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(this.paper, 0, 0);
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.lineCap = 'round';
    const boil = this.lively ? Math.floor(this.time * 2.5) % 2 : 0;
    this.squares(battle, hand);

    const standing: { y: number; draw: () => void }[] = [];
    const feet = 0.36 * tile;
    for (const [what, x, y] of battle.house.stuff) {
      const [px, py] = this.at(x, y);
      standing.push({ y: py, draw: () => sprites.put(pen, what, px, py + feet, (inner) => drawStuff(inner, what)) });
    }
    for (const thing of battle.things) {
      const [px, py] = this.at(thing.x, thing.y);
      // A little hop when it does something.
      const since = battle.time - thing.used;
      const hop = this.lively && since < 0.18 ? Math.sin((since / 0.18) * Math.PI) * 0.09 * tile : 0;
      standing.push({
        y: py,
        draw: () => {
          sprites.put(pen, `${thing.kind} ${thing.level} ${thing.branch} ${boil}`, px, py + feet - hop, (inner) => drawThing(inner, thing.kind, thing.level, thing.branch, boil));
          this.marks(thing, px, py + feet);
        },
      });
    }
    const [mx, my] = this.at(...battle.house.ways[0]!.at(-1)!);
    const flinch = this.lively && this.effects.some(({ what, age }) => what === 'kiss' && age < 0.4) ? Math.sin(this.time * 60) * 0.05 * tile : 0;
    standing.push({ y: my - 1, draw: () => sprites.put(pen, `me ${battle.kisses} ${boil}`, mx + flinch, my + feet, (inner) => drawHide(inner, battle.kisses, boil)) });
    const sitting = new Map<number, number>();
    for (const aunt of battle.aunts) {
      const chair = aunt.seat === null ? undefined : battle.things.find(({ key }) => key === aunt.seat);
      const step = this.lively && aunt.held === 0 ? Math.floor(aunt.gone * 3.2) % 2 : 0;
      if (chair) {
        const nth = sitting.get(chair.key) ?? 0;
        sitting.set(chair.key, nth + 1);
        const [px, py] = this.at(chair.x, chair.y);
        const across = nth === 0 ? 0 : nth === 1 ? -0.3 : 0.3;
        standing.push({ y: py + 1 + nth, draw: () => this.aunt(aunt, px + across * tile, py + tile * 0.2, 0, 'sit', battle.time) });
      } else {
        const [px, py] = this.at(aunt.x, aunt.y);
        // Nobody walks exactly in line.
        const [ax, ay] = this.turn(aunt.dy, aunt.dx);
        const aside = (((aunt.key * 7) % 5) - 2) * 0.055 * tile;
        const held = aunt.held > 0;
        standing.push({ y: py + ay * aside, draw: () => this.aunt(aunt, px + ax * aside, py + ay * aside + feet * 0.7, step, held ? 'happy' : 'march', battle.time) });
      }
    }
    standing.sort((a, b) => a.y - b.y);
    for (const { draw } of standing) draw();

    for (const { from, left, x, y } of battle.shots) {
      const [ax, ay] = this.at(from.x, from.y);
      const [bx, by] = this.at(x, y);
      const t = 1 - Math.max(0, left) / 0.28;
      const high = Math.sin(t * Math.PI) * tile * (from.kind === 'trifle' ? 1.1 : 0.5);
      sprites.put(pen, `shot ${from.kind}`, ax + (bx - ax) * t, ay + (by - ay) * t - high - tile * 0.25, (inner) => drawShot(inner, from.kind), [-34, -34, 34, 34]);
    }
    if (battle.baby > BABY_REST - BABY_HOLD) sprites.put(pen, `baby ${boil}`, mx, my - tile * 0.55, (inner) => drawBaby(inner, boil), [-60, -90, 60, 22], 1.25);
    this.scribbles(seconds);
    this.greet(battle, seconds);
  }

  /** Where things can go, and how far they reach. */
  private squares(battle: Battle, { armed, over, picked, cursor }: Hand): void {
    const { pen, tile } = this;
    const box = (x: number, y: number, inset: number): [number, number, number, number] => {
      const [px, py] = this.at(x, y);
      return [px - tile * (0.5 - inset), py - tile * (0.5 - inset), tile * (1 - inset * 2), tile * (1 - inset * 2)];
    };
    if (armed) {
      pen.fillStyle = 'rgba(47, 158, 88, 0.17)';
      for (let x = 0; x < ACROSS; x++) for (let y = 0; y < DOWN; y++) if (battle.isFree(x, y)) pen.fillRect(...box(x, y, 0.06));
    }
    const reach = (x: number, y: number, range: number, good: boolean): void => {
      const [px, py] = this.at(x, y);
      pen.beginPath();
      pen.arc(px, py, range * tile, 0, Math.PI * 2);
      pen.fillStyle = good ? 'rgba(47, 111, 208, 0.13)' : 'rgba(226, 69, 59, 0.13)';
      pen.fill();
      pen.strokeStyle = good ? '#2f6fd0' : '#e2453b';
      pen.lineWidth = 2;
      pen.setLineDash([7, 6]);
      pen.stroke();
      pen.setLineDash([]);
    };
    if (picked) reach(picked.x, picked.y, battle.statsOf(picked).range, true);
    const where = over ?? cursor;
    if (armed && where) {
      const good = battle.isFree(...where);
      reach(...where, at(armed, 1, 0).stats.range, good);
      const [px, py] = this.at(...where);
      pen.globalAlpha = good ? 0.75 : 0.35;
      this.sprites.put(pen, `${armed} 1 0 0`, px, py + 0.36 * tile, (inner) => drawThing(inner, armed, 1, 0));
      pen.globalAlpha = 1;
    }
    if (cursor) {
      pen.strokeStyle = '#e2453b';
      pen.lineWidth = 4;
      pen.strokeRect(...box(...cursor, 0.03));
    }
  }

  private marks(thing: Placed, x: number, y: number): void {
    const { pen, tile } = this;
    if (thing.level === 1) return;
    pen.font = `${tile * 0.27}px "Gochi Hand", cursive`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.strokeStyle = '#fff';
    pen.lineWidth = 4;
    const stars = '★'.repeat(thing.level - 1);
    pen.strokeText(stars, x, y + tile * 0.06);
    pen.fillStyle = '#e07a00';
    pen.fillText(stars, x, y + tile * 0.06);
  }

  private aunt(aunt: Visitor, x: number, y: number, step: number, mood: 'march' | 'sit' | 'happy', now: number): void {
    const { pen, tile, sprites } = this;
    const bob = this.lively && mood === 'march' ? Math.abs(Math.sin(aunt.gone * 10)) * 0.045 * tile : 0;
    sprites.aunt(pen, aunt.kind, x, y - bob, step, mood);
    if (aunt.kind === 'nana' || (aunt.fuss >= aunt.most && now - aunt.touched > 1)) return;
    const wide = tile * (aunt.most > 300 ? 0.8 : 0.5);
    const up = y - tile * (aunt.kind === 'bitsy' ? 0.72 : aunt.kind === 'dot' ? 1.05 : 1.34);
    pen.fillStyle = '#fff';
    pen.strokeStyle = INK;
    pen.lineWidth = Math.max(1.2, tile * 0.03);
    pen.fillRect(x - wide / 2, up, wide, tile * 0.11);
    pen.fillStyle = '#ff5c8a';
    pen.fillRect(x - wide / 2, up, wide * (1 - aunt.fuss / aunt.most), tile * 0.11);
    pen.strokeRect(x - wide / 2, up, wide, tile * 0.11);
  }

  private scribbles(seconds: number): void {
    const { pen, tile, sprites } = this;
    for (const effect of this.effects) {
      effect.age += seconds;
      const t = Math.min(1, effect.age / effect.lasts);
      const [x, y] = this.at(effect.x, effect.y);
      const rise = this.lively ? t * tile * 0.6 : 0;
      pen.globalAlpha = 1 - t * t;
      if (effect.what === 'gone' && effect.who) {
        sprites.aunt(pen, effect.who.kind, x, y + tile * 0.25 - rise * 0.5, 0, 'happy');
        this.label('Lovely!', x, y - tile * 0.9 - rise, tile * 0.32, '#2f9e58');
      } else if (effect.what === 'words') this.label(effect.text!, x, y - tile * 0.5 - rise, tile * 0.34, effect.colour!);
      else if (effect.what === 'splat') {
        pen.globalAlpha *= 0.4;
        pen.fillStyle = effect.colour!;
        pen.beginPath();
        pen.arc(x, y, effect.size! * tile * (this.lively ? 0.4 + 0.6 * Math.sqrt(t) : 1), 0, Math.PI * 2);
        pen.fill();
      } else if (effect.what === 'kiss') {
        const [hx, hy] = this.at(...this.house.ways[0]!.at(-1)!);
        drawKiss(pen, hx, hy - tile * 0.4 - rise, (tile / 34) * (1 + (this.lively ? t : 0.3)), -0.2);
        this.label('MWAH', hx, hy - tile * 1.1 - rise, tile * 0.42, '#e0243c');
      }
      pen.globalAlpha = 1;
    }
    this.effects = this.effects.filter(({ age, lasts }) => age < lasts);
  }
  private label(text: string, x: number, y: number, size: number, colour: string): void {
    const { pen } = this;
    pen.font = `${size}px "Gochi Hand", cursive`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const half = pen.measureText(text).width / 2 + 4;
    const inside = Math.min(Math.max(x, half), this.canvas.clientWidth - half);
    pen.lineWidth = size * 0.26;
    pen.strokeStyle = '#fff';
    pen.strokeText(text, inside, Math.max(size * 0.7, y));
    pen.fillStyle = colour;
    pen.fillText(text, inside, Math.max(size * 0.7, y));
  }

  private greet(battle: Battle, seconds: number): void {
    if (!this.greeting) return;
    const { who, text } = this.greeting;
    this.greeting.age += seconds;
    if (this.greeting.age > 2.4 || !battle.aunts.includes(who)) {
      this.greeting = null;
      return;
    }
    const { pen, tile } = this;
    const [ax, ay] = this.at(who.x, who.y);
    const size = Math.max(13, tile * 0.32);
    pen.font = `${size}px "Gochi Hand", cursive`;
    const wide = pen.measureText(text).width + size;
    const x = Math.min(Math.max(ax, wide / 2 + 3), this.canvas.clientWidth - wide / 2 - 3);
    const above = ay - tile * 1.75 - size > 0;
    const y = above ? ay - tile * 1.75 : ay + tile * 0.75;
    pen.fillStyle = '#fff';
    pen.strokeStyle = INK;
    pen.lineWidth = 2.2;
    pen.beginPath();
    pen.roundRect(x - wide / 2, y - size * 0.75, wide, size * 1.5, size * 0.7);
    pen.fill();
    pen.stroke();
    pen.fillStyle = INK;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(text, x, y + 1);
  }
}
