import { Sound } from './audio';
import { decode, encode, Sheet } from './flake';
import { pattern, postcard } from './keep';
import { Look, PAPERS, type Pen } from './papers';
import { FOLDS, pathData, RIM, type Point } from './shape';
import { punchAt, PUNCHES, suggest, type Punch } from './snips';
import { freeSpot, MOST_HUNG, MUTED_AS, readWindow, share, TABLE_AS, WINDOW_AS, writeWindow, type Hung } from './store';
import { drawScissors, Table } from './table';
import { drawHanging, drawSnow, drawVisitor, glassIn, paintCountry, paintWall, type Glass } from './window';

/** How far a press may slide and still count as a click, in CSS pixels. */
const SLIP = 8;

function find<T extends HTMLElement = HTMLButtonElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage can be blocked.
  }
}
function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Everything works without a memory.
  }
}

const canvas = find<HTMLCanvasElement>('#scene');
const pen = canvas.getContext('2d');
const paper = find<HTMLElement>('#paper');
const tableUi = find<HTMLElement>('#table');
const windowUi = find<HTMLElement>('#window');
const hint = find<HTMLElement>('#hint');
const note = find<HTMLElement>('#note');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new Sound(read(MUTED_AS) !== '1');

type View = 'table' | 'window';
/** `gift` is a snowflake from someone's link, still folded. */
type Mode = 'cut' | 'open' | 'gift';
type Tool = Punch | 'scissors';

let view: View = 'table';
let mode: Mode = 'cut';
let tool: Tool = 'scissors';
let punchSize = 64;
let sheet = new Sheet();
const table = new Table(sheet);

/* What hangs in the window. */

interface Flake extends Hung {
  readonly look: Look;
  readonly sheet: Sheet;
  readonly picture: HTMLCanvasElement;
  readonly sprite: HTMLCanvasElement;
  readonly seed: number;
}
function flakeFrom({ code, u, v }: Hung): Flake | null {
  const recipe = decode(code);
  if (!recipe) return null;
  const made = Sheet.from(recipe);
  const look = new Look(made);
  return { code, u, v, look, sheet: made, picture: look.picture(640), sprite: look.picture(72), seed: Math.random() };
}
let hung: Flake[] = readWindow(read(WINDOW_AS)).flatMap((saved) => flakeFrom(saved) ?? []);
let chosen: Flake | null = null;
let taken: { flake: Flake; at: number } | null = null;
/** The snowflake from the window that is back on the table. */
let editing: Flake | null = null;
/** On its way from the table to the window. */
let flying: { flake: Flake; t: number; from: { x: number; y: number; radius: number } } | null = null;
let joy = 0;
let visitor = hung.length ? 1 : 0;

const keepWindow = (): void => save(WINDOW_AS, writeWindow(hung));
/** What was on the table when a snowflake arrived by link. It comes back afterwards, so it stays saved until then. */
let draft: string | null = null;
const keepTable = (): void => save(TABLE_AS, draft ?? encode(sheet.recipe));

/* Layout. */

const size = { w: 1, h: 1, ratio: 1 };
let glass: Glass = glassIn(1, 1);
let box = { x: 0, y: 0, w: 1, h: 1 };
let country: HTMLCanvasElement | null = null;
let wall: HTMLCanvasElement | null = null;

const radiusIn = (): number => Math.max(38, Math.min(118, Math.sqrt((glass.w * glass.h) / 36), glass.h * 0.23));
const spotOf = ({ u, v }: Hung): { x: number; y: number } => {
  const r = radiusIn();
  return { x: glass.x + r + 6 + u * (glass.w - r * 2 - 12), y: glass.y + r + 16 + v * Math.max(0, glass.h * 0.84 - r * 2 - 16) };
};

function measure(): void {
  const { clientWidth: w, clientHeight: h } = document.documentElement;
  if (!w || !h) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  if (w !== size.w || h !== size.h || ratio !== size.ratio) {
    Object.assign(size, { w, h, ratio });
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    glass = glassIn(w, h);
    country = paintCountry(glass.w, glass.h, ratio);
    wall = paintWall(w, h, glass, ratio);
  }
  const area = paper.getBoundingClientRect();
  box = { x: area.x, y: area.y, w: area.width, h: area.height };
  placeButtons();
}

