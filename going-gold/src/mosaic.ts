export type Pen = CanvasRenderingContext2D;

/** How big the picture is, in tiles. */
export const COLS = 128;
export const ROWS = 92;

const noise = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A picture made of little tiles. It’s painted small, one pixel to a tile, and
 * then every tile that’s changed colour is taken out and put back in.
 */
export class Mosaic {
  readonly pen: Pen;
  private readonly small: HTMLCanvasElement;
  private readonly wall: Pen;
  private laid: Int32Array;
  private size = 0;

  constructor(private readonly canvas: HTMLCanvasElement, readonly cols = COLS, readonly rows = ROWS) {
    this.small = document.createElement('canvas');
    [this.small.width, this.small.height] = [cols, rows];
    this.pen = this.small.getContext('2d', { willReadFrequently: true })!;
    this.wall = canvas.getContext('2d')!;
    this.laid = new Int32Array(cols * rows).fill(-1);
  }

  /** Fit the wall to however big it is on the page, or make every tile this big. */
  fit(exactly?: number): void {
    const size = exactly ?? Math.max(2, Math.min(14, Math.round((this.canvas.clientWidth * Math.min(2, devicePixelRatio || 1)) / this.cols)));
    if (size === this.size) return;
    this.size = size;
    [this.canvas.width, this.canvas.height] = [size * this.cols, size * this.rows];
    this.laid.fill(-1);
  }

  /** Put in whatever’s changed. `glint` is how many gold ones catch the light. */
  lay(glint = 0): void {
    if (!this.size) this.fit();
    const { data } = this.pen.getImageData(0, 0, this.cols, this.rows);
    for (let i = 0; i < this.laid.length; i++) {
      const [r, g, b] = [data[i * 4]! >> 3, data[i * 4 + 1]! >> 3, data[i * 4 + 2]! >> 3];
      const colour = (r << 10) | (g << 5) | b;
      if (this.laid[i] === colour) continue;
      this.laid[i] = colour;
      this.tile(i, data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!, 0);
    }
    for (let n = 0; n < glint; n++) {
      const i = Math.floor(Math.random() * this.laid.length);
      const [r, g, b] = [data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!];
      if (r < 190 || g < 130 || b > 110) continue;
      this.tile(i, r, g, b, 60);
      // It goes back the next time round.
      this.laid[i] = -1;
    }
  }
  private tile(i: number, r: number, g: number, b: number, light: number): void {
    const { wall, size } = this;
    const [x, y] = [(i % this.cols) * size, Math.floor(i / this.cols) * size];
    // No two are quite the same.
    const shade = light + (noise(i) - 0.5) * 30;
    wall.fillStyle = '#5d4a35';
    wall.fillRect(x, y, size, size);
    wall.fillStyle = `rgb(${Math.max(0, Math.min(255, r + shade))} ${Math.max(0, Math.min(255, g + shade))} ${Math.max(0, Math.min(255, b + shade * 0.8))})`;
    if (size < 5) {
      wall.fillRect(x, y, size - 1 + (size < 3 ? 1 : 0), size - 1 + (size < 3 ? 1 : 0));
      return;
    }
    const gap = size * 0.045;
    const off = (n: number): number => gap + noise(i * 8 + n) * size * 0.1;
    wall.beginPath();
    wall.moveTo(x + off(0), y + off(1));
    wall.lineTo(x + size - off(2), y + off(3));
    wall.lineTo(x + size - off(4), y + size - off(5));
    wall.lineTo(x + off(6), y + size - off(7));
    wall.fill();
  }
}
