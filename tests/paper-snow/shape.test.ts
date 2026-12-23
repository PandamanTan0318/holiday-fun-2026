import { describe, expect, it } from 'vitest';
import { areaOf, cut, FOLDS, layer, pathData, RIM, unfolded, wedge, type Folds, type Piece, type Point } from '../../paper-snow/src/shape';
import { decode, encode, Sheet } from '../../paper-snow/src/flake';
import { punchAt, suggest } from '../../paper-snow/src/snips';
import { seededRandom as seeded } from '../helpers/random';

const total = (pieces: readonly Piece[]) => pieces.reduce((sum, piece) => sum + areaOf(piece), 0);
const V_NOTCH: Point[] = [[-300, 620], [-60, 560], [-300, 500]];

describe('cutting', () => {
  it('takes a notch out of a fold', () => {
    const sheet = new Sheet(6);
    const before = areaOf(sheet.paper);
    const result = sheet.cut(V_NOTCH);
    if (!result.ok) throw new Error(result.why);
    expect(result.fallen).toHaveLength(1);
    expect(areaOf(sheet.paper) + total(result.fallen)).toBeCloseTo(before, 3);
  });

  it('drops the outside when cut right across, and the tip when cut near it', () => {
    const across = new Sheet(6);
    expect(across.cut([[-400, 800], [400, 800]]).ok).toBe(true);
    expect(Math.max(...across.paper[0]!.map(([, y]) => y))).toBeCloseTo(800, 0);
    const tip = new Sheet(6);
    expect(tip.cut([[-200, 150], [200, 150]]).ok).toBe(true);
    expect(Math.min(...tip.paper[0]!.map(([, y]) => y))).toBeCloseTo(150, 0);
  });

  it('closes a loop that ends inside the paper, with whatever the loop cuts loose', () => {
    const sheet = new Sheet(6);
    const result = sheet.cut([[-50, 500], [50, 500], [50, 600], [-50, 600]]);
    if (!result.ok) throw new Error(result.why);
    expect(total(result.fallen)).toBeCloseTo(10_000, 0);
    expect(sheet.paper).toHaveLength(2);
  });

  it('reaches the edge when a cut starts just inside it', () => {
    const sheet = new Sheet(6);
    const edge = (y: number): number => -y * Math.tan(Math.PI / 12) + 12;
    expect(sheet.cut([[edge(620), 620], [-60, 560], [edge(500), 500]]).ok).toBe(true);
    expect(sheet.paper).toHaveLength(1);
  });

  it('refuses a cut that would leave the snowflake in pieces', () => {
    const fold = cut(wedge(6), [[0, -60], [0, 500], [30, 700], [0, 1100]], 6);
    expect(fold).toEqual({ ok: false, why: 'pieces' });
  });

  it('notices when nothing was cut', () => {
    for (const path of [[], [[0, 500]], [[0, 500], [0, 501]], [[600, 0], [700, 40], [650, 90]]] as Point[][]) {
      expect(new Sheet(6).cut(path)).toEqual({ ok: false, why: 'missed' });
    }
  });

  it('still fits in a link after a far corner is folded another way', () => {
    const sheet = new Sheet(8);
    expect(sheet.cut([[-60, 1100], [60, 850], [1500, 1500]]).ok).toBe(true);
    const wider = sheet.refold(4);
    expect(wider.cuts).toBe(1);
    expect(decode(encode(wider.recipe))).toEqual(wider.recipe);
  });

  it('can be undone, back to a whole sheet', () => {
    const sheet = new Sheet(8);
    const whole = pathData([sheet.paper]);
    sheet.cut(punchAt('star', [0, 500], 60));
    expect(sheet.undo()).toBe(true);
    expect(sheet.undo()).toBe(false);
    expect(pathData([sheet.paper])).toBe(whole);
  });

  it('survives scribbles', () => {
    const random = seeded(4);
    for (let i = 0; i < 120; i++) {
      const sheet = new Sheet(FOLDS[i % 3]);
      const before = areaOf(sheet.paper);
      let lost = 0;
      for (let j = 0; j < 12; j++) {
        let [x, y] = [(random() - 0.5) * 700, random() * 1100];
        const path = Array.from({ length: 30 }, (): Point => [(x += (random() - 0.5) * 130), (y += (random() - 0.5) * 130)]);
        const result = sheet.cut(path);
        if (result.ok) lost += total(result.fallen);
      }
      // Specks too small to draw are not counted as fallen.
      expect(Math.abs(areaOf(sheet.paper) + lost - before)).toBeLessThan(400);
    }
  });
});

describe('unfolding', () => {
  it.each(FOLDS)('makes one whole snowflake with %i points', (folds: Folds) => {
    const random = seeded(folds);
    for (let i = 0; i < 12; i++) {
      const sheet = new Sheet(folds);
      for (let path = suggest(sheet, random); path && sheet.cuts < 14; path = suggest(sheet, random)) sheet.cut(path);
      expect(sheet.cuts).toBeGreaterThan(3);
      const flake = unfolded(sheet.paper, folds);
      expect(flake).toHaveLength(1);
      const ratio = areaOf(flake![0]!) / (areaOf(sheet.paper) * folds * 2);
      expect(ratio).toBeGreaterThan(0.98);
      expect(ratio).toBeLessThan(1.02);
    }
  });

  it('lays neighbouring layers edge to edge, all wound the same way', () => {
    const sums = [0, 1, 2].map((index) => {
      const ring = layer(wedge(6), 6, index)[0]!;
      return ring.reduce((sum, [x, y], i) => sum + x * ring[(i + 1) % ring.length]![1] - ring[(i + 1) % ring.length]![0] * y, 0);
    });
    expect(new Set(sums.map(Math.sign)).size).toBe(1);
    const flat = unfolded(wedge(4), 4)!;
    expect(areaOf(flat[0]!) / (Math.PI * RIM * RIM)).toBeCloseTo(1, 2);
  });
});

describe('recipes', () => {
  const made = (): Sheet => {
    const random = seeded(11);
    const sheet = new Sheet(8, 3);
    for (let i = 0; i < 8; i++) {
      const path = suggest(sheet, random);
      if (path) sheet.cut(path);
    }
    sheet.cut(V_NOTCH);
    return sheet;
  };

  it('make the same snowflake again from a link', () => {
    const sheet = made();
    const text = encode(sheet.recipe);
    expect(text).toMatch(/^[\w-]+$/);
    expect(text.length).toBeLessThan(700);
    const again = Sheet.from(decode(text)!);
    expect(again.colour).toBe(3);
    expect(pathData([again.paper])).toBe(pathData([sheet.paper]));
  });

  it('are refused when damaged', () => {
    const text = encode(made().recipe);
    for (const bad of ['', '!', 'AQE', 'AAAA', text.slice(0, -4), `${text}AAAA`, `${text.slice(0, 5)}____${text.slice(9)}`]) {
      expect(decode(bad), bad).toBeNull();
    }
  });

  it('keep their cuts when the sheet is folded another way', () => {
    const sheet = new Sheet(4);
    sheet.cut(punchAt('heart', [0, 600], 90));
    sheet.cut(punchAt('circle', [0, 0], 80));
    const refolded = sheet.refold(8);
    expect(refolded.folds).toBe(8);
    expect(refolded.cuts).toBe(2);
    expect(areaOf(refolded.paper)).toBeLessThan(areaOf(wedge(8)));
  });
});
