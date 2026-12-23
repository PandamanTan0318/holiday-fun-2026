import { ellipse, shape, speck, trace, type Pen, type Point } from './draw';
import { ROWS, SHUT } from './song';

/** Sizes in windows, so that everything scales together. */
export const SHOP = 2.3;
export const EAVES = 0.35;
export const WALL = ROWS + SHOP + EAVES;
export const ROOF = 3.4;

type Roof = 'gable' | 'steps' | 'bell' | 'mansard' | 'dome' | 'barn' | 'battlements' | 'twin';
type Texture = 'brick' | 'boards' | 'timber' | 'plaster';

interface Style {
  readonly wall: string;
  readonly mark: string;
  readonly trim: string;
  readonly tiles: string;
  readonly roof: Roof;
  readonly texture: Texture;
  readonly arch: boolean;
}

const STYLES: readonly Style[] = [
  { wall: '#8b3430', mark: '#74292a', trim: '#f0dfc0', tiles: '#4a2430', roof: 'steps', texture: 'brick', arch: false },
  { wall: '#2f6159', mark: '#28544d', trim: '#e6e2cc', tiles: '#22383c', roof: 'gable', texture: 'boards', arch: false },
  { wall: '#c48a45', mark: '#a8713a', trim: '#fbeccb', tiles: '#5c3527', roof: 'bell', texture: 'plaster', arch: true },
  { wall: '#3f5878', mark: '#364c69', trim: '#e9ddc8', tiles: '#28324a', roof: 'mansard', texture: 'brick', arch: true },
  { wall: '#ddcfb2', mark: '#6a4632', trim: '#6a4632', tiles: '#7c3b2b', roof: 'gable', texture: 'timber', arch: false },
  { wall: '#b45f45', mark: '#9b4f3b', trim: '#f6e2c4', tiles: '#3c3f52', roof: 'battlements', texture: 'brick', arch: true },
  { wall: '#5c3f63', mark: '#4f3656', trim: '#f0d9c0', tiles: '#2f5a5a', roof: 'dome', texture: 'plaster', arch: true },
  { wall: '#a33a36', mark: '#8c302e', trim: '#f4ede0', tiles: '#39404a', roof: 'barn', texture: 'boards', arch: false },
  { wall: '#5e7a55', mark: '#526c4a', trim: '#f1e7cb', tiles: '#5a2f33', roof: 'twin', texture: 'plaster', arch: false },
];

/** Neighbours always differ, including the last house and the first. */
export function styleOf(house: number, houses: number): number {
  if (house === houses - 1 && house % STYLES.length === 0 && house > 0) return 4;
  return house % STYLES.length;
}

/** The roof line from left to right, with y going up from the eaves. */
function roofLine(roof: Roof, w: number): Point[] {
  const m = w / 2;
  const mirror = (half: Point[]): Point[] => [...half, ...half.map(([x, y]): Point => [w - x, y]).reverse()];
  switch (roof) {
    case 'gable':
      return [[-0.25, -0.15], [m, 3], [w + 0.25, -0.15]];
    case 'steps':
      return mirror([[0, 0], [0, 0.7], [m * 0.27, 0.7], [m * 0.27, 1.4], [m * 0.52, 1.4], [m * 0.52, 2.1], [m * 0.76, 2.1], [m * 0.76, 2.8]]);
    case 'bell': {
      const curve: Point[] = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        curve.push([m * (0.02 + 0.7 * t ** 1.5), 0.5 + 1.9 * Math.sin((t * Math.PI) / 2) ** 2.2]);
      }
      return mirror([[0, 0], ...curve, [m * 0.74, 2.75], [m * 0.88, 3.05]]);
    }
    case 'mansard':
      return mirror([[-0.15, 0], [m * 0.18, 1.9]]);
    case 'barn':
      return mirror([[-0.25, -0.1], [m * 0.32, 1.6], [m, 2.7]]);
    case 'battlements':
      return mirror([[0, 0], [0, 1.05], [0.7, 1.05], [0.7, 0.6], [1.5, 0.6], [1.5, 1.05], [2.3, 1.05], [2.3, 0.6]]);
    case 'dome':
      return mirror([[0, 0], [0, 0.45]]);
    case 'twin':
      return [[-0.15, -0.1], [w * 0.25, 2.1], [m, 0.1], [w * 0.75, 2.1], [w + 0.15, -0.1]];
  }
}

