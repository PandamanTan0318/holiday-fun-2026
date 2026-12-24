import { BOX, figure, type Face } from '../../elephant-in-the-room/src/figures';
import type { GuestId } from '../../elephant-in-the-room/src/guests';
import { parcel, thing } from '../../elephant-in-the-room/src/things';
import { SIZE, type Pen, type Scene } from './scene';

const FLOOR = 262;
const FACES = ['calm', 'wow', 'robbed'] as const satisfies readonly Face[];
const GUESTS: readonly { readonly guest: GuestId; readonly x: number }[] = [
  { guest: 'nana', x: 18 },
  { guest: 'pippa', x: 144 },
  { guest: 'panda', x: 270 },
];

function image(svg: string, wide: number, tall: number): HTMLImageElement {
  const picture = new Image();
  picture.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${tall}" `))}`;
  return picture;
}

/** The front room. Nobody has mentioned her yet. */
export class ElephantInTheRoom implements Scene {
  private time = 0;
  private lively = false;
  private excited = 0;
  private fright = 0;
  private readonly guests = GUESTS.map(({ guest }) => FACES.map((face) => image(figure(guest, face), BOX.wide * 2, BOX.tall * 2)));
  private readonly elephant = image(thing('elephant'), 680, 536);
  private readonly parcels = [parcel(7), parcel(9)].map((svg) => image(svg, 200, 200));

  ground(): number {
    return 366;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively = lively;
    this.excited += ((lively ? 1 : 0) - this.excited) * (1 - Math.exp(-5 * seconds));
    this.fright = Math.max(0, this.fright - seconds * 0.7);
  }

  jolt(): void {
    this.fright = 1;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#e39a35';
    pen.fillRect(0, 0, SIZE, SIZE);
    for (let row = 0; row < 7; row++) {
      for (let x = row % 2 ? 0 : 35; x <= SIZE + 35; x += 70) rainbow(pen, x, row * 42 + 14);
    }
    pen.fillStyle = '#7d8a35';
    pen.fillRect(0, FLOOR, SIZE, SIZE - FLOOR);
    pen.fillStyle = '#fff3da';
    pen.fillRect(0, FLOOR - 8, SIZE, 10);

    const face = this.fright > 0.15 ? 2 : this.lively ? 1 : 0;
    this.guests.forEach((faces, i) => {
      const bob = Math.sin(this.time * 1.7 + i * 2) * 1.5 - Math.abs(Math.sin(this.time * 7 + i)) * 6 * this.excited;
      paint(pen, faces[face]!, GUESTS[i]!.x, 126 + bob, 132, (132 * BOX.tall) / BOX.wide);
    });

    pen.fillStyle = '#7a4424';
    oval(pen, 210, 348, 196, 44);
    pen.fillStyle = '#f0a53a';
    oval(pen, 210, 348, 164, 34);
    pen.fillStyle = '#d9452e';
    oval(pen, 210, 348, 112, 23);

    // She breathes, sways when she is noticed, and hops when she is shaken.
    const breath = Math.sin(this.time * 1.6) * 0.012;
    const hop = Math.abs(Math.sin(this.fright * Math.PI * 3)) * this.fright * 34;
    pen.save();
    pen.translate(214, 360 - hop);
    pen.rotate(Math.sin(this.time * 5) * 0.05 * this.excited);
    pen.scale(1 - breath, 1 + breath);
    paint(pen, this.elephant, -112, -172, 224, 176);
    pen.restore();
    paint(pen, this.parcels[0]!, 44, 300, 76, 76);
    paint(pen, this.parcels[1]!, 310, 306, 66, 66);
  }
}

function paint(pen: Pen, picture: HTMLImageElement, x: number, y: number, wide: number, tall: number): void {
  // Until it has loaded, there is nothing to draw.
  if (picture.complete && picture.naturalWidth) pen.drawImage(picture, x, y, wide, tall);
}

function oval(pen: Pen, x: number, y: number, wide: number, tall: number): void {
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
  pen.fill();
}

function rainbow(pen: Pen, x: number, y: number): void {
  for (const [size, colour] of [[35, '#e39a35'], [31, '#d3803a'], [24, '#edc27a'], [17, '#dd8f36'], [10, '#d3803a']] as const) {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.arc(x, y, size, Math.PI, 0);
    pen.lineTo(x + size, y + 50);
    pen.lineTo(x - size, y + 50);
    pen.fill();
  }
}
