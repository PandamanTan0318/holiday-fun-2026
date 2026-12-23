import { drawBackdrop } from './backdrop';
import { clamp, ellipse, speck, TAU, trace, type Pen } from './draw';
import { chimneyX, chordLabel, drawFacade, drawShop, EAVES, isArched, PANE, panePath, ROOF, SHOP, styleOf, trimOf, WALL } from './houses';
import { MOODS, type Mood } from './moods';
import { drawResident, residentAt } from './residents';
import { cellIndex, DARK, getCell, HAT, mod, ROWS, shopAt, stepCount, stepsPerShop, type Song } from './song';
import { drawSkater, drawSleigh } from './travellers';

export type Hit =
  | { readonly kind: 'window'; readonly step: number; readonly row: number }
  | { readonly kind: 'shop'; readonly shop: number }
  | { readonly kind: 'view' };

export interface Frame {
  readonly song: Song;
  /** Where the sleigh is, in steps. Not wrapped, so it can pass the end. */
  readonly position: number;
  readonly playing: boolean;
  readonly cats: boolean;
  readonly pointer: Hit | null;
  readonly cursor: { readonly step: number; readonly row: number } | null;
}

interface Span {
  readonly from: number;
  readonly to: number;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  readonly life: number;
  readonly colour: string;
  readonly kind: 'note' | 'spark';
}

const LIGHT = '#f9d583';
const SPARKS = ['#ffd45e', '#ff7a5c', '#8fd8ff', '#ffb3d1', '#c4f0a8'] as const;

