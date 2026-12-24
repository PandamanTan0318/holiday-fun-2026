import { vee } from '../../itchy-gentlemen/src/figure';
import { GENTS } from '../../itchy-gentlemen/src/gents';
import { shade, wool } from '../../itchy-gentlemen/src/wools';
import { SIZE, type Pen, type Scene } from './scene';

/** Seconds to knit one jumper, and to have a look at it. */
const KNIT = 5;
const ADMIRE = 2.2;
const ARCS = [[252, '#c8332a'], [212, '#e2702a'], [172, '#e2a52b'], [132, '#f6d68b']] as const;
const [TOP, BOTTOM] = [122, 336];
const STITCH = 11;
const BODY = 'M178 122Q210 142 242 122L282 136 346 214 306 246 282 214V336H138V214L114 246 74 214 138 136z';

/** A jumper that knits itself, and then another, with a moth taking an interest. */
export class ItchyGentlemen implements Scene {
  private time = 0;
  /** Finished to begin with, for those who'd rather nothing moved. */
  private along = KNIT;
  private which = 0;
  private body: Path2D | null = null;
  /** The rows of stitches as they are drawn, by jumper. */
  private readonly knitted = new Map<number, { hex: string; path: Path2D }[]>();

  ground(x: number): number {
    return 338 - Math.sin((x / SIZE) * Math.PI) * 10;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.along += seconds * (lively ? 1.8 : 1);
    if (this.along < KNIT + ADMIRE) return;
    this.along = 0;
    this.which = (this.which + 1) % GENTS.length;
  }
  /** It comes off the needles, and has to be started again. */
  jolt(): void {
    this.along = 0;
  }

  private stitches(which: number): { hex: string; path: Path2D }[] {
    const had = this.knitted.get(which);
    if (had) return had;
    const { pattern, wools } = GENTS[which]!;
    const left = 210 - (pattern.wide * STITCH) / 2;
    const top = 236 - (pattern.tall * STITCH) / 2;
    const made = ([1, 2] as const).map((kind) => ({
      hex: wool(wools[kind]),
      path: new Path2D(pattern.stitches.flatMap((stitch, i) => (stitch === kind ? [vee(left + (i % pattern.wide) * STITCH, top + Math.floor(i / pattern.wide) * STITCH, STITCH, STITCH)] : [])).join('')),
    }));
    this.knitted.set(which, made);
    return made;
  }

  draw(pen: Pen): void {
    const { time, which } = this;
    const { wools } = GENTS[which]!;
    this.body ??= new Path2D(BODY);
    pen.fillStyle = '#17413a';
    pen.fillRect(0, 0, SIZE, SIZE);
    for (const [r, hex] of ARCS) {
      pen.beginPath();
      pen.arc(SIZE / 2, 350, r, 0, 7);
      pen.fillStyle = hex;
      pen.fill();
    }
    pen.beginPath();
    pen.moveTo(-10, SIZE + 10);
    for (let x = -10; x <= SIZE + 10; x += 20) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE + 10, SIZE + 10);
    pen.closePath();
    pen.fillStyle = '#eaf3f4';
    pen.fill();

    const done = Math.min(1, this.along / KNIT);
    const edge = BOTTOM - (BOTTOM - TOP + 6) * done;
    const base = wool(wools[0]);
    pen.save();
    pen.beginPath();
    pen.rect(0, edge, SIZE, SIZE);
    pen.clip();
    pen.fillStyle = base;
    pen.fill(this.body);
    pen.lineWidth = 3;
    pen.lineJoin = 'round';
    pen.strokeStyle = shade(base, -0.35);
    pen.stroke(this.body);
    pen.save();
    pen.clip(this.body);
    pen.fillStyle = wool(wools[1]);
    pen.fillRect(130, 322, 160, 20);
    for (const [x, turn] of [[94, -0.9], [326, 0.9]] as const) {
      pen.save();
      pen.translate(x, 230);
      pen.rotate(-turn);
      pen.fillRect(-40, -7, 80, 14);
      pen.restore();
    }
    pen.fillStyle = wool(wools[2]);
    pen.beginPath();
    pen.ellipse(210, 118, 38, 23, 0, 0, 7);
    pen.fill();
    pen.restore();
    for (const { hex, path } of this.stitches(which)) {
      pen.fillStyle = hex;
      pen.fill(path);
    }
    pen.restore();

    if (done < 1) {
      const busy = Math.sin(time * 13);
      for (const side of [-1, 1]) {
        pen.save();
        pen.translate(210 + side * 24 + busy * 26, edge);
        pen.rotate(side * (0.32 + busy * side * 0.1));
        pen.lineCap = 'round';
        pen.lineWidth = 9;
        pen.strokeStyle = '#5a3a22';
        pen.beginPath();
        pen.moveTo(0, 14);
        pen.lineTo(0, -104);
        pen.stroke();
        pen.lineWidth = 5;
        pen.strokeStyle = '#e8c48a';
        pen.stroke();
        pen.beginPath();
        pen.arc(0, -108, 9, 0, 7);
        pen.fillStyle = '#c8332a';
        pen.fill();
        pen.restore();
      }
    }
    this.moth(pen);
  }

  private moth(pen: Pen): void {
    const { time } = this;
    pen.save();
    pen.translate(210 + Math.cos(time * 0.8) * 118, 116 + Math.sin(time * 1.7) * 42);
    pen.rotate(Math.sin(time * 1.1) * 0.3);
    const flap = 0.45 + Math.abs(Math.sin(time * 9)) * 0.55;
    for (const side of [-1, 1]) {
      pen.save();
      pen.scale(side * flap, 1);
      pen.beginPath();
      pen.moveTo(2, 0);
      pen.bezierCurveTo(16, -30, 42, -22, 34, 0);
      pen.bezierCurveTo(30, 20, 14, 24, 2, 8);
      pen.closePath();
      pen.fillStyle = '#d9c8a8';
      pen.fill();
      pen.lineWidth = 2;
      pen.strokeStyle = '#4a3a30';
      pen.stroke();
      pen.beginPath();
      pen.arc(23, -6, 5, 0, 7);
      pen.fillStyle = '#4a3a30';
      pen.fill();
      pen.restore();
    }
    pen.beginPath();
    pen.ellipse(0, 3, 5.5, 14, 0, 0, 7);
    pen.fillStyle = '#4a3a30';
    pen.fill();
    // His hat.
    pen.beginPath();
    pen.arc(0, -13, 8, Math.PI, 0);
    pen.fillRect(-12, -14, 24, 3.5);
    pen.fill();
    pen.restore();
  }
}