/* What the page says and shows. */

let hush = 0;
/** Say something for a while, then go back to what to do next. */
function say(text: string): void {
  const line = view === 'table' ? hint : note;
  line.textContent = text;
  clearTimeout(hush);
  hush = window.setTimeout(advise, 2400 + text.length * 50);
}

function advise(): void {
  clearTimeout(hush);
  if (mode === 'gift') hint.textContent = 'Someone cut you a snowflake.';
  else if (mode === 'open') hint.textContent = table.moving ? '' : 'There it is.';
  else if (tool !== 'scissors') hint.textContent = 'Punch anywhere. A shape on a fold opens into two halves.';
  else if (sheet.cuts === 0) hint.textContent = 'Draw across an edge of the paper to snip a piece off.';
  else hint.textContent = sheet.cuts < 4 ? 'Loop round a bit and it falls out.' : '';
  if (chosen) note.textContent = 'Drag it to hang it somewhere else.';
  else note.textContent = hung.length ? 'It snows whatever you hang up. Pick a snowflake to share or change it.' : 'Whatever you hang up here, it snows.';
}

function refresh(): void {
  document.body.dataset.view = view;
  document.body.dataset.mode = mode;
  tableUi.inert = view !== 'table';
  windowUi.inert = view !== 'window';
  find('#look').textContent = view === 'table' ? `Window (${hung.length})` : 'Table';
  find('#undo').disabled = sheet.cuts === 0;
  find('#gallery').hidden = !!chosen;
  find('#chosen').hidden = !chosen;
  find('#restore').hidden = !taken;
  find('#snap').hidden = !hung.length;
  for (const button of document.querySelectorAll<HTMLButtonElement>('fieldset button')) {
    const { tool: ofTool, colour, folds } = button.dataset;
    const on = ofTool ? ofTool === tool : colour ? Number(colour) === sheet.colour : Number(folds) === sheet.folds;
    button.setAttribute('aria-pressed', String(on));
  }
  sizer.classList.toggle('unused', tool === 'scissors');
  advise();
}

/** Put the keyboard where the work on the table goes on. */
function focusTable(): void {
  (mode === 'cut' ? paper : find(mode === 'gift' ? '#unfold' : '#hang')).focus();
}

function go(to: View): void {
  if (to === view) return;
  view = to;
  chosen = null;
  refresh();
}

/* Cutting. */

function use(next: Sheet): void {
  sheet = next;
  table.show(sheet);
  keepTable();
}

function make(path: readonly Point[]): boolean {
  const result = sheet.cut(path);
  if (!result.ok) {
    if (result.why === 'missed') {
      if (path.length > 2) say('Nothing came off. Go right across an edge, or all the way round.');
      return false;
    }
    sound.refuse();
    table.shake = 1;
    say(result.why === 'full' ? 'That is as many cuts as one sheet can take.' : 'That would leave it in pieces. Keep some paper along both folds.');
    return false;
  }
  if (tool === 'scissors') sound.snip();
  else sound.punch();
  table.show(sheet);
  table.drop(result.fallen, Math.random, calm.matches);
  keepTable();
  refresh();
  return true;
}

/** The path being drawn, or where the punch is. Both on the paper. */
let drawing: Point[] | null = null;
let hover: Point | null = null;
/** The pointer that is cutting. Other fingers are ignored until it lifts. */
let hand: number | null = null;
let gape = 0;
let sliced = 0;

function onPaper(event: PointerEvent): Point {
  const at = table.place(box);
  return [(event.clientX - at.x) / at.scale, (at.y - event.clientY) / at.scale];
}
const cutting = (): boolean => view === 'table' && mode === 'cut' && !table.moving;

