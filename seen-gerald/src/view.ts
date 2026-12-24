import type { Camera } from './camera';
import { begin, INK, PAINT, SNOW, type Pen } from './ink';
import type { Market, Person } from './market';
import { drawPerson, REACH } from './people';
import { BUST, PROPS, STREET, TREE, type Point, type Prop } from './places';
import { bulbsOf, drawGerald, drawGround, drawHorse, drawPickle, drawPrint, drawProp, lampsOf, roomFor } from './props';

const TAU = Math.PI * 2;
/** Ground is kept in squares this big. */
const TILE = 500;
/** How much smaller the light is painted than the screen. */
const COARSE = 7;
/** Milliseconds a frame may spend on sharpening pictures that are only the wrong size. */
const BUDGET = 7;
/** Frames that a picture is kept for when it is out of sight. */
const KEEP = 240;
const FLAKES = 90;
const HORSES = [PAINT.red, PAINT.blue, PAINT.yellow, PAINT.green] as const;

interface Room {
  readonly side: number;
  readonly up: number;
  readonly down: number;
}
interface Picture {
  canvas: HTMLCanvasElement;
  scale: number;
  seen: number;
}
interface Standing {
  readonly z: number;
  draw(): void;
}

const STILL: readonly { readonly prop: Prop; readonly room: Room }[] = PROPS.map((prop) => ({ prop, room: roomFor(prop) }));
const LAMPS = PROPS.flatMap((prop) => lampsOf(prop).map((lamp) => ({ ...lamp, always: prop.kind === 'brazier' })));
const BULBS = PROPS.flatMap(bulbsOf);

export interface Extras {
  /** Where the pointer's lantern shines when the power is out. */
  readonly lantern: Point | null;
  /** Somewhere to look, and how sure that is. */
  readonly ring: Point | null;
  /** What the keyboard is pointing at. */
  readonly sight: Point | null;
  readonly calm: boolean;
}

