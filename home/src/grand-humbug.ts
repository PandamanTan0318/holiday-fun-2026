import type { Guest } from '../../grand-humbug/src/clues';
import { BOX, guestArt, type Mood } from '../../grand-humbug/src/guests';
import { SIZE, type Pen, type Scene } from './scene';

const bare = { hat: false, scarf: false, glasses: false };
const GUESTS: readonly Guest[] = [
  { kind: 'owl', wears: { ...bare, glasses: true } },
  { kind: 'fox', wears: { ...bare, scarf: true } },
  { kind: 'penguin', wears: { ...bare, hat: true } },
  { kind: 'rabbit', wears: { ...bare, scarf: true } },
  { kind: 'walrus', wears: { ...bare, hat: true } },
  { kind: 'badger', wears: bare },
];
/** The one with crumbs round their mouth while someone points at the globe. */
const THIEF = 4;
const PAPERS = ['#eebc55', '#86c3b9'] as const;
const WINDOW = { wide: 66, tall: 72 } as const;

function picture(guest: Guest, seed: number, mood: Mood): HTMLImageElement {
  const image = new Image();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${BOX.wide * 3}" height="${(BOX.tall + 14) * 3}" viewBox="0 -14 ${BOX.wide} ${BOX.tall + 14}">${guestArt(guest, seed, mood)}</svg>`;
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  return image;
}

/** The front of the Grand Humbug, with guests who duck when it is shaken. */
export class GrandHumbug implements Scene {
  private time = 0;
  private lively = false;
  private fright = 0;
  private readonly guests = GUESTS.map((guest, i) => picture(guest, i + 1, 'awake'));
  private readonly caught = picture(GUESTS[THIEF]!, THIEF + 1, 'caught');

  ground(): number {
    return 356;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively = lively;
    this.fright = Math.max(0, this.fright - seconds * 0.7);
  }

  jolt(): void {
    this.fright = 1.4;
  }

  draw(pen: Pen): void {
    const sky = pen.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, '#a9d8d6');
    sky.addColorStop(0.8, '#fbdccb');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#b9cfd6';
    fill(pen, 'M0 300 70 170l60 70 170-10 60-80 60 90v120H0z');
    pen.fillStyle = '#fff';
    fill(pen, 'm70 170 26 30-16-3-12 11-18-3zM360 150l26 39-16-4-14 12-22-13z');

    pen.fillStyle = '#e88c97';
    pen.fillRect(78, 124, 264, 240);
    pen.fillStyle = '#1f6a5e';
    fill(pen, 'M102 62h216l36 58H66z');
    pen.fillStyle = '#fff6e6';
    pen.fillRect(66, 118, 288, 9);
    pen.fillStyle = '#fff';
    fill(pen, 'M98 68q4-16 28-14 20-10 42 0 20-8 42 0 22-9 44 0 22-7 40 0 24-2 28 14-10 12-22 2-12 14-26 1-12 12-26 0-14 14-28 0-12 12-26 0-14 13-28 0-12 11-26 0-14 10-22-3z');

    this.guests.forEach((guest, i) => {
      const x = 92 + (i % 3) * 85;
      const y = 140 + Math.floor(i / 3) * 104;
      pen.save();
      pen.fillStyle = '#fff6e6';
      arch(pen, x - 5, y - 5, WINDOW.wide + 10, WINDOW.tall + 12);
      pen.fill();
      arch(pen, x, y, WINDOW.wide, WINDOW.tall);
      pen.fillStyle = PAPERS[Math.floor(i / 3)]!;
      pen.fill();
      pen.clip();
      const munching = this.lively && i === THIEF;
      const bob = munching ? Math.abs(Math.sin(this.time * 11)) * 3 : Math.sin(this.time * 1.6 + i * 1.9) * 1.6 + 1.6;
      const duck = Math.min(1, this.fright * 2) * 46;
      const wide = 68;
      const tall = (wide * (BOX.tall + 14)) / BOX.wide;
      const image = munching ? this.caught : guest;
      // Until it has loaded, the window is empty.
      if (image.complete && image.naturalWidth) pen.drawImage(image, x - 1, y + WINDOW.tall - tall + bob + duck + 2, wide, tall);
      pen.restore();
      pen.fillStyle = '#fff';
      pen.beginPath();
      pen.roundRect(x - 9, y + WINDOW.tall, WINDOW.wide + 18, 9, 5);
      pen.fill();
    });
    pen.fillStyle = '#fff';
    fill(pen, 'M0 350q100-16 210-2t210-6v90H0z');
  }
}

const fill = (pen: Pen, d: string): void => pen.fill(new Path2D(d));

function arch(pen: Pen, x: number, y: number, wide: number, tall: number): void {
  pen.beginPath();
  pen.roundRect(x, y, wide, tall, [wide * 0.45, wide * 0.45, 0, 0]);
}
