import { describe, expect, it } from 'vitest';
import { cast, skin, type Lump } from '../../tin-omens/src/lump';
import { ROWS, SHAPES, tile, type ShapeName } from '../../tin-omens/src/shapes';
import { seededRandom } from '../helpers/random';

const NAMES = Object.keys(SHAPES) as ShapeName[];

/** How many separate pieces, counting corners as touching. */
function pieces(on: Uint8Array, nx: number, ny: number, nz: number): number {
  const seen = Uint8Array.from(on);
  let count = 0;
  for (let i = 0; i < seen.length; i++) {
    if (!seen[i]) continue;
    count++;
    const queue = [i];
    seen[i] = 0;
    for (const at of queue) {
      const [x, z, y] = [at % nx, Math.floor(at / nx) % nz, Math.floor(at / nx / nz)];
      for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const [a, b, c] = [x + dx, y + dy, z + dz];
        if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) continue;
        const next = (b * nz + c) * nx + a;
        if (!seen[next]) continue;
        seen[next] = 0;
        queue.push(next);
      }
    }
  }
  return count;
}

const shadow = ({ size: [nx, ny, nz], on }: Lump, side: boolean): string => {
  let drawn = '';
  for (let y = 0; y < ny; y++) for (let i = 0; i < (side ? nz : nx); i++) {
    let dark = 0;
    for (let j = 0; j < (side ? nx : nz); j++) dark |= on[side ? (y * nz + i) * nx + j : (y * nz + j) * nx + i]!;
    drawn += dark;
  }
  return drawn;
};

describe.each(NAMES)('the %s', (name) => {
  const { wide, on } = tile(name);
  it('has something in every row, in one piece', () => {
    for (let row = 0; row < ROWS; row++) expect(on.slice(row * wide, (row + 1) * wide).some(Boolean), `row ${row}`).toBe(true);
    expect(pieces(on, wide, ROWS, 1)).toBe(1);
    expect(wide).toBeLessThan(70);
  });
});

describe('a lump of tin', () => {
  it('has exactly the two shadows it was cast with, and holds together', () => {
    const chance = seededRandom(3);
    NAMES.forEach((front, i) => {
      const side = NAMES[(i + 7) % NAMES.length]!;
      const lump = cast(front, side, chance);
      expect(shadow(lump, false), front).toBe([...tile(front).on].join(''));
      expect(shadow(lump, true), side).toBe([...tile(side).on].join(''));
      expect(pieces(lump.on, ...lump.size), `${front} and ${side}`).toBe(1);
    });
  });

  it('is mostly holes', () => {
    const { on } = cast('house', 'heart', seededRandom(1));
    const all = cast('house', 'heart', seededRandom(1), 1).on;
    const count = (cubes: Uint8Array): number => cubes.reduce((sum, cube) => sum + cube, 0);
    expect(count(on)).toBeLessThan(count(all) * 0.4);
  });

  it('gets a skin that closes, facing outwards', () => {
    const { position, normal, index } = skin(cast('duck', 'key', seededRandom(2)));
    expect(index.length / 3).toBeGreaterThan(1000);
    const edges = new Map<string, number>();
    let agree = 0;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i]!, index[i + 1]!, index[i + 2]!];
      for (const [from, to] of [[a, b], [b, c], [c, a]] as const) edges.set(`${from}>${to}`, (edges.get(`${from}>${to}`) ?? 0) + 1);
      const p = (n: number, axis: number): number => position[n * 3 + axis]!;
      const u = [0, 1, 2].map((axis) => p(b, axis) - p(a, axis));
      const v = [0, 1, 2].map((axis) => p(c, axis) - p(a, axis));
      const cross = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      const out = [0, 1, 2].reduce((sum, axis) => sum + cross[axis]! * (normal[a * 3 + axis]! + normal[b * 3 + axis]! + normal[c * 3 + axis]!), 0);
      if (out > 0) agree++;
    }
    for (const [edge, count] of edges) {
      const [from, to] = edge.split('>');
      expect(edges.get(`${to}>${from}`), edge).toBe(count);
    }
    expect(agree / (index.length / 3)).toBeGreaterThan(0.93);
  });
});