function snowOn(pen: Pen, line: readonly Point[], snow: string, thick: number): void {
  pen.strokeStyle = snow;
  pen.lineWidth = thick;
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  trace(pen, line);
  pen.stroke();
}

function chimney(pen: Pen, x: number, foot: number, top: number, style: Style, snow: string): void {
  pen.fillStyle = style.mark;
  pen.fillRect(x - 0.3, top, 0.6, foot - top);
  pen.fillStyle = style.trim;
  pen.fillRect(x - 0.38, top, 0.76, 0.16);
  pen.fillStyle = snow;
  ellipse(pen, x, top, 0.4, 0.14);
}

export const chimneyX = (width: number): number => width * 0.8;

/**
 * One house with everyone's lights out. The pen is scaled so that a window is
 * one unit, with the origin at the left end of the eaves and y going down.
 */
export function drawFacade(pen: Pen, index: number, width: number, snow: string, shade: string): void {
  const style = STYLES[index % STYLES.length] as Style;
  const line = roofLine(style.roof, width).map(([x, y]): Point => [x, -y]);

  chimney(pen, chimneyX(width), 0, style.roof === 'battlements' || style.roof === 'dome' ? -1.7 : -2.5, style, snow);

  const sameAsWall = style.roof === 'steps' || style.roof === 'bell' || style.roof === 'battlements' || style.roof === 'dome';
  shape(pen, sameAsWall ? style.wall : style.tiles, [...line, [width, 0.3], [0, 0.3]]);
  if (!sameAsWall) {
    // Rows of tiles, kept inside the roof.
    pen.save();
    pen.clip();
    pen.strokeStyle = 'rgba(255,255,255,.09)';
    pen.lineWidth = 0.05;
    for (let y = 0; y > -3; y -= 0.32) {
      trace(pen, [[-1, y], [width + 1, y]]);
      pen.stroke();
    }
    pen.restore();
  }

  const m = width / 2;
  if (style.roof === 'dome') {
    pen.fillStyle = style.wall;
    pen.fillRect(m - 1, -1.15, 2, 1.2);
    pen.fillStyle = style.tiles;
    pen.beginPath();
    pen.moveTo(m - 0.95, -1.1);
    pen.bezierCurveTo(m - 1.7, -2, m - 0.5, -2.4, m, -3.2);
    pen.bezierCurveTo(m + 0.5, -2.4, m + 1.7, -2, m + 0.95, -1.1);
    pen.fill();
    pen.strokeStyle = snow;
    pen.lineWidth = 0.2;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(m - 0.95, -2.1);
    pen.quadraticCurveTo(m - 0.35, -2.5, m, -3.12);
    pen.quadraticCurveTo(m + 0.35, -2.5, m + 0.95, -2.1);
    pen.stroke();
    pen.fillStyle = '#e8b647';
    ellipse(pen, m, -3.28, 0.13);
  }

  // The gable ends have a round window or a dormer that nobody can light.
  pen.fillStyle = style.trim;
  if (style.roof === 'mansard') {
    for (const x of [width * 0.3, width * 0.7]) {
      pen.fillStyle = style.trim;
      pen.fillRect(x - 0.5, -1.3, 1, 1.05);
      shape(pen, style.trim, [[x - 0.65, -1.28], [x, -1.8], [x + 0.65, -1.28]]);
      pen.fillStyle = '#1b2430';
      pen.fillRect(x - 0.33, -1.12, 0.66, 0.8);
      snowOn(pen, [[x - 0.6, -1.36], [x, -1.84], [x + 0.6, -1.36]], snow, 0.16);
    }
  } else if (style.roof === 'steps' || style.roof === 'bell' || style.roof === 'gable' || style.roof === 'barn') {
    ellipse(pen, m, -1.15, 0.52);
    pen.fillStyle = '#1b2430';
    ellipse(pen, m, -1.15, 0.38);
    pen.fillStyle = style.trim;
    pen.fillRect(m - 0.035, -1.53, 0.07, 0.76);
    pen.fillRect(m - 0.38, -1.185, 0.76, 0.07);
  }

  pen.fillStyle = style.wall;
  pen.fillRect(0, 0, width, WALL);
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, width, WALL);
  pen.clip();
  drawTexture(pen, style, width);
  // A little shadow where one house meets the next.
  const edge = pen.createLinearGradient(0, 0, width, 0);
  edge.addColorStop(0, 'rgba(0,0,0,.28)');
  edge.addColorStop(0.05, 'rgba(0,0,0,0)');
  edge.addColorStop(0.96, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,.2)');
  pen.fillStyle = edge;
  pen.fillRect(0, 0, width, WALL);
  pen.restore();

  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < width; column++) {
      drawFrame(pen, style, column, EAVES + row, snow, speck(index, column, row));
    }
  }

  pen.fillStyle = shade;
  pen.fillRect(0, 0, width, WALL);
  shape(pen, shade, [...line, [width, 0], [0, 0]]);

  // Eaves with icicles, then the snow on top of everything.
  pen.fillStyle = snow;
  for (let x = 0.15; x < width - 0.1; x += 0.27) {
    const drop = 0.08 + speck(index, Math.round(x * 100)) * 0.24;
    shape(pen, snow, [[x - 0.06, 0.08], [x + 0.06, 0.08], [x, 0.1 + drop]]);
  }
  pen.strokeStyle = snow;
  pen.lineWidth = 0.17;
  trace(pen, [[0.05, 0.03], [width - 0.05, 0.03]]);
  pen.stroke();
  snowOn(pen, line, snow, style.roof === 'gable' || style.roof === 'barn' || style.roof === 'twin' ? 0.36 : 0.24);
}

