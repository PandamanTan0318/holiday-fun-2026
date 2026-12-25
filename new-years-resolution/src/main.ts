import { type Picture, PICTURES, svg } from './pictures';
import { Blur, called, type Colour, DEEPEST, parent, SIDE, type Square, Squares } from './quad';
import { Street } from './scene';
import { Noise } from './sound';
import { type Cleared, type Diary, DIARY_AS, known, readDiary, SOUND_AS } from './store';
import { WHOLE_ART } from './wholes';
import { BLURB, MISSED, OPENINGS, RIGHT, SOONEST, TROUBLES, VERDICTS, WHOLES, WRONG } from './words';
import { choices as offer, LAST, LATER, MONTHS, MOST, plan, rung, seeded, shuffled, size, sized, SIZES, SOON, total, type Trouble, trouble, worth, written } from './year';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const kept = new Map<string, string>();
const read = (key: string): string | null => {
  if (kept.has(key)) return kept.get(key)!;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): void => {
  kept.delete(key);
  try {
    localStorage.setItem(key, value);
  } catch {
    kept.set(key, value);
  }
};
const still = matchMedia('(prefers-reduced-motion: reduce)');
const noise = new Noise(read(SOUND_AS) !== 'off');
const street = new Street(get<HTMLCanvasElement>('street'));
const canvas = get<HTMLCanvasElement>('picture');
const [game, whose, says, buttons, next] = [get('game'), get('whose'), get('says'), get('choices'), get<HTMLButtonElement>('next')];
let diary: Diary = readDiary(read(DIARY_AS));
function keep(some: Partial<Diary>): void {
  diary = { ...diary, ...some };
  write(DIARY_AS, JSON.stringify(diary));
  noise.clear = diary.got.length ? rung(diary.got) / (SIZES.length - 1) : 0;
}
const pick = <T>(from: readonly T[]): T => from[Math.floor(Math.random() * from.length)]!;

// Turning drawings into dots.

function drawn(art: string, side: number): Promise<HTMLCanvasElement> {
  return new Promise((done, failed) => {
    const image = new Image();
    image.onload = () => {
      const sheet = document.createElement('canvas');
      sheet.width = sheet.height = side;
      sheet.getContext('2d')!.drawImage(image, 0, 0, side, side);
      done(sheet);
    };
    image.onerror = () => failed(new Error('A picture that won’t draw'));
    image.src = `data:image/svg+xml,${encodeURIComponent(svg(art, ` width="${side}" height="${side}"`))}`;
  });
}
async function blurred(art: string, wrong: Trouble | null = null): Promise<Blur> {
  const dots = (await drawn(art, SIDE)).getContext('2d')!.getImageData(0, 0, SIDE, SIDE).data;
  if (wrong === 'fog')
    for (let i = 0; i < dots.length; i += 4) dots[i] = dots[i + 1] = dots[i + 2] = 60 + 0.62 * (dots[i]! * 0.3 + dots[i + 1]! * 0.59 + dots[i + 2]! * 0.11);
  if (wrong !== 'over') return new Blur(dots);
  const over = new Uint8ClampedArray(dots.length);
  for (let i = 0; i < dots.length; i += 4) for (let part = 0; part < 4; part++) over[dots.length - 4 - i + part] = dots[i + part]!;
  return new Blur(over);
}

// The picture.

interface Puzzle {
  readonly picture: Picture;
  readonly wrong: Trouble | null;
  readonly blur: Blur;
  readonly squares: Squares;
  splits: number;
  slips: number;
  told: boolean;
  at: Square;
}
let puzzle: Puzzle | null = null;
/** Squares that have only just split, and when. */
let fresh: { readonly square: Square; readonly since: number }[] = [];
let hover: Square | null = null;
let looking = false;
const POP = 190;
const paint = ([red, green, blue]: Colour): string => `rgb(${red} ${green} ${blue})`;