// The whole table listens, because cuts often start beside the paper.
tableUi.style.touchAction = 'none';
tableUi.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !cutting()) return;
  if ((event.target as Element).closest('button, input, label')) return;
  if (hand !== null && !event.isPrimary) return;
  hand = event.pointerId;
  tableUi.setPointerCapture(event.pointerId);
  const point = onPaper(event);
  if (tool === 'scissors') drawing = [point];
  else hover = point;
  sliced = 0;
});
tableUi.addEventListener('pointermove', (event) => {
  if (!cutting() || (hand !== null && event.pointerId !== hand)) return;
  if (tool !== 'scissors') {
    const aiming = event.pointerType === 'mouse' || event.buttons;
    hover = aiming && !(event.target as Element).closest('button, input, label') ? onPaper(event) : null;
    return;
  }
  if (!drawing) return;
  for (const part of event.getCoalescedEvents?.().length ? event.getCoalescedEvents() : [event]) {
    const point = onPaper(part);
    const last = drawing.at(-1)!;
    const step = Math.hypot(point[0] - last[0], point[1] - last[1]);
    if (step < 3) continue;
    drawing.push(point);
    sliced += step;
    gape += step / 40;
    if (sliced > 70) {
      sliced = 0;
      sound.slice();
    }
  }
});
tableUi.addEventListener('pointerup', (event) => {
  if (event.pointerId !== hand) return;
  hand = null;
  if (!cutting()) return;
  if (drawing) {
    const path = drawing;
    drawing = null;
    make(path);
  } else if (tool !== 'scissors' && hover) {
    make(punchAt(tool, hover, punchSize));
    if (event.pointerType !== 'mouse') hover = null;
  }
});
tableUi.addEventListener('pointercancel', (event) => {
  if (event.pointerId === hand) hand = drawing = hover = null;
});
tableUi.addEventListener('pointerleave', () => {
  if (hand === null) hover = null;
});

paper.addEventListener('keydown', (event) => {
  if (!cutting() || event.ctrlKey || event.metaKey || event.altKey) return;
  const step = event.shiftKey ? 60 : 18;
  const move: Record<string, Point> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
  const by = move[event.key];
  if (by || event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    // Scissors need a hand to steer them. From the keyboard, punch.
    if (tool === 'scissors') pick('circle');
    hover ??= [0, 500];
    if (by) hover = [Math.max(-400, Math.min(400, hover[0] + by[0])), Math.max(0, Math.min(RIM, hover[1] + by[1]))];
    else if (tool !== 'scissors' && !event.repeat) make(punchAt(tool, hover, punchSize));
  } else if (event.key === '+' || event.key === '=') resize(punchSize + 8);
  else if (event.key === '-') resize(punchSize - 8);
});

/* The tools and sheets. */

function pick(next: Tool): void {
  tool = next;
  drawing = hover = null;
  refresh();
}
function choice(into: string, label: string, data: Record<string, string>, inside: string, act: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  Object.assign(button.dataset, data);
  button.innerHTML = inside;
  button.addEventListener('click', act);
  find(into).append(button);
  return button;
}
choice('#tools', 'Scissors', { tool: 'scissors' }, '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentcolor" stroke-width="2" stroke-linecap="round" d="M8.4 8.2 20 18.5M8.4 15.8 20 5.5"/><g fill="none" stroke="currentcolor" stroke-width="2"><circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/></g></svg>', () => pick('scissors'));
for (const [name, outline] of Object.entries(PUNCHES) as [Punch, readonly Point[]][]) {
  const shape = pathData([[outline.map(([x, y]): Point => [x, -y])]], 2);
  choice('#tools', `${name[0]!.toUpperCase()}${name.slice(1)} punch`, { tool: name }, `<svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true"><path d="${shape}"/></svg>`, () => pick(name));
}
const sizer = document.createElement('label');
sizer.innerHTML = 'Punch size <input type="range" min="24" max="150" step="2">';
find('#tools').append(sizer);
const slider = sizer.querySelector('input')!;
slider.value = String(punchSize);
slider.addEventListener('input', () => (punchSize = slider.valueAsNumber));
function resize(to: number): void {
  slider.value = String(to);
  punchSize = slider.valueAsNumber;
}