function drawTexture(pen: Pen, style: Style, width: number): void {
  pen.strokeStyle = style.mark;
  pen.fillStyle = style.mark;
  if (style.texture === 'boards') {
    pen.lineWidth = 0.035;
    for (let y = 0.2; y < WALL; y += 0.2) {
      trace(pen, [[0, y], [width, y]]);
      pen.stroke();
    }
  } else if (style.texture === 'brick') {
    for (let y = 0; y < WALL * 5; y++) {
      for (let x = 0; x < width * 2.5; x++) {
        if (speck(x, y, 1) < 0.4) pen.fillRect(x * 0.4 + (y % 2) * 0.2, y * 0.2, 0.34, 0.15);
      }
    }
  } else if (style.texture === 'timber') {
    pen.lineWidth = 0.13;
    for (let y = 0; y <= ROWS; y += 2) {
      trace(pen, [[0, y + EAVES], [width, y + EAVES]]);
      pen.stroke();
    }
    for (let x = 0; x <= width; x += 2) {
      trace(pen, [[x, 0], [x, ROWS + EAVES]]);
      pen.stroke();
    }
  } else {
    // Stone corners.
    for (let y = 0; y < WALL; y += 0.7) {
      pen.fillRect(0, y, 0.3, 0.32);
      pen.fillRect(width - 0.3, y, 0.3, 0.32);
      pen.fillRect(0, y + 0.35, 0.18, 0.32);
      pen.fillRect(width - 0.18, y + 0.35, 0.18, 0.32);
    }
  }
}

/** The opening of a window, inside its cell. */
export const PANE = { x: 0.15, y: 0.1, w: 0.7, h: 0.74 } as const;

export function panePath(pen: Pen, x: number, y: number, arch: boolean): void {
  pen.beginPath();
  if (arch) pen.roundRect(x + PANE.x, y + PANE.y, PANE.w, PANE.h, [0.35, 0.35, 0.02, 0.02]);
  else pen.rect(x + PANE.x, y + PANE.y, PANE.w, PANE.h);
}

