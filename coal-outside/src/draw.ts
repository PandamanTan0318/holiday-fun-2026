import { INKS, WRAPPED } from './finds';
import { BLOCK, blob, boar, cracker, cut, firstTree, gouge, gwen, hollow, INK, mix, PAPER, pudding, shape, star, warden, type Pen } from './lino';
import { Pit, place, SHAFT, TREE, WIDE } from './pit';
import { DEEP, OPEN, STRATA, stratumAt, TOPS, type Piece } from './strata';

export interface Chip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  left: number;
  readonly colour: string;
  readonly size: number;
  turn: number;
}
export interface Says {
  readonly x: number;
  y: number;
  readonly text: string;
  left: number;
}
export interface Boom {
  readonly x: number;
  readonly y: number;
  left: number;
}
export interface Scene {
  readonly pit: Pit;
  /** Where the middle of the picture is, in pieces of ground. */
  readonly camera: { readonly x: number; readonly y: number };
  readonly time: number;
  /** Whether she’s down there, or it’s only the cage. */
  readonly down: boolean;
  /** Where the cage is, in rows. */
  readonly cage: number;
  /** Who’s in it. */
  readonly riding: boolean;
  readonly puffed: number;
  readonly shake: number;
  readonly chips: readonly Chip[];
  readonly says: readonly Says[];
  readonly booms: readonly Boom[];
  /** Places marked on a map. */
  readonly marks: readonly number[];
  /** How much coal’s ever come up. */
  readonly heap: number;
  readonly still: boolean;
  readonly ended: boolean;
}

const VERSIONS = 5;

