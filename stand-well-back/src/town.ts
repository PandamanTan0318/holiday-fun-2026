/** Little Drenching, painted by daylight. The dark, and whatever lights it up, comes later. */

/** Where things are, as parts of the height from the top. */
export const WATER = 0.72;
export const QUAY = 0.875;

type Pen = CanvasRenderingContext2D;
const PAINT = ['#e8a87c', '#d9d2b0', '#9fc3c9', '#e27d60', '#c9d6a3', '#f0cf8a', '#c38d9e', '#eee3d0', '#86a9b8'] as const;
const ROOF = ['#7a4a45', '#5b5560', '#8a5a44', '#4d5a66'] as const;

export interface Town {
  /** By daylight, and see-through where the sky is. */
  readonly day: HTMLCanvasElement;
  /** Only what's lit from inside. */
  readonly lit: HTMLCanvasElement;
}

export function paint(wide: number, high: number): Town {
  const make = (): [HTMLCanvasElement, Pen] => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(wide));
    canvas.height = Math.max(1, Math.round(high));
    return [canvas, canvas.getContext('2d')!];
  };
  const [day, pen] = make();
  const [lit, glow] = make();
  let seed = 11;
  const chance = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pick = <T>(from: readonly T[]): T => from[Math.floor(chance() * from.length)]!;
  const u = Math.max(0.5, Math.min(high / 800, wide / 700));
  const water = high * WATER;
  const box = (x: number, y: number, w: number, h: number, colour: string, on = pen): void => {
    on.fillStyle = colour;
    on.fillRect(x, y, w, h);
  };
  const shape = (points: readonly (readonly [number, number])[], colour: string, on = pen): void => {
    on.fillStyle = colour;
    on.beginPath();
    points.forEach(([x, y], i) => (i ? on.lineTo(x, y) : on.moveTo(x, y)));
    on.fill();
  };
  const disc = (x: number, y: number, r: number, colour: string, on = pen): void => {
    on.fillStyle = colour;
    on.beginPath();
    on.arc(x, y, r, 0, Math.PI * 2);
    on.fill();
  };
  const lamp = (x: number, y: number, w: number, h: number): void => {
    const light = glow.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w * 2.6);
    light.addColorStop(0, '#ffb84c55');
    light.addColorStop(1, '#ffb84c00');
    glow.fillStyle = light;
    glow.fillRect(x - w * 3, y - w * 3, w * 7, h + w * 6);
    box(x, y, w, h, '#ffcf70', glow);
  };

  // The hill.
  pen.fillStyle = '#5f7f68';
  pen.beginPath();
  pen.moveTo(0, water);
  for (let i = 0; i <= 40; i++) {
    const x = (i / 40) * wide;
    pen.lineTo(x, water - (64 + 62 * Math.sin((i / 40) * Math.PI) ** 1.5 + 9 * Math.sin(i * 0.9)) * u);
  }
  pen.lineTo(wide, water);
  pen.fill();

  const house = (x: number, ground: number, w: number, h: number): void => {
    const wall = pick(PAINT);
    const roof = pick(ROOF);
    box(x, ground - h, w, h, wall);
    box(x, ground - h, w * 0.14, h, '#00000018');
    const peak = (13 + chance() * 9) * u;
    if (chance() < 0.45) shape([[x - 2 * u, ground - h], [x + w / 2, ground - h - peak * 1.35], [x + w + 2 * u, ground - h]], roof);
    else shape([[x - 2 * u, ground - h], [x + 4 * u, ground - h - peak], [x + w - 4 * u, ground - h - peak], [x + w + 2 * u, ground - h]], roof);
    if (chance() < 0.7) {
      const at = x + w * (0.2 + chance() * 0.5);
      box(at, ground - h - peak - 7 * u, 6 * u, peak + 5 * u, '#8c5b4a');
      box(at - u, ground - h - peak - 9 * u, 8 * u, 3 * u, '#6b433a');
    }
    const across = Math.max(1, Math.round(w / (15 * u)));
    const down = Math.max(1, Math.floor(h / (19 * u)));
    for (let row = 0; row < down; row++)
      for (let i = 0; i < across; i++) {
        const [wx, wy] = [x + ((i + 0.5) / across) * w - 3 * u, ground - h + (7 + row * 19) * u];
        box(wx - u, wy - u, 8 * u, 11 * u, '#fdf6e4');
        box(wx, wy, 6 * u, 9 * u, '#3b4a5a');
        if (chance() < 0.34) lamp(wx, wy, 6 * u, 9 * u);
      }
  };
  // Three rows of it, furthest first.
  for (const [up, tall, from, to] of [[74, 24, 0.24, 0.78], [36, 32, 0.12, 0.88], [0, 42, 0.16, 0.8]] as const) {
    for (let x = wide * from; x < wide * to; ) {
      const w = (25 + chance() * 19) * u;
      const slope = up ? up * u * Math.sin((x / wide) * Math.PI) : 6 * u;
      house(x, water - slope, w, (tall + chance() * 20) * u);
      x += w + (up && chance() < 0.3 ? 9 * u : 0.5 * u);
    }
  }
  // The church, with Mrs Pell behind it.
  const church = wide * 0.54;
  const hill = water - 62 * u;
  box(church, hill - 34 * u, 62 * u, 44 * u, '#cfc6b0');
  shape([[church - 4 * u, hill - 34 * u], [church + 10 * u, hill - 58 * u], [church + 62 * u, hill - 58 * u], [church + 68 * u, hill - 34 * u]], '#5b5560');
  for (let i = 0; i < 3; i++) lamp(church + (10 + i * 17) * u, hill - 24 * u, 7 * u, 16 * u);
  box(church - 25 * u, hill - 78 * u, 27 * u, 88 * u, '#d9d0ba');
  box(church - 25 * u, hill - 78 * u, 5 * u, 88 * u, '#00000018');
  shape([[church - 28 * u, hill - 78 * u], [church - 11.5 * u, hill - 150 * u], [church + 5 * u, hill - 78 * u]], '#5b6b66');
  disc(church - 11.5 * u, hill - 62 * u, 8 * u, '#fdf6e4');
  disc(church - 11.5 * u, hill - 62 * u, 7 * u, '#ffe9b0', glow);
  for (const on of [pen, glow]) {
    on.strokeStyle = '#22303a';
    on.lineWidth = 1.6 * u;
    on.beginPath();
    on.moveTo(church - 11.5 * u, hill - 67.5 * u);
    on.lineTo(church - 11.5 * u, hill - 62 * u);
    on.stroke();
  }

  // The harbour wall, and the lamps along it.
  box(wide * 0.1, water - 7 * u, wide * 0.74, 8 * u, '#8a8378');
  for (let x = wide * 0.14; x < wide * 0.83; x += 62 * u) {
    box(x, water - 30 * u, 2 * u, 24 * u, '#3b4a5a');
    lamp(x - 1.5 * u, water - 34 * u, 5 * u, 5 * u);
  }

  // Angus's end.
  const rock = wide * 0.075;
  shape([[rock - 60 * u, water], [rock - 40 * u, water - 17 * u], [rock - 14 * u, water - 26 * u], [rock + 20 * u, water - 24 * u], [rock + 42 * u, water - 10 * u], [rock + 62 * u, water]], '#6d6a66');
  shape([[rock - 13 * u, water - 22 * u], [rock - 8.5 * u, water - 112 * u], [rock + 8.5 * u, water - 112 * u], [rock + 13 * u, water - 22 * u]], '#f4ecdc');
  for (const [a, b] of [[0.14, 0.34], [0.56, 0.76]] as const) {
    const at = (part: number, side: number): [number, number] => [rock + side * (13 - 4.5 * part) * u, water - (22 + 90 * part) * u];
    shape([at(a, -1), at(b, -1), at(b, 1), at(a, 1)], '#d2453a');
  }
  box(rock - 12 * u, water - 116 * u, 24 * u, 4 * u, '#3b4a5a');
  box(rock - 7 * u, water - 130 * u, 14 * u, 14 * u, '#fdf6e4');
  lamp(rock - 6 * u, water - 129 * u, 12 * u, 12 * u);
  shape([[rock - 10 * u, water - 130 * u], [rock, water - 143 * u], [rock + 10 * u, water - 130 * u]], '#d2453a');

  // The pier, with a wheel on it.
  const pier = wide * 0.84;
  for (let x = pier; x < wide; x += 13 * u) box(x, water - 12 * u, 3 * u, 14 * u, '#6b5a4a');
  box(pier - 6 * u, water - 16 * u, wide - pier + 6 * u, 5 * u, '#a08a6c');
  const [wx, wy, wr] = [wide * 0.92, water - 70 * u, 46 * u];
  pen.strokeStyle = '#e6e0d0';
  pen.lineWidth = 3 * u;
  pen.beginPath();
  pen.arc(wx, wy, wr, 0, Math.PI * 2);
  pen.moveTo(wx - 24 * u, water - 16 * u);
  pen.lineTo(wx, wy);
  pen.lineTo(wx + 24 * u, water - 16 * u);
  pen.stroke();
  pen.lineWidth = 1.2 * u;
  for (let i = 0; i < 12; i++) {
    const [cos, sin] = [Math.cos((i / 12) * Math.PI * 2), Math.sin((i / 12) * Math.PI * 2)];
    pen.beginPath();
    pen.moveTo(wx, wy);
    pen.lineTo(wx + cos * wr, wy + sin * wr);
    pen.stroke();
    box(wx + cos * wr - 4 * u, wy + sin * wr, 8 * u, 7 * u, ['#d2453a', '#f0cf8a', '#5b8fa3'][i % 3]!);
    for (const far of [1, 0.62]) disc(wx + cos * wr * far, wy + sin * wr * far, 1.7 * u, ['#ff7a5c', '#ffd98a', '#8fd6e8'][i % 3]!, glow);
  }

  // Boats, at anchor, minding their own business.
  for (const [at, big, hull] of [[0.27, 1, '#c9503f'], [0.45, 0.8, '#3f6f7d'], [0.7, 1.15, '#e8b13a']] as const) {
    const x = wide * at;
    const y = water + 8 * u;
    const s = big * u;
    shape([[x - 24 * s, y - 9 * s], [x + 27 * s, y - 11 * s], [x + 19 * s, y + 3 * s], [x - 18 * s, y + 3 * s]], hull);
    box(x - 24 * s, y - 11 * s, 51 * s, 3 * s, '#fdf6e4');
    box(x - 14 * s, y - 21 * s, 17 * s, 11 * s, '#eee3d0');
    lamp(x - 9 * s, y - 18 * s, 6 * s, 5 * s);
    box(x + 5 * s, y - 60 * s, 2 * s, 50 * s, '#6b5a4a');
    pen.strokeStyle = '#6b5a4a';
    pen.lineWidth = 0.9 * s;
    pen.beginPath();
    pen.moveTo(x + 27 * s, y - 11 * s);
    pen.lineTo(x + 6 * s, y - 60 * s);
    pen.lineTo(x - 24 * s, y - 9 * s);
    pen.stroke();
  }

  // The near quay, and everybody on it, from behind.
  const quay = high * QUAY;
  box(0, quay, wide, high - quay, '#8d857a');
  box(0, quay, wide, 4 * u, '#a89f92');
  const s = Math.max(0.62, u);
  const HATS = ['#c9503f', '#e8b13a', '#3d8f86', '#5b6f9c', '#eee3d0', '#7b5a86'] as const;
  const COATS = ['#4a4f63', '#6b4a52', '#3f5a54', '#7a6450', '#54506e'] as const;
  const body = (x: number, y: number, size: number, coat: string): void => {
    pen.fillStyle = coat;
    pen.beginPath();
    pen.moveTo(x - 17 * size, high + 9);
    pen.lineTo(x - 17 * size, y + 22 * size);
    pen.quadraticCurveTo(x - 15 * size, y + 9 * size, x, y + 8 * size);
    pen.quadraticCurveTo(x + 15 * size, y + 9 * size, x + 17 * size, y + 22 * size);
    pen.lineTo(x + 17 * size, high + 9);
    pen.fill();
  };
  const head = (x: number, y: number, size: number): void => {
    const hat = pick(HATS);
    disc(x, y, 9.5 * size, pick(['#4a3428', '#22262b', '#8a5a34', '#c9b48a', '#bfbab0'] as const));
    const kind = chance();
    if (kind < 0.5) {
      pen.fillStyle = hat;
      pen.beginPath();
      pen.arc(x, y - 1 * size, 10.5 * size, Math.PI, 0);
      pen.fill();
      box(x - 11 * size, y - 3 * size, 22 * size, 5 * size, '#00000022');
      box(x - 11 * size, y - 3 * size, 22 * size, 4.5 * size, hat);
      disc(x, y - 13 * size, 4.2 * size, '#fdf6e4');
    } else if (kind < 0.62) {
      box(x - 15 * size, y - 6 * size, 30 * size, 3.5 * size, '#3b3a40');
      box(x - 9 * size, y - 21 * size, 18 * size, 16 * size, '#3b3a40');
      box(x - 9 * size, y - 10 * size, 18 * size, 4 * size, hat);
    }
    box(x - 9 * size, y + 8 * size, 18 * size, 6 * size, pick(HATS));
  };
  for (const [row, size] of [[0.12, 0.8], [0.42, 1]] as const) {
    for (let x = -4 * s + row * 30 * s; x < wide + 20 * s; x += (31 + chance() * 15) * s * size) {
      const y = quay + (high - quay) * row + chance() * 7 * s;
      const small = chance() < 0.16;
      const big = s * size * (small ? 0.72 : 1);
      body(x, small ? y + 11 * s : y, big, pick(COATS));
      head(x, small ? y + 11 * s : y, big);
      // One on somebody's shoulders.
      if (!small && row > 0.2 && chance() < 0.1) {
        body(x, y - 27 * s, big * 0.6, pick(HATS));
        head(x, y - 27 * s, big * 0.7);
        body(x, y, big, pick(COATS));
      }
    }
  }
  return { day, lit };
}