export const isArched = (index: number): boolean => STYLES[index % STYLES.length]?.arch ?? false;
export const trimOf = (index: number): string => STYLES[index % STYLES.length]?.trim ?? '#fff';

function drawFrame(pen: Pen, style: Style, x: number, y: number, snow: string, roll: number): void {
  // Dim, so that the lit windows are what you see first.
  pen.strokeStyle = style.trim;
  pen.lineWidth = 0.1;
  pen.lineJoin = 'miter';
  pen.globalAlpha = 0.5;
  panePath(pen, x, y, style.arch);
  pen.stroke();
  pen.globalAlpha = 1;
  pen.fillStyle = '#17202c';
  pen.fill();
  // Drawn curtains, or a glint of moonlight.
  if (roll < 0.35) {
    pen.fillStyle = 'rgba(190,180,170,.16)';
    pen.fillRect(x + PANE.x, y + PANE.y + 0.12, 0.17, PANE.h - 0.12);
    pen.fillRect(x + PANE.x + PANE.w - 0.17, y + PANE.y + 0.12, 0.17, PANE.h - 0.12);
  } else if (roll < 0.7) {
    shape(pen, 'rgba(190,215,230,.12)', [[x + 0.3, y + 0.8], [x + 0.55, y + 0.25], [x + 0.68, y + 0.25], [x + 0.43, y + 0.8]]);
  }
  drawBars(pen, style.trim, x, y);
  pen.globalAlpha = 0.7;
  pen.fillStyle = snow;
  pen.beginPath();
  pen.roundRect(x + 0.1, y + 0.85, 0.8, 0.07 + roll * 0.05, 0.05);
  pen.fill();
  pen.globalAlpha = 1;
}

function drawBars(pen: Pen, trim: string, x: number, y: number): void {
  pen.fillStyle = trim;
  pen.globalAlpha = 0.4;
  pen.fillRect(x + 0.48, y + PANE.y, 0.04, PANE.h);
  pen.fillRect(x + PANE.x, y + 0.42, PANE.w, 0.04);
  pen.globalAlpha = 1;
}

interface Trade {
  readonly name: string;
  readonly awning: string;
  readonly draw: (pen: Pen) => void;
}

/** What each shop sells. The trade is the chord, so the awning is too. */
export const TRADES: readonly Trade[] = [
  { name: 'Bakery', awning: '#c23b2f', draw: drawLoaves },
  { name: 'Bookshop', awning: '#2f6f63', draw: drawBooks },
  { name: 'Clockmaker', awning: '#6c5a8f', draw: drawClocks },
  { name: 'Toy shop', awning: '#d99a2b', draw: drawToys },
  { name: 'Candlemaker', awning: '#2e6da0', draw: drawCandles },
  { name: 'Tea room', awning: '#b0567a', draw: drawTeapot },
  { name: 'Fishmonger', awning: '#4d8a9c', draw: drawFish },
  { name: 'Lantern shop', awning: '#d8652f', draw: drawLanterns },
];

const NUMERALS = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii\u00b0', 'V'],
  minor: ['i', 'ii\u00b0', 'III', 'iv', 'v', 'VI', 'VII', 'V'],
} as const;

export function chordLabel(chord: number, mode: 'major' | 'minor'): string {
  return chord >= SHUT ? '' : (NUMERALS[mode][chord] ?? '');
}

export const tradeName = (chord: number): string => TRADES[chord]?.name ?? 'Closed shop';

