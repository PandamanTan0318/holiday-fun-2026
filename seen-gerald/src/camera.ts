import { HIGH, WIDE, type Point } from './places';

/** Sky above the roofs. */
export const SKY = 70;
const CLOSEST = 2.6;
const FURTHEST = 0.34;

export interface Frame {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** What part of the market is on the screen. Screen sizes are in CSS pixels. */
export class Camera {
  /** What is in the middle of the part of the screen that nothing covers. */
  x = WIDE / 2;
  y = 1240;
  zoom = 1;
  /** The part of the screen that nothing covers. */
  frame: Frame = { left: 0, top: 0, right: 1, bottom: 1 };
  private goal: (Point & { zoom: number }) | null = null;
  private drift: Point = { x: 0, y: 0 };

  get least(): number {
    const { left, top, right, bottom } = this.frame;
    return Math.max(FURTHEST, (right - left) / WIDE, (bottom - top) / (HIGH + SKY));
  }
  get most(): number {
    return Math.max(CLOSEST, this.least);
  }
  private get middle(): Point {
    return { x: (this.frame.left + this.frame.right) / 2, y: (this.frame.top + this.frame.bottom) / 2 };
  }

  toScreen({ x, y }: Point): Point {
    const { middle, zoom } = this;
    return { x: middle.x + (x - this.x) * zoom, y: middle.y + (y - this.y) * zoom };
  }
  toWorld({ x, y }: Point): Point {
    const { middle, zoom } = this;
    return { x: this.x + (x - middle.x) / zoom, y: this.y + (y - middle.y) / zoom };
  }

  /** Take hold, and stop whatever it was doing. */
  hold(): void {
    this.goal = null;
    this.drift = { x: 0, y: 0 };
  }
  /** Drag by so many pixels. */
  pan(dx: number, dy: number): void {
    this.goal = null;
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.keepIn();
  }
  /** Let go while still moving, in pixels a second. */
  fling(dx: number, dy: number): void {
    this.drift = { x: dx, y: dy };
  }
  /** Zoom about a point on the screen, which stays where it is. */
  zoomBy(factor: number, about: Point = this.middle): void {
    this.goal = null;
    const before = this.toWorld(about);
    this.zoom = Math.min(this.most, Math.max(this.least, this.zoom * factor));
    const after = this.toWorld(about);
    this.x += before.x - after.x;
    this.y += before.y - after.y;
    this.keepIn();
  }
  goTo({ x, y }: Point, zoom: number, now: boolean): void {
    this.hold();
    this.goal = { x, y, zoom: Math.min(this.most, Math.max(this.least, zoom)) };
    if (now) this.arrive();
  }
  private arrive(): void {
    if (this.goal) Object.assign(this, this.goal);
    this.goal = null;
    this.keepIn();
  }

  advance(seconds: number): void {
    if (this.goal) {
      const part = 1 - Math.exp(-5 * seconds);
      this.x += (this.goal.x - this.x) * part;
      this.y += (this.goal.y - this.y) * part;
      this.zoom *= (this.goal.zoom / this.zoom) ** part;
      if (Math.hypot(this.goal.x - this.x, this.goal.y - this.y) * this.zoom < 0.5 && Math.abs(this.goal.zoom / this.zoom - 1) < 0.002) this.arrive();
      this.keepIn();
    } else if (Math.hypot(this.drift.x, this.drift.y) > 4) {
      this.pan(this.drift.x * seconds, this.drift.y * seconds);
      const slow = Math.exp(-4.5 * seconds);
      this.drift = { x: this.drift.x * slow, y: this.drift.y * slow };
    }
  }

  /** Never show what is past the edge of the market. */
  keepIn(): void {
    this.zoom = Math.min(this.most, Math.max(this.least, this.zoom));
    const { left, top, right, bottom } = this.frame;
    const [halfWide, halfHigh] = [(right - left) / 2 / this.zoom, (bottom - top) / 2 / this.zoom];
    this.x = clamp(this.x, halfWide, WIDE - halfWide);
    this.y = clamp(this.y, halfHigh - SKY, HIGH - halfHigh);
  }
}

const clamp = (value: number, least: number, most: number): number => (least > most ? (least + most) / 2 : Math.min(most, Math.max(least, value)));