let finished: Puzzle | null = null;
function redraw(): void {
  if (!puzzle || finished === puzzle) return;
  const brush = canvas.getContext('2d')!;
  const whole = canvas.width;
  const now = performance.now();
  const { blur, squares } = puzzle;
  for (const square of squares.list) {
    const wide = whole / 2 ** square.depth;
    brush.fillStyle = paint(blur.at(square));
    brush.fillRect(square.x * wide, square.y * wide, wide, wide);
  }
  // The smallest first, so that whatever’s waiting for its turn is hidden by what it’s part of.
  fresh = fresh.filter(({ since }) => now - since < POP).sort((a, b) => b.square.depth - a.square.depth);
  for (const { square, since } of fresh) {
    const wide = whole / 2 ** square.depth;
    const part = Math.max(0, (now - since) / POP);
    brush.fillStyle = paint(blur.at(parent(square)));
    brush.fillRect(square.x * wide, square.y * wide, wide, wide);
    if (since > now) continue;
    const small = wide * (0.35 + 0.65 * (1 - (1 - part) ** 2));
    brush.fillStyle = paint(blur.at(square));
    brush.fillRect((square.x + 0.5) * wide - small / 2, (square.y + 0.5) * wide - small / 2, small, small);
  }
  if (puzzle.told && !fresh.length) finished = puzzle;
  const marked = puzzle.told ? null : looking ? puzzle.at : hover;
  if (marked) {
    const wide = whole / 2 ** marked.depth;
    for (const [colour, line] of [['#1b1b2f', 6], ['#ffffff', 3]] as const) {
      brush.strokeStyle = colour;
      brush.lineWidth = line;
      brush.strokeRect(marked.x * wide + 3, marked.y * wide + 3, wide - 6, wide - 6);
    }
  }
}
/** Says whether there’s anything to show for it. */
function split(square: Square): boolean {
  if (!puzzle || puzzle.told || puzzle.splits >= LAST) return false;
  const four = puzzle.squares.split(square);
  if (!four.length) {
    says.textContent = 'It won’t go any smaller than that.';
    return false;
  }
  const before = worth(puzzle.splits++, puzzle.slips);
  keep({ cleared: [...diary.cleared, [square.depth, square.x, square.y]] });
  puzzle.at = four[0]!;
  const now = still.matches ? -POP : performance.now();
  fresh.push(...four.map((each) => ({ square: each, since: now })));
  const [red, green, blue] = puzzle.blur.at(square);
  noise.split(square.depth, (red + green + blue) / 765);
  tally();
  if (puzzle.splits >= LAST) says.textContent = 'That’s as clear as it’s getting. You’ll have to say something.';
  else if (worth(puzzle.splits, puzzle.slips) < before) says.textContent = 'It’s a bit clearer, and it’s worth a bit less.';
  return true;
}
/** Says how much there is to be had, and when that’s about to change. */
function tally(): void {
  if (!puzzle) return;
  const { splits, slips } = puzzle;
  const now = worth(splits, slips);
  blocks(get('blocks'), now);
  const until = slips ? LAST - splits : splits <= SOON ? SOON - splits : splits <= LATER ? LATER - splits : LAST - splits;
  get('worth-text').textContent = until ? `${until} more ${until === 1 ? 'square' : 'squares'} ${now > 1 ? 'before it’s worth less' : 'to clear up'}` : now > 1 ? 'Say it now, before it’s worth less' : 'No more squares';
}
function blocks(into: HTMLElement, many: number): void {
  into.replaceChildren(
    ...Array.from({ length: MOST }, (_, i) => {
      const block = document.createElement('i');
      if (i >= many) block.className = 'gone';
      return block;
    }),
  );
}
const spot = (event: PointerEvent | MouseEvent): Square | null => {
  if (!puzzle) return null;
  const box = canvas.getBoundingClientRect();
  return puzzle.squares.at((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
};
canvas.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') return;
  hover = spot(event);
  looking = false;
});
canvas.addEventListener('pointerleave', () => (hover = null));
canvas.addEventListener('click', (event) => {
  const square = spot(event);
  if (!square || !puzzle || puzzle.told) return;
  looking = false;
  split(square);
  if (hover) hover = spot(event);
});
canvas.addEventListener('focus', () => {
  looking = canvas.matches(':focus-visible');
  if (looking) describe();
});
canvas.addEventListener('blur', () => (looking = false));
const SIZE = ['', 'a quarter of it', 'a sixteenth of it', 'small', 'very small', 'tiny', 'as small as they come'];
function describe(): void {
  if (!puzzle || puzzle.told) return;
  const { depth, x, y } = puzzle.at;
  const place = (at: number): number => Math.round(((at + 0.5) / 2 ** depth) * 100);
  get('where').textContent = `${called(puzzle.blur.at(puzzle.at))}, ${SIZE[depth]}, ${place(x)} across, ${place(y)} down`;
}
canvas.addEventListener('keydown', (event) => {
  if (!puzzle || puzzle.told || event.ctrlKey || event.metaKey || event.altKey) return;
  const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const)[event.key];
  if (way) puzzle.at = puzzle.squares.beside(puzzle.at, way[0], way[1]);
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    looking = true;
    if (event.repeat || !split(puzzle.at)) return;
  } else return;
  event.preventDefault();
  looking = true;
  describe();
});