PAPERS.forEach((paperKind, i) => {
  const button = choice('#papers', paperKind.name, { colour: String(i) }, '', () => {
    sheet.colour = i;
    use(sheet);
    refresh();
  });
  button.style.setProperty('--swatch', paperKind.swatch);
});
for (const folds of FOLDS) {
  choice('#folds', `${folds} points`, { folds: String(folds) }, String(folds), () => {
    if (folds === sheet.folds) return;
    const before = sheet.cuts;
    use(sheet.refold(folds));
    sound.rustle(1, 0);
    refresh();
    if (sheet.cuts < before) say('Some cuts did not fit the new folds.');
  });
}

/* Unfolding, and what comes after. */

function unfold(): void {
  if (mode === 'open' || table.moving) return;
  drawing = hover = null;
  mode = 'open';
  table.target = table.last;
  sound.rustle(table.last, 0.62);
  keepTable();
  refresh();
  find('#hang').focus({ focusVisible: false });
}
function revealed(): void {
  sound.reveal();
  advise();
}
function foldUp(): void {
  mode = 'cut';
  table.target = 0;
  sound.rustle(table.last, 0.62);
  refresh();
}
function fresh(): void {
  editing = null;
  mode = 'cut';
  table.open = table.target = 0;
  table.sweep();
  const waiting = decode(draft ?? '');
  draft = null;
  use(waiting ? Sheet.from(waiting) : new Sheet(sheet.folds, sheet.colour));
  refresh();
}

function hang(): void {
  if (!editing && hung.length >= MOST_HUNG) {
    go('window');
    say('The window is full. Take one down, and yours will wait on the table.');
    find('#another').focus();
    return;
  }
  const r = radiusIn();
  const spot = editing ?? freeSpot(hung, glass.w - r * 2, glass.h * 0.84 - r * 2);
  const flake = flakeFrom({ code: encode(sheet.recipe), u: spot.u, v: spot.v });
  if (!flake) return;
  if (editing) hung = hung.map((other) => (other === editing ? flake : other));
  else hung.push(flake);
  const at = table.place(box);
  flying = { flake, t: calm.matches ? 1 : 0, from: { x: at.x, y: at.y + size.h, radius: at.scale * RIM } };
  taken = null;
  keepWindow();
  fresh();
  go('window');
  chosen = flake;
  buildButtons();
  refresh();
  find('#done').focus();
  sound.hang();
  joy = 1;
}

find('#unfold').addEventListener('click', unfold);
find('#fold').addEventListener('click', () => {
  foldUp();
  find('#unfold').focus();
});
find('#fresh').addEventListener('click', () => {
  fresh();
  paper.focus();
});
find('#hang').addEventListener('click', hang);
find('#undo').addEventListener('click', () => {
  if (!cutting() || !sheet.undo()) return;
  // The last undo switches the button off.
  if (sheet.cuts === 0 && document.activeElement === find('#undo')) paper.focus();
  use(sheet);
  sound.rustle(1, 0);
  refresh();
});
find('#suggest').addEventListener('click', () => {
  if (!cutting()) return;
  const path = suggest(sheet);
  if (path) make(path);
  else say('Better stop there, or there will be no paper left.');
});

/* The window. */

const buttons = new Map<Flake, HTMLButtonElement>();

function buildButtons(): void {
  const holder = find<HTMLElement>('#hung');
  holder.replaceChildren();
  buttons.clear();
  hung.forEach((flake, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    const name = PAPERS[flake.look.colour]?.name ?? '';
    button.setAttribute('aria-label', `Snowflake ${i + 1}: ${name.toLowerCase()} paper, ${flake.look.folds} points`);
    let from: { x: number; y: number; u: number; v: number } | null = null;
    let dragged = false;
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      from = { x: event.clientX, y: event.clientY, u: flake.u, v: flake.v };
      dragged = false;
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', (event) => {
      if (!from) return;
      const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
      if (!dragged && Math.hypot(dx, dy) < SLIP) return;
      dragged = true;
      const r = radiusIn();
      flake.u = share(from.u + dx / (glass.w - r * 2 - 12));
      flake.v = share(from.v + dy / Math.max(1, glass.h * 0.84 - r * 2 - 16));
      placeButtons();
    });
    for (const end of ['pointerup', 'pointercancel'] as const) {
      button.addEventListener(end, () => {
        if (dragged) keepWindow();
        from = null;
      });
    }
    button.addEventListener('click', () => {
      chosen = chosen === flake && !dragged ? null : flake;
      dragged = false;
      refresh();
    });
    button.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const by = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }[event.key];
      if (!by) return;
      event.preventDefault();
      flake.u = share(flake.u + by[0]!);
      flake.v = share(flake.v + by[1]!);
      placeButtons();
      keepWindow();
    });
    holder.append(button);
    buttons.set(flake, button);
  });
  placeButtons();
}

