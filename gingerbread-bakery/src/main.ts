import { BOARD, SHAPE_NAMES, trace, type ShapeName } from './shapes';
import { ICINGS, ICING_COLORS, judge, makeOrder, type Cover, type Icing, type Order, type Piece, type Sprinkles } from './orders';

/** Customers in a shift. */
const SHIFT = 6;
/** Seconds a customer will wait for a cookie. */
const WAIT = 60;
/** How close the sample points for coverage are, in board units. */
const STEP = 4;
/** Width of the icing line, in board units. */
const TIP = 26;
/** How many sprinkles a shake of the jar scatters. */
const SHAKE = 5;
/** Most sprinkles a cookie can take. */
const MOST_SPRINKLES = 60;
const TAN = '#c98a4b';
const EDGE = '#8f5a2c';
const SPRINKLE_COLORS = ['#ff4d4d', '#ffd23f', '#4fc3f7', '#ffffff', '#7bdc6a'] as const;
const BEST_KEY = 'gingerbread-bakery:best';
const COVER_TEXT: Record<Cover, string> = { dabs: 'just a few dabs of icing', frosted: 'frosted all over' };
const SPRINKLE_TEXT: Record<Sprinkles, string> = { none: 'no sprinkles', few: 'a few sprinkles', loads: 'loads of sprinkles' };

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

const board = find<HTMLCanvasElement>('#board');
const pen = board.getContext('2d')!;
const notice = find<HTMLElement>('#notice');
const customer = find<HTMLElement>('#customer');
const wants = find<HTMLElement>('#wants');
const patienceBar = find<HTMLElement>('#patience i');
const shiftPanel = find<HTMLElement>('#shift');
const summary = find<HTMLElement>('#summary');
const sprinkleButton = find<HTMLButtonElement>('#sprinkle');

/** Each icing is painted on a layer of its own, so that its share can be counted. */
const layers = Object.fromEntries(
  ICINGS.map((icing) => {
    const layer = document.createElement('canvas');
    layer.width = layer.height = BOARD;
    return [icing, layer];
  }),
) as Record<Icing, HTMLCanvasElement>;

/** Where the cookie is, found by drawing its outline on a scratch canvas. */
const scratch = document.createElement('canvas');
scratch.width = scratch.height = BOARD;
const measuring = scratch.getContext('2d', { willReadFrequently: true })!;

let shape: ShapeName = 'star';
let icing: Icing = 'pink';
let sprinkling = false;
let sprinkles: { x: number; y: number; angle: number; color: string }[] = [];
/** Whether each board unit is inside the cookie, and the sample points inside it. */
let inside = new Uint8Array(BOARD * BOARD);
let samples: number[] = [];
/** The keyboard's cursor on the board. */
const cursor = { x: BOARD / 2, y: BOARD / 2 };
let drawing: { x: number; y: number } | null = null;
let pointer: number | null = null;

let orders: Order[] = [];
let index = 0;
let patience = 1;
let coins = 0;
let served = 0;
let shiftOver = false;
let busy = false;

function layerPen(layer: Icing): CanvasRenderingContext2D {
  return layers[layer].getContext('2d')!;
}

/** Work out where the cookie is, for the shape on the tray. */
function findCookie(): void {
  measuring.clearRect(0, 0, BOARD, BOARD);
  measuring.beginPath();
  trace(measuring, shape);
  measuring.fillStyle = '#000';
  measuring.fill();
  const data = measuring.getImageData(0, 0, BOARD, BOARD).data;
  inside = new Uint8Array(BOARD * BOARD);
  samples = [];
  for (let y = 0; y < BOARD; y++) {
    for (let x = 0; x < BOARD; x++) {
      const at = y * BOARD + x;
      if ((data[at * 4 + 3] ?? 0) > 127) inside[at] = 1;
    }
  }
  for (let y = STEP / 2; y < BOARD; y += STEP) {
    for (let x = STEP / 2; x < BOARD; x += STEP) {
      if (inside[Math.floor(y) * BOARD + Math.floor(x)]) samples.push(Math.floor(y) * BOARD + Math.floor(x));
    }
  }
}

function wipe(): void {
  for (const icingLayer of ICINGS) layerPen(icingLayer).clearRect(0, 0, BOARD, BOARD);
  sprinkles = [];
  render();
}

function insideCookie(x: number, y: number): boolean {
  const column = Math.floor(x);
  const row = Math.floor(y);
  if (column < 0 || row < 0 || column >= BOARD || row >= BOARD) return false;
  return inside[row * BOARD + column] === 1;
}