/** Draws the street and knows where everything on it is. */
export class Scene {
  /** The step at the left edge of the screen. Not wrapped. */
  camera = 0;
  /** Where the camera was when this street appeared, for the far view. */
  private home = 0;
  private readonly pen: Pen;
  private width = 0;
  private height = 0;
  private scale = 1;
  /** Size of one window in pixels. */
  private unit = 32;
  private eaves = 0;
  private canal = 0;
  private readonly facades = new Map<string, HTMLCanvasElement>();
  private facadeKey = '';
  private readonly singing = new Map<number, Span>();
  private readonly humming = new Map<number, Span>();
  private motes: Mote[] = [];
  private rockets: { at: number; x: number; y: number }[] = [];
  private glow: HTMLCanvasElement | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly calm: () => boolean,
  ) {
    const pen = canvas.getContext('2d', { alpha: false });
    if (!pen) throw new Error('This browser cannot draw on a canvas');
    this.pen = pen;
  }

  /** `top` and `bottom` are the pixels covered by the title and the controls. */
  resize(width: number, height: number, density: number, top: number, bottom: number): void {
    this.width = width;
    this.height = height;
    this.scale = Math.min(density, 2);
    this.canvas.width = Math.round(width * this.scale);
    this.canvas.height = Math.round(height * this.scale);
    const canalRoom = Math.max(28, height * 0.07);
    const room = height - top - bottom - canalRoom;
    this.unit = clamp(room / (WALL + ROOF * 0.8 + 0.6 + 1.9), 14, 54);
    this.canal = Math.round(height - bottom - canalRoom);
    this.eaves = this.canal - (WALL + 0.6) * this.unit;
    this.facadeKey = '';
  }

  /** Put the landmark back in view, for a street that has just appeared. */
  settle(): void {
    this.home = this.camera;
  }

  get visibleSteps(): number {
    return this.width / this.unit;
  }

  get pixelsPerStep(): number {
    return this.unit;
  }

  hit(x: number, y: number, song: Song): Hit {
    const step = Math.floor(this.camera + x / this.unit);
    const down = (y - this.eaves) / this.unit - EAVES;
    if (down >= 0 && down < ROWS) {
      return { kind: 'window', step: mod(step, stepCount(song)), row: ROWS - 1 - Math.floor(down) };
    }
    if (down >= ROWS && down < ROWS + SHOP) return { kind: 'shop', shop: shopAt(song, step) };
    return { kind: 'view' };
  }

  /** The middle of a window, in pixels from the corner of the canvas. */
  windowCentre(step: number, row: number, song: Song): { x: number; y: number } {
    const total = stepCount(song);
    const nearest = step + Math.ceil((this.camera - step) / total) * total;
    return { x: (nearest - this.camera + 0.5) * this.unit, y: this.rowTop(row) + this.unit * 0.5 };
  }

  shopCentre(shop: number, song: Song): { x: number; y: number } {
    const wide = stepsPerShop(song);
    const { x } = this.windowCentre(shop * wide, 0, song);
    return { x: x + (wide / 2 - 0.5) * this.unit, y: this.eaves + (EAVES + ROWS + SHOP / 2) * this.unit };
  }

  private rowTop(row: number): number {
    return this.eaves + (EAVES + ROWS - 1 - row) * this.unit;
  }

  /** Times are in milliseconds on the page clock, and may be in the future. */
  sing(song: Song, step: number, row: number, from: number, length: number): void {
    this.singing.set(cellIndex(song, step, row), { from, to: from + length });
    // Nothing is drawn while the page is hidden, so sparks would pile up until it is back.
    if (this.calm() || document.hidden) return;
    const total = stepCount(song);
    const x = step + Math.round((this.camera + this.visibleSteps / 2 - step) / total) * total + 0.5;
    if (x < this.camera - 1 || x > this.camera + this.visibleSteps + 1) return;
    this.motes.push({
      x, y: this.rowTop(row), vx: (speck(step, row) - 0.3) * 0.5, vy: -34 - speck(row, step) * 22,
      born: from, life: 1500, colour: SPARKS[row % SPARKS.length] ?? LIGHT, kind: 'note',
    });
    if (MOODS[song.mood]?.fireworks && speck(step, row, 5) < 0.6) {
      this.rockets.push({ at: from, x: speck(step, row, 8), y: 0.12 + speck(step, row, 9) * 0.45 });
    }
  }

  hum(shop: number, from: number, length: number): void {
    this.humming.set(shop, { from, to: from + length });
  }

  /** Forget what has not been sung yet, as the music has stopped. */
  hush(): void {
    this.singing.clear();
    this.humming.clear();
    this.rockets = [];
    const now = performance.now();
    this.motes = this.motes.filter((mote) => mote.born <= now);
  }

  draw(frame: Frame, now: number): void {
    const { pen, unit, width } = this;
    const { song } = frame;
    const mood = MOODS[song.mood] ?? MOODS[0]!;
    const time = this.calm() ? 1 : now / 1000;
    const total = stepCount(song);
    pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    drawBackdrop(pen, mood, {
      width, height: this.height, eaves: Math.max(48, this.eaves), scroll: (this.camera - this.home) * unit, time,
      progress: mod(frame.position, total) / total,
    });
    this.drawFireworks(now);

    const first = Math.floor(this.camera / song.stepsPerBar);
    const last = Math.floor((this.camera + this.visibleSteps) / song.stepsPerBar);
    this.checkFacades(song);
    for (let bar = first; bar <= last; bar++) this.drawSmoke(bar, song, time);
    for (let bar = first; bar <= last; bar++) this.drawHouse(bar, frame, mood, now, time);

    this.drawBeam(frame);
    this.drawSnow(mood, time, 0);
    this.drawStreet(song, mood, first, last);
    this.drawMarks(frame);
    this.drawMotes(now);
    this.drawSleighs(frame, time);
    this.drawCanal(mood, time);
    this.drawSnow(mood, time, 1);
  }

  /** Dark houses never change, so each kind is painted once and reused. */
  private checkFacades(song: Song): void {
    const key = [this.unit, this.scale, song.stepsPerBar, song.mood].join();
    if (key === this.facadeKey) return;
    this.facadeKey = key;
    this.facades.clear();
    const size = Math.ceil(this.unit * 3 * this.scale);
    this.glow = document.createElement('canvas');
    this.glow.width = this.glow.height = size;
    const pen = this.glow.getContext('2d');
    if (!pen) return;
    const light = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    light.addColorStop(0, 'rgba(255,205,110,.75)');
    light.addColorStop(0.35, 'rgba(255,180,90,.28)');
    light.addColorStop(1, 'rgba(255,160,80,0)');
    pen.fillStyle = light;
    pen.fillRect(0, 0, size, size);
  }

  private facade(style: number, song: Song, mood: Mood): HTMLCanvasElement {
    const key = String(style);
    const known = this.facades.get(key);
    if (known) return known;
    const canvas = document.createElement('canvas');
    const zoom = this.unit * this.scale;
    canvas.width = Math.ceil((song.stepsPerBar + 1) * zoom);
    canvas.height = Math.ceil((ROOF + WALL) * zoom);
    const pen = canvas.getContext('2d');
    if (pen) {
      pen.scale(zoom, zoom);
      pen.translate(0.5, ROOF);
      drawFacade(pen, style, song.stepsPerBar, mood.snow, mood.shade);
    }
    this.facades.set(key, canvas);
    return canvas;
  }

  private drawHouse(bar: number, frame: Frame, mood: Mood, now: number, time: number): void {
    const { pen, unit } = this;
    const { song } = frame;
    const width = song.stepsPerBar;
    const house = mod(bar, song.bars);
    const style = styleOf(house, song.bars);
    const left = (bar * width - this.camera) * unit;
    const image = this.facade(style, song, mood);
    pen.drawImage(image, left - 0.5 * unit, this.eaves - ROOF * unit, image.width / this.scale, image.height / this.scale);

    pen.save();
    pen.translate(left, this.eaves);
    pen.scale(unit, unit);

    // The house number, so people can find their place on a street that loops.
    pen.fillStyle = '#fff6df';
    pen.beginPath();
    pen.roundRect(width / 2 - 0.36, -0.42, 0.72, 0.5, 0.1);
    pen.fill();
    pen.fillStyle = '#3a2024';
    pen.font = '700 0.44px Grenze, serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(String(house + 1), width / 2, -0.15);

    const wide = stepsPerShop(song);
    for (let i = 0; i < width / wide; i++) {
      const shop = (house * width) / wide + i;
      const chord = song.chords[shop] ?? 0;
      pen.save();
      pen.translate(i * wide, EAVES + ROWS);
      drawShop(pen, chord, chordLabel(chord, song.mode), wide, style, this.strength(this.humming.get(shop), now));
      pen.restore();
    }

    const arch = isArched(style);
    const lit: { column: number; row: number; mouth: number }[] = [];
    for (let column = 0; column < width; column++) {
      for (let row = 0; row < ROWS; row++) {
        const step = house * width + column;
        if (getCell(song, step, row) === DARK) continue;
        lit.push({ column, row, mouth: this.strength(this.singing.get(cellIndex(song, step, row)), now) });
      }
    }
    if (this.glow) {
      pen.globalCompositeOperation = 'lighter';
      for (const { column, row, mouth } of lit) {
        pen.globalAlpha = 0.4 + mouth * 0.6;
        pen.drawImage(this.glow, column - 1, EAVES + ROWS - 2 - row - 0.02, 3, 3);
      }
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = 'source-over';
    }
    for (const { column, row, mouth } of lit) {
      const step = house * width + column;
      const y = EAVES + ROWS - 1 - row;
      panePath(pen, column, y, arch);
      pen.strokeStyle = trimOf(style);
      pen.lineWidth = 0.12;
      pen.stroke();
      pen.fillStyle = mouth > 0 ? '#ffeab0' : LIGHT;
      pen.fill();
      const hat = getCell(song, step, row) === HAT;
      pen.save();
      pen.beginPath();
      // Singers lean out of the window, and party hats do not fit inside it.
      if (mouth > 0 || hat) pen.rect(column + 0.04, y - 0.4, 0.92, 0.4 + PANE.y + PANE.h);
      else pen.rect(column + PANE.x, y + PANE.y, PANE.w, PANE.h);
      pen.clip();
      const size = 0.86 + mouth * 0.1;
      pen.translate(column + 0.5 - size / 2, y + PANE.y + PANE.h - size + 0.03 - mouth * 0.05);
      pen.scale(size, size);
      const blink = mod(time + speck(step, row, 11) * 5, 5) < 0.13;
      drawResident(pen, residentAt(step, row, frame.cats), mouth, blink, hat);
      pen.restore();
      pen.fillStyle = mood.snow;
      pen.beginPath();
      pen.roundRect(column + 0.1, y + 0.83, 0.8, 0.12, 0.05);
      pen.fill();
    }
    pen.restore();
  }

  /** How strongly something sounds now: a quick rise, then a softer fall. */
  private strength(span: Span | undefined, now: number): number {
    if (!span || now < span.from) return 0;
    if (now >= span.to + 160) return 0;
    const rise = Math.min(1, (now - span.from) / 60 + 0.3);
    return now > span.to ? 1 - (now - span.to) / 160 : rise;
  }

  private drawSmoke(bar: number, song: Song, time: number): void {
    const { pen, unit } = this;
    const x = (bar * song.stepsPerBar + chimneyX(song.stepsPerBar) - this.camera) * unit;
    pen.fillStyle = '#f2ece4';
    for (let i = 0; i < 4; i++) {
      const age = mod(time * 0.22 + i / 4 + speck(bar, 1), 1);
      pen.globalAlpha = 0.2 * (1 - age);
      ellipse(pen, x + Math.sin(age * 5 + bar) * unit * 0.3 + age * unit, this.eaves - unit * (2.1 + age * 2.4), unit * (0.2 + age * 0.45));
    }
    pen.globalAlpha = 1;
  }

  private sleighHeight(): number {
    return Math.max(this.unit * 1.5, this.eaves - this.unit * 3.55);
  }

  /** Every place the sleigh shows, as a short street can be on screen twice. */
  private sleighPlaces(frame: Frame): number[] {
    const total = stepCount(frame.song);
    const places: number[] = [];
    const start = frame.position + Math.ceil((this.camera - 5 - frame.position) / total) * total;
    for (let at = start; at < this.camera + this.visibleSteps + 5; at += total) places.push((at - this.camera) * this.unit);
    return places;
  }

  private drawBeam(frame: Frame): void {
    const { pen, unit } = this;
    const top = this.sleighHeight();
    const bottom = this.canal - unit * 0.4;
    pen.globalCompositeOperation = 'lighter';
    for (const x of this.sleighPlaces(frame)) {
      const light = pen.createLinearGradient(0, top, 0, bottom);
      light.addColorStop(0, frame.playing ? 'rgba(255,226,150,.4)' : 'rgba(255,226,150,.2)');
      light.addColorStop(1, 'rgba(255,226,150,.06)');
      pen.fillStyle = light;
      pen.beginPath();
      pen.moveTo(x - 2, top);
      pen.lineTo(x + 2, top);
      pen.lineTo(x + unit * 0.5, bottom);
      pen.lineTo(x - unit * 0.5, bottom);
      pen.fill();
    }
    pen.globalCompositeOperation = 'source-over';
  }

  private drawSleighs(frame: Frame, time: number): void {
    const { pen } = this;
    const size = clamp(this.unit * 0.95, 22, 40);
    const beat = frame.playing && !this.calm() ? 1 - mod(frame.position / 2, 1) : 0.4;
    for (const x of this.sleighPlaces(frame)) {
      pen.save();
      pen.translate(x, this.sleighHeight() + (this.calm() ? 0 : Math.sin(time * 1.7) * 4));
      pen.scale(size, size);
      drawSleigh(pen, this.calm() ? 1 : frame.playing ? frame.position * 1.6 : time * 1.5, beat, MOODS[frame.song.mood]?.landmark !== 'menorah');
      pen.restore();
    }
  }

  private drawStreet(song: Song, mood: Mood, first: number, last: number): void {
    const { pen, unit } = this;
    const top = this.canal - unit * 0.6;
    pen.fillStyle = mood.snow;
    pen.beginPath();
    pen.moveTo(0, this.canal);
    for (let x = 0; x <= this.width + 16; x += 16) {
      const at = this.camera + x / unit;
      pen.lineTo(x, top - unit * 0.12 * (1 + Math.sin(at * 1.1) * 0.6 + Math.sin(at * 2.9) * 0.3));
    }
    pen.lineTo(this.width, this.canal);
    pen.fill();
    pen.fillStyle = mood.shade;
    pen.fillRect(0, this.canal - unit * 0.16, this.width, unit * 0.16);

    for (let bar = first; bar <= last + 1; bar++) {
      pen.save();
      pen.translate((bar * song.stepsPerBar - this.camera) * unit, this.canal - unit * 0.25);
      pen.scale(unit, unit);
      drawLamp(pen, mood.snow);
      pen.translate(0.95, 0);
      const extra = speck(mod(bar, song.bars), 31);
      if (extra < 0.35) drawSnowman(pen);
      else if (extra < 0.7) drawLittleTree(pen, mood.snow);
      pen.restore();
    }
  }

  private drawMarks(frame: Frame): void {
    const { pen, unit } = this;
    const { song, pointer, cursor } = frame;
    const total = stepCount(song);
    const outline = (step: number, top: number, wide: number, tall: number, colour: string, thick: number): void => {
      const start = step + Math.ceil((this.camera - wide - step) / total) * total;
      for (let at = start; at < this.camera + this.visibleSteps; at += total) {
        pen.strokeStyle = colour;
        pen.lineWidth = thick;
        pen.beginPath();
        pen.roundRect((at - this.camera) * unit + 1, top + 1, wide * unit - 2, tall * unit - 2, 5);
        pen.stroke();
      }
    };
    if (pointer?.kind === 'window') outline(pointer.step, this.rowTop(pointer.row), 1, 1, 'rgba(255,248,220,.8)', 2);
    if (pointer?.kind === 'shop') {
      const wide = stepsPerShop(song);
      outline(pointer.shop * wide, this.eaves + (EAVES + ROWS) * unit, wide, SHOP, 'rgba(255,248,220,.8)', 2);
    }
    if (!cursor) return;
    const wide = cursor.row < 0 ? stepsPerShop(song) : 1;
    const step = Math.floor(cursor.step / wide) * wide;
    const top = cursor.row < 0 ? this.eaves + (EAVES + ROWS) * unit : this.rowTop(cursor.row);
    outline(step, top, wide, cursor.row < 0 ? SHOP : 1, '#1b1420', 6);
    outline(step, top, wide, cursor.row < 0 ? SHOP : 1, '#fff6df', 3);
  }

  private drawMotes(now: number): void {
    const { pen, unit } = this;
    this.motes = this.motes.filter((mote) => now < mote.born + mote.life);
    for (const mote of this.motes) {
      const age = (now - mote.born) / 1000;
      if (age < 0) continue;
      const fade = 1 - (age * 1000) / mote.life;
      pen.globalAlpha = Math.min(1, fade * 1.6);
      pen.fillStyle = mote.colour;
      if (mote.kind === 'spark') {
        const drag = (1 - Math.exp(-age * 2.4)) / 2.4;
        ellipse(pen, mote.x + mote.vx * drag, mote.y + mote.vy * drag + 26 * age * age, 1.8 * fade + 0.4);
        continue;
      }
      const x = (mote.x + mote.vx * age - this.camera) * unit + Math.sin(age * 5) * 4;
      const y = mote.y + mote.vy * age;
      const size = unit * 0.34;
      ellipse(pen, x, y, size * 0.36, size * 0.27, -0.35);
      pen.fillRect(x + size * 0.24, y - size, size * 0.13, size);
      pen.beginPath();
      pen.moveTo(x + size * 0.24, y - size);
      pen.quadraticCurveTo(x + size * 0.85, y - size * 0.75, x + size * 0.6, y - size * 0.25);
      pen.quadraticCurveTo(x + size * 0.65, y - size * 0.6, x + size * 0.24, y - size * 0.65);
      pen.fill();
    }
    pen.globalAlpha = 1;
  }

  private drawFireworks(now: number): void {
    const due = this.rockets.filter((rocket) => rocket.at <= now);
    if (due.length === 0) return;
    this.rockets = this.rockets.filter((rocket) => rocket.at > now);
    for (const rocket of due) {
      const colour = SPARKS[Math.floor(rocket.x * 97) % SPARKS.length] ?? LIGHT;
      for (let i = 0; i < 34; i++) {
        const turn = (i / 34) * TAU;
        const speed = (70 + speck(i, Math.floor(rocket.x * 1000)) * 90) * (i % 2 ? 1 : 0.6);
        this.motes.push({
          x: rocket.x * this.width, y: rocket.y * this.eaves, vx: Math.cos(turn) * speed, vy: Math.sin(turn) * speed,
          born: now, life: 1300, colour: i % 5 ? colour : '#fff8e6', kind: 'spark',
        });
      }
    }
  }

  private drawSnow(mood: Mood, time: number, layer: 0 | 1): void {
    const { pen, width, height } = this;
    const count = Math.round(((layer ? 50 : 130) * mood.flakes * width) / 1100);
    pen.fillStyle = '#ffffff';
    for (let i = 0; i < count; i++) {
      const depth = layer ? 1.7 + speck(i, 41) : 0.5 + speck(i, 42) * 0.8;
      const fall = 34 * depth * (1 + mood.wind);
      const x = mod(speck(i, 43, layer) * width + time * mood.wind * 90 * depth + Math.sin(time * 0.8 + i) * 12 - this.camera * this.unit * 0.3 * depth, width);
      const y = mod(speck(i, 44, layer) * height + time * fall, height);
      pen.globalAlpha = layer ? 0.55 : 0.75;
      ellipse(pen, x, y, 1.2 * depth);
    }
    pen.globalAlpha = 1;
  }

  /** Ice that mirrors the street, with people skating on it. */
  private drawCanal(mood: Mood, time: number): void {
    const { pen, width, canal, height, scale } = this;
    const deep = height - canal;
    pen.fillStyle = mood.ice;
    pen.fillRect(0, canal, width, deep);
    pen.save();
    pen.globalAlpha = 0.42;
    pen.translate(0, canal * 2);
    pen.scale(1, -1);
    // The mirror is squashed, so that more of the street fits on the ice.
    const reach = Math.min(canal, deep * 2);
    pen.drawImage(this.canvas, 0, (canal - reach) * scale, width * scale, reach * scale, 0, canal - deep, width, deep);
    pen.restore();

    const depth = pen.createLinearGradient(0, canal, 0, height);
    depth.addColorStop(0, 'rgba(255,255,255,.12)');
    depth.addColorStop(1, mood.sky[0]);
    pen.fillStyle = depth;
    pen.fillRect(0, canal, width, deep);
    pen.strokeStyle = 'rgba(255,255,255,.28)';
    pen.lineWidth = 1;
    for (let i = 0; i < width / 60; i++) {
      const x = mod(speck(i, 61) * width * 1.3 - this.camera * this.unit, width * 1.3) - width * 0.15;
      const y = canal + 6 + speck(i, 62) * deep;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x + 40, y + 5 - speck(i, 63) * 10, x + 60 + speck(i, 64) * 70, y);
      pen.stroke();
    }
    pen.fillStyle = mood.snow;
    pen.fillRect(0, canal - 1, width, 3);

    const size = clamp(this.unit * 0.95, 20, 38);
    for (let i = 0; i < 4; i++) {
      const facing = i % 2 ? -1 : 1;
      const span = width + 300;
      const x = mod(speck(i, 71) * span + facing * time * (26 + i * 9) - this.camera * this.unit, span) - 150;
      pen.save();
      pen.translate(x, canal + size * (0.55 + 0.16 * i));
      pen.fillStyle = 'rgba(20,24,44,.25)';
      ellipse(pen, 0, 1, size * 0.35, size * 0.07);
      pen.scale(size, size);
      drawSkater(pen, i, time * 2.6 + i, facing);
      pen.restore();
    }
  }
}

