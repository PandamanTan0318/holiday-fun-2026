import { COLOURS, halo } from './glow';

export const HOUSE = { wide: 1000, high: 700 } as const;

type Path = readonly (readonly [number, number])[];

const box = (x: number, y: number, w: number, h: number): Path => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const ring = (x: number, y: number, r: number): Path =>
  Array.from({ length: 17 }, (_, i) => [x + Math.cos((i / 16) * Math.PI * 2) * r, y + Math.sin((i / 16) * Math.PI * 2) * r] as const);

/** Where each box's string hangs, in the order of `BOXES`. */
export const STRINGS: readonly (readonly Path[])[] = [
  [[[230, 560], [300, 570], [370, 560]], [[490, 560], [560, 570], [630, 560]]],
  [ring(430, 500, 34)],
  [box(250, 430, 90, 90)],
  [box(520, 430, 90, 90)],
  [[[20, 615], [55, 600], [90, 615], [125, 600], [160, 615], [195, 600]]],
  [[[655, 610], [665, 575], [700, 555], [735, 575], [745, 610]], [[668, 598], [700, 585], [732, 598]]],
  [[[215, 415], [430, 385], [645, 415]]],
  [box(300, 270, 72, 76), box(488, 270, 72, 76)],
  [box(560, 110, 56, 90)],
  [[[190, 372], [670, 372]]],
  [[[190, 362], [430, 130], [670, 362]]],
  [[[850, 180], [800, 300], [850, 290], [775, 430], [835, 415], [745, 560], [955, 560], [865, 415], [925, 430], [850, 290], [900, 300], [850, 180]], ring(850, 165, 16)],
];

/** Points every `gap` along a path. */
export function along(path: Path, gap: number): [number, number][] {
  const found: [number, number][] = [];
  let carry = gap / 2;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1]!;
    const [bx, by] = path[i]!;
    const length = Math.hypot(bx - ax, by - ay);
    for (; carry < length; carry += gap) found.push([ax + ((bx - ax) * carry) / length, ay + ((by - ay) * carry) / length]);
    carry -= length;
  }
  return found;
}

export interface Night {
  /** Strings up, from 0 to 12. */
  readonly hung: number;
  /** Boxes from the shed, each another star. */
  readonly shed: number;
  readonly time: number;
  /** Which strings are gold, by box. */
  readonly gold?: readonly boolean[];
  /** A string being switched on: its box, and for how many seconds it has been. */
  readonly fresh?: { readonly box: number; readonly since: number } | null;
}

/** Bulbs that come on in a second when a string is switched on. */
const SWITCHING = 26;