function placeButtons(): void {
  const r = radiusIn();
  for (const [flake, button] of buttons) {
    const { x, y } = spotOf(flake);
    button.style.cssText = `left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px`;
  }
}

find('#look').addEventListener('click', () => {
  if (view === 'table') keepTable();
  go(view === 'table' ? 'window' : 'table');
});
find('#another').addEventListener('click', () => {
  go('table');
  focusTable();
});
find('#done').addEventListener('click', () => {
  chosen = null;
  refresh();
  find('#another').focus({ focusVisible: false });
});
find('#edit').addEventListener('click', () => {
  if (!chosen) return;
  if (draft !== null || (sheet.cuts > 0 && editing !== chosen)) {
    go('table');
    say('This one is still on the table. Hang it up or take a new sheet first.');
    focusTable();
    return;
  }
  const flake = chosen;
  go('table');
  if (editing !== flake) {
    fresh();
    use(flake.sheet.copy());
    editing = flake;
  }
  refresh();
  focusTable();
});
find('#remove').addEventListener('click', () => {
  if (!chosen) return;
  taken = { flake: chosen, at: hung.indexOf(chosen) };
  if (editing === chosen) editing = null;
  hung = hung.filter((flake) => flake !== chosen);
  chosen = null;
  keepWindow();
  buildButtons();
  refresh();
  find('#restore').focus({ focusVisible: false });
});
find('#restore').addEventListener('click', () => {
  if (!taken || hung.length >= MOST_HUNG) return;
  hung.splice(taken.at, 0, taken.flake);
  taken = null;
  keepWindow();
  buildButtons();
  refresh();
  find('#another').focus();
  sound.hang();
});

const linkTo = (flake: Flake): string => `${location.href.split('#')[0]}#f=${flake.code}`;
find('#share').addEventListener('click', () => {
  if (!chosen) return;
  const link = linkTo(chosen);
  void (async () => {
    try {
      await navigator.clipboard.writeText(link);
      say('Link copied. Whoever opens it gets to unfold your snowflake.');
    } catch {
      // Not allowed to copy, so put it where it can be copied by hand.
      history.replaceState(null, '', link);
      say('Copy the address of this page to share your snowflake.');
    }
  })();
});
find('#print').addEventListener('click', () => {
  if (!chosen) return;
  find('#printout').innerHTML = pattern(chosen.sheet);
  window.print();
});
find('#save').addEventListener('click', () => {
  if (!chosen) return;
  void postcard(chosen.sheet).then((blob) => download(blob, 'paper-snowflake.png'));
});
find('#snap').addEventListener('click', () => void photograph().then((blob) => download(blob, 'paper-snow-window.png')));
function download(blob: Blob | null, name: string): void {
  if (!blob) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/* Sound and keys. */

const soundButton = find('#sound');
const showSound = (): void => soundButton.setAttribute('aria-pressed', String(sound.audible));
showSound();
soundButton.addEventListener('click', () => {
  save(MUTED_AS, sound.toggle() ? '0' : '1');
  showSound();
});
addEventListener('keydown', (event) => {
  // Most buttons hand over to the next one, which a held key must not press as well.
  if (event.repeat && event.key === 'Enter' && !(event.target as Element).matches('#undo, #suggest')) event.preventDefault();
  if (event.repeat || event.altKey) return;
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    if (key === 'z' && view === 'table' && mode === 'cut') find('#undo').click();
    return;
  }
  if (key === 'm') soundButton.click();
  else if (key === 'escape' && chosen) find('#done').click();
  else if (view === 'table' && mode !== 'open') {
    if (key === 'u') unfold();
    else if (mode === 'cut' && key === 'z') find('#undo').click();
    else if (mode === 'cut' && key === 's') find('#suggest').click();
  }
});

