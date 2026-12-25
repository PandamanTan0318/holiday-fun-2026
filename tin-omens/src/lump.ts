import { ROWS, tile, type ShapeName } from './shapes';

/** A lump of tin with a shadow in it from the front, and another from the side. */
export interface Lump {
  readonly front: ShapeName;
  readonly side: ShapeName;
  /** Its size in little cubes. Across the front shadow, down, and across the side one. */
  readonly size: readonly [number, number, number];
  readonly on: Uint8Array;
}

/** Smooth noise, for eating away at the tin in lumps and not in crumbs. */
function noise(chance: () => number): (x: number, y: number, z: number) => number {
  const waves = Array.from({ length: 9 }, (_, i) => {
    const long = 0.16 + i * 0.075;
    const [a, b] = [chance() * Math.PI * 2, Math.acos(chance() * 2 - 1)];
    return { x: Math.sin(b) * Math.cos(a) * long, y: Math.cos(b) * long, z: Math.sin(b) * Math.sin(a) * long, at: chance() * 9, loud: 1 / (1 + i * 0.25) };
  });
  return (x, y, z) => waves.reduce((sum, wave) => sum + Math.sin(x * wave.x + y * wave.y + z * wave.z + wave.at) * wave.loud, 0);
}

const AROUND: readonly (readonly [number, number, number])[] = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z] as const))).filter(([x, y, z]) => x || y || z);
/** Which of the 26 neighbours touch each other. */
const TOUCH = AROUND.map(([x, y, z]) => AROUND.flatMap(([a, b, c], i) => ((x !== a || y !== b || z !== c) && Math.abs(x - a) <= 1 && Math.abs(y - b) <= 1 && Math.abs(z - c) <= 1 ? [i] : [])));

/**
 * Start with every cube that both shadows allow, then take away whatever neither would miss,
 * as long as the lump stays in one piece. What's left looks like tin that met cold water.
 */
export function cast(front: ShapeName, side: ShapeName, chance: () => number, keep = 0.24): Lump {
  const [a, b] = [tile(front), tile(side)];
  const [nx, ny, nz] = [a.wide, ROWS, b.wide];
  const on = new Uint8Array(nx * ny * nz);
  const inFront = new Uint16Array(nx * ny);
  const inSide = new Uint16Array(nz * ny);
  const at = (x: number, y: number, z: number): number => (y * nz + z) * nx + x;
  const cubes: { x: number; y: number; z: number; worth: number }[] = [];
  const rough = noise(chance);
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) if (b.on[y * nz + z]) for (let x = 0; x < nx; x++) if (a.on[y * nx + x]) {
    on[at(x, y, z)] = 1;
    inFront[y * nx + x]!++;
    inSide[y * nz + z]!++;
    cubes.push({ x, y, z, worth: rough(x, y, z) + chance() * 0.5 });
  }
  const around = new Uint8Array(26);
  const queue: number[] = [];
  const holds = (x: number, y: number, z: number): boolean => {
    let count = 0;
    let first = -1;
    AROUND.forEach(([dx, dy, dz], i) => {
      const [px, py, pz] = [x + dx, y + dy, z + dz];
      around[i] = px >= 0 && py >= 0 && pz >= 0 && px < nx && py < ny && pz < nz ? on[at(px, py, pz)]! : 0;
      if (around[i]) {
        count++;
        first = i;
      }
    });
    // Its neighbours have to reach each other without it.
    if (first < 0) return true;
    queue.length = 0;
    queue.push(first);
    around[first] = 0;
    for (let n = 0; n < queue.length; n++) for (const next of TOUCH[queue[n]!]!) if (around[next]) {
      around[next] = 0;
      queue.push(next);
    }
    return queue.length < count;
  };
  let left = cubes.length;
  const enough = left * keep;
  // Twice, because taking one away can make another easy to spare.
  for (let pass = 0; pass < 2; pass++) for (const { x, y, z } of cubes.sort((p, q) => p.worth - q.worth)) {
    if (left <= enough) break;
    if (!on[at(x, y, z)] || inFront[y * nx + x]! < 2 || inSide[y * nz + z]! < 2 || holds(x, y, z)) continue;
    on[at(x, y, z)] = 0;
    inFront[y * nx + x]!--;
    inSide[y * nz + z]!--;
    left--;
  }
  return { front, side, size: [nx, ny, nz], on };
}