// What’s on the card.

function options(list: readonly string[], chosen: (which: number, button: HTMLButtonElement) => void): void {
  buttons.replaceChildren(
    ...list.map((text, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.addEventListener('click', () => chosen(i, button));
      return button;
    }),
  );
}
/** Marks what it was, and puts the focus somewhere that’s still there. */
function settle(right: string): void {
  for (const button of buttons.querySelectorAll('button')) {
    button.disabled = true;
    if (button.textContent === right) button.className = 'right';
  }
}
let onward: () => void = () => undefined;
let ready = 0;
function follow(label: string, then: () => void): void {
  next.textContent = label;
  next.hidden = false;
  onward = then;
  // Not the same press that got here.
  ready = performance.now() + 350;
  next.focus({ preventScroll: true });
}
next.addEventListener('click', () => performance.now() > ready && onward());

let turn = 0;
async function month(): Promise<void> {
  const mine = ++turn;
  const at = diary.got.length;
  const picture = PICTURES.find(({ id }) => id === diary.plan[at])!;
  const wrong = trouble(diary.years, at);
  const blur = await blurred(picture.art, wrong);
  if (mine !== turn) return;
  const squares = new Squares();
  if (wrong === 'meddled') meddle(squares);
  const splits = diary.cleared.filter(([depth, x, y]: Cleared) => squares.split({ depth, x, y }).length).length;
  puzzle = { picture, wrong, blur, squares, splits, slips: 0, told: false, at: squares.at(0.4, 0.4) };
  fresh = [];
  hover = null;
  scene('game');
  get('clear').innerHTML = '';
  game.className = wrong === 'over' ? 'over' : '';
  get('month').textContent = MONTHS[at]!;
  whose.textContent = `${picture.who}: “This year, I’m going to…”`;
  says.textContent = wrong ? TROUBLES[wrong] : OPENINGS[at]!;
  get('worth').hidden = false;
  next.hidden = true;
  const list = offer(picture, diary.years, at);
  options(list, (i, button) => guess(list[i]!, button));
  for (const button of buttons.querySelectorAll('button')) {
    if (button.textContent === picture.title || !diary.said.includes(button.textContent)) continue;
    puzzle.slips++;
    button.disabled = true;
    button.className = 'wrong';
  }
  tally();
  canvas.setAttribute('aria-label', picture.who === 'You' ? 'Your resolution' : `A resolution, from ${picture.who}`);
  whose.focus({ preventScroll: true });
  scrollTo(0, 0);
}
/** Clears up the bottom corner, where there’s nothing to see. */
function meddle(squares: Squares): void {
  for (let depth = 1; depth < 5; depth++) for (let x = 0; x < 2 ** depth / 4; x++) for (let y = 0; y < 2 ** depth / 4; y++) squares.split({ depth, x: 2 ** depth - 1 - x, y: 2 ** depth - 1 - y });
}
function guess(title: string, button: HTMLButtonElement): void {
  if (!puzzle || puzzle.told) return;
  const { picture, splits, slips } = puzzle;
  if (title === picture.title) {
    const got = worth(splits, slips);
    tell(got, got === 3 && splits < 3 ? pick(SOONEST) : pick(RIGHT));
    return;
  }
  puzzle.slips++;
  keep({ said: [...diary.said, title] });
  noise.wrong();
  button.disabled = true;
  button.className = 'wrong';
  if (puzzle.slips > 1) {
    tell(0, pick(MISSED));
    return;
  }
  says.textContent = pick(WRONG).replace('#', () => title);
  tally();
  whose.focus({ preventScroll: true });
}
function tell(got: number, comment: string): void {
  if (!puzzle) return;
  puzzle.told = true;
  const { picture } = puzzle;
  settle(picture.title);
  if (got) noise.right(got);
  blocks(get('blocks'), got);
  const before = rung(diary.got);
  const now = [...diary.got, got];
  const clearer = rung(now) > before;
  keep({ got: now, cleared: [], said: [], best: { ...diary.best, [picture.id]: Math.max(diary.best[picture.id] ?? 0, got) } });
  get('worth-text').textContent = got ? (clearer ? `The year’s come up to ${written(size(now))}` : 'The year’s a little clearer') : 'The year’s no clearer';
  get('where').textContent = `It was: ${picture.title}. That’s ${got} of ${MOST}. ${get('worth-text').textContent}.`;
  whose.textContent = `${picture.who}: “${picture.title}.”`;
  says.textContent = `${comment} How it went: ${picture.went}`;
  get('open-book').hidden = false;
  get('clear').innerHTML = svg(picture.art);
  canvas.setAttribute('aria-label', picture.title);
  shatter();
  game.classList.add('told');
  clarity();
  follow(now.length < MONTHS.length ? `On to ${MONTHS[now.length]!}` : 'Stand back', now.length < MONTHS.length ? () => void month() : () => void december());
}
/** Everything left splits at once, from the middle out. */
function shatter(): void {
  if (!puzzle || still.matches) return;
  const now = performance.now();
  for (let depth = 1; depth < DEEPEST; depth++)
    for (const square of puzzle.squares.list.filter((each) => each.depth === depth)) {
      const far = Math.hypot((square.x + 0.5) / 2 ** depth - 0.5, (square.y + 0.5) / 2 ** depth - 0.5);
      for (const each of puzzle.squares.split(square)) fresh.push({ square: each, since: now + far * 300 + depth * 60 });
    }
}