/* Drawing. */

let pan = view === 'table' ? 1 : 0;
let clock = 0;

function draw(): void {
  if (!pen) return;
  const { w, h, ratio } = size;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  const slide = pan * pan * (3 - 2 * pan) * h;
  if (slide < h) {
    pen.save();
    pen.translate(0, -slide);
    if (country && wall) drawWindow(pen, country, wall);
    pen.restore();
  }
  if (slide > 0) {
    pen.save();
    pen.translate(0, h - slide);
    table.drawTop(pen, w, h, ratio);
    if (!flying) table.drawPaper(pen, box, w);
    drawTools();
    pen.restore();
  }
  if (flying) {
    const { flake, t, from } = flying;
    const to = spotOf(flake);
    const s = t * t * (3 - 2 * t);
    const radius = from.radius + (radiusIn() - from.radius) * s;
    const wide = radius * Look.ROOM;
    pen.drawImage(flake.picture, from.x + (to.x - from.x) * s - wide, from.y + (to.y - from.y) * s - wide - slide, wide * 2, wide * 2);
  }
}

/** The window as it hangs now, without the wall around it or the buttons. */
function photograph(): Promise<Blob | null> {
  const wide = 1800;
  const rim = 18;
  const zoom = wide / (glass.w + rim * 2);
  const photo = document.createElement('canvas');
  photo.width = wide;
  photo.height = Math.round((glass.h + rim * 2) * zoom);
  const lens = photo.getContext('2d');
  if (!lens) return Promise.resolve(null);
  lens.scale(zoom, zoom);
  lens.translate(rim - glass.x, rim - glass.y);
  const { w, h } = size;
  drawWindow(lens, paintCountry(glass.w, glass.h, zoom), paintWall(w, h, glass, zoom));
  return new Promise((done) => photo.toBlob(done, 'image/png'));
}

function drawWindow(pen: Pen, country: HTMLCanvasElement, wall: HTMLCanvasElement): void {
  const { x, y, w, h } = glass;
  pen.save();
  pen.beginPath();
  pen.rect(x, y, w, h);
  pen.clip();
  pen.translate(x, y);
  pen.drawImage(country, 0, 0, w, h);
  drawVisitor(pen, w, h, clock, visitor, joy);
  drawSnow(pen, w, h, clock, hung.map((flake) => flake.sprite), Math.round(Math.min(150, (w * h) / 7000)), Math.min(30, Math.sqrt(w * h) / 24));
  pen.restore();
  pen.drawImage(wall, 0, 0, size.w, size.h);
  const radius = radiusIn();
  for (const flake of [...hung].sort((a, b) => Number(a === chosen) - Number(b === chosen))) {
    if (flying?.flake === flake) continue;
    drawHanging(pen, y - 4, { ...spotOf(flake), picture: flake.picture, radius, top: flake.look.top / RIM, seed: flake.seed, chosen: flake === chosen }, clock);
  }
}

const DEMO: Point[] = [[-330, 700], [-120, 620], [-60, 540], [-120, 460], [-300, 420]];

