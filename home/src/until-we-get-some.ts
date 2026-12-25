import { drawFood, drawSinger } from '../../until-we-get-some/src/clay';
import { singerOf } from '../../until-we-get-some/src/singers';
import { PUDDING } from '../../until-we-get-some/src/bowl';
import { SIZE, type Pen, type Scene } from './scene';

const GROUND = 322;
const CHOIR = [
  { singer: singerOf('ottoline'), x: 122, size: 56, back: true },
  { singer: singerOf('big-ron'), x: 286, size: 54, back: true },
  { singer: singerOf('nan'), x: 206, size: 64, back: false },
  { singer: singerOf('pip'), x: 330, size: 62, back: false },
] as const;
/** Two of each model, so they never keep quite still. */
const BOX = { left: -1.4, top: -4.1, wide: 3, high: 4.6 };

/** Four of them, on the step, who won't go. */
export class UntilWeGetSome implements Scene {
  private time = 0;
  private lively = false;
  /** Seconds since somebody threw them a pudding. */
  private thrown = 9;
  private readonly models = new Map<string, HTMLCanvasElement>();
  private sharp = 0;

  ground(x: number): number {
    return GROUND + Math.sin(x / 60) * 3;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively = lively;
    this.thrown += seconds;
  }
  jolt(): void {
    if (this.thrown > 1.6) this.thrown = 0;
  }
  draw(pen: Pen, scale: number): void {
    if (scale !== this.sharp) {
      this.sharp = scale;
      this.models.clear();
    }
    const { time, thrown } = this;
    const sky = pen.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#1b2350');
    sky.addColorStop(1, '#56649f');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#2e3a70';
    for (const [x, y, wide] of [[20, 200, 90], [150, 170, 96], [290, 206, 100]] as const) pen.fillRect(x, y, wide, 160);
    pen.fillStyle = '#ffd45c';
    for (const [x, y] of [[52, 226], [184, 196], [330, 232]] as const) pen.fillRect(x, y, 24, 28);
    pen.fillStyle = '#eaf2fb';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 20) pen.lineTo(x, this.ground(x) - 26);
    pen.lineTo(SIZE, SIZE);
    pen.fill();
    CHOIR.forEach(({ singer, x, size, back }, i) => {
      const sings = this.lively && thrown > 1.6;
      const mouth = sings ? (Math.floor(time * 5 + i * 0.1) % 2 ? 0.5 : 1) : 0;
      const model = this.model(`${singer.id} ${mouth} ${Math.floor(time * 4 + i) % 2} ${thrown < 1.6}`, size, BOX, (to) => drawSinger(to, singer.look, mouth, (Math.floor(time * 4 + i) % 2) + 3, thrown < 1.6));
      pen.save();
      pen.translate(x, GROUND + (back ? -6 : 24));
      pen.rotate(Math.round(Math.sin(time * 1.8 + i * 1.4) * 3) * 0.012);
      pen.drawImage(model, BOX.left * size, BOX.top * size, BOX.wide * size, BOX.high * size);
      pen.restore();
    });
    if (thrown < 1.6) {
      const far = thrown / 1.6;
      const pudding = this.model('pudding', 40, { left: -1.1, top: -1.1, wide: 2.2, high: 2.2 }, (to) => drawFood(to, PUDDING));
      pen.save();
      pen.translate(30 + far * 360, 290 - Math.sin(far * Math.PI) * 215);
      pen.rotate(far * 7);
      pen.drawImage(pudding, -44, -44, 88, 88);
      pen.restore();
    }
  }
  private model(key: string, size: number, { left, top, wide, high }: typeof BOX, draw: (pen: Pen) => void): HTMLCanvasElement {
    let known = this.models.get(key);
    if (!known) {
      known = document.createElement('canvas');
      const much = size * Math.min(2, this.sharp);
      [known.width, known.height] = [Math.ceil(wide * much), Math.ceil(high * much)];
      const pen = known.getContext('2d', { willReadFrequently: true })!;
      pen.scale(much, much);
      pen.translate(-left, -top);
      draw(pen);
      this.models.set(key, known);
    }
    return known;
  }
}
