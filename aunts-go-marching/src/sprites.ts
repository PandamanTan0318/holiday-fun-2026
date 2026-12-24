import { AUNTS, type AuntId } from './aunts';
import { type Pen } from './crayon';
import { drawAunt, drawBitsy } from './figures';

/** Left, top, right and bottom of a picture, in hundredths of a tile from its feet. */
type Box = readonly [number, number, number, number];
export const BIG: Box = [-92, -152, 92, 34];
const TILE: Box = [-60, -132, 60, 22];

/** Colouring-in takes a while, so every picture is only done once for each size. */
export class Sprites {
  private readonly drawn = new Map<string, HTMLCanvasElement>();
  /** Screen pixels to a tile, and device pixels to a screen one. */
  tile = 60;
  sharp = 1;

  resize(tile: number, sharp: number): void {
    if (tile === this.tile && sharp === this.sharp) return;
    this.tile = tile;
    this.sharp = sharp;
    this.forget();
  }
  forget(): void {
    this.drawn.clear();
  }

  /** Paint a picture with its feet at x, y. */
  put(pen: Pen, name: string, x: number, y: number, draw: (pen: Pen) => void, box: Box = TILE, size = 1): void {
    const scale = this.tile / 100;
    const [left, top, right, bottom] = box;
    let picture = this.drawn.get(name);
    if (!picture) {
      picture = document.createElement('canvas');
      picture.width = Math.max(1, Math.ceil((right - left) * scale * this.sharp));
      picture.height = Math.max(1, Math.ceil((bottom - top) * scale * this.sharp));
      const inner = picture.getContext('2d')!;
      inner.scale(scale * this.sharp, scale * this.sharp);
      inner.translate(-left, -top);
      draw(inner);
      this.drawn.set(name, picture);
    }
    pen.drawImage(picture, x + left * scale * size, y + top * scale * size, (right - left) * scale * size, (bottom - top) * scale * size);
  }

  aunt(pen: Pen, kind: AuntId, x: number, y: number, step: number, mood: 'march' | 'sit' | 'happy' = 'march', size = 1): void {
    this.put(pen, `${kind} ${step} ${mood}`, x, y, (inner) => (kind === 'bitsy' ? drawBitsy(inner, step) : drawAunt(inner, AUNTS[kind].look, step, mood)), BIG, size);
  }
}

/** One picture on its own, for a list or a letter. */
export function portrait(kind: AuntId, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const sharp = Math.min(3, devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(size * sharp);
  canvas.style.width = canvas.style.height = `${size}px`;
  canvas.setAttribute('aria-hidden', 'true');
  const pen = canvas.getContext('2d')!;
  const small = kind === 'bitsy' ? 82 : 138;
  pen.scale((size * sharp) / small, (size * sharp) / small);
  pen.translate(small / 2 - (kind === 'bitsy' ? 4 : 0), small - 9);
  if (kind === 'bitsy') drawBitsy(pen, 0);
  else drawAunt(pen, AUNTS[kind].look, 0);
  return canvas;
}
