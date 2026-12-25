import { canvas, type Pen } from './crayon';
import { aged, SAFE, type View } from './film';
import { colourTo, scene, STILL, type SceneName, type Props } from './scenes';

/** Shows one scene at a time on a canvas, at whatever size that is. */
export class Screen {
  private readonly pen: Pen;
  private name: SceneName = 'title';
  private time = 0;
  private backs: { name: SceneName; wide: number; high: number; back: HTMLCanvasElement; over: HTMLCanvasElement | null } | null = null;
  view: View = { l: -380, r: 380, t: -300, b: 300 };
  private scale = 1;
  /** Holds one good moment and doesn’t move. */
  still = false;

  constructor(private readonly surface: HTMLCanvasElement) {
    this.pen = surface.getContext('2d')!;
  }
  get showing(): SceneName {
    return this.name;
  }
  /** From its beginning, unless it’s on already. */
  show(name: SceneName, again = false): void {
    if (name === this.name && !again) return;
    this.name = name;
    this.time = 0;
  }
  /** From here on in the same scene, something’s changed. */
  restart(): void {
    this.time = 0;
  }
  /** Where a place on the canvas, in CSS pixels, is in the scene. */
  spot(x: number, y: number): readonly [number, number] {
    const ratio = this.surface.width / Math.max(1, this.surface.clientWidth);
    return [this.view.l + (x * ratio) / this.scale, this.view.t + (y * ratio) / this.scale];
  }
  /** And the other way about, 0 to 1 across. */
  across(x: number): number {
    return (x - this.view.l) / (this.view.r - this.view.l);
  }

  /** `under` is how much of the bottom, in CSS pixels, has words on it. */
  size(under = 0): void {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    // A big screen doesn’t need every pixel to look like old film.
    const cap = Math.min(1, 1700 / Math.max(1, this.surface.clientWidth * ratio));
    const [wide, high] = [Math.round(this.surface.clientWidth * ratio * cap), Math.round(this.surface.clientHeight * ratio * cap)];
    if (!wide || !high) return;
    if (this.surface.width !== wide || this.surface.height !== high) {
      this.surface.width = wide;
      this.surface.height = high;
      this.backs = null;
    }
    const clear = high - Math.min(high * 0.62, under * ratio * cap);
    const scale = Math.min(wide / SAFE.w, clear / SAFE.h);
    const view: View = { l: -wide / scale / 2, r: wide / scale / 2, t: -clear / scale / 2, b: (high - clear / 2) / scale };
    if (view.t !== this.view.t || view.b !== this.view.b || view.r !== this.view.r) this.backs = null;
    this.scale = scale;
    this.view = view;
  }
  private place(pen: Pen): void {
    pen.setTransform(this.scale, 0, 0, this.scale, -this.view.l * this.scale, -this.view.t * this.scale);
  }

  draw(seconds: number, set: Props): void {
    const { pen, surface, view } = this;
    if (!surface.width || !surface.clientWidth) return;
    this.time += seconds;
    const time = this.still ? STILL[this.name] : this.time;
    const now = scene(this.name);
    const [wide, high] = [surface.width, surface.height];
    if (this.backs?.name !== this.name || this.backs.wide !== wide || this.backs.high !== high) {
      const paint = (draw: (pen: Pen, view: View) => void): HTMLCanvasElement => {
        const [made, brush] = canvas(wide, high);
        this.place(brush);
        draw(brush, view);
        return made;
      };
      this.backs = { name: this.name, wide, high, back: paint((pen, view) => now.back(pen, view)), over: now.over ? paint((pen, view) => now.over!(pen, view)) : null };
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(this.backs.back, 0, 0);
    let grey = 1;
    if (this.backs.over) {
      const to = colourTo(view, time);
      grey = to === null ? 0 : 1 - Math.max(0, Math.min(1, (to - view.l) / (view.r - view.l)));
      pen.save();
      if (to !== null) {
        this.place(pen);
        pen.beginPath();
        pen.moveTo(view.l, view.t);
        for (let y = view.t; y <= view.b + 20; y += 20) pen.lineTo(to + Math.sin(y / 46 + time * 3) * 22 + Math.sin(y / 17) * 7, y);
        pen.lineTo(view.l, view.b + 20);
        if (to > view.l - 40) pen.clip();
        else pen.clip(new Path2D());
        pen.setTransform(1, 0, 0, 1, 0, 0);
      }
      pen.drawImage(this.backs.over, 0, 0);
      pen.restore();
    } else if (now.colour) grey = 0;
    this.place(pen);
    pen.save();
    now.live(pen, view, time, set);
    pen.restore();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    if (grey > 0.02) aged(pen, wide, high, this.still ? 0 : time, grey);
  }
}