/** Paints the market. */
export class View {
  private readonly pen: Pen;
  private readonly shade = document.createElement('canvas');
  private readonly shadePen: Pen;
  private readonly glow: HTMLCanvasElement;
  private readonly pictures = new Map<string, Picture>();
  private frame = 0;
  private spent = 0;
  /** Some pictures are still the wrong size. */
  stale = false;
  private ratio = 1;
  /** Follows how late it is, without jumping. */
  private late = -1;
  private power = -1;
  private party = 0;
  private readonly flakes = Array.from({ length: FLAKES }, () => ({ x: Math.random(), y: Math.random(), size: 1.2 + Math.random() * 2.2 }));

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d', { alpha: false })!;
    this.shadePen = this.shade.getContext('2d')!;
    this.glow = document.createElement('canvas');
    this.glow.width = this.glow.height = 128;
    const pen = this.glow.getContext('2d')!;
    const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    // Laid over the colour of the air, so that light on light stays the colour of light.
    for (const [at, strength] of [[0, 96], [0.3, 78], [0.6, 36], [0.82, 9], [1, 0]] as const) fade.addColorStop(at, `rgb(255 230 178 / ${strength}%)`);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 128, 128);
  }

  /** Forget every picture, for a new crowd or once the lettering has loaded. */
  forget(): void {
    this.pictures.clear();
  }
  /** Take the light of a new evening at once. */
  settle(): void {
    this.late = this.power = -1;
    this.party = 0;
  }
  celebrate(): void {
    this.party = 9;
  }

  resize(wide: number, high: number): void {
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    const [w, h] = [Math.max(1, Math.round(wide * this.ratio)), Math.max(1, Math.round(high * this.ratio))];
    if (this.canvas.width !== w || this.canvas.height !== h) [this.canvas.width, this.canvas.height] = [w, h];
    [this.shade.width, this.shade.height] = [Math.ceil(wide / COARSE) + 1, Math.ceil(high / COARSE) + 1];
  }

  /** Draw something once, and copy it from then on. */
  private picture(key: string, room: Room, wanted: number, paint: (pen: Pen) => void): Picture {
    let picture = this.pictures.get(key);
    if (picture) picture.seen = this.frame;
    if (picture?.scale === wanted) return picture;
    if (picture && this.spent > BUDGET) {
      this.stale = true;
      return picture;
    }
    const start = performance.now();
    picture ??= { canvas: document.createElement('canvas'), scale: wanted, seen: this.frame };
    picture.scale = wanted;
    picture.canvas.width = Math.ceil(room.side * 2 * wanted);
    picture.canvas.height = Math.ceil((room.up + room.down) * wanted);
    const pen = picture.canvas.getContext('2d')!;
    pen.setTransform(wanted, 0, 0, wanted, room.side * wanted, room.up * wanted);
    begin(pen);
    paint(pen);
    this.pictures.set(key, picture);
    this.spent += performance.now() - start;
    return picture;
  }

  private stamp(key: string, room: Room, scale: number, paint: (pen: Pen) => void): void {
    const { canvas, scale: made } = this.picture(key, room, scale, paint);
    this.pen.drawImage(canvas, -room.side, -room.up, canvas.width / made, canvas.height / made);
  }

  draw(market: Market, camera: Camera, seconds: number, { lantern, ring, sight, calm }: Extras): void {
    const { pen, canvas, ratio } = this;
    const k = camera.zoom * ratio;
    // A few sizes only, so that zooming does not paint everything anew at every step.
    const scale = [0.5, 0.75, 1, 1.5, 2, 3, 4].find((step) => step >= k * 0.92) ?? 4;
    const [wide, high] = [canvas.width / ratio, canvas.height / ratio];
    const from = camera.toWorld({ x: 0, y: 0 });
    const to = camera.toWorld({ x: wide, y: high });
    const time = market.time;
    this.frame++;
    this.spent = 0;
    this.stale = false;
    const inView = (x: number, y: number, room: Room): boolean => x + room.side > from.x && x - room.side < to.x && y + room.down > from.y && y - room.up < to.y;
    const place = (): void => pen.setTransform(k, 0, 0, k, -from.x * k, -from.y * k);

    // Under the cards the camera can see past the edge of the ground.
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = SNOW;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    place();
    for (let ty = Math.floor(from.y / TILE); ty * TILE < to.y; ty++) {
      for (let tx = Math.floor(from.x / TILE); tx * TILE < to.x; tx++) {
        const [left, top] = [tx * TILE, ty * TILE];
        const tile = this.picture(`ground ${tx} ${ty}`, { side: TILE / 2, up: 0, down: TILE }, Math.min(2, scale), (inner) => {
          inner.translate(-left - TILE / 2, -top);
          drawGround(inner, left, top, TILE, TILE);
        });
        // A hair too big, or the seams show.
        pen.drawImage(tile.canvas, left, top, TILE + 0.7 / k, TILE + 0.7 / k);
      }
    }
    for (const { x, y } of market.trail()) {
      if (x < from.x || x > to.x || y < from.y || y > to.y) continue;
      pen.save();
      pen.translate(x, y);
      drawPrint(pen);
      pen.restore();
    }

    const standing: Standing[] = [];
    for (const { prop, room } of STILL) {
      if (!inView(prop.x, prop.y, room)) continue;
      const { x, y, z, kind, variant } = prop;
      standing.push({ z, draw: () => {
        pen.translate(x, y);
        this.stamp(`${kind} ${x} ${y}${variant}`, room, Math.min(3, scale), (inner) => drawProp(inner, prop));
      } });
    }
    for (const person of market.people) {
      if (inView(person.x, person.y, REACH)) standing.push({ z: person.z, draw: () => this.drawPerson(person, scale, time, calm) });
    }
    market.pickles.forEach(({ x, y, z, found }) => {
      if (!found) standing.push({ z, draw: () => {
        pen.translate(x, y);
        if (!calm) pen.rotate(Math.sin(time * 1.6 + x) * 0.12);
        begin(pen);
        drawPickle(pen);
      } });
    });
    const { gerald } = market;
    if (market.geraldWanted || market.finished) {
      standing.push({ z: gerald.y, draw: () => {
        pen.translate(gerald.x, gerald.y - (gerald.running ? Math.abs(Math.sin(time * 14)) * 7 : 0));
        pen.scale(gerald.facing, 1);
        begin(pen);
        drawGerald(pen, gerald.running ? time * 28 : 0, market.sightings ? market.loot : null);
      } });
    }
    for (const ball of snowballs(time)) {
      if (!calm) standing.push({ z: ball.z, draw: () => {
        pen.fillStyle = '#fff';
        pen.strokeStyle = INK;
        pen.lineWidth = 1.2;
        pen.beginPath();
        pen.arc(ball.x, ball.y, 4, 0, TAU);
        pen.fill();
        pen.stroke();
      } });
    }
    standing.sort((a, b) => a.z - b.z);
    for (const each of standing) {
      place();
      each.draw();
    }

    this.drawLight(market, camera, from, k, seconds, wide, high, lantern, time);
    place();
    if (ring) this.drawRing(ring, camera.zoom, time);
    if (sight) this.drawSight(sight, camera.zoom);
    if (!calm) this.drawWeather(seconds, wide, high);
    if (this.frame % 60 === 0) for (const [key, { seen }] of this.pictures) if (this.frame - seen > KEEP) this.pictures.delete(key);
  }

  private drawPerson(person: Person, scale: number, time: number, calm: boolean): void {
    const { pen } = this;
    const { look, move, bust, beat, joy, role } = person;
    pen.translate(person.x, person.y);
    pen.scale(person.facing, 1);
    if (move.kind === 'ride') {
      const colour = HORSES[move.phase % HORSES.length]!;
      pen.translate(0, -4);
      this.stamp(`horse ${colour}`, { side: 48, up: 150, down: 36 }, scale, (inner) => drawHorse(inner, colour));
      pen.translate(-2, 4);
    }
    const jumping = joy > 0 && !calm;
    if (jumping) pen.translate(0, -Math.abs(Math.sin(joy * 7 + beat * 3)) * 11);
    else if (!calm) {
      const turn = time * (1.5 + beat) + beat * 40;
      if (move.kind === 'walk') {
        pen.translate(0, -Math.abs(Math.sin(turn * 3)) * 2.6);
        pen.rotate(Math.sin(turn * 3) * 0.05);
      } else if (move.kind === 'skate') pen.rotate(0.09 + Math.sin(turn) * 0.05);
      else if (move.kind === 'fly') pen.rotate(Math.sin(turn) * 0.12);
      else if (!bust) {
        // Shifting from foot to foot, or in time with the band.
        const lively = role === 'band' ? 0.07 : 0.022;
        pen.rotate(Math.sin(role === 'band' ? time * 4.4 : turn) * lively);
        pen.scale(1, 1 + Math.sin(turn * 1.3) * 0.012);
      }
    }
    const up = joy > 0 || move.kind === 'fly';
    this.stamp(`${person.id} ${move.kind}${up ? ' up' : ''}`, REACH, scale, (inner) => {
      if (move.kind === 'fly') drawBalloons(inner);
      if (bust) {
        inner.beginPath();
        inner.rect(-REACH.side, -REACH.up, REACH.side * 2, REACH.up - BUST);
        inner.clip();
      }
      drawPerson(inner, look, { bust, skates: move.kind === 'skate', seated: move.kind === 'ride', arms: up ? 'up' : 'down' });
    });
  }

  private drawLight(market: Market, camera: Camera, from: Point, k: number, seconds: number, wide: number, high: number, lantern: Point | null, time: number): void {
    const { pen, shadePen: soft, shade, ratio } = this;
    const dark = market.evening.twist === 'dark' && !market.finished;
    const ease = this.late < 0 ? 1 : 1 - Math.exp(-1.1 * seconds);
    this.late += (market.lateness - this.late) * ease;
    this.power += ((dark ? 0 : Math.min(1, Math.max(0, market.lateness * 2.4 - 0.4))) - this.power) * ease;
    const { late, power } = this;
    const air = market.evening.twist === 'dark' ? mixed([[0, [74, 84, 142]], [1, [84, 94, 160]]], late) : mixed(DAY, late);
    soft.setTransform(1, 0, 0, 1, 0, 0);
    soft.globalAlpha = 1;
    soft.fillStyle = `rgb(${air.join(' ')})`;
    soft.fillRect(0, 0, shade.width, shade.height);
    const small = camera.zoom / COARSE;
    const shine = (x: number, y: number, reach: number, strength: number): void => {
      const [sx, sy, r] = [(x - from.x) * small, (y - from.y) * small, reach * small];
      if (strength <= 0.01 || sx + r < 0 || sy + r < 0 || sx - r > shade.width || sy - r > shade.height) return;
      soft.globalAlpha = Math.min(1, strength);
      soft.drawImage(this.glow, sx - r, sy - r, r * 2, r * 2);
    };
    const night = Math.min(1, 0.25 + late);
    LAMPS.forEach(({ x, y, reach, always }, i) => shine(x, y, reach, always ? (0.7 + Math.sin(time * 9 + i) * 0.06) * (dark ? 1 : night) : power * 0.85));
    if (night > 0.4 || dark) for (const { look, x, y } of market.people) if (look.holds === 'lantern') shine(x, y - 18, 90, dark ? 0.8 : 0.5);
    if (lantern && dark) {
      shine(lantern.x, lantern.y, 230 / Math.min(1, camera.zoom), 1);
      shine(lantern.x, lantern.y, 130 / Math.min(1, camera.zoom), 0.7);
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.globalCompositeOperation = 'multiply';
    pen.imageSmoothingEnabled = true;
    pen.drawImage(shade, 0, 0, shade.width * COARSE, shade.height * COARSE);
    pen.globalCompositeOperation = 'source-over';
    if (power < 0.02) return;
    // Bulbs are bright whatever the light.
    BULBS.forEach(({ x, y, colour }, i) => {
      const [sx, sy] = [(x - from.x) * k, (y - from.y) * k];
      if (sx < -9 || sy < -9 || sx > wide * ratio + 9 || sy > high * ratio + 9) return;
      const twinkle = 0.65 + 0.35 * Math.sin(time * 2.2 + i * 2.4);
      pen.setTransform(k, 0, 0, k, sx, sy);
      pen.globalAlpha = power * 0.28 * twinkle;
      pen.fillStyle = colour;
      pen.beginPath();
      pen.arc(0, 0, 9, 0, TAU);
      pen.fill();
      pen.globalAlpha = power * twinkle;
      pen.beginPath();
      pen.arc(0, 0, 2.6, 0, TAU);
      pen.fill();
    });
    pen.globalAlpha = 1;
  }

  private drawRing({ x, y }: Point, zoom: number, time: number): void {
    const { pen } = this;
    pen.save();
    pen.translate(x, y);
    pen.rotate(time * 0.25);
    pen.setLineDash([16, 13]);
    for (const [colour, line] of [[INK, 8], ['#ffd23f', 4.5]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = line / zoom;
      pen.beginPath();
      pen.arc(0, 0, 120, 0, TAU);
      pen.stroke();
    }
    pen.restore();
  }

  private drawSight({ x, y }: Point, zoom: number): void {
    const { pen } = this;
    pen.save();
    pen.translate(x, y);
    pen.scale(1 / zoom, 1 / zoom);
    for (const [colour, line] of [['#fff', 7], ['#c8202f', 3]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = line;
      pen.beginPath();
      pen.arc(0, 0, 26, 0, TAU);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        pen.moveTo(dx * 20, dy * 20);
        pen.lineTo(dx * 36, dy * 36);
      }
      pen.stroke();
    }
    pen.restore();
  }

  private drawWeather(seconds: number, wide: number, high: number): void {
    const { pen, ratio } = this;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.fillStyle = '#fff';
    for (const flake of this.flakes) {
      flake.y += (seconds * (16 + flake.size * 14)) / high;
      flake.x += (seconds * Math.sin(flake.y * 9 + flake.size * 5) * 12) / wide;
      if (flake.y > 1) [flake.x, flake.y] = [Math.random(), -0.02];
      pen.beginPath();
      pen.arc(flake.x * wide, flake.y * high, flake.size, 0, TAU);
      pen.fill();
    }
    this.party = Math.max(0, this.party - seconds);
    if (!this.party) return;
    // Paper stars, for as long as everyone is cheering.
    const colours = [PAINT.red, PAINT.yellow, PAINT.green, PAINT.blue, PAINT.pink];
    pen.globalAlpha = Math.min(1, this.party / 2);
    for (let i = 0; i < 110; i++) {
      const fall = ((9 - this.party) * (0.13 + (i % 7) * 0.02) + ((i * 0.618) % 1)) % 1.15;
      pen.save();
      pen.translate((((i * 0.7548) % 1) + Math.sin(fall * 9 + i) * 0.02) * wide, (fall - 0.05) * high);
      pen.rotate(fall * 12 + i);
      pen.fillStyle = colours[i % colours.length]!;
      pen.fillRect(-5, -3, 10, 6 * Math.abs(Math.sin(fall * 20 + i)) + 1);
      pen.restore();
    }
    pen.globalAlpha = 1;
  }

  /** Where the tree is, for looking at it when it lights up. */
  static readonly SHOWPIECE: Point = { x: TREE.x, y: STREET + 560 };
}

type Rgb = readonly [number, number, number];
/** The colour of the air, from the afternoon to the evening. */
const DAY: readonly (readonly [number, Rgb])[] = [[0, [255, 255, 255]], [0.35, [255, 236, 214]], [0.6, [236, 186, 186]], [1, [118, 128, 196]]];
function mixed(stops: readonly (readonly [number, Rgb])[], at: number): number[] {
  const i = Math.max(1, stops.findIndex(([when]) => when >= at));
  const [[a, one], [b, two]] = [stops[i - 1]!, stops[i] ?? stops.at(-1)!];
  const part = Math.min(1, Math.max(0, (at - a) / (b - a || 1)));
  return one.map((value, c) => Math.round(value + (two[c]! - value) * part));
}

/** The snowball fight goes on whatever happens. */
function* snowballs(time: number): Generator<{ x: number; y: number; z: number }> {
  for (let i = 0; i < 5; i++) {
    const part = (time * 0.62 + i * 0.41) % 1.5;
    if (part > 1) continue;
    const way = i % 2 ? 1 : -1;
    const [a, b] = way > 0 ? [800 + i * 9, 1200] : [1190 - i * 7, 830];
    const y = 1650 + i * 14;
    yield { x: a + (b - a) * part, y: y - 26 - Math.sin(part * Math.PI) * (70 + i * 14), z: y + 20 };
  }
}

function drawBalloons(pen: Pen): void {
  for (const [i, [x, y]] of ([[-16, -84], [16, -84], [0, -94], [-8, -76], [9, -75]] as const).entries()) {
    pen.strokeStyle = INK;
    pen.lineWidth = 1;
    pen.beginPath();
    pen.moveTo(x > 0 ? 17 : -17, -50);
    pen.lineTo(x, y);
    pen.stroke();
    pen.fillStyle = [PAINT.red, PAINT.yellow, PAINT.blue, PAINT.pink, PAINT.green][i]!;
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.ellipse(x, y - 4, 10, 12, 0, 0, TAU);
    pen.fill();
    pen.stroke();
  }
}