/** What the scissors or the punch are about to do. */
function drawTools(): void {
  if (!pen || mode !== 'cut' || table.moving) return;
  const at = table.place(box);
  const line = (points: readonly Point[], close: boolean): void => {
    pen.beginPath();
    for (const [x, y] of points) pen.lineTo(at.x + x * at.scale, at.y - y * at.scale);
    if (close) pen.closePath();
  };
  const stroke = (dash: number[]): void => {
    pen.setLineDash(dash);
    pen.lineJoin = pen.lineCap = 'round';
    pen.strokeStyle = 'rgb(255 255 255 / 85%)';
    pen.lineWidth = 5;
    pen.stroke();
    pen.strokeStyle = '#12383f';
    pen.lineWidth = 2;
    pen.stroke();
    pen.setLineDash([]);
  };
  const scissors = (points: readonly Point[], open: number): void => {
    const tip = points.at(-1)!;
    const back = points.at(-Math.min(points.length, 6))!;
    pen.save();
    pen.translate(at.x + tip[0] * at.scale, at.y - tip[1] * at.scale);
    if (tip !== back) pen.rotate(Math.atan2(tip[0] - back[0], tip[1] - back[1]));
    drawScissors(pen, 84, open);
    pen.restore();
  };
  if (drawing) {
    if (drawing.length > 2) {
      line([drawing.at(-1)!, drawing[0]!], false);
      pen.setLineDash([2, 8]);
      pen.strokeStyle = 'rgb(18 56 63 / 60%)';
      pen.lineWidth = 2;
      pen.stroke();
      pen.setLineDash([]);
    }
    line(drawing, false);
    stroke([]);
    scissors(drawing, Math.abs(Math.sin(gape * Math.PI)));
  } else if (tool !== 'scissors' && hover) {
    line(punchAt(tool, hover, punchSize), true);
    pen.fillStyle = 'rgb(18 56 63 / 22%)';
    pen.fill();
    stroke([]);
  } else if (tool === 'scissors' && sheet.cuts === 0 && !hung.length) {
    // Show a newcomer where to start: across a fold, in and out again.
    const share = calm.matches ? 1 : Math.min(1, (clock % 4.2) / 2.6);
    const path: Point[] = [];
    for (let i = 0; i <= 40 * share; i++) {
      const t = (i / 40) * (DEMO.length - 1);
      const from = DEMO[Math.floor(t)]!;
      const to = DEMO[Math.min(DEMO.length - 1, Math.floor(t) + 1)]!;
      path.push([from[0] + (to[0] - from[0]) * (t % 1), from[1] + (to[1] - from[1]) * (t % 1)]);
    }
    line(path, false);
    stroke([7, 8]);
    scissors(path, calm.matches ? 0.5 : Math.abs(Math.sin(clock * 6)));
  }
}

let previous = performance.now();
function frame(now: number): void {
  const seconds = Math.min(0.05, Math.max(0, (now - previous) / 1000));
  previous = now;
  if (!calm.matches) clock += seconds;
  const wasMoving = table.moving;
  table.advance(seconds, calm.matches);
  if (wasMoving && !table.moving && mode === 'open') revealed();
  const goal = view === 'table' ? 1 : 0;
  pan = calm.matches ? goal : goal > pan ? Math.min(1, pan + seconds * 1.5) : Math.max(0, pan - seconds * 1.5);
  if (flying) {
    flying.t += seconds / 0.95;
    if (flying.t >= 1) flying = null;
  }
  joy = Math.max(0, joy - seconds * 0.3);
  const here = hung.length ? 1 : 0;
  visitor = calm.matches ? here : visitor + Math.sign(here - visitor) * Math.min(Math.abs(here - visitor), seconds * 0.9);
  draw();
  requestAnimationFrame(frame);
}

/* Starting: with a snowflake from a link, or with what was on the table last time. */

function arrive(): boolean {
  const code = /^#f=([\w-]+)$/.exec(location.hash)?.[1];
  if (!location.hash) return false;
  const recipe = code ? decode(code) : null;
  history.replaceState(null, '', location.pathname + location.search);
  if (!recipe) return false;
  table.sweep();
  table.open = table.target = 0;
  editing = null;
  draft ??= read(TABLE_AS) ?? '';
  mode = 'gift';
  sheet = Sheet.from(recipe);
  table.show(sheet);
  view = 'table';
  refresh();
  return true;
}
addEventListener('hashchange', arrive);
if (!arrive()) {
  const recipe = decode(read(TABLE_AS) ?? '');
  if (recipe) use(Sheet.from(recipe));
}
buildButtons();
refresh();
new ResizeObserver(measure).observe(paper);
new ResizeObserver(measure).observe(document.documentElement);
measure();
requestAnimationFrame(frame);
