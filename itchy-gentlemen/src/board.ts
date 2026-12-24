import { complete, lines, says, squares, type Line, type Mark, type Pattern, type Run, type Stitch } from './knit';
import { ink, shade, wool, WOOLS, type Trio } from './wools';

const PAPER = '#fffaf0';
const RULE = '#e0cfb0';
const FIFTH = '#a98f68';
const INK = '#2b1d1a';
/** The room each number takes, in squares. */
const STEP = 0.74;

export interface Hooks {
  /** Something was put in, or taken out. */
  marked(put: Mark): void;
  /** The needles are down, and something is different. */
  settled(): void;
  say(words: string): void;
}

/** The pattern on its squared paper, and the knitting on it. */
export class Board {
  pattern!: Pattern;
  marks: Mark[] = [];
  wools: Trio = [0, 1, 2];
  tool: Stitch = 1;
  /** Making a pattern up, not following one. There are no numbers, and every square is something. */
  drawing = false;
  locked = false;
  look: Line | null = null;
  pins: readonly number[] = [];
  private undo: Mark[][] = [];
  private cell = 20;
  private left = 0;
  private top = 0;
  private cursor = 0;
  private keyed = false;
  private last: Mark | undefined;
  private stroke: { id: number; put: Mark; over: Mark; at: number; first: number; count: number; before: Mark[] } | null = null;
  private hover: number | null = null;
  private revealed = 0;
  private since = 0;
  private raf = 0;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly room: HTMLElement,
    private readonly hooks: Hooks,
  ) {
    canvas.addEventListener('pointerdown', (event) => this.down(event));
    canvas.addEventListener('pointermove', (event) => this.move(event));
    canvas.addEventListener('pointerup', (event) => this.up(event));
    canvas.addEventListener('pointercancel', (event) => this.up(event));
    canvas.addEventListener('lostpointercapture', (event) => this.up(event));
    canvas.addEventListener('pointerleave', () => {
      this.hover = null;
      this.paint();
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    canvas.addEventListener('keydown', (event) => this.key(event));
    canvas.addEventListener('focus', () => {
      this.keyed = canvas.matches(':focus-visible');
      this.paint();
    });
    canvas.addEventListener('blur', () => {
      this.keyed = false;
      this.paint();
    });
    new ResizeObserver(() => this.fit()).observe(room);
  }

  start(pattern: Pattern, wools: Trio, marks: readonly Mark[], drawing = false): void {
    cancelAnimationFrame(this.raf);
    Object.assign(this, { pattern, wools, marks: [...marks], drawing, locked: false, look: null, pins: [], undo: [], cursor: 0, keyed: false, last: undefined, stroke: null, hover: null, revealed: 0, tool: 1 });
    // The second half of a double click lands here, and wasn't meant for the knitting.
    this.since = performance.now();
    this.fit();
  }
  get canUndo(): boolean {
    return this.undo.length > 0;
  }
  back(): boolean {
    if (this.locked) return false;
    // A stroke that's still going is what gets undone.
    const before = this.stroke?.before ?? this.undo.pop();
    this.stroke = null;
    if (!before) return false;
    this.marks = before;
    this.changed();
    return true;
  }
  /** Put the needles down, even with a finger still on them. */
  rest(): void {
    const { stroke } = this;
    if (!stroke) return;
    this.stroke = null;
    if (stroke.count === 0) return;
    this.undo.push(stroke.before);
    this.hooks.settled();
  }
  /** Change several squares at once, as one thing to undo. */
  set(changes: readonly { at: number; stitch: Mark }[]): void {
    if (this.stroke && this.stroke.count > 0) this.undo.push(this.stroke.before);
    this.stroke = null;
    this.undo.push([...this.marks]);
    for (const { at, stitch } of changes) this.marks[at] = stitch;
    this.changed();
  }
  private changed(): void {
    this.look = null;
    this.pins = [];
    this.hooks.settled();
    this.paint();
  }

  /** Knit in all that was left plain, from the bottom up, and then call back. */
  reveal(still: boolean, then: () => void): void {
    this.locked = true;
    this.stroke = null;
    this.look = null;
    this.hover = null;
    const from = performance.now();
    const step = (now: number): void => {
      this.revealed = still ? 1 : Math.min(1, (now - from) / 1100);
      this.paint();
      if (this.revealed < 1) this.raf = requestAnimationFrame(step);
      else then();
    };
    if (still) step(from);
    else this.raf = requestAnimationFrame(step);
  }

  fit(): void {
    if (!this.pattern) return;
    const { wide, tall, rows, cols } = this.pattern;
    const { clientWidth, clientHeight } = this.room;
    if (clientWidth < 20 || clientHeight < 20) return;
    const most = (all: readonly (readonly Run[])[]) => (this.drawing ? 0 : Math.max(1, ...all.map((runs) => runs.length)) * STEP + 0.2);
    const [side, above] = [most(rows), most(cols)];
    this.cell = Math.max(10, Math.min(60, Math.floor(Math.min((clientWidth - 6) / (wide + side), (clientHeight - 6) / (tall + above)))));
    this.left = Math.round(side * this.cell) + 3;
    this.top = Math.round(above * this.cell) + 3;
    const width = this.left + wide * this.cell + 3;
    const height = this.top + tall * this.cell + 3;
    const sharp = Math.min(3, devicePixelRatio || 1);
    this.canvas.width = Math.round(width * sharp);
    this.canvas.height = Math.round(height * sharp);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    // Where the squares are, for the browser tests.
    this.canvas.dataset.squares = [this.left, this.top, this.cell].join(' ');
    this.paint();
  }
  private under(event: PointerEvent, near = false): number | null {
    const box = this.canvas.getBoundingClientRect();
    let x = Math.floor((event.clientX - box.left - this.left) / this.cell);
    let y = Math.floor((event.clientY - box.top - this.top) / this.cell);
    const { wide, tall } = this.pattern;
    if (near) {
      x = Math.max(0, Math.min(wide - 1, x));
      y = Math.max(0, Math.min(tall - 1, y));
    }
    return x < 0 || y < 0 || x >= wide || y >= tall ? null : y * wide + x;
  }
  private down(event: PointerEvent): void {
    this.keyed = false;
    if (this.locked || this.stroke || performance.now() - this.since < 400 || (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 2)) return;
    const at = this.under(event);
    if (at === null) return;
    const tool = event.button === 2 ? 0 : this.tool;
    const over = this.marks[at]!;
    const put = over === tool ? (this.drawing ? 0 : null) : tool;
    if (put === over) return;
    this.canvas.setPointerCapture(event.pointerId);
    this.stroke = { id: event.pointerId, put, over, at, first: at, count: 0, before: [...this.marks] };
    this.cursor = at;
    this.put(at);
    this.paint();
  }
  private put(at: number): void {
    const { stroke } = this;
    if (!stroke) return;
    // A stroke only goes over what it started on, so that it can't undo what was sure.
    if (this.marks[at] === stroke.put || (!this.drawing && this.marks[at] !== stroke.over)) return;
    this.marks[at] = stroke.put;
    stroke.count++;
    this.look = null;
    this.pins = [];
    this.hooks.marked(stroke.put);
  }
  private move(event: PointerEvent): void {
    if (this.locked) return;
    const { stroke } = this;
    if (!stroke) {
      const over = event.pointerType === 'mouse' ? this.under(event) : null;
      if (over !== this.hover) {
        this.hover = over;
        this.paint();
      }
      return;
    }
    if (event.pointerId !== stroke.id) return;
    const to = this.under(event, true)!;
    if (to === stroke.at) return;
    const { wide } = this.pattern;
    const [x0, y0, x1, y1] = [stroke.at % wide, Math.floor(stroke.at / wide), to % wide, Math.floor(to / wide)];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 1; i <= steps; i++) this.put(Math.round(y0 + ((y1 - y0) * i) / steps) * wide + Math.round(x0 + ((x1 - x0) * i) / steps));
    stroke.at = to;
    this.cursor = to;
    this.hover = null;
    this.paint();
  }
  private up(event: PointerEvent): void {
    const { stroke } = this;
    if (!stroke || event.pointerId !== stroke.id) return;
    this.rest();
    this.paint();
  }

  private key(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || this.locked) return;
    const { wide, tall } = this.pattern;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (step) {
      event.preventDefault();
      const x = (this.cursor % wide) + step[0]!;
      const y = Math.floor(this.cursor / wide) + step[1]!;
      if (this.keyed && x >= 0 && y >= 0 && x < wide && y < tall) {
        this.cursor = y * wide + x;
        // Shift carries on with whatever went in last.
        if (event.shiftKey && this.last !== undefined && this.marks[this.cursor] !== this.last) this.set([{ at: this.cursor, stitch: this.last }]);
      }
      this.keyed = true;
    } else {
      const two = this.wools[1] !== this.wools[2];
      const put = { ' ': this.tool, Enter: this.tool, 1: 1 as const, 2: two ? (2 as const) : undefined, 0: 0 as const, x: 0 as const, X: 0 as const, Backspace: null, Delete: null }[event.key];
      if (put === undefined) return;
      event.preventDefault();
      if (event.repeat) return;
      const has = this.marks[this.cursor]!;
      const empty = this.drawing ? 0 : null;
      const next = put === null || put === has ? empty : put;
      this.keyed = true;
      this.last = next;
      if (next !== has) {
        this.hooks.marked(next);
        this.set([{ at: this.cursor, stitch: next }]);
        if (this.locked) return;
      }
    }
    this.hooks.say(this.read());
    this.paint();
  }
  private word(mark: Mark): string {
    return mark === null ? 'empty' : mark === 0 ? 'plain' : WOOLS[this.wools[mark]]!.name;
  }
  readLine(line: Line): string {
    const runs = says(this.pattern, line);
    const two = this.wools[1] !== this.wools[2];
    return runs.length === 0 ? 'nothing' : runs.map(({ long, wool: which }) => `${long ?? 'a hole'}${two ? ` ${this.word(which)}` : ''}`).join(', ');
  }
  private read(): string {
    const { wide } = this.pattern;
    const [x, y] = [this.cursor % wide, Math.floor(this.cursor / wide)];
    const where = `Row ${y + 1}, column ${x + 1}: ${this.word(this.marks[this.cursor]!)}.`;
    return this.drawing ? where : `${where} Row says ${this.readLine({ way: 'row', at: y })}. Column says ${this.readLine({ way: 'col', at: x })}.`;
  }

  paint(): void {
    const pen = this.canvas.getContext('2d');
    if (!pen || !this.pattern) return;
    const { cell, left, top, pattern, marks, revealed } = this;
    const { wide, tall } = pattern;
    const sharp = this.canvas.width / parseFloat(this.canvas.style.width || '1');
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const [across, down] = [wide * cell, tall * cell];
    pen.fillStyle = PAPER;
    pen.fillRect(left, top, across, down);

    const tint = ({ way, at }: Line, hex: string): void => {
      pen.fillStyle = hex;
      if (way === 'row') pen.fillRect(0, top + at * cell, left + across, cell);
      else pen.fillRect(left + at * cell, 0, cell, top + down);
    };
    const on = this.stroke?.at ?? (this.keyed ? this.cursor : this.hover);
    if (on !== null && !this.drawing && !this.locked) for (const line of [{ way: 'row', at: Math.floor(on / wide) }, { way: 'col', at: on % wide }] as const) tint(line, 'rgba(226,165,43,.2)');
    if (this.look) tint(this.look, 'rgba(95,155,147,.42)');

    marks.forEach((mark, i) => {
      const [x, y] = [left + (i % wide) * cell, top + Math.floor(i / wide) * cell];
      const knit = this.drawing || (tall - Math.floor(i / wide)) / tall <= revealed;
      if (mark === 1 || mark === 2) this.stitch(pen, x, y, wool(this.wools[mark]), mark === 2 && !knit);
      else if (knit) this.stitch(pen, x, y, wool(this.wools[0]), false);
      else if (mark === 0) {
        pen.fillStyle = '#a08a68';
        pen.beginPath();
        pen.arc(x + cell / 2, y + cell / 2, Math.max(1.8, cell * 0.1), 0, 7);
        pen.fill();
      }
    });

    pen.globalAlpha = this.drawing ? 0.35 : 1 - revealed;
    pen.lineCap = 'square';
    for (const fifth of [false, true]) {
      pen.beginPath();
      for (let x = 0; x <= wide; x++) if ((x % 5 === 0 || x === wide) === fifth) line(pen, left + x * cell, top, left + x * cell, top + down);
      for (let y = 0; y <= tall; y++) if ((y % 5 === 0 || y === tall) === fifth) line(pen, left, top + y * cell, left + across, top + y * cell);
      pen.strokeStyle = fifth ? FIFTH : RULE;
      pen.lineWidth = fifth ? 1.6 : 1;
      pen.stroke();
    }
    if (!this.drawing) for (const each of lines(pattern)) this.numbers(pen, each);
    pen.globalAlpha = 1;

    for (const i of this.pins) {
      const [x, y] = [left + ((i % wide) + 0.5) * cell, top + (Math.floor(i / wide) + 0.5) * cell];
      pen.beginPath();
      pen.arc(x, y, cell * 0.34, 0, 7);
      pen.lineWidth = Math.max(2, cell * 0.12);
      pen.strokeStyle = '#fff';
      pen.stroke();
      pen.lineWidth = Math.max(1.2, cell * 0.06);
      pen.strokeStyle = INK;
      pen.stroke();
    }
    if (this.keyed && !this.locked) {
      const [x, y] = [left + (this.cursor % wide) * cell, top + Math.floor(this.cursor / wide) * cell];
      pen.lineWidth = 5;
      pen.strokeStyle = '#fff';
      pen.strokeRect(x, y, cell, cell);
      pen.lineWidth = 2.6;
      pen.strokeStyle = INK;
      pen.strokeRect(x, y, cell, cell);
    }
    if (this.stroke && this.stroke.at !== this.stroke.first && this.stroke.put && !this.drawing) this.count(pen, this.stroke);
  }

  /** How many are together where the wool is going in, for those who would rather not count. */
  private count(pen: CanvasRenderingContext2D, stroke: { at: number; first: number }): void {
    const { cell, left, top, marks } = this;
    const { wide } = this.pattern;
    const flat = Math.floor(stroke.at / wide) === Math.floor(stroke.first / wide);
    if (!flat && stroke.at % wide !== stroke.first % wide) return;
    const where = squares(this.pattern, flat ? { way: 'row', at: Math.floor(stroke.at / wide) } : { way: 'col', at: stroke.at % wide });
    let from = where.indexOf(stroke.at);
    if (!marks[stroke.at]) return;
    let to = from;
    while (from > 0 && marks[where[from - 1]!] === marks[stroke.at]) from--;
    while (to < where.length - 1 && marks[where[to + 1]!] === marks[stroke.at]) to++;
    const x = Math.max(16, left + ((stroke.at % wide) + 0.5) * cell - (flat ? 0 : cell * 1.3));
    const y = Math.max(16, top + (Math.floor(stroke.at / wide) + 0.5) * cell - (flat ? cell * 1.3 : 0));
    pen.beginPath();
    pen.arc(x, y, 14, 0, 7);
    pen.fillStyle = INK;
    pen.fill();
    pen.fillStyle = '#fff';
    pen.font = "600 16px Jost, sans-serif";
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(String(to - from + 1), x, y + 1);
  }

  private stitch(pen: CanvasRenderingContext2D, x: number, y: number, hex: string, bobble: boolean): void {
    const { cell } = this;
    pen.fillStyle = shade(hex, hex === '#2f2b33' ? 0.14 : -0.24);
    pen.fillRect(x, y, cell, cell);
    pen.fillStyle = hex;
    const half = cell / 2;
    for (const way of [-1, 1]) {
      pen.beginPath();
      pen.ellipse(x + half + way * half * 0.48, y + half, cell * 0.2, cell * 0.56, way * 0.52, 0, 7);
      pen.save();
      pen.clip();
      pen.fillRect(x, y, cell, cell);
      pen.restore();
    }
    // The second wool has a bobble in it, so that it isn't only told by its colour.
    if (!bobble) return;
    pen.beginPath();
    pen.arc(x + half, y + half, cell * 0.21, 0, 7);
    pen.fillStyle = shade(hex, 0.42);
    pen.fill();
    pen.lineWidth = Math.max(1, cell * 0.05);
    pen.strokeStyle = shade(hex, -0.45);
    pen.stroke();
  }

  private numbers(pen: CanvasRenderingContext2D, line: Line): void {
    const { cell, left, top, pattern } = this;
    const runs = says(pattern, line);
    const done = complete(pattern, this.marks, line);
    const alpha = pen.globalAlpha;
    const size = cell * 0.68;
    pen.globalAlpha = alpha * (done ? 0.36 : 1);
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `600 ${Math.max(9, cell * 0.54)}px Jost, sans-serif`;
    const place = (back: number): [number, number] => {
      const off = (back + 0.5) * STEP * cell + 3;
      return line.way === 'row' ? [left - off, top + (line.at + 0.5) * cell] : [left + (line.at + 0.5) * cell, top - off];
    };
    if (runs.length === 0) {
      pen.fillStyle = INK;
      const [x, y] = place(0);
      pen.fillText('0', x, y + cell * 0.03);
    }
    runs.forEach(({ long, wool: which }, i) => {
      const [x, y] = place(runs.length - 1 - i);
      const hex = wool(this.wools[which]);
      pen.beginPath();
      if (which === 1) pen.roundRect(x - size / 2, y - size / 2, size, size, size * 0.2);
      else pen.arc(x, y, size * 0.54, 0, 7);
      pen.fillStyle = hex;
      pen.fill();
      pen.lineWidth = 1;
      pen.strokeStyle = shade(hex, -0.35);
      pen.stroke();
      if (long === null) {
        // Bitten out, down to the table.
        pen.beginPath();
        for (let k = 0; k <= 14; k++) {
          const turn = (k / 14) * Math.PI * 2;
          const r = size * (0.33 + (k % 2 ? 0.06 : -0.03));
          pen.lineTo(x + Math.cos(turn) * r, y + Math.sin(turn) * r);
        }
        pen.closePath();
        pen.fillStyle = '#f6e8cc';
        pen.fill();
        pen.strokeStyle = '#3b2a22';
        pen.stroke();
      } else {
        pen.fillStyle = ink(hex);
        pen.fillText(String(long), x, y + cell * 0.035);
      }
    });
    pen.globalAlpha = alpha;
  }
}

function line(pen: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  pen.moveTo(x0, y0);
  pen.lineTo(x1, y1);
}
