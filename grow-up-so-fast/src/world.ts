export interface Weather {
  readonly month: number;
  readonly night: boolean;
  readonly rain: boolean;
  readonly ill: boolean;
  readonly mondays: number;
  readonly fireworks: boolean;
}
type Colour = readonly [number, number, number];
interface Look {
  readonly sky: Colour;
  readonly low: Colour;
  readonly hill: Colour;
  readonly ground: Colour;
  readonly tree: Colour;
}
const hex = (text: string): Colour => [0, 2, 4].map((i) => parseInt(text.slice(i, i + 2), 16)) as unknown as Colour;
const look = (sky: string, low: string, hill: string, ground: string, tree: string): Look => ({ sky: hex(sky), low: hex(low), hill: hex(hill), ground: hex(ground), tree: hex(tree) });
const LOOKS: readonly Look[] = [
  look('7fa6d6', 'dbe8f2', 'c3d5e6', 'f2f7fb', '8a7a74'),
  look('8fb0dd', 'f3dfe4', 'bed0dc', 'e8f0ee', '8f7f76'),
  look('83bfe4', 'f7ecc6', '9fc79a', 'b9d68c', 'c4d68a'),
  look('7cc6e8', 'fbe1e6', '88c487', '9ccf72', 'f6b1c8'),
  look('62bdec', 'e8f6d8', '6bb56f', '84c558', '5fae4e'),
  look('4db4ee', 'fdf0b4', '57a765', '7abd4c', '3f9a4a'),
  look('3fa9ec', 'ffe08a', '7fae52', 'c0c654', '388a45'),
  look('52abe2', 'ffd58a', 'a3ab4e', 'dabd57', '4a8d43'),
  look('74aed6', 'ffd0a0', 'b29a4b', 'c9b45c', 'c79a3a'),
  look('7f9fc4', 'ffb98a', 'a9743f', 'c08f4c', 'd9622b'),
  look('8498b0', 'e6cfc2', '8b7f6d', 'a39a7c', '8d6248'),
  look('55689a', 'cbbede', '9aabc9', 'e4ebf4', '7b6d6d'),
];
const mix = (a: Colour, b: Colour, t: number): Colour => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as unknown as Colour;
const css = (colour: Colour, alpha = 1): string => `rgb(${colour.map(Math.round).join(' ')} / ${alpha})`;
const NIGHT: Colour = [24, 26, 66];
const GREY: Colour = [118, 128, 142];
const HOUSES = ['#e8614f', '#f3b23f', '#4f9fa8', '#f0e2c8', '#c9608b', '#7c8fd0', '#e98a4a', '#79a86a'] as const;
const COATS = ['#d8443c', '#2c6fb0', '#f0b428', '#3d8a5a', '#8a4b9c', '#e0762e', '#26304f'] as const;
const BURSTS = ['#ffd34d', '#ff5c8a', '#6fe3ff', '#b8ff6a', '#ffffff', '#ff9340'] as const;

/** Everybody else. Whatever happens to the toy happens to them. */
export class World {
  private readonly context: CanvasRenderingContext2D;
  private now: Look = LOOKS[0]!;
  private night = 0;
  private rain = 0;
  private fever = 0;
  private clock = 0;
  private confetti = 0;
  horizon = 200;
  constructor(private readonly canvas: HTMLCanvasElement, private readonly still: () => boolean) {
    this.context = canvas.getContext('2d')!;
  }
  size(): void {
    const scale = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.round(this.canvas.clientWidth * scale);
    this.canvas.height = Math.round(this.canvas.clientHeight * scale);
    this.context.setTransform(scale, 0, 0, scale, 0, 0);
  }
  cheer(): void {
    this.confetti = 2.5;
  }
  draw(seconds: number, weather: Weather, instant = false): void {
    const c = this.context;
    const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight];
    const still = this.still();
    if (!still) this.clock += seconds;
    const ease = instant ? 1 : 1 - Math.exp(-seconds * 2.5);
    const target = LOOKS[weather.month]!;
    this.now = { sky: mix(this.now.sky, target.sky, ease), low: mix(this.now.low, target.low, ease), hill: mix(this.now.hill, target.hill, ease), ground: mix(this.now.ground, target.ground, ease), tree: mix(this.now.tree, target.tree, ease) };
    this.night += (Number(weather.night) - this.night) * ease;
    this.rain += (Number(weather.rain) - this.rain) * ease;
    this.fever += (Number(weather.ill) - this.fever) * ease;
    this.confetti = Math.max(0, this.confetti - seconds);
    const shade = (colour: Colour): Colour => mix(mix(mix(colour, GREY, this.rain * 0.55), [176, 190, 120], this.fever * 0.4), NIGHT, this.night * 0.78);
    const { horizon, clock } = this;
    const { sky, low, hill, ground, tree } = this.now;