function drawLamp(pen: Pen, snow: string): void {
  pen.fillStyle = '#20252e';
  pen.fillRect(-0.05, -2.5, 0.1, 2.5);
  pen.fillRect(-0.14, -0.16, 0.28, 0.16);
  const halo = pen.createRadialGradient(0, -2.75, 0, 0, -2.75, 1.3);
  halo.addColorStop(0, 'rgba(255,214,130,.5)');
  halo.addColorStop(1, 'rgba(255,214,130,0)');
  pen.fillStyle = halo;
  ellipse(pen, 0, -2.75, 1.3);
  pen.fillStyle = '#ffeab0';
  pen.fillRect(-0.15, -2.98, 0.3, 0.46);
  pen.strokeStyle = '#20252e';
  pen.lineWidth = 0.05;
  pen.strokeRect(-0.15, -2.98, 0.3, 0.46);
  pen.fillStyle = snow;
  ellipse(pen, 0, -3.02, 0.24, 0.1);
  pen.strokeStyle = '#2f6b43';
  pen.lineWidth = 0.1;
  trace(pen, [[-0.05, -2.2], [0.05, -1.95], [-0.05, -1.7], [0.05, -1.45]]);
  pen.stroke();
  pen.fillStyle = '#d8412f';
  ellipse(pen, -0.1, -2.36, 0.11, 0.07, 0.4);
  ellipse(pen, 0.1, -2.36, 0.11, 0.07, -0.4);
}

