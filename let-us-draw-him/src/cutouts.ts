import { canvas, drawAll, type Pen } from './crayon';
import { cutout, look, SQUARES, type Look } from './look';
import { SHEET, type Drawing } from './strokes';

const PAPER = '#f7f1e3';
/** Paper left round the edge, in sheet units. */
const MARGIN = 15;
export const TAKES = 3;

/** A drawing cut out of its sheet, ready to be moved about. */
export interface Cutout {
  /** Drawn a few times over, so that it’s never quite still. */
  readonly takes: readonly HTMLCanvasElement[];
  readonly look: Look;
  /** Wide and tall, in sheet units, with its paper edge. */
  readonly w: number;
  readonly h: number;
}

const cut = new WeakMap<Drawing, Map<string, Cutout | null>>();
/** Null for an empty sheet. `most` is the longest side in pixels. Nothing’s cut out twice. */
export function cutOut(drawing: Drawing, most = 520, takes = TAKES): Cutout | null {
  const [had, key] = [cut.get(drawing) ?? new Map<string, Cutout | null>(), `${most} ${takes}`];
  cut.set(drawing, had);
  if (!had.has(key)) had.set(key, scissors(drawing, most, takes));
  return had.get(key)!;
}
function scissors(drawing: Drawing, most: number, takes: number): Cutout | null {
  const seen = look(drawing);
  if (!seen) return null;
  const { box } = seen;
  const [w, h] = [box.w + MARGIN * 2, box.h + MARGIN * 2];
  const scale = Math.min(1.2, most / Math.max(w, h));
  const [wide, high] = [Math.ceil(w * scale), Math.ceil(h * scale)];
  const inSheet = (pen: Pen): void => pen.setTransform(scale, 0, 0, scale, (MARGIN - box.x) * scale, (MARGIN - box.y) * scale);
  // What’s closed in is paper too. A mask this small is only smooth because it’s stretched.
  const [mask, dots] = canvas(SQUARES, SQUARES);
  const image = dots.createImageData(SQUARES, SQUARES);
  cutout(drawing).forEach((inside, i) => (image.data[i * 4 + 3] = inside * 255));
  dots.putImageData(image, 0, 0);

  return {
    look: seen,
    w,
    h,
    takes: Array.from({ length: takes }, (_, take) => {
      const [ink, inkPen] = canvas(wide, high);
      inSheet(inkPen);
      drawAll(inkPen, drawing, take);
      const [made, pen] = canvas(wide, high);
      inSheet(pen);
      pen.drawImage(mask, 0, 0, SHEET, SHEET);
      pen.setTransform(1, 0, 0, 1, 0, 0);
      const reach = (MARGIN - 3) * scale;
      for (let i = 0; i < 16; i++) pen.drawImage(ink, Math.cos((i * Math.PI) / 8) * reach, Math.sin((i * Math.PI) / 8) * reach);
      for (let i = 0; i < 8; i++) pen.drawImage(ink, (Math.cos((i * Math.PI) / 4) * reach) / 2, (Math.sin((i * Math.PI) / 4) * reach) / 2);
      // Everything so far only says where the paper is.
      pen.globalCompositeOperation = 'source-in';
      pen.fillStyle = PAPER;
      pen.fillRect(0, 0, wide, high);
      pen.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 2; i++) pen.drawImage(made, 0, 0);
      pen.drawImage(ink, 0, 0);
      return made;
    }),
  };
}

/** Which take to show. About seven a second is how a flick book looks. */
export const takeAt = (time: number, { takes }: Cutout): HTMLCanvasElement => {
  const take = Math.floor(time * 7) % takes.length;
  // Some of him is a little behind the rest, and starts before the beginning.
  return takes[take < 0 ? take + takes.length : take]!;
};

/** As big as goes in a box, as a scale from sheet units. */
export const fit = (cut: Cutout, w: number, h: number): number => Math.min(w / cut.w, h / cut.h);

/** Drawn with `ax`, `ay` (0 to 1 across and down it) at the pen’s origin. */
export function put(pen: Pen, cut: Cutout, time: number, scale: number, ax = 0.5, ay = 1): void {
  const [w, h] = [cut.w * scale, cut.h * scale];
  pen.drawImage(takeAt(time, cut), -w * ax, -h * ay, w, h);
}