/** Pipe a line of icing from one point to the next. */
function ink(from: { x: number; y: number }, to: { x: number; y: number }): void {
  const brush = layerPen(icing);
  brush.fillStyle = ICING_COLORS[icing];
  brush.strokeStyle = ICING_COLORS[icing];
  brush.lineWidth = TIP;
  brush.lineCap = 'round';
  brush.beginPath();
  brush.arc(from.x, from.y, TIP / 2, 0, Math.PI * 2);
  brush.fill();
  brush.beginPath();
  brush.moveTo(from.x, from.y);
  brush.lineTo(to.x, to.y);
  brush.stroke();
  // Icing piped over another colour covers it, so only the top colour counts.
  for (const other of ICINGS) {
    if (other === icing) continue;
    const under = layerPen(other);
    under.save();
    under.globalCompositeOperation = 'destination-out';
    under.lineWidth = TIP;
    under.lineCap = 'round';
    under.beginPath();
    under.arc(from.x, from.y, TIP / 2, 0, Math.PI * 2);
    under.fill();
    under.beginPath();
    under.moveTo(from.x, from.y);
    under.lineTo(to.x, to.y);
    under.stroke();
    under.restore();
  }
}

/** Shake the sprinkle jar over a point. Only the ones that land on the cookie stay. */
function shake(x: number, y: number): void {
  for (let i = 0; i < SHAKE && sprinkles.length < MOST_SPRINKLES; i++) {
    const angle = Math.random() * Math.PI * 2;
    const reach = Math.sqrt(Math.random()) * 34;
    const at = { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach };
    if (!insideCookie(at.x, at.y)) continue;
    sprinkles.push({
      ...at,
      angle: Math.random() * Math.PI,
      color: SPRINKLE_COLORS[Math.floor(Math.random() * SPRINKLE_COLORS.length)]!,
    });
  }
}

function position(event: PointerEvent): { x: number; y: number } {
  const box = board.getBoundingClientRect();
  return { x: ((event.clientX - box.left) * BOARD) / box.width, y: ((event.clientY - box.top) * BOARD) / box.height };
}

/** What the cookie looks like now, as the customer would judge it. */
function measure(): Piece {
  const counts = { pink: 0, white: 0, green: 0, blue: 0 } satisfies Record<Icing, number>;
  const pixels = Object.fromEntries(ICINGS.map((layer) => [layer, layerPen(layer).getImageData(0, 0, BOARD, BOARD).data])) as Record<Icing, Uint8ClampedArray>;
  let iced = 0;
  for (const at of samples) {
    let painted = false;
    for (const layer of ICINGS) {
      if ((pixels[layer][at * 4 + 3] ?? 0) > 127) {
        counts[layer]++;
        painted = true;
      }
    }
    if (painted) iced++;
  }
  const top = ICINGS.reduce((best, layer) => (counts[layer] > counts[best] ? layer : best));
  return {
    shape,
    icing: counts[top] > 0 ? top : null,
    coverage: samples.length ? iced / samples.length : 0,
    sprinkles: sprinkles.length,
  };
}

function render(): void {
  pen.clearRect(0, 0, BOARD, BOARD);
  const outline = new Path2D();
  trace(outline, shape);
  pen.save();
  pen.fillStyle = TAN;
  pen.fill(outline);
  pen.lineWidth = 12;
  pen.strokeStyle = EDGE;
  pen.stroke(outline);
  pen.clip(outline);
  for (const layer of ICINGS) pen.drawImage(layers[layer], 0, 0);
  pen.lineWidth = 7;
  pen.lineCap = 'round';
  for (const sprinkle of sprinkles) {
    const dx = Math.cos(sprinkle.angle) * 6;
    const dy = Math.sin(sprinkle.angle) * 6;
    pen.strokeStyle = sprinkle.color;
    pen.beginPath();
    pen.moveTo(sprinkle.x - dx, sprinkle.y - dy);
    pen.lineTo(sprinkle.x + dx, sprinkle.y + dy);
    pen.stroke();
  }
  pen.restore();
  if (document.activeElement === board) {
    pen.beginPath();
    pen.arc(cursor.x, cursor.y, 14, 0, Math.PI * 2);
    pen.lineWidth = 4;
    pen.strokeStyle = 'rgb(31 122 214 / 85%)';
    pen.stroke();
  }
}

function setChecked(group: string, attribute: string, value: string): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>(`${group} button`)) {
    button.setAttribute('aria-checked', String(button.dataset[attribute] === value));
  }
}

function setSprinkling(on: boolean): void {
  sprinkling = on;
  sprinkleButton.setAttribute('aria-pressed', String(on));
}

function say(text: string): void {
  notice.textContent = text;
}

function showOrder(): void {
  const order = orders[index];
  if (!order) return;
  customer.textContent = `${order.customer}, ${index + 1} of ${SHIFT}`;
  wants.textContent = `Wants a ${SHAPE_NAMES[order.shape]} with ${order.icing} icing, ${COVER_TEXT[order.cover]}, and ${SPRINKLE_TEXT[order.sprinkles]}.`;
  patience = 1;
  patienceBar.style.transform = 'scaleX(1)';
  find('#patience').setAttribute('aria-valuenow', '100');
}

/** Move to the next customer, or close the shop once the shift is done. */
function next(): void {
  busy = false;
  drawing = null;
  pointer = null;
  wipe();
  index++;
  say('');
  if (index >= SHIFT) {
    endShift();
    return;
  }
  showOrder();
}