/** Prints the pit. */
export class Printer {
  /** How big a piece of ground is, in the page’s pixels. */
  size = 48;
  wide = 0;
  high = 0;
  private sharp = 1;
  private readonly pen: Pen;
  private readonly dark: HTMLCanvasElement;
  private readonly shade: Pen;
  private blocks = new Map<string, HTMLCanvasElement>();

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d', { alpha: false })!;
    this.dark = document.createElement('canvas');
    this.shade = this.dark.getContext('2d')!;
  }
  fit(): void {
    const { width, height } = this.canvas.getBoundingClientRect();
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.round(Math.max(34, Math.min(width / 10, height / 9.5, 76)));
    if (Math.abs(width - this.wide) < 0.5 && Math.abs(height - this.high) < 0.5 && sharp === this.sharp && size === this.size) return;
    [this.wide, this.high, this.sharp, this.size] = [width, height, sharp, size];
    for (const canvas of [this.canvas, this.dark]) {
      canvas.width = Math.max(1, Math.round(width * sharp));
      canvas.height = Math.max(1, Math.round(height * sharp));
    }
    this.blocks.clear();
  }
  /** Where the camera can go without showing past the sides. */
  steer(x: number, y: number): { x: number; y: number } {
    const half = this.wide / this.size / 2;
    const middle = (WIDE - 1) / 2;
    const slack = Math.max(0, WIDE / 2 + 0.4 - half);
    const down = this.high / this.size / 2;
    return { x: Math.max(middle - slack, Math.min(middle + slack, x)), y: Math.min(DEEP - 0.5 - down, y) };
  }
  /** Which place on the page the middle of a piece of ground is at. */
  onPage(camera: { x: number; y: number }, x: number, y: number): { x: number; y: number } {
    return { x: this.wide / 2 + (x - camera.x) * this.size, y: this.high / 2 + (y - camera.y) * this.size };
  }
  private block(key: string, draw: (pen: Pen) => void): HTMLCanvasElement {
    let block = this.blocks.get(key);
    if (!block) {
      block = document.createElement('canvas');
      block.width = Math.ceil(this.size * this.sharp);
      block.height = block.width;
      const pen = block.getContext('2d')!;
      pen.scale(block.width / BLOCK, block.width / BLOCK);
      draw(pen);
      this.blocks.set(key, block);
    }
    return block;
  }

  draw(scene: Scene): void {
    const { pen, size, sharp } = this;
    const { pit, camera, time } = scene;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.fillStyle = INK;
    pen.fillRect(0, 0, this.wide, this.high);
    const jog = scene.shake > 0 && !scene.still ? scene.shake * 7 : 0;
    // Whole pixels, or there are hairlines between the blocks.
    const left = Math.round((this.wide / 2 - (camera.x + 0.5) * size + Math.sin(time * 71) * jog) * sharp) / sharp;
    const top = Math.round((this.high / 2 - (camera.y + 0.5) * size + Math.sin(time * 83) * jog) * sharp) / sharp;
    pen.translate(left, top);
    const from = Math.floor(-top / size);
    const to = Math.min(DEEP - 1, Math.ceil((this.high - top) / size));
    if (from <= 1) this.surface(scene, left, top);
    for (let y = Math.max(1, from); y <= to; y += 1) {
      const stratum = stratumAt(y);
      for (let x = 0; x < WIDE; x += 1) {
        const spot = place(x, y);
        if (!pit.seen[spot]) continue;
        const piece = pit.pieces[spot]!;
        const which = (x * 7 + y * 13 + ((x * y) % 5)) % VERSIONS;
        const falling = pit.falling.some((other) => other.x === x && other.wait > 0 && Math.floor(other.y) === y);
        const image = piece === OPEN || falling ? this.air(pit, x, y, stratum, which) : this.ground(piece, stratum, which);
        pen.drawImage(image, x * size, y * size, size, size);
      }
    }
    this.seams(from, to, pit);
    this.shaft(scene, from, to);
    if (pit.seen[place(TREE.x, TREE.y)] || camera.y > DEEP - 22) this.tree(scene);
    this.creatures(scene);
    if (scene.down) this.miner(scene);
    this.night(scene, left, top);
    this.sides(from, to, left);
    this.bits(scene);
    this.map(scene, left, top);
    this.notices(from, to, pit);
  }
  private ground(piece: Piece, stratum: number, which: number): HTMLCanvasElement {
    return this.block(`${piece}${stratum}:${which}`, (pen) => cut(pen, piece, stratum, which));
  }
  private air(pit: Pit, x: number, y: number, stratum: number, which: number): HTMLCanvasElement {
    const solid = (dx: number, dy: number): boolean => pit.at(x + dx, y + dy) !== OPEN && !(y + dy === 0 && x === SHAFT);
    const walls = (solid(0, -1) ? 1 : 0) | (solid(1, 0) ? 2 : 0) | (solid(0, 1) ? 4 : 0) | (solid(-1, 0) ? 8 : 0);
    return this.block(`air${stratum}:${walls}:${which}`, (pen) => hollow(pen, stratum, walls, which));
  }
  /** A rough cream line where one Christmas stops and an older one starts. */
  private seams(from: number, to: number, pit: Pit): void {
    const { pen, size } = this;
    pen.fillStyle = PAPER;
    for (const top of TOPS) {
      if (top < Math.max(2, from) || top > to + 1) continue;
      for (let x = 0; x < WIDE; x += 1) {
        if (!pit.seen[place(x, top)] || pit.at(x, top) === OPEN || pit.at(x, top - 1) === OPEN) continue;
        gouge(pen, x * size, top * size, (x + 1) * size, top * size, size * 0.045, x % 2 ? size * 0.05 : -size * 0.05);
      }
    }
  }
  private shaft(scene: Scene, from: number, to: number): void {
    const { pen, size } = this;
    const bottom = TOPS[scene.pit.deepest]!;
    const x = (SHAFT + 0.5) * size;
    pen.fillStyle = mix(INK, PAPER, 0.16);
    for (let y = Math.max(0, from); y <= Math.min(bottom, to); y += 1) {
      for (const side of [-0.4, 0.4]) pen.fillRect(x + side * size - size * 0.035, y * size, size * 0.07, size);
      pen.fillRect(x - size * 0.4, (y + 0.86) * size, size * 0.8, size * 0.06);
    }
    // The rope, and the cage on the end of it.
    const cage = scene.cage;
    pen.fillStyle = INK;
    pen.fillRect(x - size * 0.025, -4.6 * size, size * 0.05, (cage + 4.7) * size);
    pen.fillRect(x - size * 0.46, cage * size, size * 0.92, size * 0.09);
    pen.fillRect(x - size * 0.46, (cage + 0.93) * size, size * 0.92, size * 0.07);
    for (const side of [-0.46, 0.39]) pen.fillRect(x + side * size, cage * size, size * 0.07, size);
    pen.fillStyle = INKS.r;
    shape(pen, [x - size * 0.5, cage * size, x + size * 0.5, cage * size, x, (cage - 0.28) * size]);
    if (scene.riding) this.figure(SHAFT, cage, () => gwen(pen, { x: 1, y: 0 }, 0.02, 0, 0, false));
  }
  private figure(x: number, y: number, draw: () => void): void {
    const { pen, size } = this;
    pen.save();
    pen.translate((x + 0.5) * size, (y + 0.5) * size);
    pen.scale(size / BLOCK, size / BLOCK);
    draw();
    pen.restore();
  }
  private tree({ time, still, pit, ended }: Scene): void {
    this.figure(TREE.x, TREE.y, () => {
      this.pen.translate(0, 25);
      this.pen.scale(1.02, 1.02);
      firstTree(this.pen, still ? 0 : time);
      if (!ended && pit) {
        this.pen.translate(8, -28);
        this.pen.scale(0.62, 0.62);
        for (const [ink, path] of WRAPPED) {
          this.pen.fillStyle = INKS[ink];
          this.pen.fill(new Path2D(path));
        }
      }
    });
  }
  private creatures(scene: Scene): void {
    const { pen } = this;
    const { pit, time } = scene;
    for (const { x, y, wait } of pit.falling) {
      const wobble = wait > 0 ? Math.sin(time * 45) * 0.045 : 0;
      this.figure(x + wobble, wait > 0 ? y : y, () => pudding(pen, 0, 0));
    }
    for (const it of pit.boars) if (pit.seen[place(Math.round(it.x), it.y)]) this.figure(it.x, it.y, () => boar(pen, it.way, it.mood, time));
    for (const { x, y, left } of pit.fuses) {
      this.figure(x, y, () => {
        const big = 1 + 0.12 * Math.sin((1.6 - left) ** 2 * 18);
        pen.scale(big, big);
        cracker(pen);
        pen.fillStyle = Math.sin(time * 50) > 0 ? INKS.y : PAPER;
        star(pen, 21, -9, 9, 7, 0.4);
      });
    }
    for (const { x, y, left } of pit.puffs) {
      this.figure(x, y, () => {
        const fade = Math.min(1, left * 1.6);
        pen.globalAlpha = 0.85 * fade;
        for (let i = 0; i < 7; i += 1) {
          const angle = i * 0.9 + time * 0.7;
          pen.fillStyle = i % 2 ? '#8fae3c' : '#b9d36a';
          blob(pen, Math.cos(angle) * 34 * (1.15 - fade * 0.3), Math.sin(angle) * 34, 17 + Math.sin(time * 3 + i) * 3);
        }
        pen.globalAlpha = 1;
      });
    }
    const { warden: him } = pit;
    if (him && him.away <= 0) this.figure(him.x, him.y, () => {
      pen.globalAlpha = 0.93;
      warden(pen, time);
      pen.globalAlpha = 1;
    });
  }
  private miner({ pit, time, puffed, still }: Scene): void {
    const { x, y } = pit.spot;
    if (pit.safe > 0 && pit.pies < 3 && !still && Math.sin(time * 30) > 0.4) return;
    const digs = pit.going?.digs ?? false;
    const swing = digs ? pit.going!.time / Math.max(0.24, Math.min(0.34, pit.going!.long)) : 0.02;
    this.figure(x, y, () => gwen(this.pen, pit.facing, swing, pit.going && !digs ? (x + y) * 0.9 : 0, puffed, pit.safe > 1));
  }
  /** Everything past the lamp goes back to being uncut lino. */
  private night(scene: Scene, left: number, top: number): void {
    const { shade, size, sharp } = this;
    const { pit, time, still } = scene;
    shade.setTransform(sharp, 0, 0, sharp, 0, 0);
    shade.globalCompositeOperation = 'source-over';
    shade.clearRect(0, 0, this.wide, this.high);
    const ground = Math.max(0, top + size * 1);
    if (ground >= this.high) return;
    shade.fillStyle = 'rgba(23, 22, 26, 0.84)';
    shade.fillRect(0, ground, this.wide, this.high - ground);
    shade.globalCompositeOperation = 'destination-out';
    const beat = still ? 0 : Math.floor(time * 3.5);
    const light = (x: number, y: number, reach: number, rays: number): void => {
      const [cx, cy] = [left + (x + 0.5) * size, top + (y + 0.5) * size];
      for (const [far, strong] of [[1, 0.6], [0.86, 1]] as const) {
        shade.fillStyle = `rgba(0, 0, 0, ${strong})`;
        const points: number[] = [];
        for (let i = 0; i < rays * 2; i += 1) {
          const angle = (i * Math.PI) / rays + beat * 0.37;
          const r = reach * size * far * (i % 2 ? 0.87 : 1 + 0.05 * Math.sin(i * 7.3 + beat));
          points.push(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
        }
        shape(shade, points);
      }
    };
    if (scene.down) light(pit.spot.x, pit.spot.y, pit.reach + 0.5, 26);
    if (scene.riding) light(SHAFT, scene.cage, 2.4, 26);
    for (const { x, y, left: burning } of scene.booms) if (burning > 0) light(x, y, 4, 18);
    if (scene.camera.y > DEEP - 24) light(TREE.x, TREE.y - 2.6, 4.6, 34);
    this.pen.setTransform(1, 0, 0, 1, 0, 0);
    this.pen.drawImage(this.dark, 0, 0);
    this.pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    this.pen.translate(left, top);
  }
  /** On a wide screen there’s ground past the edge of the pit. It’s the margin of the print. */
  private sides(from: number, to: number, left: number): void {
    const { pen, size } = this;
    const end = WIDE * size;
    const room = this.wide - left - end;
    if (left <= 0 && room <= 0) return;
    const start = Math.max(1, from);
    pen.fillStyle = PAPER;
    if (left > 0) pen.fillRect(-left, start * size, left, (to + 1 - start) * size);
    if (room > 0) pen.fillRect(end, start * size, room, (to + 1 - start) * size);
    for (const [s, { ink }] of STRATA.entries()) {
      const top = Math.max(TOPS[s]!, start);
      const bottom = Math.min((TOPS[s + 1] ?? DEEP) - 0.12, to + 1);
      if (bottom <= top) continue;
      pen.fillStyle = ink;
      if (left > 0) pen.fillRect(-size * 0.3, top * size, size * 0.18, (bottom - top) * size);
      if (room > 0) pen.fillRect(end + size * 0.12, top * size, size * 0.18, (bottom - top) * size);
    }
    pen.fillStyle = INK;
    pen.fillRect(-size * 0.06, start * size, size * 0.06, (to + 1 - start) * size);
    pen.fillRect(end, start * size, size * 0.06, (to + 1 - start) * size);
  }
  private bits(scene: Scene): void {
    const { pen, size } = this;
    for (const { x, y, colour, size: big, turn, left } of scene.chips) {
      pen.save();
      pen.translate((x + 0.5) * size, (y + 0.5) * size);
      pen.rotate(turn);
      pen.fillStyle = colour;
      const r = big * size * Math.min(1, left * 4);
      shape(pen, [-r, -r * 0.6, r * 0.7, -r, r, r * 0.5, -r * 0.4, r]);
      pen.restore();
    }
    for (const { x, y, left } of scene.booms) {
      this.figure(x, y, () => {
        const big = 1 - left / 0.45;
        for (const [colour, r] of [[INKS.r, 118], [INKS.y, 86], [PAPER, 50]] as const) {
          pen.fillStyle = colour;
          star(pen, 0, 0, r * (0.55 + big * 0.55) * Math.min(1, left * 9), 13, 0.62);
        }
      });
    }
    pen.textAlign = 'center';
    pen.font = `700 ${Math.max(15, size * 0.34)}px 'Zilla Slab', Georgia, serif`;
    pen.lineJoin = 'round';
    for (const { x, y, text, left } of scene.says) {
      pen.globalAlpha = Math.min(1, left * 3);
      pen.lineWidth = size * 0.11;
      pen.strokeStyle = INK;
      pen.strokeText(text, (x + 0.5) * size, y * size);
      pen.fillStyle = PAPER;
      pen.fillText(text, (x + 0.5) * size, y * size);
      pen.globalAlpha = 1;
    }
  }
  /** Where the maps say, or which way it is if that’s off the page. */
  private map({ marks, down, time, still }: Scene, left: number, top: number): void {
    if (!down) return;
    const { pen, size } = this;
    for (const spot of marks) {
      const x = left + ((spot % WIDE) + 0.5) * size;
      const y = top + (Math.floor(spot / WIDE) + 0.5) * size;
      const edge = 26;
      const [px, py] = [Math.max(edge, Math.min(this.wide - edge, x)), Math.max(edge + 62, Math.min(this.high - edge - 70, y))];
      const off = Math.hypot(px - x, py - y) > 1;
      if (off && Math.hypot(x - this.wide / 2, y - this.high / 2) > size * 24) continue;
      pen.save();
      pen.translate(px - left, py - top);
      if (off) {
        pen.rotate(Math.atan2(y - py, x - px));
        for (const [colour, big] of [[INK, 1.35], [INKS.r, 1]] as const) {
          pen.fillStyle = colour;
          shape(pen, [13 * big, 0, -8 * big, -10 * big, -4 * big, 0, -8 * big, 10 * big]);
        }
      } else {
        const big = (size / 60) * (still ? 1 : 1 + Math.sin(time * 4) * 0.07);
        pen.scale(big, big);
        for (const [colour, wide] of [[PAPER, 7], [INKS.r, 4.6]] as const) {
          pen.fillStyle = colour;
          gouge(pen, -17, -17, 17, 17, wide);
          gouge(pen, 17, -17, -17, 17, wide);
        }
      }
      pen.restore();
    }
  }
  /** A board at each gallery. */
  private notices(from: number, to: number, pit: Pit): void {
    const { pen, size } = this;
    for (let s = 0; s <= pit.deepest; s += 1) {
      const y = TOPS[s]!;
      if (y < from || y > to) continue;
      const text = s === 0 ? 'UP' : STRATA[s]!.when.toUpperCase();
      pen.font = `400 ${size * 0.19}px 'Holtwood One SC', Georgia, serif`;
      pen.textAlign = 'center';
      const wide = Math.max(size * 0.8, pen.measureText(text).width + size * 0.24);
      const [x, top] = [(SHAFT + (s === 0 ? 1.75 : 0.5)) * size, (y - (s === 0 ? 0.95 : 0.72)) * size];
      pen.fillStyle = INK;
      pen.fillRect(x - wide / 2 - 2, top - 2, wide + 4, size * 0.36 + 4);
      pen.fillStyle = PAPER;
      pen.fillRect(x - wide / 2, top, wide, size * 0.36);
      pen.fillStyle = STRATA[s]!.ink;
      pen.fillText(text, x, top + size * 0.255);
    }
  }
  /** The top of the pit, on Christmas Eve. */
  private surface(scene: Scene, left: number, top: number): void {
    const { pen, size } = this;
    const { time, heap, still } = scene;
    const x0 = -left;
    pen.save();
    pen.beginPath();
    const skyTop = Math.min(-14 * size, -top - size);
    pen.rect(x0, skyTop, this.wide, size - skyTop);
    pen.clip();
    const floor = 0.55 * size;
    pen.fillStyle = INKS.r;
    pen.fillRect(x0, skyTop, this.wide, floor - skyTop + size);
    const middle = (SHAFT + 0.5) * size;
    // A low sun, cut in one go with a wide gouge.
    const [sx, sy] = [middle - 3.4 * size, -3.4 * size];
    pen.fillStyle = mix(INKS.r, PAPER, 0.3);
    for (let i = 0; i < 40; i += 1) {
      const angle = (i * Math.PI) / 20 + (still ? 0 : Math.floor(time * 1.5) * 0.02);
      gouge(pen, sx + Math.cos(angle) * size * 2, sy + Math.sin(angle) * size * 2, sx + Math.cos(angle) * size * (13 + (i % 3) * 2), sy + Math.sin(angle) * size * (13 + (i % 3) * 2), size * 0.13);
    }
    pen.fillStyle = PAPER;
    blob(pen, sx, sy, size * 1.55);
    const hill = (x: number, high: number, wave: number, move: number): number => -high * size - Math.sin(x / size / wave + move) * size * 0.5;
    for (const [colour, high, wave, move] of [[mix(INKS.r, INK, 0.55), 1.7, 2.1, 0.4], [INK, 0.85, 3.1, 2]] as const) {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.moveTo(x0, size);
      for (let x = x0; x <= x0 + this.wide + 12; x += 12) pen.lineTo(x, hill(x, high, wave, move));
      pen.lineTo(x0 + this.wide, size);
      pen.fill();
    }
    pen.fillStyle = mix(INKS.r, INK, 0.1);
    for (let x = Math.floor(x0 / size) - 1; x < (x0 + this.wide) / size + 1; x += 1) gouge(pen, x * size, hill(x * size, 0.55, 3.1, 2), (x + 1.4) * size, hill((x + 1.4) * size, 0.55, 3.1, 2), size * 0.035);
    // Snow, and what’s stood in it.
    pen.fillStyle = PAPER;
    pen.beginPath();
    pen.moveTo(x0, size * 1.02);
    for (let x = x0; x <= x0 + this.wide + 14; x += 14) pen.lineTo(x, floor - size * 0.13 - Math.sin(x / size / 1.7) * size * 0.1);
    pen.lineTo(x0 + this.wide, size * 1.02);
    pen.fill();
    this.lamproom(middle + 2.2 * size, floor);
    this.pithead(middle, floor, scene);
    this.fir(middle - 6.6 * size, floor, 1.9, still ? 0 : time);
    this.fir(middle - 7.9 * size, floor, 1.25, 0);
    // The heap, bigger for every load.
    const big = Math.min(2.6, 0.35 + Math.sqrt(heap) * 0.085) * size;
    if (heap > 0) {
      const at = middle - 3.7 * size;
      pen.fillStyle = PAPER;
      shape(pen, [at - big * 1.2, floor, at - big * 0.5, floor - big * 0.72, at, floor - big * 0.88, at + big * 0.6, floor - big * 0.62, at + big * 1.2, floor]);
      pen.fillStyle = INK;
      shape(pen, [at - big * 1.1, floor, at - big * 0.45, floor - big * 0.64, at, floor - big * 0.8, at + big * 0.55, floor - big * 0.55, at + big * 1.1, floor]);
      pen.fillStyle = PAPER;
      for (let i = 0; i < 14; i += 1) {
        const along = ((i * 0.37) % 1) * 1.5 - 0.75;
        const up = ((i * 0.61) % 1) * (0.72 - Math.abs(along) * 0.72);
        gouge(pen, at + along * big, floor - up * big, at + (along + 0.12) * big, floor - (up + 0.05) * big, size * 0.022);
      }
    }
    pen.fillStyle = PAPER;
    for (let i = 0; i < 60; i += 1) {
      const fall = still ? 0 : time * (0.35 + (i % 5) * 0.1);
      const x = (((i * 7.31 + Math.sin(fall + i) * 0.4) % 1) + ((i * 0.618) % 1)) * this.wide;
      const y = (((i * 0.377 + fall * 0.1) % 1) * 11 - 11) * size + floor;
      blob(pen, x0 + (x % this.wide), y, 1.5 + (i % 3));
    }
    pen.restore();
  }
  private fir(x: number, y: number, high: number, time: number): void {
    const { pen, size } = this;
    pen.fillStyle = INK;
    pen.fillRect(x - size * 0.08, y - size * 0.3, size * 0.16, size * 0.3);
    for (let i = 0; i < 4; i += 1) {
      const [wide, up] = [(0.62 - i * 0.13) * high * size, y - (0.18 + i * 0.4 * (high / 1.9)) * size];
      pen.fillStyle = '#1d4a35';
      shape(pen, [x - wide, up, x + wide, up, x, up - high * 0.36 * size]);
      pen.fillStyle = PAPER;
      gouge(pen, x - wide * 0.8, up - 2, x + wide * 0.2, up - high * 0.07 * size, size * 0.03);
      if (high > 1.5) for (const side of [-0.6, 0.1, 0.7]) {
        pen.fillStyle = Math.sin(time * 2 + i * 2 + side * 9) > 0 ? INKS.y : INKS.r;
        blob(pen, x + side * wide, up - size * 0.06, size * 0.05);
      }
    }
  }
  private pithead(x: number, floor: number, { cage, time, still }: Scene): void {
    const { pen, size } = this;
    const top = -4.55 * size;
    pen.strokeStyle = INK;
    pen.lineCap = 'butt';
    for (const [x1, x2] of [[-0.95, -0.36], [0.95, 0.36], [2.5, 0.4]] as const) {
      pen.lineWidth = size * 0.13;
      pen.beginPath();
      pen.moveTo(x + x1 * size, floor);
      pen.lineTo(x + x2 * size, top + size * 0.3);
      pen.stroke();
    }
    pen.lineWidth = size * 0.055;
    pen.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const wide = (at: number): number => 0.36 + ((0.95 - 0.36) * at) / 5;
      const [y1, y2] = [top + size * 0.3 + i * size * 0.9, top + size * 0.3 + (i + 1) * size * 0.9];
      pen.moveTo(x - wide(i) * size, y1);
      pen.lineTo(x + wide(i + 1) * size, y2);
      pen.moveTo(x + wide(i) * size, y1);
      pen.lineTo(x - wide(i + 1) * size, y2);
    }
    pen.stroke();
    pen.fillStyle = INK;
    pen.fillRect(x - size * 0.75, top + size * 0.3, size * 1.5, size * 0.12);
    // The wheel’s round as far as the rope’s out.
    pen.save();
    pen.translate(x, top - size * 0.25);
    pen.rotate(cage * 1.6 + (still ? 0 : Math.sin(time * 0.6) * 0.03));
    pen.fillStyle = PAPER;
    blob(pen, 0, 0, size * 0.86);
    pen.lineWidth = size * 0.12;
    pen.beginPath();
    pen.arc(0, 0, size * 0.75, 0, Math.PI * 2);
    pen.stroke();
    pen.fillStyle = INK;
    for (let i = 0; i < 8; i += 1) {
      pen.rotate(Math.PI / 4);
      gouge(pen, 0, 0, size * 0.74, 0, size * 0.045);
    }
    blob(pen, 0, 0, size * 0.14);
    pen.restore();
    pen.fillStyle = INKS.y;
    star(pen, x, top - size * 1.45, size * 0.42, 5, 0.45);
  }
  private lamproom(x: number, floor: number): void {
    const { pen, size } = this;
    const high = 1.75 * size;
    pen.fillStyle = INK;
    pen.fillRect(x + size * 3, floor - high - size * 1.5, size * 0.5, size * 1.5);
    pen.fillRect(x, floor - high, size * 4, high);
    shape(pen, [x - size * 0.3, floor - high, x + size * 0.5, floor - high - size * 0.95, x + size * 3.5, floor - high - size * 0.95, x + size * 4.3, floor - high]);
    pen.fillStyle = PAPER;
    shape(pen, [x - size * 0.3, floor - high, x + size * 0.45, floor - high - size * 1.03, x + size * 3.55, floor - high - size * 1.03, x + size * 4.3, floor - high, x + size * 3.4, floor - high - size * 0.78, x + size * 0.6, floor - high - size * 0.78]);
    for (let row = 0; row < 5; row += 1) for (let i = 0; i < (row % 2 ? 5 : 6); i += 1) gouge(pen, x + (i * 0.68 + (row % 2) * 0.34 + 0.05) * size, floor - (0.15 + row * 0.34) * size, x + (i * 0.68 + (row % 2) * 0.34 + 0.5) * size, floor - (0.15 + row * 0.34) * size, size * 0.018);
    pen.fillStyle = INKS.y;
    pen.fillRect(x + size * 0.5, floor - size * 1.25, size * 0.7, size * 0.7);
    pen.fillRect(x + size * 2.8, floor - size * 1.25, size * 0.7, size * 0.7);
    pen.fillStyle = INK;
    for (const at of [0.5, 2.8]) {
      pen.fillRect(x + (at + 0.32) * size, floor - size * 1.25, size * 0.06, size * 0.7);
      pen.fillRect(x + at * size, floor - size * 0.93, size * 0.7, size * 0.06);
    }
    pen.fillStyle = INKS.r;
    pen.fillRect(x + size * 1.65, floor - size * 1.3, size * 0.7, size * 1.3);
    pen.fillStyle = INKS.g;
    for (let i = 0; i < 9; i += 1) blob(pen, x + size * 2 + Math.cos(i * 0.7) * size * 0.17, floor - size * 0.92 + Math.sin(i * 0.7) * size * 0.17, size * 0.065);
  }
}
