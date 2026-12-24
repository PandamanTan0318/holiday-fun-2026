import { SIZE, type Pen, type Scene } from './scene';

const ICINGS = ['#ff7aa8', '#fff7ec', '#6fcf8a', '#6fb8ff'] as const;
/** The cookies on the tray: x, y, and which icing. */
const COOKIES = [
  { x: 140, y: 282, icing: 0 },
  { x: 214, y: 276, icing: 2 },
  { x: 286, y: 284, icing: 3 },
] as const;
const SPECKS = Array.from({ length: 18 }, (_, i) => ({
  x: 40 + ((i * 97) % 340),
  y: 150 + ((i * 53) % 110),
  colour: ['#ff4d4d', '#ffd23f', '#4fc3f7', '#ffffff'][i % 4]!,
  phase: i * 0.7,
}));

/** A cookie star, set on a tray in the window of a bakery. */
function star(pen: Pen, x: number, y: number, outer: number, inner: number): void {
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? outer : inner;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) pen.moveTo(px, py);
    else pen.lineTo(px, py);
  }
  pen.closePath();
}

/** A bakery window: a striped awning, a counter, a tray of iced stars, and a gingerbread man waving. */
export class GingerbreadBakery implements Scene {
  private time = 0;
  private hop = 0;
  private lively = 0;

  ground(): number {
    return 300;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.lively += ((lively ? 1 : 0) - this.lively) * (1 - Math.exp(-5 * seconds));
    this.hop = Math.max(0, this.hop - seconds * 1.6);
  }

  jolt(): void {
    this.hop = 1;
  }

  draw(pen: Pen): void {
    const wall = pen.createLinearGradient(0, 0, 0, 300);
    wall.addColorStop(0, '#fbe9cf');
    wall.addColorStop(1, '#f2cf9e');
    pen.fillStyle = wall;
    pen.fillRect(0, 0, SIZE, SIZE);

    // Awning: stripes, with scallops along the bottom.
    for (let i = 0; i < 7; i++) {
      pen.fillStyle = i % 2 === 0 ? '#ff7aa8' : '#fff7ec';
      pen.fillRect(i * 60, 0, 60, 92);
      pen.beginPath();
      pen.arc(i * 60 + 30, 92, 30, 0, Math.PI);
      pen.fill();
    }

    // Shelf of cookies behind the counter, with the sprinkles twinkling.
    pen.fillStyle = '#c98a4b';
    pen.fillRect(40, 150, 340, 8);
    for (const speck of SPECKS) {
      const blink = 0.55 + 0.45 * Math.sin(this.time * 2 + speck.phase);
      pen.globalAlpha = blink;
      pen.fillStyle = speck.colour;
      pen.fillRect(speck.x, speck.y, 6, 3);
    }
    pen.globalAlpha = 1;

    // Counter.
    pen.fillStyle = '#8a5a33';
    pen.fillRect(0, 300, SIZE, 120);
    pen.fillStyle = '#a06a3d';
    pen.fillRect(0, 300, SIZE, 10);

    // Tray of iced stars, the middle one hopping when the globe is shaken.
    pen.fillStyle = '#e8e2d6';
    pen.beginPath();
    pen.ellipse(SIZE / 2, 300, 170, 16, 0, 0, Math.PI * 2);
    pen.fill();
    COOKIES.forEach((cookie, i) => {
      const lift = i === 1 ? Math.abs(Math.sin(this.hop * Math.PI)) * -36 * this.hop : 0;
      pen.fillStyle = '#c98a4b';
      star(pen, cookie.x, cookie.y + lift, 36, 15);
      pen.fill();
      pen.fillStyle = ICINGS[cookie.icing]!;
      star(pen, cookie.x, cookie.y + lift, 28, 11);
      pen.fill();
    });

    // A gingerbread man, waving on the counter. He waves faster when pointed at.
    const wave = Math.sin(this.time * (3 + 6 * this.lively)) * (0.25 + 0.5 * this.lively);
    pen.fillStyle = '#c98a4b';
    pen.beginPath();
    pen.arc(340, 210, 26, 0, Math.PI * 2);
    pen.fill();
    pen.fillRect(316, 236, 48, 54);
    pen.fillRect(322, 288, 14, 14);
    pen.fillRect(346, 288, 14, 14);
    pen.save();
    pen.translate(364, 246);
    pen.rotate(-1.2 + wave);
    pen.fillRect(-5, 0, 10, 40);
    pen.restore();
    pen.fillRect(306, 246, 10, 34);
    pen.fillStyle = '#4a2616';
    pen.fillRect(330, 204, 5, 5);
    pen.fillRect(345, 204, 5, 5);
    pen.beginPath();
    pen.arc(340, 218, 8, 0.2, Math.PI - 0.2);
    pen.lineWidth = 2;
    pen.strokeStyle = '#4a2616';
    pen.stroke();
    pen.fillStyle = '#ff7aa8';
    pen.fillRect(322, 252, 36, 4);
  }

  /** Three specks on the base of the stand, only just different from the wood. Nobody is meant to look. */
  stamp(pen: Pen): void {
    pen.fillStyle = '#8a5133';
    for (const x of [116, 120, 124]) {
      pen.beginPath();
      pen.arc(x, 253.5, 0.9, 0, Math.PI * 2);
      pen.fill();
    }
  }
}