function drawSnowman(pen: Pen): void {
  pen.fillStyle = '#ffffff';
  ellipse(pen, 0, -0.28, 0.33, 0.3);
  ellipse(pen, 0, -0.76, 0.23);
  ellipse(pen, 0, -1.12, 0.17);
  pen.fillStyle = '#1c1518';
  pen.fillRect(-0.21, -1.28, 0.42, 0.05);
  pen.fillRect(-0.13, -1.52, 0.26, 0.26);
  ellipse(pen, -0.05, -1.14, 0.02);
  ellipse(pen, 0.07, -1.14, 0.02);
  pen.fillStyle = '#e2762b';
  pen.beginPath();
  pen.moveTo(0.01, -1.11);
  pen.lineTo(0.24, -1.06);
  pen.lineTo(0.01, -1.05);
  pen.fill();
  pen.strokeStyle = '#c23b2f';
  pen.lineWidth = 0.09;
  trace(pen, [[-0.17, -0.95], [0.17, -0.95], [0.21, -0.66]]);
  pen.stroke();
}

function drawLittleTree(pen: Pen, snow: string): void {
  pen.fillStyle = '#7a4a2f';
  pen.fillRect(-0.06, -0.25, 0.12, 0.25);
  for (let i = 0; i < 3; i++) {
    const y = -0.18 - i * 0.38;
    const w = 0.46 - i * 0.1;
    pen.fillStyle = '#235c46';
    pen.beginPath();
    pen.moveTo(-w, y);
    pen.lineTo(w, y);
    pen.lineTo(0, y - 0.62);
    pen.fill();
    pen.strokeStyle = snow;
    pen.lineWidth = 0.08;
    pen.lineCap = 'round';
    trace(pen, [[-w, y], [-w * 0.3, y - 0.02]]);
    pen.stroke();
  }
}