function endShift(): void {
  shiftOver = true;
  customer.textContent = 'The shop is shut.';
  wants.textContent = '';
  patienceBar.style.transform = 'scaleX(0)';
  find('#patience').setAttribute('aria-valuenow', '0');
  const best = bestCoins();
  if (coins > best) saveBest(coins);
  summary.textContent = `You served ${served} of ${SHIFT} customers and took ${coins} coins. Best shift: ${Math.max(coins, best)}.`;
  shiftPanel.hidden = false;
  find<HTMLButtonElement>('#again').focus();
}

function bestCoins(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0; // Storage can be blocked.
  }
}

function saveBest(value: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be blocked, and the shift still counts.
  }
}

function serve(): void {
  const order = orders[index];
  if (!order || busy || shiftOver) return;
  const piece = measure();
  const verdict = judge(order, piece, patience);
  coins += verdict.coins;
  served++;
  if (verdict.coins === 0) {
    say(piece.shape === order.shape ? `${order.customer} shakes their head. Not quite.` : `${order.customer} wanted a ${SHAPE_NAMES[order.shape]}, not a ${SHAPE_NAMES[piece.shape]}.`);
  } else {
    const missed = [
      verdict.icing ? '' : 'the icing',
      verdict.cover ? '' : 'the cover',
      verdict.sprinkles ? '' : 'the sprinkles',
    ].filter(Boolean);
    say(missed.length ? `+${verdict.coins} coins. Missed: ${missed.join(', ')}.` : `+${verdict.coins} coins. Lovely!`);
  }
  busy = true;
  setTimeout(next, 1800);
}

/** Customers wait while the shop has the shift going. */
function tick(): void {
  if (busy || shiftOver || document.hidden) return;
  patience = Math.max(0, patience - 0.1 / WAIT);
  patienceBar.style.transform = `scaleX(${patience})`;
  find('#patience').setAttribute('aria-valuenow', String(Math.round(patience * 100)));
  if (patience > 0) return;
  busy = true;
  say(`${orders[index]?.customer ?? 'The customer'} left without a cookie.`);
  setTimeout(next, 1800);
}

function startShift(): void {
  orders = Array.from({ length: SHIFT }, (_, n) => makeOrder(Math.random, n));
  index = 0;
  coins = 0;
  served = 0;
  shiftOver = false;
  busy = false;
  shiftPanel.hidden = true;
  wipe();
  say('');
  showOrder();
}

function chooseShape(name: ShapeName): void {
  if (name === shape) return;
  shape = name;
  setChecked('#cookies', 'shape', name);
  findCookie();
  wipe();
}

board.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || busy || shiftOver) return;
  if (pointer !== null) return; // A second finger waits for the first to lift.
  pointer = event.pointerId;
  board.setPointerCapture(event.pointerId);
  const at = position(event);
  Object.assign(cursor, at);
  if (sprinkling) shake(at.x, at.y);
  else {
    drawing = at;
    ink(at, at);
  }
  render();
});

board.addEventListener('pointermove', (event) => {
  if (event.pointerId !== pointer) return;
  const at = position(event);
  Object.assign(cursor, at);
  if (drawing && !sprinkling && !busy && !shiftOver) {
    ink(drawing, at);
    drawing = at;
    render();
  }
});

for (const type of ['pointerup', 'pointercancel'] as const) {
  board.addEventListener(type, (event) => {
    if (event.pointerId !== pointer) return;
    drawing = null;
    pointer = null;
  });
}

board.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const step = event.shiftKey ? 4 : 10;
  const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  const move = moves[event.key];
  if (move) {
    event.preventDefault();
    cursor.x = Math.min(BOARD, Math.max(0, cursor.x + move[0]));
    cursor.y = Math.min(BOARD, Math.max(0, cursor.y + move[1]));
  } else if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    if (busy || shiftOver) return;
    if (sprinkling) shake(cursor.x, cursor.y);
    else {
      ink({ ...cursor }, { ...cursor });
    }
  } else if (event.key === 's' || event.key === 'S') {
    setSprinkling(!sprinkling);
  } else return;
  render();
});
board.addEventListener('focus', render);
board.addEventListener('blur', render);

for (const button of document.querySelectorAll<HTMLButtonElement>('#cookies button')) {
  button.addEventListener('click', () => chooseShape(button.dataset['shape'] as ShapeName));
}
for (const button of document.querySelectorAll<HTMLButtonElement>('#icings button')) {
  button.addEventListener('click', () => {
    icing = button.dataset['icing'] as Icing;
    setChecked('#icings', 'icing', icing);
    setSprinkling(false);
  });
}
sprinkleButton.addEventListener('click', () => setSprinkling(!sprinkling));
find('#clear').addEventListener('click', () => {
  if (!busy && !shiftOver) wipe();
});
find('#serve').addEventListener('click', serve);
find('#again').addEventListener('click', () => {
  startShift();
  board.focus();
  render();
});

findCookie();
startShift();
render();
setInterval(tick, 100);