    const air = c.createLinearGradient(0, 0, 0, horizon);
    air.addColorStop(0, css(shade(sky)));
    air.addColorStop(1, css(shade(low)));
    c.fillStyle = air;
    c.fillRect(0, 0, w, horizon + 2);
    if (this.night > 0.05) {
      c.fillStyle = `rgb(255 244 214 / ${this.night * 0.9})`;
      for (let i = 0; i < 46; i++) c.fillRect((i * 173.3) % w, ((i * 61.7) % horizon) * 0.85, i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5);
    }
    // The sun goes down and the moon comes up.
    const [sx, sy] = [w * 0.78, horizon * (0.42 - 0.12 * Math.sin((weather.month / 11) * Math.PI))];
    const size = Math.min(34, horizon * 0.22);
    c.globalAlpha = 1 - this.rain * 0.85;
    c.fillStyle = this.night > 0.5 ? '#f7f1d8' : '#ffdf6b';
    c.beginPath();
    c.arc(sx, sy, size, 0, 7);
    c.fill();
    if (this.night > 0.5) {
      c.fillStyle = css(shade(sky));
      c.beginPath();
      c.arc(sx + size * 0.45, sy - size * 0.2, size * 0.88, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    // Clouds.
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 0.27 * w + clock * (5 + i * 2)) % (w + 240)) - 120;
      const cy = horizon * (0.16 + 0.13 * ((i * 2) % 5));
      c.fillStyle = css(shade(mix([255, 255, 255], [120, 128, 140], this.rain * 0.7)), 0.72);
      c.beginPath();
      for (const [dx, dy, r] of [[-26, 4, 14], [-6, -5, 20], [18, 2, 16], [36, 6, 10]] as const) {
        c.moveTo(cx + dx + r, cy + dy);
        c.arc(cx + dx, cy + dy, r, 0, 7);
      }
      c.fill();
    }
    if (weather.fireworks) this.bursts(w, horizon);

    c.fillStyle = css(shade(hill));
    c.beginPath();
    c.moveTo(0, horizon + 3);
    for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, horizon - 26 - 16 * Math.sin(x / 130 + 1) - 9 * Math.sin(x / 51));
    c.lineTo(w, horizon + 3);
    c.fill();
    c.fillStyle = css(shade(ground));
    c.fillRect(0, horizon - 2, w, h - horizon + 2);
    c.fillStyle = css(shade(mix(ground, [255, 255, 255], 0.25)));
    c.beginPath();
    c.ellipse(w * 0.3, h + 40, w * 0.8, (h - horizon) * 0.62, 0, 0, 7);
    c.fill();
    this.town(w, horizon, shade, tree, weather);
    this.people(w, horizon + 13, shade);
    this.falling(w, h, weather);
  }

  private town(w: number, y: number, shade: (colour: Colour) => Colour, tree: Colour, { month }: Weather): void {
    const c = this.context;
    const snowy = month < 2 || month === 11;
    let x = -8;
    for (let i = 0; x < w; i++) {
      const kind = (i * 7 + 3) % 11;
      if (kind % 4 === 1) {
        // A tree.
        c.fillStyle = css(shade([110, 82, 66]));
        c.fillRect(x + 11, y - 22, 4, 23);
        c.fillStyle = css(shade(tree), snowy ? 0.45 : 1);
        for (const [dx, dy, r] of [[13, -30, 11], [6, -23, 8], [20, -23, 8]] as const) {
          c.beginPath();
          c.arc(x + dx, y + dy, r, 0, 7);
          c.fill();
        }
        x += 28;
        continue;
      }
      const [wide, high] = [26 + ((i * 5) % 14), 26 + ((i * 13) % 19)];
      const church = kind === 9;
      c.fillStyle = css(shade(hex(HOUSES[i % HOUSES.length]!.slice(1))));
      c.fillRect(x, y - high, wide, high + 1);
      c.fillStyle = css(shade(snowy ? [250, 252, 255] : [98, 62, 66]));
      c.beginPath();
      c.moveTo(x - 3, y - high + 1);
      c.lineTo(x + wide / 2, y - high - (church ? 40 : 13));
      c.lineTo(x + wide + 3, y - high + 1);
      c.fill();
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < (high > 34 ? 2 : 1); k++) {
          const lit = this.night > 0.4 ? (i * 3 + j + k * 5) % 3 !== 0 : false;
          c.fillStyle = lit ? '#ffd978' : css(shade([72, 78, 104]));
          c.fillRect(x + 5 + j * (wide - 16), y - high + 7 + k * 12, 6, 7);
        }
      c.fillStyle = css(shade([70, 44, 52]));
      c.fillRect(x + wide / 2 - 3, y - 11, 6, 12);
      x += wide + 3;
    }
  }
  /** Out for a walk, with umbrellas when they’re needed. They go to bed when it does. */
  private people(w: number, y: number, shade: (colour: Colour) => Colour): void {
    const c = this.context;
    if (this.night > 0.6) return;
    const many = Math.min(16, Math.ceil(w / 80));
    for (let i = 0; i < many; i++) {
      const way = i % 2 ? 1 : -1;
      const pace = (9 + ((i * 5) % 8)) * (this.fever > 0.5 ? 0.3 : 1);
      const x = ((((i * 97 + way * this.clock * pace) % (w + 40)) + w + 40) % (w + 40)) - 20;
      const bob = Math.abs(Math.sin(this.clock * 5 + i)) * (this.confetti > 0 ? 6 : 1.5);
      const at = y + (i % 3) * 5 - bob;
      c.fillStyle = css(shade([60, 48, 60]));
      c.fillRect(x - 2.5, at - 5, 2, 5 + bob);
      c.fillRect(x + 0.5, at - 5, 2, 5 + bob);
      c.fillStyle = css(shade(hex(COATS[i % COATS.length]!.slice(1))));
      c.beginPath();
      c.roundRect(x - 4, at - 14, 8, 11, 3);
      c.fill();
      c.fillStyle = css(shade(i % 3 ? [238, 190, 154] : [138, 92, 66]));
      c.beginPath();
      c.arc(x, at - 17, 3.6, 0, 7);
      c.fill();
      if (this.rain > 0.3) {
        c.fillStyle = css(shade(hex(COATS[(i + 3) % COATS.length]!.slice(1))));
        c.beginPath();
        c.arc(x + 1, at - 22, 9 * this.rain, Math.PI, 0);
        c.fill();
        c.fillRect(x + 0.5, at - 23, 1.2, 14);
      }
    }
  }
  private falling(w: number, h: number, { month, fireworks }: Weather): void {
    const c = this.context;
    const t = this.clock;
    if (this.rain > 0.05) {
      c.strokeStyle = `rgb(226 238 255 / ${0.55 * this.rain})`;
      c.lineWidth = 1.5;
      c.beginPath();
      for (let i = 0; i < Math.min(170, w / 5); i++) {
        const [x, y] = [(i * 71.3 + t * 40) % w, (i * 137.7 + t * 620) % h];
        c.moveTo(x, y);
        c.lineTo(x - 2, y - 13);
      }
      c.stroke();
    } else if (month < 2 || month === 11 || this.fever > 0.4) {
      c.fillStyle = 'rgb(255 255 255 / .9)';
      for (let i = 0; i < Math.min(90, w / 9); i++) {
        c.beginPath();
        c.arc((i * 83.7 + Math.sin(t * 0.7 + i) * 16 + w) % w, (i * 59.3 + t * (16 + (i % 5) * 6)) % h, 1.3 + (i % 3) * 0.8, 0, 7);
        c.fill();
      }
    } else if (month === 3 || month === 9 || month === 10) {
      c.fillStyle = month === 3 ? '#ffc4d6' : '#e07a2c';
      for (let i = 0; i < Math.min(34, w / 22); i++) {
        c.save();
        c.translate((i * 97.1 + t * 22 + Math.sin(t + i) * 24) % w, (i * 71.9 + t * (24 + (i % 4) * 8)) % h);
        c.rotate(t * 1.4 + i);
        c.beginPath();
        c.ellipse(0, 0, 5, 2.6, 0, 0, 7);
        c.fill();
        c.restore();
      }
    }
    if (this.confetti > 0 || fireworks) {
      c.globalAlpha = fireworks ? 1 : Math.min(1, this.confetti);
      for (let i = 0; i < Math.min(110, w / 7); i++) {
        c.fillStyle = BURSTS[i % BURSTS.length]!;
        c.save();
        c.translate((i * 61.3 + Math.sin(t * 2 + i) * 12) % w, (i * 113.9 + t * (90 + (i % 5) * 22)) % h);
        c.rotate(t * 4 + i);
        c.fillRect(-4, -2, 8, 4);
        c.restore();
      }
      c.globalAlpha = 1;
    }
  }
  private bursts(w: number, high: number): void {
    const c = this.context;
    const still = this.still();
    for (let i = 0; i < 5; i++) {
      const time = still ? 0.45 + i * 0.05 : (this.clock * 0.55 + i * 0.23) % 1;
      const turn = still ? 0 : Math.floor(this.clock * 0.55 + i * 0.23);
      const [x, y] = [w * (0.08 + ((i * 0.21 + turn * 0.37) % 0.84)), high * (0.18 + ((i * 0.17 + turn * 0.13) % 0.5))];
      const size = Math.min(110, high * 0.4) * (1 - (1 - time) ** 3);
      c.strokeStyle = BURSTS[(i + turn) % BURSTS.length]!;
      c.globalAlpha = 1 - time ** 3;
      c.lineWidth = 2.5;
      c.lineCap = 'round';
      c.beginPath();
      for (let j = 0; j < 18; j++) {
        const angle = (j * Math.PI) / 9;
        c.moveTo(x + Math.cos(angle) * size * 0.55, y + Math.sin(angle) * size * 0.55 + time * 8);
        c.lineTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size + time * 14);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  }
}
