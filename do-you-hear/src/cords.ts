/** Cords that hang, swing and settle. Everything is in pixels from the board's corner. */
export interface Point {
  readonly x: number;
  readonly y: number;
}
interface Cord {
  readonly path: SVGPathElement;
  readonly shine: SVGPathElement;
  readonly end: SVGCircleElement;
  readonly root: Point;
  tip: Point;
  aim: Point;
  belly: { x: number; y: number; vx: number; vy: number };
}
const SVG = 'http://www.w3.org/2000/svg';

export class Cords {
  private readonly cords = new Map<string, Cord>();
  private frame = 0;
  private last = 0;

  constructor(private readonly picture: SVGSVGElement, private readonly still: () => boolean) {}

  /** Move the end of a cord, making the cord if it is new. */
  pull(name: string, root: Point, aim: Point, colour: string, now = false): void {
    let cord = this.cords.get(name);
    if (cord && (Math.abs(cord.root.x - root.x) > 1 || Math.abs(cord.root.y - root.y) > 1)) {
      this.drop(name);
      cord = undefined;
      now = true;
    }
    if (!cord) {
      const make = <K extends 'path' | 'circle'>(kind: K, looks: Record<string, string>): SVGElementTagNameMap[K] => {
        const part = document.createElementNS(SVG, kind);
        for (const [key, value] of Object.entries(looks)) part.setAttribute(key, value);
        this.picture.append(part);
        return part;
      };
      const path = make('path', { stroke: colour, 'stroke-width': '7' });
      const shine = make('path', { stroke: '#fff', 'stroke-opacity': '.3', 'stroke-width': '2' });
      const end = make('circle', { r: '9', fill: colour, stroke: '#d9a944', 'stroke-width': '5' });
      cord = { path, shine, end, root, tip: root, aim, belly: { x: root.x, y: root.y, vx: 0, vy: 0 } };
      this.cords.set(name, cord);
    }
    cord.aim = aim;
    if (now || this.still()) this.settle(cord);
    this.run();
  }
  drop(name: string): void {
    const cord = this.cords.get(name);
    if (!cord) return;
    for (const part of [cord.path, cord.shine, cord.end]) part.remove();
    this.cords.delete(name);
  }
  clear(): void {
    for (const name of [...this.cords.keys()]) this.drop(name);
  }

  private rest({ root, tip }: Cord): Point {
    return { x: (root.x + tip.x) / 2, y: Math.max(root.y, tip.y) + 26 - Math.min(20, Math.abs(root.y - tip.y) * 0.05) };
  }
  private settle(cord: Cord): void {
    cord.tip = cord.aim;
    const { x, y } = this.rest(cord);
    cord.belly = { x, y, vx: 0, vy: 0 };
    this.draw(cord);
  }
  private draw({ path, shine, end, root, tip, belly }: Cord): void {
    const d = `M${root.x} ${root.y}Q${belly.x.toFixed(1)} ${belly.y.toFixed(1)} ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`;
    path.setAttribute('d', d);
    shine.setAttribute('d', d);
    end.setAttribute('cx', tip.x.toFixed(1));
    end.setAttribute('cy', tip.y.toFixed(1));
  }
  private run(): void {
    if (this.frame) return;
    this.last = performance.now();
    const step = (now: number): void => {
      const seconds = Math.min(0.04, (now - this.last) / 1000);
      this.last = now;
      let busy = false;
      for (const cord of this.cords.values()) {
        const { tip, aim, belly } = cord;
        const near = 1 - Math.exp(-seconds * 22);
        cord.tip = { x: tip.x + (aim.x - tip.x) * near, y: tip.y + (aim.y - tip.y) * near };
        const goal = this.rest(cord);
        for (let n = 0; n < 4; n++) {
          const t = seconds / 4;
          belly.vx += ((goal.x - belly.x) * 130 - belly.vx * 7) * t;
          belly.vy += ((goal.y - belly.y) * 130 - belly.vy * 7) * t;
          belly.x += belly.vx * t;
          belly.y += belly.vy * t;
        }
        const moving = Math.hypot(aim.x - cord.tip.x, aim.y - cord.tip.y) + Math.hypot(goal.x - belly.x, goal.y - belly.y) + Math.hypot(belly.vx, belly.vy) * 0.1;
        if (moving > 0.5) busy = true;
        this.draw(cord);
      }
      this.frame = busy ? requestAnimationFrame(step) : 0;
    };
    this.frame = requestAnimationFrame(step);
  }
}