// The end of the year.

const TILES = 32;
const TILE = 40;
/** Every resolution there is, arranged so as to be a picture of something else. */
async function mosaic(art: string): Promise<HTMLCanvasElement> {
  const [aim, tiles] = await Promise.all([blurred(art), Promise.all(PICTURES.map(async (picture) => ({ sheet: await drawn(picture.art, TILE), mean: (await blurred(picture.art)).at({ depth: 0, x: 0, y: 0 }) })))]);
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = TILES * TILE;
  const brush = sheet.getContext('2d')!;
  const random = seeded(diary.years + 5);
  for (let y = 0; y < TILES; y++)
    for (let x = 0; x < TILES; x++) {
      const want = aim.at({ depth: 5, x, y });
      const far = ({ mean }: { mean: Colour }): number => Math.hypot(mean[0] - want[0], mean[1] - want[1], mean[2] - want[2]);
      const near = [...tiles].sort((a, b) => far(a) - far(b));
      brush.globalAlpha = 1;
      brush.drawImage(near[Math.floor(random() * 5)]!.sheet, x * TILE, y * TILE);
      brush.globalAlpha = 0.6;
      brush.fillStyle = paint(want);
      brush.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  return sheet;
}
let backing: { readonly sheet: HTMLCanvasElement; readonly since: number } | null = null;
const BACK = 6500;
/** Stands further and further back from it. */
function standBack(now: number): void {
  if (!backing) return;
  const part = still.matches ? 1 : Math.min(1, (now - backing.since) / BACK);
  const ease = part * part * (3 - 2 * part);
  const shown = (TILES * TILE) / 14 ** (1 - ease);
  const middle = (TILES * TILE) / 2 + TILE / 2;
  const from = Math.max(0, Math.min(TILES * TILE - shown, middle - shown / 2));
  const brush = canvas.getContext('2d')!;
  brush.drawImage(backing.sheet, from, from, shown, shown, 0, 0, canvas.width, canvas.height);
  if (part === 1) backing = null;
}
async function december(): Promise<void> {
  const mine = ++turn;
  const whole = WHOLES[diary.years % WHOLES.length]!;
  says.textContent = 'Everybody, stand back.';
  whose.focus({ preventScroll: true });
  next.hidden = true;
  const sheet = await mosaic(WHOLE_ART[whole.id]!);
  if (mine !== turn) return;
  puzzle = null;
  scene('game');
  game.className = 'told';
  get('clear').innerHTML = '';
  canvas.setAttribute('aria-label', 'Everybody’s resolutions, from further and further back');
  backing = { sheet, since: performance.now() };
  noise.song();
  get('month').textContent = 'New Year’s Eve';
  whose.textContent = 'Stand back. What’s it all been?';
  says.textContent = 'From here, everybody’s resolutions are only squares themselves.';
  get('worth').hidden = true;
  const list = shuffled([whole.title, ...whole.fakes], seeded(diary.years + 31));
  options(list, (i, button) => {
    if (list[i] !== whole.title) {
      noise.wrong();
      button.disabled = true;
      button.className = 'wrong';
      says.textContent = `“${list[i]!}”? Further back.`;
      whose.focus({ preventScroll: true });
      return;
    }
    settle(whole.title);
    noise.right(MOST);
    canvas.setAttribute('aria-label', `${whole.title}, made of everybody’s resolutions`);
    whose.textContent = `“${whole.title}.”`;
    says.textContent = whole.says;
    follow('How clear was it?', () => verdict(whole.id));
  });
  whose.focus({ preventScroll: true });
  scrollTo(0, 0);
}
function verdict(id: string): void {
  const points = total(diary.got);
  const at = rung(diary.got);
  const finer = points > diary.clearest;
  const said = diary.clearest < 0 ? '' : finer ? ' It’s your clearest yet.' : ` Your clearest was ${written(sized(diary.clearest))}.`;
  whose.textContent = `The year came out at ${written(SIZES[at]!)}`;
  get('where').textContent = whose.textContent;
  says.textContent = `${VERDICTS[at]!}${said}`;
  buttons.replaceChildren();
  keep({ years: diary.years + 1, plan: [], got: [], clearest: Math.max(diary.clearest, points), last: points, wholes: [...new Set([...diary.wholes, id])] });
  follow('Happy New Year', () => {
    title();
    ready = performance.now() + 350;
  });
}

// Everything else.

function scene(which: 'title' | 'game'): void {
  document.body.dataset.scene = which;
  get('title').hidden = which !== 'title';
  game.hidden = which !== 'game';
  clarity();
}
/** How clear it’s been so far. The end of a year stays as it was until the next one starts. */
let shown = diary.plan.length || diary.last < 0 ? size(diary.got) : sized(diary.last);
function clarity(): void {
  if (diary.plan.length) shown = size(diary.got);
  else if (diary.last >= 0) shown = sized(diary.last);
  get('clarity').textContent = `${written(shown)}`;
  get('clarity').setAttribute('aria-label', `The year so far is ${shown[0]} by ${shown[1]}`);
}
function title(): void {
  turn++;
  puzzle = null;
  backing = null;
  noise.hush();
  scene('title');
  const under = diary.plan.length > 0;
  get('blurb').textContent = under || !diary.years ? BLURB : `That’s ${diary.years === 1 ? 'one year' : `${diary.years} years`} done, and nobody’s learnt a thing. ${Object.keys(diary.best).length < PICTURES.length ? 'There are other people on the street, and they’ve got ideas too.' : 'They’ve all got the same ideas as last time, only blurrier.'}`;
  get('begin').textContent = under ? (diary.got.length < MONTHS.length ? `Carry on with ${MONTHS[diary.got.length]!}` : 'Stand back') : diary.years ? 'Another New Year' : 'Happy New Year';
  get('open-book').hidden = !Object.keys(diary.best).length;
  get('begin').focus({ preventScroll: true });
}
get('begin').addEventListener('click', () => {
  if (performance.now() < ready) return;
  if (!diary.plan.length) keep({ plan: plan(diary.years, diary.best), got: [], cleared: [], said: [] });
  void (diary.got.length < MONTHS.length ? month() : december());
});

function openBook(): void {
  const met = PICTURES.filter(({ id }) => diary.best[id] !== undefined);
  get('book-sum').textContent = `${known(diary)} of ${PICTURES.length} resolutions made out.${diary.clearest < 0 ? '' : ` Your clearest year was ${written(sized(diary.clearest))}.`}`;
  const entry = (art: string, name: string, lines: readonly string[]): HTMLLIElement => {
    const item = document.createElement('li');
    item.innerHTML = svg(art);
    const heading = document.createElement('strong');
    heading.textContent = name;
    item.append(
      heading,
      ...lines.map((text) => {
        const line = document.createElement('p');
        line.textContent = text;
        return line;
      }),
    );
    return item;
  };
  get('wholes').replaceChildren(...WHOLES.filter(({ id }) => diary.wholes.includes(id)).map((whole) => entry(WHOLE_ART[whole.id]!, whole.title, ['From a distance'])));
  get('people').replaceChildren(
    ...met.map((picture) => {
      const best = diary.best[picture.id]!;
      const item = entry(picture.art, picture.title, [picture.who, picture.went]);
      const row = document.createElement('div');
      row.className = 'points';
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', `${best} of ${MOST}`);
      blocks(row, best);
      item.querySelector('strong')!.after(row);
      return item;
    }),
  );
  const page = get<HTMLDialogElement>('book');
  page.showModal();
  get('book-name').focus({ preventScroll: true });
  page.scrollTop = 0;
}
get('open-book').addEventListener('click', openBook);
get('book').querySelector('.shut')!.addEventListener('click', () => get<HTMLDialogElement>('book').close());

function sound(): void {
  noise.playing = !noise.playing;
  write(SOUND_AS, noise.playing ? 'on' : 'off');
  get('sound').setAttribute('aria-pressed', String(noise.playing));
}
get('sound').setAttribute('aria-pressed', String(noise.playing));
get('sound').addEventListener('click', sound);
document.addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || document.querySelector('dialog[open]')) return;
  if (event.key.toLowerCase() === 'm') sound();
  else if (/^[1-9]$/.test(event.key) && !game.hidden) buttons.querySelectorAll('button')[Number(event.key) - 1]?.click();
});
// Another tab may have got further.
addEventListener('storage', (event) => {
  if (event.key !== DIARY_AS) return;
  const before = `${diary.years} ${diary.plan.join()} ${diary.got.join()}`;
  diary = readDiary(event.newValue);
  if (before !== `${diary.years} ${diary.plan.join()} ${diary.got.join()}`) title();
});

document.addEventListener('visibilitychange', () => noise.wait(document.hidden));

let clock = 0;
let last = performance.now();
let painted = -1e9;
let shape = '';
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (!still.matches && !document.querySelector('dialog[open]')) clock += Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const when = diary.plan.length ? Math.min(11, diary.got.length - (puzzle?.told ? 1 : 0)) : diary.years ? 11 : 0;
  const now2 = `${when} ${shown[0]}`;
  // The street doesn’t need to be in any hurry.
  if (now2 !== shape || (!still.matches && now - painted > 90)) {
    shape = now2;
    painted = now;
    street.paint(when, clock, shown);
  }
  if (backing) standBack(now);
  else redraw();
}
noise.clear = rung(diary.got) / (SIZES.length - 1);
title();
requestAnimationFrame(frame);
void document.fonts.ready.then(() => (shape = ''));
