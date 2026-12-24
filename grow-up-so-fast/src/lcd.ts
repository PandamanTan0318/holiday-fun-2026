export const WIDE = 96;
export const HIGH = 80;

/** Three dots by five, a digit for each row. */
const LETTERS: Readonly<Record<string, string>> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447',
  M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55522', W: '55775', X: '55255',
  Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71317', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717',
  '!': '22202', '?': '61202', '.': '00002', '-': '00700', '+': '02720', '/': '11244', '<': '12421', '>': '42124', ':': '02020',
};

/** A little screen where every dot is on or off. */
export class Lcd {
  readonly dots = new Uint8Array(WIDE * HIGH);

  clear(): void {
    this.dots.fill(0);
  }
  set(x: number, y: number, on = 1): void {
    const [i, j] = [Math.round(x), Math.round(y)];
    if (i >= 0 && j >= 0 && i < WIDE && j < HIGH) this.dots[j * WIDE + i] = on;
  }
  get(x: number, y: number): number {
    return this.dots[Math.round(y) * WIDE + Math.round(x)] ?? 0;
  }
  box(x: number, y: number, w: number, h: number, on = 1): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, on);
  }
  frame(x: number, y: number, w: number, h: number): void {
    this.box(x, y, w, h);
    this.box(x + 1, y + 1, w - 2, h - 2, 0);
  }
  line(x0: number, y0: number, x1: number, y1: number, on = 1, thick = 1): void {
    const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) {
      const [x, y] = [x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps];
      if (thick === 1) this.set(x, y, on);
      else this.box(Math.round(x - thick / 2), Math.round(y - thick / 2), thick, thick, on);
    }
  }
  oval(cx: number, cy: number, rx: number, ry: number, on = 1): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1) this.set(x, y, on);
  }
  /** An outline that hides whatever is behind it. */
  blob(cx: number, cy: number, rx: number, ry: number): void {
    this.oval(cx, cy, rx, ry);
    this.oval(cx, cy, rx - 1, ry - 1, 0);
  }
  /** Every other dot, for grey. */
  shade(x: number, y: number, w: number, h: number, every = 2): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i + (y + j) * (every === 2 ? 1 : 2)) % every === 0) this.set(x + i, y + j);
  }
  invert(): void {
    for (let i = 0; i < this.dots.length; i++) this.dots[i] = this.dots[i] ? 0 : 1;
  }
  text(words: string, x: number, y: number, big = 1, on = 1): void {
    let at = x;
    for (const letter of words.toUpperCase()) {
      const rows = LETTERS[letter];
      if (rows)
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 3; i++) if ((Number(rows[j]) >> (2 - i)) & 1) this.box(at + i * big, y + j * big, big, big, on);
      at += 4 * big;
    }
  }
  middle(words: string, y: number, big = 1, on = 1): void {
    this.text(words, Math.round((WIDE - words.length * 4 * big + big) / 2), y, big, on);
  }
  /** Rows of a picture: # is on, . is off, and a space is left as it was. */
  picture(rows: readonly string[], x: number, y: number): void {
    rows.forEach((row, j) => [...row].forEach((dot, i) => dot !== ' ' && this.set(x + i, y + j, dot === '#' ? 1 : 0)));
  }
}

/** Shows the dots on a canvas. Real ones are slow to go out, so these are too. */
export class Glass {
  private readonly level = new Float32Array(WIDE * HIGH);
  private readonly context: CanvasRenderingContext2D;
  constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d')!;
  }
  show(lcd: Lcd, instant = false): void {
    const { canvas, context, level } = this;
    const cell = Math.max(1, Math.floor((canvas.clientWidth * Math.min(3, devicePixelRatio || 1)) / WIDE));
    if (canvas.width !== cell * WIDE) {
      canvas.width = cell * WIDE;
      canvas.height = cell * HIGH;
    }
    context.fillStyle = '#c3d0a2';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const dot = cell > 2 ? cell - 1 : cell;
    // Dots that are off can still just be seen.
    context.fillStyle = 'rgb(50 66 32 / .045)';
    for (let i = 0; i < level.length; i++) context.fillRect((i % WIDE) * cell, Math.floor(i / WIDE) * cell, dot, dot);
    for (let i = 0; i < level.length; i++) {
      const on = lcd.dots[i]!;
      level[i] = instant ? on : level[i]! + (on - level[i]!) * (on ? 0.7 : 0.3);
      if (level[i]! < 0.04) continue;
      const [x, y] = [(i % WIDE) * cell, Math.floor(i / WIDE) * cell];
      context.fillStyle = `rgb(38 50 28 / ${(level[i]! * 0.14).toFixed(3)})`;
      context.fillRect(x + dot * 0.7, y + dot * 0.9, dot, dot);
      context.fillStyle = `rgb(38 50 28 / ${(level[i]! * 0.92).toFixed(3)})`;
      context.fillRect(x, y, dot, dot);
    }
  }
}
