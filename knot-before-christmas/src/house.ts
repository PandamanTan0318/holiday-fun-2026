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
}

export function paintHouse(pen: CanvasRenderingContext2D, { hung, shed, time }: Night): void {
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

  // Chimney, roof, walls and porch.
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
  STRINGS.slice(0, hung).forEach((paths) => {
    for (const path of paths) {
      pen.strokeStyle = '#1d2b22';
      pen.lineWidth = 3;
      pen.beginPath();
      path.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
      pen.stroke();
      for (const [x, y] of along(path, 24)) {
        const colour = COLOURS[bulb++ % COLOURS.length]!;
        const size = 34 + 9 * Math.sin(time * 3 + bulb);
        pen.drawImage(halo(colour), x - size / 2, y - size / 2, size, size);
        pen.fillStyle = colour;
        pen.beginPath();
        pen.arc(x, y, 6, 0, Math.PI * 2);
        pen.fill();
      }
    }
  });
}

function fill(pen: CanvasRenderingContext2D, colour: string, path: Path): void {
  pen.fillStyle = colour;
  pen.beginPath();
  path.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.fill();
}
