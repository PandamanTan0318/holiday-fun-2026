import { IDS, TALL, WIDE, type Id, type Light, type SetName } from './cast';
import { Audience, drawCurtain, paintFront, VIEW } from './house';
import { CARD, paintCard, Rig, Workshop, type Pen } from './rig';
import { SETS, TREE, TREE_AT, type Sheet } from './scenery';
import { Stage } from './stage';

/** The middle of the lamp, the rest of the screen, and its corners. */
const LAMPS: Readonly<Record<Light, readonly [string, string, string]>> = {
  amber: ['#fff0bd', '#ffc060', '#d86a2a'],
  blue: ['#d9eeff', '#7fb0dc', '#2a4a8c'],
  rose: ['#ffe9e2', '#ff9fb0', '#b93466'],
};

function sheet(wide: number, tall: number): [HTMLCanvasElement, Pen] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(wide));
  canvas.height = Math.max(1, Math.round(tall));
  return [canvas, canvas.getContext('2d')!];
}

/** What is lit up under the puppet that the page points at. */
export interface Pointer {
  readonly x: number;
  readonly y: number;
}

export class View {
  readonly audience = new Audience();
  /** 1 is shut. */
  curtain = 1;
  pointer: Pointer | null = null;
  /** Thunder shakes the scenery, and lightning is behind it. */
  private flash = 0;
  private scale = 0;
  private time = 0;
  private tree = 0.42;
  private front: HTMLCanvasElement | null = null;
  private readonly workshop = new Workshop();
  private readonly painted = new Map<string, HTMLCanvasElement>();
  private readonly rigs: Map<Id, Rig>;
  private readonly pen: Pen;
  /** How far each lamp is turned up. */
  private readonly lamps: Record<Light, number> = { amber: 1, blue: 0, rose: 0 };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly stage: Stage,
  ) {
    this.pen = canvas.getContext('2d')!;
    this.rigs = new Map(IDS.map((id) => [id, new Rig(stage.get(id))]));
  }

  resize(): void {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(this.canvas.clientWidth * ratio);
    if (!width || width === this.canvas.width) return;
    this.canvas.width = width;
    this.canvas.height = Math.round((width * VIEW.tall) / VIEW.wide);
    this.scale = width / VIEW.wide;
    this.painted.clear();
    const [front, pen] = sheet(this.canvas.width, this.canvas.height);
    pen.scale(this.scale, this.scale);
    pen.translate(-VIEW.left, -VIEW.top);
    paintFront(pen);
    this.front = front;
    this.workshop.sized(this.scale);
  }

  /** From the page to the stage. */
  at(clientX: number, clientY: number): { x: number; y: number } {
    const box = this.canvas.getBoundingClientRect();
    const unit = VIEW.wide / (box.width || 1);
    return { x: (clientX - box.left) * unit + VIEW.left, y: (clientY - box.top) * unit + VIEW.top };
  }

  /** The puppet at a point: where two overlap, the one whose middle is nearer. */
  who({ x, y }: { x: number; y: number }, spare: number): Id | null {
    let [best, least]: [Id | null, number] = [null, 1];
    for (const id of this.order()) {
      const actor = this.stage.get(id);
      const { side, up } = REACH[id];
      const off = Math.max(Math.abs(x - actor.x) / (side + spare), Math.abs(y - actor.y + up / 2) / (up / 2 + spare));
      if (off <= least) [best, least] = [id, off];
    }
    return best;
  }

  private order(): Id[] {
    // Props last, or nobody could pick them up again.
    const depth = (id: Id): number => (this.stage.get(id).held ? 3 : id === 'pudding' || id === 'slipper' ? 2 : id === 'goose' ? 1 : id === 'moon' ? -1 : 0);
    return IDS.filter((id) => this.stage.get(id).on).sort((a, b) => depth(a) - depth(b));
  }

  thunder(): void {
    this.flash = 1;
  }

  /** The set has just been changed, behind the curtain. */
  strike(): void {
    this.tree = this.stage.grown ? 1 : 0.42;
    for (const light of ['amber', 'blue', 'rose'] as const) this.lamps[light] = light === this.stage.light ? 1 : 0;
  }

  advance(seconds: number): void {
    this.time += seconds;
    this.flash = Math.max(0, this.flash - seconds * 1.1);
    this.tree += ((this.stage.grown ? 1 : 0.42) - this.tree) * (1 - Math.exp(-1.8 * seconds));
    for (const light of ['amber', 'blue', 'rose'] as const) this.lamps[light] += ((light === this.stage.light ? 1 : 0) - this.lamps[light]) * (1 - Math.exp(-5 * seconds));
    for (const id of IDS) this.rigs.get(id)!.step(this.stage.get(id).on ? seconds : 0);
    this.audience.advance(seconds);
  }

  draw(still: boolean): void {
    const { pen, scale } = this;
    if (!scale || !this.front) return;
    pen.setTransform(scale, 0, 0, scale, -VIEW.left * scale, -VIEW.top * scale);
    pen.save();
    pen.beginPath();
    pen.rect(-1, -1, WIDE + 2, TALL + 2);
    pen.clip();
    if (this.curtain < 1) this.drawStage(pen, still);
    pen.restore();
    drawCurtain(pen, this.curtain);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(this.front, 0, 0);
    pen.setTransform(scale, 0, 0, scale, -VIEW.left * scale, -VIEW.top * scale);
    this.audience.drawRoses(pen);
    this.audience.draw(pen, still);
    if (this.pointer && this.curtain === 0) this.drawPointer(pen, this.pointer, still);

  }

  private drawStage(pen: Pen, still: boolean): void {
    const { stage } = this;
    const flicker = still ? 1 : 1 + Math.sin(this.time * 9) * 0.012 + Math.sin(this.time * 23.7) * 0.012;
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, WIDE, TALL);
    for (const light of ['amber', 'blue', 'rose'] as const) {
      const strength = this.lamps[light];
      if (strength < 0.01) continue;
      const glow = pen.createRadialGradient(400, 210, 20, 400, 230, 560 * flicker);
      const [heart, body, edge] = LAMPS[light];
      glow.addColorStop(0, heart);
      glow.addColorStop(0.45, body);
      glow.addColorStop(1, edge);
      pen.globalAlpha = strength / (strength + this.over(light));
      pen.fillStyle = glow;
      pen.fillRect(0, 0, WIDE, TALL);
    }
    pen.globalAlpha = 1;
    if (this.flash > 0.55 && !still) {
      pen.fillStyle = `rgb(255 255 255 / ${Math.round(70 * this.flash)}%)`;
      pen.fillRect(0, 0, WIDE, TALL);
    }
    const shake = still ? 0 : this.flash;
    const set = SETS[stage.set];
    pen.save();
    pen.translate(Math.sin(this.time * 60) * 3 * shake, 0);
    pen.drawImage(this.sheets(stage.set, 'behind', set.behind), 0, 0, WIDE, TALL);
    if (set.fire) this.drawFire(pen, set.fire.x, set.fire.y, still);
    if (stage.set === 'ballroom') this.drawTree(pen);
    pen.restore();
    for (const id of this.order()) {
      this.drawGlow(pen, id);
      this.rigs.get(id)!.draw(pen, this.workshop, shake);
      this.drawTrouble(pen, id, still);
    }
    pen.drawImage(this.sheets(stage.set, 'before', set.before), 0, 0, WIDE, TALL);

    const dark = pen.createRadialGradient(400, 230, 300, 400, 230, 560);
    dark.addColorStop(0, 'rgb(30 5 20 / 0%)');
    dark.addColorStop(1, 'rgb(30 5 20 / 55%)');
    pen.fillStyle = dark;
    pen.fillRect(0, 0, WIDE, TALL);
  }

  /** How bright the lamps drawn after this one are: each is painted over the last. */
  private over(light: Light): number {
    const order: readonly Light[] = ['amber', 'blue', 'rose'];
    return order.slice(0, order.indexOf(light)).reduce((sum, each) => sum + (this.lamps[each] < 0.01 ? 0 : this.lamps[each]), 0);
  }

  private sheets(set: SetName, which: string, sheets: readonly Sheet[]): HTMLCanvasElement {
    const key = `${set} ${which}`;
    let whole = this.painted.get(key);
    if (!whole) {
      const { scale } = this;
      const [canvas, pen] = sheet(WIDE * scale, TALL * scale);
      for (const each of sheets) {
        // Holes go through one sheet, and not the ones behind it.
        const [one, cutter] = sheet(canvas.width, canvas.height);
        cutter.scale(scale, scale);
        paintCard(cutter, each, (2 + (1 - each.near) * 7) * scale);
        pen.globalAlpha = each.near;
        pen.drawImage(one, 0, 0);
      }
      whole = canvas;
      this.painted.set(key, whole);
    }
    return whole;
  }

  private drawTree(pen: Pen): void {
    const key = 'tree';
    let tree = this.painted.get(key);
    if (!tree) {
      const [canvas, cutter] = sheet(220 * this.scale, 300 * this.scale);
      cutter.scale(this.scale, this.scale);
      cutter.translate(110, 284);
      paintCard(cutter, TREE, 2.4 * this.scale);
      tree = canvas;
      this.painted.set(key, tree);
    }
    pen.save();
    pen.globalAlpha = TREE.near;
    pen.translate(TREE_AT.x, TREE_AT.y - 6);
    // It outgrows the ballroom, as it should.
    const size = this.tree * 1.42;
    pen.scale(size, size);
    pen.drawImage(tree, -110, -284, 220, 300);
    pen.restore();
  }

  private drawFire(pen: Pen, x: number, y: number, still: boolean): void {
    const time = still ? 0 : this.time;
    for (const [colour, size] of [['rgb(224 42 31 / 80%)', 1], ['rgb(255 138 28 / 90%)', 0.72], ['#ffe27a', 0.42]] as const) {
      pen.fillStyle = colour;
      for (const [dx, tall, beat] of [[-26, 58, 0], [0, 88, 2], [24, 64, 4]] as const) {
        const sway = Math.sin(time * 5 + beat) * 7 * size;
        const high = tall * size * (1 + 0.14 * Math.sin(time * 8.3 + beat * 1.7));
        const half = 21 * size;
        pen.beginPath();
        pen.moveTo(x + dx - half, y);
        pen.quadraticCurveTo(x + dx - half * 1.2, y - high * 0.45, x + dx + sway, y - high);
        pen.quadraticCurveTo(x + dx + half * 1.2, y - high * 0.45, x + dx + half, y);
        pen.fill();
      }
    }
  }

  private drawGlow(pen: Pen, id: Id): void {
    const actor = this.stage.get(id);
    if (id !== 'star' && id !== 'pip' && id !== 'moon') return;
    if (actor.poorly) return;
    const [dx, dy, size] = id === 'star' ? [0, -46, 105] : id === 'moon' ? [-25, -64, 130] : [38 * actor.dir, -42, 62];
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    const glow = pen.createRadialGradient(actor.x + dx, actor.y + dy, 0, actor.x + dx, actor.y + dy, size);
    glow.addColorStop(0, 'rgb(255 214 110 / 60%)');
    glow.addColorStop(1, 'rgb(255 190 90 / 0%)');
    pen.fillStyle = glow;
    pen.fillRect(actor.x + dx - size, actor.y + dy - size, size * 2, size * 2);
    pen.restore();
  }

  /** Puddles, and stars round the head. */
  private drawTrouble(pen: Pen, id: Id, still: boolean): void {
    const { x, y, poorly } = this.stage.get(id);
    if (!poorly) return;
    pen.fillStyle = CARD;
    if (id === 'snowman') {
      pen.beginPath();
      pen.ellipse(x, y - 2, 78, 7, 0, 0, Math.PI * 2);
      pen.fill();
    } else if (id === 'mouse') {
      for (let i = 0; i < 4; i++) {
        const angle = (still ? 0 : this.time * 4) + (i * Math.PI) / 2;
        const [sx, sy] = [x + Math.cos(angle) * 40, y - 176 + Math.sin(angle) * 9];
        pen.beginPath();
        for (let j = 0; j < 10; j++) pen.lineTo(sx + Math.cos((j * Math.PI) / 5 + angle) * (j % 2 ? 3 : 8), sy + Math.sin((j * Math.PI) / 5 + angle) * (j % 2 ? 3 : 8));
        pen.fill();
      }
    }
  }

  private drawPointer(pen: Pen, { x, y }: Pointer, still: boolean): void {
    const beat = still ? 0.5 : (Math.sin(this.time * 5) + 1) / 2;
    pen.save();
    pen.translate(x, y);
    pen.lineCap = 'round';
    for (const [colour, wide] of [['#fff6da', 11], ['#c3182c', 5]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = wide;
      pen.setLineDash([14, 13]);
      pen.beginPath();
      pen.arc(0, 0, 36 + beat * 7, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.restore();
  }

  /** A small picture of a puppet standing still, for a button or a poster. */
  portrait(canvas: HTMLCanvasElement, ids: readonly { readonly id: Id; readonly x: number; readonly flip?: boolean; readonly up?: number }[], scale: number): void {
    const pen = canvas.getContext('2d')!;
    const workshop = new Workshop().sized(scale);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    for (const { id, x, flip, up = 0 } of ids) {
      const actor = { ...new Stage().get(id), on: true, x: 0, y: 420, dir: flip ? (-1 as const) : (1 as const), held: null };
      pen.setTransform(scale, 0, 0, scale, x, canvas.height - (4 + up) * scale);
      pen.translate(0, -420);
      new Rig(actor).draw(pen, workshop, 0);
    }
  }
}

/** Where a puppet can be taken hold of, in stage units from its feet. */
const REACH: Readonly<Record<Id, { side: number; up: number }>> = {
  granny: { side: 46, up: 172 },
  snowman: { side: 52, up: 205 },
  pudding: { side: 44, up: 62 },
  star: { side: 42, up: 90 },
  moon: { side: 54, up: 132 },
  pip: { side: 42, up: 138 },
  clara: { side: 40, up: 156 },
  nutcracker: { side: 40, up: 200 },
  mouse: { side: 46, up: 160 },
  slipper: { side: 38, up: 40 },
  santa: { side: 56, up: 166 },
  reindeer: { side: 68, up: 180 },
  cat: { side: 54, up: 92 },
  goose: { side: 54, up: 126 },
};
