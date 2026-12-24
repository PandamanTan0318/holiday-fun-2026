import { begin } from '../../seen-gerald/src/ink';
import { anybody, randomFrom, type Look } from '../../seen-gerald/src/looks';
import { drawPerson, REACH } from '../../seen-gerald/src/people';
import { drawGerald } from '../../seen-gerald/src/props';
import { SIZE, type Pen, type Scene } from './scene';

const GROUND = 372;
const TAU = Math.PI * 2;
/** Rows of people, from the back: where their feet are, how big they are and how many. */
const ROWS = [{ y: 272, size: 1.25, count: 7 }, { y: 326, size: 1.6, count: 6 }] as const;

/** A crowd, and Gerald, who will not stay behind it. */
export class SeenGerald implements Scene {
  private time = 0;
  private open = 0;
  private run = 0.55;
  private hop = 0;
  private paintedAt = 0;
  private readonly pictures = new Map<string, HTMLCanvasElement>();
  private readonly crowd = (() => {
    const random = randomFrom(31);
    return ROWS.flatMap(({ y, size, count }, row) =>
      Array.from({ length: count }, (_, i) => ({ x: 210 + (i - (count - 1) / 2) * 40 * size, y: y + (i % 2) * 9, size, row, beat: random(), look: anybody(random) })),
    );
  })();

  ground(): number {
    return GROUND;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.open += ((lively ? 1 : 0) - this.open) * (1 - Math.exp(-6 * seconds));
    this.run = (this.run + seconds * (0.07 + 0.2 * this.open)) % 1;
    this.hop = Math.max(0, this.hop - seconds * 0.8);
  }

  jolt(): void {
    this.hop = 1;
  }

  draw(pen: Pen, scale: number): void {
    const sky = pen.createLinearGradient(0, 0, 0, 220);
    sky.addColorStop(0, '#f2a48f');
    sky.addColorStop(1, '#ffe3bd');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    begin(pen);
    pen.save();
    this.drawStreet(pen);
    pen.restore();
    pen.fillStyle = '#f2f6fa';
    pen.fillRect(0, 214, SIZE, SIZE);

    // Once behind them all, and once in front, where everybody is looking the other way.
    const inFront = this.run >= 0.5;
    const part = (this.run % 0.5) * 2;
    const way = inFront ? -1 : 1;
    const gerald = { x: SIZE / 2 + way * (part * 2 - 1) * 290, y: inFront ? 366 : 292 };
    this.crowd.forEach((person, i) => {
      if (!inFront && i === ROWS[0].count) this.drawDog(pen, gerald, way, 1.7);
      const { x, y, size, beat, look } = person;
      pen.save();
      pen.translate(x, y - Math.abs(Math.sin(this.time * 8 + beat * TAU)) * 26 * this.hop);
      // They all turn to look, a moment too late.
      const looking = this.open > 0.5 ? gerald.x - way * 90 > x : beat > 0.5;
      pen.scale(looking ? size : -size, size);
      pen.rotate(Math.sin(this.time * (1.4 + beat) + beat * TAU) * 0.035);
      pen.drawImage(this.pictureOf(i, look, scale, size, this.hop > 0.05), -REACH.side, -REACH.up, REACH.side * 2, REACH.up + REACH.down);
      pen.restore();
    });
    if (inFront) this.drawDog(pen, gerald, way, 2.3);
  }

  /** Each of them is painted once, and then copied. */
  private pictureOf(i: number, look: Look, globe: number, size: number, up: boolean): HTMLCanvasElement {
    const scale = globe * size;
    if (this.paintedAt !== globe) {
      this.paintedAt = globe;
      this.pictures.clear();
    }
    const key = `${i}${up ? ' up' : ''}`;
    let picture = this.pictures.get(key);
    if (!picture) {
      picture = document.createElement('canvas');
      picture.width = Math.ceil(REACH.side * 2 * scale);
      picture.height = Math.ceil((REACH.up + REACH.down) * scale);
      const pen = picture.getContext('2d')!;
      pen.scale(picture.width / (REACH.side * 2), picture.height / (REACH.up + REACH.down));
      pen.translate(REACH.side, REACH.up);
      begin(pen);
      drawPerson(pen, look, { arms: up ? 'up' : 'down' });
      this.pictures.set(key, picture);
    }
    return picture;
  }

  private drawDog(pen: Pen, { x, y }: { x: number; y: number }, way: number, size: number): void {
    pen.save();
    pen.translate(x, y - Math.abs(Math.sin(this.time * 11)) * 7);
    pen.scale(way * size, size);
    drawGerald(pen, this.time * 22, 'sausages');
    pen.restore();
  }

  private drawStreet(pen: Pen): void {
    const fronts = ['#9cc7c4', '#f4d58a', '#e88f7d', '#c9b8dc', '#a9cf9f'];
    fronts.forEach((front, i) => {
      const [x, top] = [i * 88 - 10, 96 + ((i * 37) % 40)];
      pen.fillStyle = front;
      pen.strokeStyle = '#26304d';
      pen.lineWidth = 2.5;
      pen.beginPath();
      pen.moveTo(x, 220);
      pen.lineTo(x, top);
      pen.lineTo(x + 44, top - 42);
      pen.lineTo(x + 88, top);
      pen.lineTo(x + 88, 220);
      pen.closePath();
      pen.fill();
      pen.stroke();
      for (const [dx, dy] of [[18, 14], [52, 14], [18, 52], [52, 52]] as const) {
        const lit = Math.sin(this.time * 0.6 + i * 2 + dx + dy) > -0.4;
        pen.fillStyle = lit ? '#fff0b8' : '#4c5f8d';
        pen.fillRect(x + dx, top + dy, 19, 24);
        pen.strokeRect(x + dx, top + dy, 19, 24);
      }
    });
  }
}