export interface Skin {
  readonly position: Float32Array;
  readonly normal: Float32Array;
  readonly index: Uint32Array;
}

/** A smooth skin over the cubes, about 2 tall and centred on nothing. `y` is upwards here. */
export function skin({ size, on }: Lump): Skin {
  // Air all round, so that the skin closes.
  const PAD = 3;
  const [nx, ny, nz] = [size[0] + PAD * 2, size[1] + PAD * 2, size[2] + PAD * 2];
  const at = (x: number, y: number, z: number): number => (y * nz + z) * nx + x;
  let field = new Float32Array(nx * ny * nz);
  for (let y = 0; y < size[1]; y++) for (let z = 0; z < size[2]; z++) for (let x = 0; x < size[0]; x++) field[at(x + PAD, y + PAD, z + PAD)] = on[(y * size[2] + z) * size[0] + x]!;
  for (const step of [1, nx, nx * nz]) {
    const soft = new Float32Array(field.length);
    for (let i = step; i < field.length - step; i++) soft[i] = field[i]! * 0.5 + (field[i - step]! + field[i + step]!) * 0.25;
    field = soft;
  }
  const LEVEL = 0.12;
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const corner = new Int32Array(field.length).fill(-1);
  const unit = 2 / size[1];
  // One corner in every cell that the surface passes through, at the middle of where it crosses the edges.
  for (let y = 0; y < ny - 1; y++) for (let z = 0; z < nz - 1; z++) for (let x = 0; x < nx - 1; x++) {
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => field[at(x + (n & 1), y + ((n >> 1) & 1), z + (n >> 2))]! - LEVEL);
    const inside = v.filter((value) => value > 0).length;
    if (inside === 0 || inside === 8) continue;
    let [sx, sy, sz, count] = [0, 0, 0, 0];
    for (let n = 0; n < 8; n++) for (const bit of [1, 2, 4]) {
      if (n & bit) continue;
      const [p, q] = [v[n]!, v[n | bit]!];
      if (p > 0 === q > 0) continue;
      const along = p / (p - q);
      sx += (n & 1) + (bit === 1 ? along : 0);
      sy += ((n >> 1) & 1) + (bit === 2 ? along : 0);
      sz += (n >> 2) + (bit === 4 ? along : 0);
      count++;
    }
    corner[at(x, y, z)] = position.length / 3;
    // Cubes are centred on whole numbers.
    position.push((x + sx / count - PAD - (size[0] - 1) / 2) * unit, -(y + sy / count - PAD - (size[1] - 1) / 2) * unit, (z + sz / count - PAD - (size[2] - 1) / 2) * unit);
    const gx = v[1]! + v[3]! + v[5]! + v[7]! - v[0]! - v[2]! - v[4]! - v[6]!;
    const gy = v[2]! + v[3]! + v[6]! + v[7]! - v[0]! - v[1]! - v[4]! - v[5]!;
    const gz = v[4]! + v[5]! + v[6]! + v[7]! - v[0]! - v[1]! - v[2]! - v[3]!;
    const long = Math.hypot(gx, gy, gz) || 1;
    normal.push(-gx / long, gy / long, -gz / long);
  }
  const face = (a: number, b: number, c: number, d: number, flip: boolean): void => {
    if (flip) index.push(a, c, b, b, c, d);
    else index.push(a, b, c, b, d, c);
  };
  for (let y = 1; y < ny - 1; y++) for (let z = 1; z < nz - 1; z++) for (let x = 1; x < nx - 1; x++) {
    const here = field[at(x, y, z)]! > LEVEL;
    if (here !== field[at(x + 1, y, z)]! > LEVEL) face(corner[at(x, y - 1, z - 1)]!, corner[at(x, y, z - 1)]!, corner[at(x, y - 1, z)]!, corner[at(x, y, z)]!, here);
    if (here !== field[at(x, y + 1, z)]! > LEVEL) face(corner[at(x - 1, y, z - 1)]!, corner[at(x, y, z - 1)]!, corner[at(x - 1, y, z)]!, corner[at(x, y, z)]!, !here);
    if (here !== field[at(x, y, z + 1)]! > LEVEL) face(corner[at(x - 1, y - 1, z)]!, corner[at(x, y - 1, z)]!, corner[at(x - 1, y, z)]!, corner[at(x, y, z)]!, here);
  }
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), index: Uint32Array.from(index) };
}