/** A shop, with the origin at its top left. `glow` is 1 as its chord sounds. */
export function drawShop(pen: Pen, chord: number, label: string, width: number, house: number, glow: number): void {
  const trim = trimOf(house);
  const trade = TRADES[chord];
  const doorWide = 0.95;
  const windowWide = width - doorWide - 0.75;

  pen.fillStyle = 'rgba(0,0,0,.28)';
  pen.fillRect(0.12, 0.1, width - 0.24, SHOP - 0.1);
  pen.fillStyle = trim;
  pen.fillRect(0.22, 0.72, windowWide + 0.12, 1.3);
  pen.fillStyle = trade ? '#f8d27c' : '#1a222d';
  pen.fillRect(0.28, 0.78, windowWide, 1.12);
  if (trade) {
    pen.save();
    pen.beginPath();
    pen.rect(0.28, 0.78, windowWide, 1.12);
    pen.clip();
    pen.translate(0.28 + windowWide / 2, 1.9);
    trade.draw(pen);
    pen.restore();
    pen.fillStyle = `rgba(255,248,214,${(glow * 0.45).toFixed(3)})`;
    pen.fillRect(0.28, 0.78, windowWide, 1.12);
  } else {
    pen.strokeStyle = 'rgba(200,205,210,.22)';
    pen.lineWidth = 0.05;
    for (let y = 0.9; y < 1.9; y += 0.16) {
      trace(pen, [[0.28, y], [0.28 + windowWide, y]]);
      pen.stroke();
    }
  }

  // The door, with a wreath on it.
  const door = width - doorWide - 0.25;
  pen.fillStyle = trim;
  pen.fillRect(door - 0.08, 0.72, doorWide + 0.16, SHOP - 0.72);
  pen.fillStyle = trade ? trade.awning : '#3a4048';
  pen.fillRect(door, 0.8, doorWide, SHOP - 0.8);
  pen.fillStyle = 'rgba(0,0,0,.2)';
  pen.fillRect(door + 0.12, 1.65, doorWide - 0.24, 0.5);
  pen.strokeStyle = '#2f6b43';
  pen.lineWidth = 0.14;
  pen.beginPath();
  pen.arc(door + doorWide / 2, 1.24, 0.2, 0, Math.PI * 2);
  pen.stroke();
  pen.fillStyle = '#e4483a';
  ellipse(pen, door + doorWide / 2, 1.45, 0.075);

  // A striped awning, or a bare board when shut.
  const stripes = Math.round((width - 0.2) / 0.36);
  const stripe = (width - 0.2) / stripes;
  for (let i = 0; i < stripes; i++) {
    pen.fillStyle = trade ? (i % 2 ? '#f7efdc' : trade.awning) : i % 2 ? '#59616b' : '#4b525c';
    pen.beginPath();
    pen.roundRect(0.1 + i * stripe, 0.12, stripe + 0.01, 0.62, [0, 0, stripe / 2, stripe / 2]);
    pen.fill();
  }
  if (label) {
    pen.fillStyle = '#fff6df';
    pen.beginPath();
    pen.roundRect(width / 2 - 0.5, 0.08, 1, 0.52, 0.12);
    pen.fill();
    pen.fillStyle = '#3a2024';
    pen.font = '700 0.46px Grenze, serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(label, width / 2, 0.35);
  }
}

function drawLoaves(pen: Pen): void {
  for (const [x, y] of [[-0.75, -0.2], [0, -0.2], [0.75, -0.2], [-0.38, -0.5], [0.38, -0.5]] as const) {
    pen.fillStyle = '#a4602c';
    ellipse(pen, x, y, 0.38, 0.2);
    pen.strokeStyle = '#f1cd93';
    pen.lineWidth = 0.05;
    for (const cut of [-0.14, 0, 0.14]) {
      trace(pen, [[x + cut - 0.04, y + 0.08], [x + cut + 0.05, y - 0.1]]);
      pen.stroke();
    }
  }
}

function drawBooks(pen: Pen): void {
  const colours = ['#a5372f', '#2f5f74', '#5b4a86', '#3e7050', '#7c4a24'];
  for (let i = 0; i < 9; i++) {
    const tall = 0.55 + speck(i, 4) * 0.35;
    pen.fillStyle = colours[i % colours.length] ?? '#a5372f';
    pen.fillRect(-1.05 + i * 0.235, -tall, 0.2, tall);
    pen.fillStyle = '#f4dfae';
    pen.fillRect(-1.05 + i * 0.235, -tall + 0.12, 0.2, 0.05);
  }
}

