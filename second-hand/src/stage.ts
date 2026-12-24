import { at, body, box, confetti, cuffOf, DISPLAY, glove, GOLD, INK, limb, oval, PAPER, PINK, poly, RED, shape, shout, stroke, TEAL, write, BLUE, type Pen } from './ink';
import type { Party } from './parties';
import { SECONDS, SLIPS, type Run } from './run';
import { clamp, orderFor } from './task';
import { bigHand } from './tasks/clocks';

export const WORDS = ['Ten', 'Nine', 'Eight', 'Seven', 'Six', 'Five', 'Four', 'Three', 'Two', 'One'];

export interface Scene {
  readonly run: Run | null;
  readonly party: Party;
  /** At the end of a countdown: how many of the ten went right, and whether it was enough. */
  readonly midnight: { readonly done: number; readonly well: boolean; readonly struck: boolean } | null;
  /** Nothing jumps about. */
  readonly calm: boolean;
}

/** How far the clock's rim reaches, in dial units. */
const RIM = 116;

/** Paints the tower, its clock, and what's going on inside the dial. */
export class Stage {
  /** The middle of the dial and its size, in CSS pixels. */
  private x = 0;
  private y = 0;
  private unit = 0;
  private width = 0;
  private height = 0;
  private second = -1.2;
  private speed = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    /** An empty box that the page's layout puts where the clock belongs. */
    private readonly spot: HTMLElement,
  ) {}

  /** From a place on the screen to one on the dial. */
  toDial(x: number, y: number): [number, number] {
    const box = this.canvas.getBoundingClientRect();
    return [(x - box.left - this.x) / this.unit, (y - box.top - this.y) / this.unit];
  }

  private settle(seconds: number, calm: boolean): void {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    const [wide, tall] = [Math.round(this.width * ratio), Math.round(this.height * ratio)];
    const resized = this.canvas.width !== wide || this.canvas.height !== tall;
    if (resized) {
      this.canvas.width = wide;
      this.canvas.height = tall;
    }
    const [view, room] = [this.canvas.getBoundingClientRect(), this.spot.getBoundingClientRect()];
    // Room for the rim all round, and for the order underneath.
    const unit = Math.max(0.4, Math.min(room.width / (RIM * 2 + 8), room.height / (RIM * 2 + 38)));
    const x = room.left - view.left + room.width / 2;
    const y = room.top - view.top + (room.height - 32 * unit) / 2;
    const pull = this.unit === 0 || resized || calm ? 1 : 1 - Math.exp(-7 * seconds);
    this.x += (x - this.x) * pull;
    this.y += (y - this.y) * pull;
    this.unit += (unit - this.unit) * pull;
  }

  draw(time: number, seconds: number, scene: Scene): void {
    const pen = this.canvas.getContext('2d');
    if (!pen) return;
    this.settle(seconds, scene.calm);
    const { run, party, midnight } = scene;
    const scale = this.canvas.width / Math.max(1, this.width);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    this.drawSky(pen, party, time, midnight?.done ?? 0, scene.calm);
    pen.save();
    pen.translate(this.x, this.y);
    pen.scale(this.unit, this.unit);
    this.drawTower(pen, party);
    this.drawRim(pen, party, run, scene.calm ? 0 : time);
    pen.save();
    pen.beginPath();
    pen.arc(0, 0, 100, 0, Math.PI * 2);
    pen.clip();
    const looking = run && (run.phase === 'play' || run.phase === 'after' || run.phase === 'order');
    if (!looking) this.drawFace(pen, scene, time, seconds);
    else {
      const opening = run.phase === 'order' && !scene.calm ? Math.min(1, run.since / 0.22) : 1;
      if (opening < 1) {
        this.drawFace(pen, scene, time, seconds);
        pen.beginPath();
        pen.arc(0, 0, 100 * opening, 0, Math.PI * 2);
        pen.clip();
      }
      this.drawTask(pen, run, scene.calm);
    }
    pen.restore();
    stroke(pen, INK, 4, () => pen.arc(0, 0, 100, 0, Math.PI * 2));
    pen.restore();
    this.drawCrowd(pen, time, scene);
    if (!run || run.phase === 'over') return;
    pen.translate(this.x, this.y);
    pen.scale(this.unit, this.unit);
    this.drawNotices(pen, run, scene.calm);
  }

  private drawSky(pen: Pen, party: Party, time: number, fireworks: number, calm: boolean): void {
    const { width, height } = this;
    const night = pen.createLinearGradient(0, 0, 0, height);
    night.addColorStop(0, party.sky[0]);
    night.addColorStop(1, party.sky[1]);
    pen.fillStyle = night;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = PAPER;
    for (let i = 0; i < 70; i++) {
      pen.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(i * 3.3 + (calm ? 0 : time * 0.8)));
      pen.beginPath();
      pen.arc((((i * 0.6180339) % 1) * width), ((i * 0.7548776) % 1) * height * 0.8, 0.8 + (i % 3) * 0.6, 0, Math.PI * 2);
      pen.fill();
    }
    pen.globalAlpha = 1;
    // One firework for everything that got done.
    const colours = [GOLD, RED, TEAL, PINK, BLUE, PAPER];
    for (let i = 0; i < fireworks; i++) {
      const round = calm ? 0.6 : ((time * 0.45 + i * 0.37) % 1.6);
      if (round > 1) continue;
      const turn = calm ? 0 : Math.floor(time * 0.45 + i * 0.37);
      const x = (((i * 0.6180339 + turn * 0.31) % 1) * 0.92 + 0.04) * width;
      const y = (((i * 0.7548776 + turn * 0.17) % 1) * 0.5 + 0.06) * height;
      const reach = (0.12 + (i % 3) * 0.04) * Math.min(width, height) * (1 - (1 - round) ** 3);
      pen.globalAlpha = Math.min(1, (1 - round) * 2);
      for (let n = 0; n < 14; n++) {
        const way = (n / 14) * Math.PI * 2 + i;
        stroke(pen, colours[(i + (n % 2)) % colours.length]!, 3.5, () => {
          pen.moveTo(x + Math.cos(way) * reach * 0.72, y + Math.sin(way) * reach * 0.72 + round * round * 14);
          pen.lineTo(x + Math.cos(way) * reach, y + Math.sin(way) * reach + round * round * 20);
        });
      }
    }
    pen.globalAlpha = 1;
  }

  private drawTower(pen: Pen, party: Party): void {
    const floor = (this.height - this.y) / this.unit + 10;
    // The town behind.
    const edge = Math.max(this.x, this.width - this.x) / this.unit + 40;
    for (let x = -edge, i = 0; x < edge; i++) {
      const wide = 40 + ((i * 37) % 34);
      const tall = 62 + ((i * 53) % 70);
      shape(pen, party.trim, () => { pen.moveTo(x, floor); pen.lineTo(x, floor - tall); pen.lineTo(x + wide / 2, floor - tall - 24); pen.lineTo(x + wide, floor - tall); pen.lineTo(x + wide, floor); });
      for (let n = 0; n < 6; n++) if ((i * 7 + n * 5) % 3) box(pen, (i + n) % 4 ? party.glow : party.sky[1], x + 9 + (n % 2) * (wide - 28), floor - tall + 8 + Math.floor(n / 2) * 24, 10, 14, 1, 2);
      x += wide;
    }
    shape(pen, party.tower, () => pen.rect(-128, -20, 256, floor + 30));
    for (let y = 134; y < floor; y += 24) for (let i = -5; i < 6; i++) stroke(pen, 'rgb(35 25 66 / 16%)', 3, () => { const x = i * 26 + ((y / 24) % 2 < 1 ? 13 : 0); pen.moveTo(x - 7, y); pen.lineTo(x + 7, y); });
    shape(pen, party.trim, () => { pen.moveTo(-142, -30); pen.lineTo(0, -196); pen.lineTo(142, -30); pen.closePath(); });
    oval(pen, party.glow, 0, -140, 11);
    limb(pen, GOLD, 4, () => { pen.moveTo(0, -196); pen.lineTo(0, -222); });
    oval(pen, GOLD, 0, -224, 6);
    shape(pen, party.tower, () => pen.arc(0, 0, 130, 0, Math.PI * 2));
  }

  /** Sixty lamps round the edge, which go out as the time does. */
  private drawRim(pen: Pen, party: Party, run: Run | null, time: number): void {
    oval(pen, party.trim, 0, 0, RIM);
    const left = run && run.phase !== 'over' ? run.left : 1;
    const lit = Math.ceil(left * 60);
    const hurry = left < 0.3;
    for (let i = 0; i < 60; i++) {
      const way = ((i + 0.5) / 60) * Math.PI * 2;
      const on = 59 - i < lit;
      pen.fillStyle = !on ? 'rgb(0 0 0 / 35%)' : hurry ? (Math.floor(time * 10) % 2 ? '#ff7a6b' : RED) : party.glow;
      pen.beginPath();
      pen.arc(Math.sin(way) * 108.3, -Math.cos(way) * 108.3, i % 5 === 2 ? 3.4 : 2.7, 0, Math.PI * 2);
      pen.fill();
    }
  }

  private drawFace(pen: Pen, { run, midnight, calm }: Scene, time: number, seconds: number): void {
    pen.fillStyle = PAPER;
    pen.fillRect(-101, -101, 202, 202);
    for (let i = 1; i <= 12; i++) {
      const way = (i / 12) * Math.PI * 2;
      write(pen, String(i), Math.sin(way) * 82, -Math.cos(way) * 82, i % 3 ? 13 : 19, i === 12 ? RED : INK);
    }
    const over = midnight !== null;
    const awake = midnight?.struck ?? false;
    // Without a countdown it's the last ten seconds, over and over, and it never gets there.
    const wanted = over ? 0.55 + (calm ? 0 : Math.floor(time) % 5) * (Math.PI / 30) : run ? (run.leaping ? 0 : run.setup.mode === 'party' ? -(SECONDS - Math.min(run.at, SECONDS - 1)) * (Math.PI / 30) : (run.at % 60) * (Math.PI / 30)) : (Math.floor(calm ? 0 : time) % 10 - 10) * (Math.PI / 30);
    if (calm) this.second = wanted;
    else for (let i = 0; i < 4; i++) {
      this.speed += ((wanted - this.second) * 620 - this.speed * 20) * (seconds / 4);
      this.second += this.speed * (seconds / 4);
    }
    if (run && run.phase !== 'over') {
      const left = SECONDS - run.at;
      const word = run.leaping ? 'One more' : run.setup.mode === 'party' ? (WORDS[SECONDS - left] ?? '') : run.setup.mode === 'late' ? String(run.at + 1) : 'Practice';
      const beat = calm ? 1 : 1 + Math.max(0, 0.25 - run.since) * 1.4;
      at(pen, 0, 31, 0, beat, () => shout(pen, word, 0, 0, 34, 118, GOLD));
      if (run.setup.mode === 'party') for (let i = 0; i < SECONDS; i++) {
        const mark = run.marks[i];
        oval(pen, mark ? (mark.done ? '#7ed67a' : RED) : '#fff', (i - 4.5) * 10.4, 58, 4.2, 4.2, 2);
      } else if (run.setup.mode === 'late') for (let i = 0; i < SLIPS; i++) oval(pen, i < run.slips ? RED : '#fff', (i - 1) * 16, 60, 5.4, 5.4, 2);
    }
    limb(pen, RED, 7, () => { pen.moveTo(0, 8); pen.lineTo(0, -26); });
    oval(pen, '#fff', 0, -34, 9);
    at(pen, 0, 0, awake || run?.leaping ? 0 : -0.1, 0.86, () => {
      limb(pen, '#3a3f6b', 11, () => { pen.moveTo(0, 12); pen.lineTo(0, -40); });
      bigHand(pen, !(awake || run?.leaping), calm ? 0 : time);
    });
    at(pen, 0, 0, this.second, 1, () => {
      stroke(pen, INK, 5, () => { pen.moveTo(0, 26); pen.lineTo(0, -46); });
      oval(pen, INK, 0, 22, 6);
      at(pen, -5, -92, -0.18, 0.86, () => glove(pen, 'point'));
    });
    oval(pen, GOLD, 0, 0, 7);
  }

  private drawTask(pen: Pen, run: Run, calm: boolean): void {
    const { task, play, hand, party, verdict, ago } = run;
    pen.fillStyle = task.ground;
    pen.fillRect(-101, -101, 202, 202);
    const time = calm ? run.time * 0.35 : run.time;
    pen.save();
    if (verdict === false && ago < 0.35 && !calm) pen.translate(Math.sin(ago * 80) * 4 * (0.35 - ago) * 3, 0);
    play.draw(pen, { hand, time, verdict, ago, party });
    pen.restore();
    const pose = play.pose?.(hand) ?? 'point';
    const [x, y] = play.place?.(hand) ?? [hand.x, hand.y];
    // A tap shows as a dip.
    const size = hand.down && pose !== 'walk' ? 0.94 : 1;
    const step = pose === 'walk' && !calm ? Math.sin(run.time * 14) * 0.08 : 0;
    const [cx, cy] = cuffOf(pose);
    limb(pen, '#3a3f6b', 7, () => {
      pen.moveTo(x + cx, y + cy);
      if (pose === 'walk') pen.quadraticCurveTo(x + 8, -80, x * 0.5 + 40, -140);
      else {
        // From below, or from the side when it's held high, so as not to hide what it's doing.
        const high = clamp((-10 - y) / 36, 0, 1);
        pen.quadraticCurveTo(x * 0.8 + 26 + high * 34, (y * 0.6 + 74) * (1 - high) + (y + 50) * high, 66 + x * 0.3 + high * 84, 140 - high * 150);
      }
    });
    at(pen, x, y, step, size, () => glove(pen, pose));
    if (run.phase === 'order') {
      pen.fillStyle = 'rgb(35 25 66 / 30%)';
      pen.fillRect(-101, -101, 202, 202);
      const grow = calm ? 1 : 1 + Math.max(0, 0.18 - run.since) * 5;
      at(pen, 0, 0, -0.05, grow, () => shout(pen, orderFor(task, party), 0, 0, 34, 164));
    }
    if (verdict !== null && !run.leaping) {
      if (verdict && !calm) confetti(pen, ago, 0, 0, 18);
    }
  }

  /** The order, kept in sight under the dial, and which second this is. */
  private drawNotices(pen: Pen, run: Run, calm: boolean): void {
    if (run.phase === 'play' && !run.leaping) {
      const text = orderFor(run.task, run.party);
      pen.font = `400 17px ${DISPLAY}`;
      const wide = Math.min(200, pen.measureText(text).width + 34);
      poly(pen, '#c23b3b', [-wide / 2 - 16, 117, wide / 2 + 16, 117, wide / 2 + 8, 131, wide / 2 + 16, 145, -wide / 2 - 16, 145, -wide / 2 - 8, 131]);
      box(pen, RED, -wide / 2, 111, wide, 29, 4);
      write(pen, text, 0, 126.5, 17 * Math.min(1, (wide - 16) / pen.measureText(text).width), PAPER);
    }
    if (run.verdict !== null && !run.leaping) {
      // Under the dial, so that nobody misses what they've done.
      const pop = calm ? 1 : Math.min(1, 0.4 + run.ago * 7);
      at(pen, 0, 122, -0.05, pop, () => shout(pen, run.verdict ? 'Done!' : run.late ? 'Too late!' : 'Oh dear!', 0, 0, 34, 190, run.verdict ? '#a9f59d' : '#ffb1a6'));
    }
    if (run.phase === 'count' || run.leaping || run.setup.mode === 'practice') return;
    const number = run.setup.mode === 'late' ? run.marks.length + (run.verdict === null ? 1 : 0) : SECONDS - run.marks.length + (run.verdict === null ? 0 : 1);
    oval(pen, GOLD, -86, -86, 19);
    write(pen, String(number), -86, -85, number > 99 ? 14 : 20);
  }

  /** Everybody in the square, with their backs to us and their eyes on the clock. */
  private drawCrowd(pen: Pen, time: number, { run, midnight, calm }: Scene): void {
    const { width, height } = this;
    const size = clamp(Math.min(width, height) / 620, 0.55, 1.25);
    const coats = ['#3a3f6b', '#5e2a4f', '#24506b', '#6b3a2a', '#2f5c4a'];
    const hats = [RED, GOLD, TEAL, PINK, BLUE];
    const glad = midnight ? midnight.well : run?.phase === 'after' ? run.verdict : null;
    for (const row of [0, 1]) for (let x = -20 + row * 24, i = row * 3; x < width + 40; x += 46 * size, i++) {
      const hop = calm || !glad ? 0 : Math.abs(Math.sin(time * 9 + i * 1.7)) * 11;
      const sag = glad === false ? 5 : 0;
      const sway = calm ? 0 : Math.sin(time * 1.6 + i) * 1.5;
      at(pen, x + sway, height + (6 + row * 18 - hop + sag - ((i * 31) % 12)) * size, sway * 0.02, size, () => {
        if (glad) limb(pen, coats[i % 5]!, 8, () => { pen.moveTo(-15, 4); pen.lineTo(-20, -34); pen.moveTo(15, 4); pen.lineTo(20, -34); });
        body(pen, coats[i % 5]!, 42, 60);
        oval(pen, ['#5b3a29', '#1f1530', '#b5472c', '#d9b25f', '#bdb6c9'][(i * 7) % 5]!, 0, -16, 15, 16);
        if (i % 3 === 0) poly(pen, hats[i % 5]!, [-10, -28, 0, -54, 10, -28]);
        else if (i % 3 === 1) shape(pen, hats[(i + 2) % 5]!, () => { pen.moveTo(-16, -20); pen.bezierCurveTo(-14, -42, 14, -42, 16, -20); pen.closePath(); });
      });
    }
  }
}

