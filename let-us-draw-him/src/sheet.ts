import { canvas, drawAll, drawStroke, type Pen } from './crayon';
import { LONGEST, MOST_POINTS, pointsIn, RUBBER, SHEET, simplify, WIDTHS, type Drawing, type Stroke } from './strokes';

/** How far an arrow key takes the crayon. */
const STEP = 20;

/** The paper on the desk, and whatever’s being drawn on it. */
export class Sheet {
  private readonly pen: Pen;
  /** Everything finished with, so that only the stroke in hand is drawn again. */
  private done: [HTMLCanvasElement, Pen] = canvas(1, 1);
  private past: Drawing[] = [[]];
  private at = 0;
  private live: { pointer: number; points: number[] } | null = null;
  private busy: { left: Stroke[]; timer: number } | null = null;
  private cursor = { x: SHEET / 2, y: SHEET / 2, down: false };
  private dirty = false;
  colour = 0;
  width = 1;
  /** Something’s different: a stroke more, or a stroke less. */
  changed: () => void = () => undefined;
  /** How fast the crayon’s going, for the noise it makes. */
  rubbing: (speed: number) => void = () => undefined;
  /** It won’t take any more. */
  full: () => void = () => undefined;

  constructor(
    private readonly surface: HTMLCanvasElement,
    private readonly mark: HTMLElement,
  ) {
    this.pen = surface.getContext('2d')!;
    surface.addEventListener('pointerdown', (event) => this.press(event));
    surface.addEventListener('pointermove', (event) => this.move(event));
    surface.addEventListener('pointerup', (event) => this.lift(event));
    surface.addEventListener('pointercancel', (event) => this.lift(event));
    surface.addEventListener('lostpointercapture', (event) => this.lift(event));
    surface.addEventListener('keydown', (event) => this.key(event));
    surface.addEventListener('blur', () => this.penUp());
    // Safari scrolls and magnifies under a finger that’s drawing, whatever touch-action says.
    surface.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });
  }

  get drawing(): Drawing {
    return this.past[this.at]!;
  }
  get canUndo(): boolean {
    return this.at > 0 || !!this.busy;
  }
  get canRedo(): boolean {
    return this.at < this.past.length - 1;
  }
  /** Constable Nibs is still at it. */
  get helping(): boolean {
    return !!this.busy;
  }

  /** A clean sheet, or one that’s been started. */
  lay(drawing: Drawing = []): void {
    this.stop();
    this.live = null;
    this.past = [drawing];
    this.at = 0;
    this.cursor = { x: SHEET / 2, y: SHEET / 2, down: false };
    this.showCursor(false);
    this.repaint();
    this.changed();
  }
  size(): void {
    const side = Math.round(Math.min(1400, this.surface.clientWidth * Math.min(devicePixelRatio || 1, 2)));
    if (!side || side === this.surface.width) return;
    this.surface.width = this.surface.height = side;
    this.repaint();
  }
  private repaint(): void {
    const side = this.surface.width;
    this.done = canvas(side, side);
    this.done[1].scale(side / SHEET, side / SHEET);
    drawAll(this.done[1], this.shown());
    this.dirty = true;
  }
  /** With however much Nibs has done. */
  private shown(): Drawing {
    return this.busy ? this.drawing.slice(0, this.drawing.length - this.busy.left.length) : this.drawing;
  }

  /** Once a frame. */
  draw(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const { pen, surface } = this;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, surface.width, surface.height);
    pen.drawImage(this.done[0], 0, 0);
    if (!this.live) return;
    pen.setTransform(surface.width / SHEET, 0, 0, surface.height / SHEET, 0, 0);
    drawStroke(pen, { colour: this.colour, width: this.width, points: this.live.points }, this.drawing.length);
  }

  private push(drawing: Drawing): void {
    this.past = [...this.past.slice(Math.max(0, this.at - 60), this.at + 1), drawing];
    this.at = this.past.length - 1;
  }
  private add(stroke: Stroke): void {
    drawStroke(this.done[1], stroke, this.drawing.length);
    this.push([...this.drawing, stroke]);
    this.dirty = true;
    this.changed();
  }
  undo(): void {
    this.penUp();
    if (this.live) return;
    this.stop();
    if (!this.at) return;
    this.at--;
    this.repaint();
    this.changed();
  }
  redo(): void {
    this.penUp();
    if (this.live || !this.canRedo) return;
    this.stop();
    this.at++;
    this.repaint();
    this.changed();
  }
  clear(): void {
    this.penUp();
    if (this.live) return;
    this.stop();
    if (!this.drawing.length) return;
    this.push([]);
    this.repaint();
    this.changed();
  }
  /** Have somebody else draw it, a stroke at a time. It’s all one thing to undo. */
  help(drawing: Drawing, atOnce: boolean): void {
    this.penUp();
    if (this.live) return;
    this.stop();
    this.push(drawing);
    if (!atOnce) {
      const step = (): void => {
        const stroke = this.busy?.left.shift();
        if (!stroke) return this.stop();
        drawStroke(this.done[1], stroke, this.drawing.length - this.busy!.left.length - 1);
        this.rubbing(1.4);
        this.dirty = true;
      };
      this.busy = { left: [...drawing], timer: window.setInterval(step, 130) };
    }
    this.repaint();
    this.changed();
  }
  /** Whatever Nibs hadn’t got round to is done. */
  private stop(): void {
    if (!this.busy) return;
    clearInterval(this.busy.timer);
    const unfinished = this.busy.left.length > 0;
    this.busy = null;
    this.rubbing(0);
    if (unfinished) this.repaint();
    this.changed();
  }

  /** Off to do something else. Whatever’s in hand is put down, and Nibs is finished. */
  leave(): void {
    this.penUp();
    if (this.live) this.finish();
    this.stop();
  }

  private spot(event: PointerEvent): [number, number] {
    const { left, top, width, height } = this.surface.getBoundingClientRect();
    const on = (value: number): number => Math.max(0, Math.min(SHEET, Math.round(value * SHEET)));
    return [on((event.clientX - left) / width), on((event.clientY - top) / height)];
  }
  private room(): boolean {
    if (pointsIn(this.drawing) + (this.live?.points.length ?? 0) / 2 < MOST_POINTS) return true;
    this.full();
    return false;
  }
  private press(event: PointerEvent): void {
    // One crayon, one hand.
    this.penUp();
    if (this.live || event.button !== 0 ) return;
    this.stop();
    this.showCursor(false);
    if (!this.room()) return;
    this.surface.setPointerCapture(event.pointerId);
    this.live = { pointer: event.pointerId, points: this.spot(event) };
    this.dirty = true;
  }
  private move(event: PointerEvent): void {
    if (this.live?.pointer !== event.pointerId) return;
    const { points } = this.live;
    const before = points.length;
    let far = 0;
    const steps = event.getCoalescedEvents?.() ?? [];
    for (const each of steps.length ? steps : [event]) {
      const [x, y] = this.spot(each);
      const moved = Math.hypot(x - points[points.length - 2]!, y - points[points.length - 1]!);
      if (moved < 3) continue;
      far += moved;
      points.push(x, y);
    }
    if (points.length === before) return;
    this.rubbing(far / 30);
    this.dirty = true;
    // A very long scribble’s put away in pieces, so it never gets slow.
    if (points.length > LONGEST * 2) {
      const [x, y] = points.slice(-2) as [number, number];
      const { pointer } = this.live;
      this.finish();
      if (this.room()) this.live = { pointer, points: [x, y] };
    }
  }
  private lift(event: PointerEvent): void {
    if (this.live?.pointer === event.pointerId) this.finish();
  }
  private finish(): void {
    const live = this.live;
    this.live = null;
    this.rubbing(0);
    if (live) this.add({ colour: this.colour, width: this.width, points: simplify(live.points) });
  }

  private showCursor(on: boolean): void {
    this.mark.hidden = !on;
    const { x, y, down } = this.cursor;
    this.mark.style.left = `${(x / SHEET) * 100}%`;
    this.mark.style.top = `${(y / SHEET) * 100}%`;
    this.mark.style.width = `${(WIDTHS[this.width]! / SHEET) * 100}%`;
    this.mark.classList.toggle('down', down);
  }
  private penUp(): void {
    if (!this.cursor.down) return;
    this.cursor.down = false;
    this.mark.classList.remove('down');
    if (this.live?.pointer === -1) this.finish();
  }
  /** Picking up a different crayon ends the line. False if there’s a hand in the way. */
  swap(change: () => void): boolean {
    this.penUp();
    if (this.live) return false;
    change();
    if (!this.mark.hidden) this.showCursor(true);
    return true;
  }
  private key(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const ways: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const way = ways[event.key];
    if (way) {
      event.preventDefault();
      if (this.live && this.live.pointer !== -1) return;
      const by = event.shiftKey ? STEP * 3 : STEP;
      this.cursor.x = Math.max(0, Math.min(SHEET, this.cursor.x + way[0] * by));
      this.cursor.y = Math.max(0, Math.min(SHEET, this.cursor.y + way[1] * by));
      if (this.live && this.live.points.length > LONGEST * 2) this.penUp();
      if (this.live) {
        this.live.points.push(this.cursor.x, this.cursor.y);
        this.rubbing(0.8);
        this.dirty = true;
      }
      this.showCursor(true);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (event.repeat || (this.live && this.live.pointer !== -1)) return;
      if (this.cursor.down) this.penUp();
      else {
        this.stop();
        if (!this.room()) return;
        this.cursor.down = true;
        this.live = { pointer: -1, points: [this.cursor.x, this.cursor.y] };
        this.dirty = true;
      }
      this.showCursor(true);
    }
  }
}
export { RUBBER };