function drawClocks(pen: Pen): void {
  for (const [x, r, turn] of [[-0.7, 0.28, 0.4], [0.05, 0.38, 2.1], [0.8, 0.28, 4]] as const) {
    pen.fillStyle = '#6b3f22';
    ellipse(pen, x, -0.55, r);
    pen.fillStyle = '#fffaf0';
    ellipse(pen, x, -0.55, r * 0.76);
    pen.strokeStyle = '#231a1a';
    pen.lineWidth = 0.05;
    trace(pen, [[x, -0.55 - r * 0.55], [x, -0.55], [x + Math.cos(turn) * r * 0.4, -0.55 + Math.sin(turn) * r * 0.4]]);
    pen.stroke();
  }
}

function drawToys(pen: Pen): void {
  // A drum, a rocking horse's worth of blocks, and a spinning top.
  pen.fillStyle = '#b23c33';
  pen.fillRect(-1.05, -0.5, 0.65, 0.5);
  pen.fillStyle = '#fff3d6';
  ellipse(pen, -0.725, -0.5, 0.33, 0.1);
  for (const [x, y, colour] of [[-0.25, -0.3, '#2f6b9a'], [0.07, -0.3, '#3e7050'], [-0.09, -0.6, '#8c3a5a']] as const) {
    pen.fillStyle = colour;
    pen.fillRect(x, y, 0.3, 0.3);
  }
  shape(pen, '#5b4a86', [[0.5, -0.45], [1.05, -0.45], [0.78, 0]]);
  pen.fillStyle = '#c23b2f';
  ellipse(pen, 0.78, -0.46, 0.28, 0.12);
  pen.fillRect(0.75, -0.75, 0.06, 0.3);
}

function drawCandles(pen: Pen): void {
  [0.45, 0.7, 0.35, 0.6, 0.5].forEach((tall, i) => {
    const x = -0.9 + i * 0.45;
    pen.fillStyle = i % 2 ? '#fff9ec' : '#a5372f';
    pen.fillRect(x - 0.08, -tall, 0.16, tall);
    pen.fillStyle = '#e8792b';
    ellipse(pen, x, -tall - 0.12, 0.06, 0.12);
  });
}

function drawTeapot(pen: Pen): void {
  pen.strokeStyle = '#2f5f74';
  pen.lineWidth = 0.09;
  pen.beginPath();
  pen.arc(0.45, -0.38, 0.2, -1.4, 1.4);
  pen.stroke();
  shape(pen, '#2f5f74', [[-0.35, -0.2], [-0.35, -0.45], [-0.8, -0.72], [-0.72, -0.5]]);
  pen.fillStyle = '#2f5f74';
  ellipse(pen, 0, -0.36, 0.48, 0.34);
  ellipse(pen, 0, -0.74, 0.08);
  pen.fillStyle = '#fffaf0';
  ellipse(pen, 0, -0.34, 0.12);
  pen.fillStyle = '#b0567a';
  pen.beginPath();
  pen.arc(0.95, -0.28, 0.2, 0, Math.PI);
  pen.fill();
}

function drawFish(pen: Pen): void {
  for (const [x, y] of [[-0.5, -0.25], [0.45, -0.25], [0, -0.65]] as const) {
    pen.fillStyle = '#4d7f95';
    ellipse(pen, x, y, 0.35, 0.15);
    shape(pen, '#4d7f95', [[x + 0.28, y], [x + 0.5, y - 0.16], [x + 0.5, y + 0.16]]);
    pen.fillStyle = '#fffaf0';
    ellipse(pen, x - 0.2, y - 0.03, 0.035);
  }
}

function drawLanterns(pen: Pen): void {
  for (const [x, colour] of [[-0.7, '#c23b2f'], [0, '#e8792b'], [0.7, '#8c3a5a']] as const) {
    pen.strokeStyle = '#3a2024';
    pen.lineWidth = 0.04;
    trace(pen, [[x, -1.2], [x, -0.75]]);
    pen.stroke();
    pen.fillStyle = colour;
    ellipse(pen, x, -0.5, 0.26, 0.28);
    pen.fillStyle = '#ffe9a8';
    ellipse(pen, x, -0.48, 0.12, 0.17);
  }
}