export function paintHouse(pen: CanvasRenderingContext2D, { hung, shed, time, gold = [], fresh = null }: Night): void {
  const { wide, high } = HOUSE;
  const sky = pen.createLinearGradient(0, 0, 0, high);
  sky.addColorStop(0, '#0d1033');
  sky.addColorStop(1, '#34306b');
  pen.fillStyle = sky;
  pen.fillRect(0, 0, wide, high);
  pen.fillStyle = '#fff4cf';
  for (let i = 0; i < 24 + Math.min(80, shed); i++) {
    const [x, y] = [(i * 397 + 61) % 987, (i * 151 + 23) % 241];
    pen.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(time + i));
    pen.beginPath();
    pen.arc(x, y, i < 24 ? 2 : 4, 0, Math.PI * 2);
    pen.fill();
  }
  pen.globalAlpha = 1;
  fill(pen, '#f1e9c8', ring(90, 95, 42));
  fill(pen, '#14183f', ring(108, 82, 36));

  const whole = hung === STRINGS.length;
  if (whole) fireworks(pen, time);
  street(pen, whole);

  // Chimney, roof, walls and porch.
  if (hung > 0) smoke(pen, time);
  fill(pen, '#7a3b41', box(560, 110, 56, 170));
  fill(pen, '#e8eefc', box(552, 100, 72, 18));
  fill(pen, '#b0525a', box(210, 362, 440, 250));
  fill(pen, '#b0525a', [[210, 362], [430, 160], [650, 362]]);
  fill(pen, '#dfe7fb', [[175, 372], [430, 122], [685, 372], [650, 372], [430, 166], [210, 372]]);
  // The windows warm up as the house does.
  const warm = hung > 0 ? '#ffd57a' : '#4a4a73';
  for (const [x, y, w, h] of [[250, 430, 90, 90], [520, 430, 90, 90], [300, 270, 72, 76], [488, 270, 72, 76]] as const) {
    fill(pen, '#f4efe4', box(x - 6, y - 6, w + 12, h + 12));
    fill(pen, warm, box(x, y, w, h));
    const home = HOMES.find((one) => one.x === x && one.y === y)!;
    if (hung >= home.from) home.paint(pen, time);
    fill(pen, '#f4efe4', box(x + w / 2 - 3, y, 6, h));
    fill(pen, '#f4efe4', box(x, y + h / 2 - 3, w, 6));
  }
  fill(pen, '#2f5d50', box(394, 462, 72, 150));
  fill(pen, '#e2b45c', ring(452, 545, 6));
  fill(pen, '#8d3f48', [[215, 415], [430, 385], [645, 415], [645, 432], [430, 402], [215, 432]]);
  for (const x of [222, 374, 480, 632]) fill(pen, '#f4efe4', box(x, 420, 10, 192));
  fill(pen, '#f4efe4', box(228, 556, 148, 8));
  fill(pen, '#f4efe4', box(486, 556, 148, 8));
  for (let x = 250; x < 370; x += 30) fill(pen, '#f4efe4', box(x, 560, 6, 52));
  for (let x = 508; x < 628; x += 30) fill(pen, '#f4efe4', box(x, 560, 6, 52));
  for (let x = 20; x <= 190; x += 34) fill(pen, '#c9b49a', [[x - 9, 650], [x - 9, 605], [x, 592], [x + 9, 605], [x + 9, 650]]);
  fill(pen, '#1f5b45', ring(700, 600, 52));
  // The fir.
  fill(pen, '#5b3a28', box(836, 560, 28, 60));
  fill(pen, '#1f5b45', [[850, 175], [795, 302], [848, 290], [768, 432], [832, 416], [736, 564], [964, 564], [868, 416], [932, 432], [852, 290], [905, 302]]);
  // Snow on the ground.
  pen.fillStyle = '#dfe7fb';
  pen.beginPath();
  pen.moveTo(0, 640);
  pen.quadraticCurveTo(250, 590, 520, 620);
  pen.quadraticCurveTo(800, 650, 1000, 600);
  pen.lineTo(1000, 700);
  pen.lineTo(0, 700);
  pen.fill();

  let bulb = 0;
  STRINGS.slice(0, hung).forEach((paths, string) => {
    let left = fresh?.box === string ? Math.floor(fresh.since * SWITCHING) : Infinity;
    for (const path of paths) {
      pen.strokeStyle = gold[string] ? '#e2ad35' : '#1d2b22';
      pen.lineWidth = gold[string] ? 5 : 3;
      pen.beginPath();
      path.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
      pen.stroke();
      for (const [x, y] of along(path, 24)) {
        const colour = COLOURS[bulb++ % COLOURS.length]!;
        if (left-- <= 0) {
          fill(pen, '#55505f', ring(x, y, 6));
          continue;
        }
        // The newest bulb flares as it comes on.
        const size = 34 + 9 * Math.sin(time * 3 + bulb) + (left === 0 ? 40 : 0) + (gold[string] ? 10 : 0);
        pen.drawImage(halo(colour), x - size / 2, y - size / 2, size, size);
        pen.fillStyle = colour;
        pen.beginPath();
        pen.arc(x, y, 6, 0, Math.PI * 2);
        pen.fill();
      }
    }
  });

  pen.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i++) {
    const fall = 34 + (i % 5) * 13;
    pen.globalAlpha = 0.45 + (i % 4) * 0.13;
    pen.beginPath();
    pen.arc((i * 173 + Math.sin(time * 0.7 + i) * 22 + time * 9) % (wide + 20) - 10, (i * 97 + time * fall) % (high + 20) - 10, 1.8 + (i % 4) * 0.8, 0, Math.PI * 2);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

type Pen = CanvasRenderingContext2D;

/** The neighbours, along the back. Their lights come on when they see all of yours. */
function street(pen: Pen, up: boolean): void {
  pen.fillStyle = '#4b4a86';
  pen.beginPath();
  pen.moveTo(0, 560);
  pen.quadraticCurveTo(140, 500, 330, 560);
  pen.quadraticCurveTo(640, 610, 1000, 520);
  pen.lineTo(1000, 700);
  pen.lineTo(0, 700);
  pen.fill();
  [[28, 500, 78, 0], [122, 512, 62, 3], [688, 520, 70, 1], [930, 500, 66, 2]].forEach(([x, y, w, which]) => {
    const h = w! * 0.72;
    fill(pen, '#2a2a5a', box(x!, y!, w!, h));
    fill(pen, '#8f95c4', [[x! - 8, y!], [x! + w! / 2, y! - w! * 0.55], [x! + w! + 8, y!]]);
    for (const part of [0.2, 0.6]) fill(pen, up ? '#ffd57a' : '#3d3d70', box(x! + w! * part, y! + h * 0.28, w! * 0.2, h * 0.34));
    if (!up) return;
    for (let i = 0; i <= 6; i++) {
      const colour = COLOURS[(i + which!) % COLOURS.length]!;
      const [bx, by] = [x! - 8 + ((w! + 16) * i) / 6, y! - (1 - Math.abs(i - 3) / 3) * w! * 0.55];
      pen.drawImage(halo(colour), bx - 13, by - 13, 26, 26);
      fill(pen, colour, ring(bx, by, 3.5));
    }
  });
}

function smoke(pen: Pen, time: number): void {
  pen.fillStyle = '#c9cdea';
  for (let i = 0; i < 6; i++) {
    const age = (time * 0.22 + i / 6) % 1;
    pen.globalAlpha = 0.42 * (1 - age) * Math.min(1, age * 8);
    pen.beginPath();
    pen.arc(588 + Math.sin(age * 5 + i) * 13 + age * 46, 96 - age * 92, 10 + age * 24, 0, Math.PI * 2);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

function fireworks(pen: Pen, time: number): void {
  for (let i = 0; i < 4; i++) {
    const clock = time / 2.6 + i / 4;
    const age = clock % 1;
    const turn = Math.floor(clock) * 4 + i;
    const [x, y] = [170 + ((turn * 271) % 640), 70 + ((turn * 83) % 110)];
    const colour = COLOURS[turn % COLOURS.length]!;
    if (age < 0.25) {
      pen.globalAlpha = 0.8;
      fill(pen, '#fff4cf', ring(x, y + (0.25 - age) * 1500, 3));
      continue;
    }
    const open = (age - 0.25) / 0.75;
    const reach = 92 * (1 - (1 - open) ** 3);
    pen.globalAlpha = (1 - open) ** 1.4;
    for (let spark = 0; spark < 18; spark++) {
      const angle = (spark / 18) * Math.PI * 2;
      const far = reach * (spark % 2 ? 1 : 0.62);
      const [sx, sy] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far + open * open * 30];
      pen.drawImage(halo(colour), sx - 13, sy - 13, 26, 26);
      fill(pen, spark % 2 ? colour : '#fff4cf', ring(sx, sy, 3.2));
    }
  }
  pen.globalAlpha = 1;
}

/** Who can be seen in each window, once their part of the house is lit. */
const HOMES: readonly { readonly x: number; readonly y: number; readonly from: number; readonly paint: (pen: Pen, time: number) => void }[] = [
  {
    // Somebody waving.
    x: 250, y: 430, from: 3,
    paint: (pen, time) => {
      const dark = '#8a4a2e';
      fill(pen, dark, ring(290, 474, 14));
      fill(pen, dark, [[266, 520], [272, 494], [290, 486], [308, 494], [314, 520]]);
      pen.strokeStyle = dark;
      pen.lineWidth = 9;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.moveTo(306, 500);
      pen.lineTo(322 + Math.sin(time * 4) * 6, 470);
      pen.stroke();
      pen.lineCap = 'butt';
    },
  },
  {
    // Their tree.
    x: 520, y: 430, from: 4,
    paint: (pen, time) => {
      fill(pen, '#2f6b4a', [[565, 440], [544, 474], [554, 474], [536, 512], [594, 512], [576, 474], [586, 474]]);
      fill(pen, '#7a4424', box(560, 512, 10, 8));
      [[556, 500], [574, 494], [562, 480], [570, 464]].forEach(([x, y], i) => fill(pen, Math.sin(time * 3 + i * 2) > 0 ? '#ff5148' : '#ffc232', ring(x!, y!, 3.4)));
    },
  },
  {
    // The cat's sister, on the sill.
    x: 300, y: 270, from: 8,
    paint: (pen, time) => {
      const dark = '#5c3524';
      fill(pen, dark, [[320, 346], [322, 322], [336, 312], [350, 322], [352, 346]]);
      fill(pen, dark, ring(336, 306, 11));
      fill(pen, dark, [[326, 302], [327, 288], [335, 297]]);
      fill(pen, dark, [[346, 302], [345, 288], [337, 297]]);
      pen.strokeStyle = dark;
      pen.lineWidth = 5;
      pen.beginPath();
      pen.moveTo(350, 342);
      pen.quadraticCurveTo(366, 340, 362 + Math.sin(time * 2) * 4, 322);
      pen.stroke();
    },
  },
  {
    // Somebody small, who should be asleep.
    x: 488, y: 270, from: 8,
    paint: (pen, time) => {
      const up = Math.max(0, Math.sin(time * 1.3)) * 9;
      fill(pen, '#8a4a2e', ring(524, 338 - up, 13));
      fill(pen, '#c3313c', [[509, 334 - up], [524, 308 - up], [540, 316 - up], [538, 334 - up]]);
      fill(pen, '#f4efe4', ring(541, 317 - up, 4));
    },
  },
];

function fill(pen: CanvasRenderingContext2D, colour: string, path: Path): void {
  pen.fillStyle = colour;
  pen.beginPath();
  path.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.fill();
}
