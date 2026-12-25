import { face, GRAN, thingArt } from '../../we-three-kings/src/art';
import type { Suit } from '../../we-three-kings/src/pack';
import { SIZE, type Pen, type Scene } from './scene';

const TABLE = 306;
/** The cards are drawn as SVG, so each is a picture to be loaded. */
function picture(svg: string, wide: number, tall: number): HTMLImageElement {
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${wide * 3}" height="${tall * 3}" font-family="Rockwell, Georgia, serif" `))}`;
  return image;
}

/** Gran, three kings and a beermat. */
export class WeThreeKings implements Scene {
  readonly flakes = '#fff3d6';
  private time = 0;
  /** How far up in the air the cards are, from 1 down to 0. */
  private tossed = 0;
  private readonly gran = picture(GRAN.replace('class="mouth plain"', 'fill="none" stroke="#a33b3f" stroke-width="2.6"').replace(/<path class="mouth.*?\/>/g, '').replace('class="hat"', 'fill="#e0524a"'), 120, 120);
  private readonly hand = [...(['spades', 'diamonds', 'clubs'] satisfies Suit[]).map((suit) => face({ rank: 12, suit, kind: 'card' }, [])), thingArt('beermat')].map((svg) => picture(svg, 100, 140));

  ground(): number {
    return TABLE;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 2.2 : 1);
    this.tossed = Math.max(0, this.tossed - seconds * 0.7);
  }
  jolt(): void {
    this.tossed = 1;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#c9642a';
    pen.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < TABLE + 40; y += 56) for (let x = 14; x < SIZE + 40; x += 56) {
      for (const [far, colour] of [[25, '#d9762f'], [17, '#a8481f'], [8, '#f0a24a']] as const) {
        pen.fillStyle = colour;
        pen.beginPath();
        pen.arc(x, y + 14, far, 0, Math.PI * 2);
        pen.fill();
      }
    }
    const nod = Math.sin(this.time * 0.9) * 2;
    if (this.gran.complete && this.gran.naturalWidth) pen.drawImage(this.gran, 88, 72 + nod, 244, 244);
    // The cloth.
    pen.fillStyle = '#cfe0bd';
    pen.fillRect(0, TABLE, SIZE, SIZE - TABLE);
    pen.fillStyle = 'rgb(47 98 66 / 0.5)';
    for (let x = -10; x < SIZE; x += 48) pen.fillRect(x, TABLE, 24, SIZE - TABLE);
    for (let y = TABLE + 6; y < SIZE; y += 40) pen.fillRect(0, y, SIZE, 20);
    pen.fillStyle = '#f7f0dc';
    pen.fillRect(0, TABLE - 3, SIZE, 7);
    // A hand of four, and three of them are kings.
    this.hand.forEach((card, i) => {
      if (!card.complete || !card.naturalWidth) return;
      const from = i - 1.5;
      const up = Math.sin(this.tossed * Math.PI) * (70 + i * 26);
      pen.save();
      pen.translate(210 + from * 58, 288 + Math.abs(from) * 9 - up + Math.sin(this.time * 1.4 + i) * 2.5);
      pen.rotate(from * 0.15 + Math.sin(this.time * 1.1 + i * 0.8) * 0.025 + this.tossed * (i % 2 ? 6.28 : -6.28));
      pen.shadowColor = 'rgb(40 20 5 / 0.4)';
      pen.shadowBlur = 6;
      pen.drawImage(card, -41, -57, 82, 115);
      pen.restore();
    });
  }
}
