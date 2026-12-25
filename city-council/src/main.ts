import { centre, colourOf, folk, model, plot, REACH, stand, star, TH, TW, type Pen } from './art';
import { building, BUILDINGS, SORT_NAMES, SORTS } from './buildings';
import { APPLICATIONS, BRIBES, can, COWSHED, free, lowliest, near, NATURAL, opensIn, PLANS, says, SHED, TARGETS, TREE, WIDE, worthAt, type City, type Move } from './plan';
import { Noise } from './sound';
import { before, done, DRAWER_AS, readDrawer, replay, SOUND_AS, type Drawer } from './store';
import { BLURB, CAROL, ENDINGS, LOST, lowly, MEMOS, minutes, night, rank, RULES, SHED_LETTER, SHEDS, verse, WRITERS } from './words';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // It’ll be forgotten, then.
  }
};
function make<K extends keyof HTMLElementTagNameMap>(tag: K, with_: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: readonly (Node | string)[]): HTMLElementTagNameMap[K] {
  const made = Object.assign(document.createElement(tag), with_);
  made.append(...inside);
  return made;
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
const noise = new Noise(read(SOUND_AS) !== 'off');

let drawer: Drawer = readDrawer(read(DRAWER_AS));
let city: City = replay(drawer.seed, drawer.moves).city;
let card = 0;
/** The plot being pointed at, and one that’s been tapped to have a look first. */
let over = -1;
let held = -1;
/** What’s in the drawer now, in case another tab’s been in it. */
const look = (): Drawer => {
  const text = read(DRAWER_AS);
  return text === null ? drawer : readDrawer(text);
};
const save = (some: Partial<Drawer>): void => {
  drawer = { ...drawer, ...some };
  write(DRAWER_AS, JSON.stringify(drawer));
};

/* ---- The model ---- */
const canvas = $<HTMLCanvasElement>('model');
const pen = canvas.getContext('2d')!;
const [ACROSS, DOWN] = [REACH.right - REACH.left + 34, REACH.bottom - REACH.top + 6];
$('site').style.setProperty('--shape', (ACROSS / DOWN).toFixed(4));
const RISE = 520;
/** Things going up, and one thing that might come down. */
const rising = new Map<number, number>();
let falling = -Infinity;
let frame = 0;
interface Ending {
  readonly id: string;
  readonly at: number;
  readonly lines: readonly string[];
  readonly walk: readonly (readonly [number, number] | null)[];
  step: number;
  since: number;
  readonly began: number;
}
let ending: Ending | null = null;
let after = (): void => undefined;
const redraw = (): void => {
  frame ||= requestAnimationFrame(draw);
};
function fit(): void {
  const { width, height } = $('site').getBoundingClientRect();
  if (!width) return;
  const dots = Math.min(2.5, devicePixelRatio || 1);
  canvas.width = Math.round(width * dots);
  canvas.height = Math.round(height * dots);
  draw();
}
const spring = (part: number): number => (part >= 1 ? 1 : part <= 0 ? 0 : 1 + 2.7 * (part - 1) ** 3 + 1.7 * (part - 1) ** 2);
const looking = (): number => (held >= 0 ? held : over);
function pill(at: number, worth: number, big = false): void {
  const [x, y] = centre(at);
  const words = `${worth > 0 ? '+' : worth < 0 ? '−' : ''}${Math.abs(worth)}`;
  pen.font = `800 ${big ? 25 : 17}px Archivo, sans-serif`;
  const w = pen.measureText(words).width + (big ? 18 : 12);
  const h = big ? 30 : 21;
  const top = y - (big ? 74 : 34);
  pen.beginPath();
  pen.roundRect(x - w / 2, top, w, h, h / 2);
  pen.fillStyle = worth > 0 ? '#226b66' : worth < 0 ? '#b3322b' : '#5b3420';
  pen.strokeStyle = '#fffaf0';
  pen.lineWidth = 3;
  pen.stroke();
  pen.fill();
  pen.fillStyle = '#fff';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(words, x, top + h / 2 + 1);
}
/** Whether one plot’s between you and another. */
const inFront = (which: number, at: number): boolean => {
  const [x, y] = [(which % WIDE) - (at % WIDE), Math.floor(which / WIDE) - Math.floor(at / WIDE)];
  return x >= 0 && y >= 0 && x + y > 0 && x <= 3 && y <= 3 && Math.abs(x - y) <= 1;
};
function draw(): void {
  cancelAnimationFrame(frame);
  frame = 0;
  const now = performance.now();
  const scale = canvas.width / ACROSS;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, canvas.width, canvas.height);
  const close = ending ? closeness(ending, now) : 0;
  const zoom = scale * (1 + 1.5 * close);
  const [cx, cy] = ending ? centre(ending.at) : [0, 0];
  const [left, top] = [(-REACH.left + 17) * scale, -REACH.top * scale];
  pen.setTransform(zoom, 0, 0, zoom, left + (canvas.width / 2 - cx * zoom - left) * close, top + (canvas.height * 0.68 - cy * zoom - top) * close);
  const dusk = ending ? (still.matches ? 1 : Math.min(1, (now - ending.began) / 1800)) : 0;
  const at = looking();
  const id = city.hand[card];
  const trying = !ending && id !== undefined && at >= 0 && free(city, at) && !city.lost && !city.asking;
  let moving = dusk < 1 && !!ending;
  const walker = ending ? where(ending, now) : null;
  const plots = now - falling < RISE ? city.plots.map((each, i) => (i === SHED ? COWSHED : each)) : city.plots;
  model(pen, plots, {
    plan: city.plan,
    dusk,
    rise: (which) => {
      if (which === SHED && now - falling < RISE) {
        moving = true;
        return 1 - ((now - falling) / RISE) ** 2;
      }
      const since = rising.get(which);
      if (since === undefined) return 1;
      if (now - since >= RISE) {
        rising.delete(which);
        return 1;
      }
      moving = true;
      return spring((now - since) / RISE);
    },
    under: () => {
      if (!trying) return;
      pen.beginPath();
      plot(pen, at, 0.02);
      pen.fillStyle = '#fffaf0';
      pen.strokeStyle = '#3a2430';
      pen.lineWidth = 3;
      pen.fill();
      pen.stroke();
    },
    faint: (which) => (ending && inFront(which, ending.at) ? 1 - 0.72 * close : 1),
    after: (which) => {
      if (trying && which === at) {
        const [x, y] = centre(at);
        pen.globalAlpha = 0.8;
        stand(pen, id, x, y, 1);
        pen.globalAlpha = 1;
      }
    },
  });
  if (walker) {
    if (ending!.step >= ending!.lines.length - 1) {
      const [x, y] = centre(ending!.at);
      const part = still.matches ? 1 : Math.min(1, (now - ending!.since) / 1600);
      const high = 105 + (1 - part) * 120;
      star(pen, x, y - high, 8, still.matches ? 0 : now / 1000, high);
      if (!still.matches) moving = true;
    }
    folk(pen, walker[0], walker[1], dusk);
    if (now - ending!.since < 1700 && !still.matches) moving = true;
  }
  if (trying) {
    for (const each of says(city, id, at)) pill(each.at, each.worth);
    pill(at, worthAt(city, id, at), true);
  }
  const focused = document.activeElement;
  if (focused instanceof HTMLElement && focused.parentElement === $('plots') && focused.matches(':focus-visible')) {
    pen.beginPath();
    plot(pen, Number(focused.dataset.at), 0.03);
    for (const [colour, wide] of [['#3a2430', 6], ['#ffd978', 2.5]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = wide;
      pen.stroke();
    }
  }
  if (moving) redraw();
}
/** How far it’s gone in to look, which is only at the very end. */
function closeness({ step, lines, since }: Ending, now: number): number {
  if (step < lines.length - 1) return 0;
  const part = still.matches ? 1 : Math.min(1, (now - since) / 2200);
  return part * part * (3 - 2 * part);
}
/** Where they’ve got to, on their way from one place to the next. */
function where({ walk, step, since }: Ending, now: number): readonly [number, number] | null {
  const to = walk[step];
  if (!to) return null;
  const from = walk[step - 1] ?? [to[0], to[1] + 60];
  const part = still.matches ? 1 : Math.min(1, (now - since) / 1500);
  const ease = part * part * (3 - 2 * part);
  return [from[0] + (to[0] - from[0]) * ease, from[1] + (to[1] - from[1]) * ease];
}

/* ---- The plots, as buttons ---- */
const buttons = city.plots.map((_, at) => {
  const [x, y] = centre(at);
  const button = make('button', { type: 'button', tabIndex: at === SHED ? 0 : -1 });
  button.dataset.at = String(at);
  button.style.cssText = `left:${((x - TW - REACH.left + 17) / ACROSS) * 100}%;top:${((y - TH - REACH.top) / DOWN) * 100}%;width:${((TW * 2) / ACROSS) * 100}%;height:${((TH * 2) / DOWN) * 100}%`;
  return button;
});
$('plots').append(...buttons);
const signed = (worth: number): string => (worth < 0 ? `minus ${-worth}` : String(worth));
const called = (what: string): string => (what === COWSHED ? 'the cattle shed' : what === TREE ? 'old trees' : NATURAL.includes(what) ? 'rocks' : building(what).name.toLowerCase());
function label(at: number): string {
  const place = `Row ${Math.floor(at / WIDE) + 1}, plot ${(at % WIDE) + 1}`;
  const what = city.plots[at];
  if (what) return `${place}: ${called(what)}`;
  if (opensIn(at) > city.plan) return `${place}: not until plan ${opensIn(at) + 1}`;
  const id = city.hand[card];
  if (!id || city.lost || city.asking) return `${place}: empty`;
  const round = says(city, id, at).map((each) => `${signed(each.worth)} for ${called(city.plots[each.at]!)}`);
  return `${place}: empty. ${building(id).name} would be worth ${signed(worthAt(city, id, at))}${round.length ? `, with ${round.join(', ')}` : ''}`;
}

/* ---- The desk ---- */
function thumbnail(id: string, wide: number, high: number, dusk = 0): HTMLCanvasElement {
  const made = make('canvas', { width: wide * 3, height: high * 3 });
  made.setAttribute('aria-hidden', 'true');
  const on = made.getContext('2d') as Pen;
  on.scale(3, 3);
  const tall = id === 'tower' ? 0.72 : id === 'multistorey' || id === 'census' || id === 'statue' ? 0.88 : 1;
  stand(on, id, wide / 2, high - TH * tall * (wide / 86) - 1, tall * (wide / 86), dusk);
  return made;
}
function likes(id: string): HTMLElement {
  const { likes: all, knack } = building(id);
  const list = make('span', { className: 'likes' });
  const chip = (worth: number, words: string): HTMLElement => make('span', { className: worth < 0 ? 'no' : 'yes' }, make('b', {}, `${worth < 0 ? '−' : '+'}${Math.abs(worth)}`), ` ${words}`);
  if (knack === 'any') list.append(chip(1, 'for each thing next to it, not counting rocks or the shed'));
  if (knack === 'mix') list.append(chip(2, 'for each different sort next to it'));
  if (knack === 'count') list.append(chip(2, 'for each home within two plots'));
  for (const sort of [...SORTS].sort((a, b) => (all[b] ?? 0) - (all[a] ?? 0))) if (all[sort]) list.append(chip(all[sort], SORT_NAMES[sort]));
  return list;
}
const playing = (): boolean => !city.lost && !city.asking && !done(city) && !ending;
function refresh(): void {
  card = Math.max(0, Math.min(card, city.hand.length - 1));
  const focused = document.activeElement;
  const from = focused instanceof HTMLElement && focused.classList.contains('card');
  $('cards').replaceChildren(
    ...city.hand.map((id, i) => {
      const button = make('button', { type: 'button', className: 'card' }, thumbnail(id, 84, 76), make('span', {}, make('b', {}, building(id).name), likes(id)));
      button.style.setProperty('--sort', colourOf(id));
      button.setAttribute('aria-pressed', String(i === card));
      button.onclick = () => choose(i);
      return button;
    }),
  );
  if (from) ($('cards').children[card] as HTMLElement | undefined)?.focus({ preventScroll: true });
  buttons.forEach((button, at) => {
    const ready = playing() && free(city, at);
    button.setAttribute('aria-label', label(at));
    button.setAttribute('aria-disabled', String(!ready));
    button.classList.toggle('can', ready);
  });
  const target = TARGETS[Math.min(city.plan, PLANS - 1)]!;
  const was = city.plan ? TARGETS[city.plan - 1]! : 0;
  // The bar’s for this plan, so it starts from what the last one had to come to.
  const share = (score: number): number => Math.max(0, Math.min(100, ((score - was) / (target - was)) * 86));
  $('plan').textContent = MEMOS[Math.min(city.plan, PLANS - 1)]!.title;
  const left = city.hand.length + city.pile.length;
  $('approval').textContent = `${city.score} of ${target} approval, ${left} to go`;
  $('bar').querySelector('i')!.style.width = `${share(city.score)}%`;
  $('bar').querySelector('u')!.style.left = '86%';
  const refuse = $<HTMLButtonElement>('refuse');
  refuse.textContent = city.refused ? 'Sent one back' : !city.hand.length ? 'Nothing to send back' : `Send back the ${building(city.hand[card]!).name.toLowerCase()}`;
  refuse.disabled = !can(city, { do: 'refuse', card }) || !playing();
  const back = $<HTMLButtonElement>('back');
  back.disabled = !undoable();
  const approve = $('approve');
  approve.hidden = held < 0;
  if (held >= 0) approve.textContent = `Build it there, for ${worthAt(city, city.hand[card]!, held)}`.replace('-', '−');
  // Nobody should be left holding a button that’s gone.
  if ((focused === back && back.disabled) || (focused === approve && approve.hidden) || (focused === refuse && refuse.disabled)) buttons.find((each) => each.tabIndex === 0)?.focus({ preventScroll: true });
  redraw();
}
function choose(which: number): void {
  if (!playing() || which >= city.hand.length) return;
  card = which;
  noise.pick();
  refresh();
  $('heard').textContent = `${building(city.hand[card]!).name}. ${building(city.hand[card]!).pitch}`;
  if (held < 0) letter(building(city.hand[card]!).pitch, 'The application', '');
}
function letter(words: string, from: string, mood: '' | 'cheer' | 'moan'): void {
  $('letter').textContent = words;
  $('from').textContent = from;
  $('post').className = mood;
}
/** Somebody next door writes in. */
function writeIn(was: City, id: string, at: number, worth: number): void {
  const all = says(was, id, at);
  const { cheer, moan, knack } = building(id);
  const from = WRITERS[(at * 5 + drawer.moves.length * 7) % WRITERS.length]!;
  const shed = all.some((each) => was.plots[each.at] === COWSHED);
  // The odd ones only ever mind the shed, and they’ve got something of their own to say.
  if (worth <= 1 && shed && !knack && all.every((each) => each.worth >= 0 || was.plots[each.at] === COWSHED)) letter(SHED_LETTER, from, 'moan');
  else if (worth <= 1 && all.some((each) => each.worth < 0)) letter(moan, from, 'moan');
  else if (worth >= 3) letter(cheer, from, 'cheer');
  else letter(all.length ? 'No letters. Nobody minds.' : 'No letters. Nobody’s near enough to mind.', 'The post', '');
}
/** Makes a move, and does whatever comes of it. */
function decide(move: Move): void {
  if (!can(city, move)) return;
  const was = city;
  const id = move.do === 'shed' ? '' : city.hand[move.card]!;
  const moves = [...drawer.moves, move];
  city = replay(drawer.seed, moves).city;
  held = -1;
  save({ moves });
  const now = performance.now();
  turned = now;
  if (move.do === 'build') {
    const worth = city.worth[move.at]!;
    if (!still.matches) rising.set(move.at, now);
    noise.build(worth);
    writeIn(was, id, move.at, worth);
    $('heard').textContent = `${building(id).name} built, for ${signed(worth)}. Approval’s ${city.score}. ${$('letter').textContent ?? ''}`;
  } else if (move.do === 'refuse') {
    noise.stamp();
    letter(`We regret to say that your ${building(id).name.toLowerCase()} can’t go ahead at this time, or at any other.`, 'The planning officer', '');
    $('heard').textContent = `${building(id).name} sent back.`;
  } else {
    $('over').hidden = true;
  }
  if (move.do === 'shed' && !move.keep) {
    letter('It came down in about a minute. The ox watched.', 'Enforcement', '');
    if (!still.matches) falling = now;
    noise.crash();
  }
  refresh();
  if (city.lost) later(lost, 900);
  else if (city.asking) later(ask, 1100);
  else if (done(city)) later(finish, 1100);
  else if (city.plan !== was.plan) later(memo, move.do === 'shed' && !move.keep ? 900 : move.do === 'shed' ? 0 : 1100);
}
let waiting: ReturnType<typeof setTimeout> | undefined;
/** Lets whatever’s just gone up be seen, before there’s a piece of paper over it. */
function later(what: () => void, wait: number): void {
  clearTimeout(waiting);
  const desk = $('desk');
  desk.inert = true;
  waiting = setTimeout(what, still.matches ? Math.min(wait, 300) : wait);
}
function build(at: number): void {
  decide({ do: 'build', card, at });
}
const undoable = (): boolean => {
  const last = drawer.moves.at(-1);
  if (!last || last.do === 'shed' || ending) return false;
  return drawer.moves.length > before(drawer.seed, drawer.moves, city.plan) && !city.asking;
};
function undo(): void {
  if (!undoable()) return;
  const moves = drawer.moves.slice(0, -1);
  save({ moves });
  ({ city } = replay(drawer.seed, moves));
  rising.clear();
  held = -1;
  letter('Forget I said anything.', 'The planning officer', '');
  $('heard').textContent = `Taken back. Approval’s ${city.score}.`;
  refresh();
}

/* ---- Paper ---- */
let turned = -Infinity;
let clicked = -Infinity;
// The second half of a double click belongs to whatever was there for the first.
addEventListener('click', (event) => {
  const now = performance.now();
  if (event.detail > 1 && clicked <= turned && now - turned < 400) {
    event.preventDefault();
    event.stopPropagation();
  }
  clicked = now;
}, true);
function put(name: string, big: boolean, ...inside: readonly (Node | string)[]): void {
  clearTimeout(waiting);
  const heading = make(big ? 'h1' : 'h2', { id: 'memo-name' }, name);
  $('memo').replaceChildren(heading, make('div', { id: 'memo-words' }, ...inside.slice(0, -1)), ...inside.slice(-1));
  turned = performance.now();
  $('over').hidden = false;
  $('desk').inert = true;
  $('memo').focus({ preventScroll: true });
  if ($('over').getBoundingClientRect().top < 0) scrollTo(0, 0);
}
function lift(): void {
  $('over').hidden = true;
  $('desk').inert = false;
  $('meter').hidden = false;
  turned = performance.now();
  refresh();
  $('site').scrollIntoView({ block: 'nearest' });
  buttons.find((each) => each.tabIndex === 0)?.focus({ preventScroll: true });
}
const button = (words: string, onclick: () => void, className = 'big'): HTMLButtonElement => make('button', { type: 'button', className, onclick }, words);
const row = (...inside: readonly HTMLElement[]): HTMLElement => make('div', { className: 'row' }, ...inside);
const para = (words: string, className = ''): HTMLElement => make('p', { className }, words);

/** Whatever there was to do next. */
function resume(): void {
  if (city.lost) lost();
  else if (city.asking) ask();
  else if (done(city)) finish();
  else if (drawer.moves.length > before(drawer.seed, drawer.moves, city.plan)) {
    letter(building(city.hand[card]!).pitch, 'The application', '');
    lift();
  } else memo();
}
function title(): void {
  $('meter').hidden = true;
  const started = drawer.moves.length > 0;
  put(
    'Once in Royal David’s City Council',
    true,
    para(BLURB),
    ...(drawer.built ? [para(`${drawer.built === 1 ? 'One city' : `${drawer.built} cities`} built. The best came to ${drawer.best}.`, 'small')] : []),
    row(button(started ? 'Carry on' : drawer.built ? 'Build another' : 'See the plans', resume), ...(drawer.ended.length ? [button('Where it happened', places, 'plain')] : [])),
  );
}
function memo(): void {
  const { title: name, words } = MEMOS[city.plan]!;
  card = 0;
  $('meter').hidden = false;
  refresh();
  const [first] = city.hand;
  letter(building(first!).pitch, 'The application', '');
  const fresh = BUILDINGS.filter((each) => each.from === city.plan + 1).map((each) => each.name.toLowerCase());
  put(
    name,
    false,
    para(words),
    para('The Chair', 'small'),
    ...(city.plan ? [] : [make('ul', { className: 'rules' }, ...RULES.map((each) => make('li', {}, each)))]),
    ...(city.plan && fresh.length ? [para(`New: ${fresh.join(', ')}.`, 'small')] : []),
    para(`${APPLICATIONS[city.plan]!} applications. You’ve got ${city.score} approval, and you need ${TARGETS[city.plan]!}.`),
    row(button('Start building', lift)),
  );
}
function ask(): void {
  const { plan } = city;
  $('meter').hidden = false;
  refresh();
  noise.knock();
  put(
    'About the shed',
    false,
    para(`You’ve finished ${MEMOS[plan]!.title.toLowerCase()}, with ${city.score} approval.`, 'small'),
    para(SHEDS[plan]!),
    para('Enforcement', 'small'),
    row(button('Leave it alone', () => decide({ do: 'shed', keep: true })), button(`Knock it down, for ${BRIBES[plan]!} approval`, () => decide({ do: 'shed', keep: false }), 'plain')),
  );
}
function lost(): void {
  $('meter').hidden = false;
  refresh();
  const short = TARGETS[city.plan]! - city.score;
  put(
    'Not approved',
    false,
    para(LOST[drawer.moves.length % LOST.length]!),
    para(`${MEMOS[city.plan]!.title} came to ${city.score}, which is ${short} short.`),
    row(
      button('Do this plan again', () => {
        const moves = drawer.moves.slice(0, before(drawer.seed, drawer.moves, city.plan));
        save({ moves });
        ({ city } = replay(drawer.seed, moves));
        memo();
      }),
      button('Take the last one back', () => {
        undo();
        lift();
      }, 'plain'),
      button('Start a new city', fresh, 'plain'),
    ),
  );
}
function fresh(): void {
  noise.hush();
  const again = !!ending;
  ending = null;
  document.body.classList.remove('night', 'close');
  $('night').hidden = true;
  drawer = look();
  const theirs = again && drawer.moves.length > 0;
  if (!theirs) save({ seed: Math.floor(Math.random() * 0xffffffff), moves: [] });
  ({ city } = replay(drawer.seed, drawer.moves));
  resume();
}

/* ---- The 24th ---- */
function finish(): void {
  clearTimeout(waiting);
  const at = lowliest(city);
  const id = city.plots[at]!;
  const inns = city.plots.flatMap((each, i) => (each === 'inn' ? [i] : []));
  const lines = night(id, inns.length);
  const beside = (which: number): readonly [number, number] => {
    const [x, y] = centre(which);
    return [x, y + TH * 0.95];
  };
  const [gx, gy] = centre(WIDE * WIDE - 1);
  const gate = [gx, gy + 6] as const;
  const doors = inns.length ? inns.slice(0, 3).map(beside) : [centre(near(SHED)[7]!)];
  ending = { id, at, lines, walk: [null, gate, ...doors, beside(at), beside(at)], step: 0, since: performance.now(), began: performance.now() };
  held = over = -1;
  $('over').hidden = true;
  $('desk').inert = true;
  $('meter').hidden = true;
  $('night').hidden = false;
  document.body.classList.add('night');
  scrollTo(0, 0);
  refresh();
  tell();
}
function tell(): void {
  const { lines, step } = ending!;
  turned = performance.now();
  document.body.classList.toggle('close', step === lines.length - 1);
  $('line').textContent = lines[step]!;
  $('heard').textContent = lines[step]!;
  $('on').textContent = step === lines.length - 1 ? 'In the morning' : 'Go on';
  $('on').focus({ preventScroll: true });
  if (step === lines.length - 1) noise.star();
  else if (step > 1 && step < lines.length - 2) noise.knock();
  redraw();
}
function onward(): void {
  if (!ending) return;
  if (ending.step < ending.lines.length - 1) {
    ending.step += 1;
    ending.since = performance.now();
    tell();
    return;
  }
  const { id } = ending;
  const { score } = city;
  const first = !drawer.ended.includes(id);
  // It’s only counted once, however many times it’s looked at.
  // Somebody might have started another in the meantime, which isn’t this one’s to throw away.
  const mine = drawer.seed;
  drawer = look();
  if (drawer.seed === mine) drawer = { ...drawer, moves: [], seed: Math.floor(Math.random() * 0xffffffff) };
  // Two tabs might both have been up all night with the same one.
  save({ last: mine, built: drawer.built + (drawer.last === mine ? 0 : 1), best: Math.max(drawer.best, score), ended: ENDINGS.filter((each) => each === id || drawer.ended.includes(each)) });
  $('night').hidden = true;
  noise.carol();
  morning(id, score, first);
}
/** What was decided about it afterwards. */
function morning(id: string, score: number, first: boolean): void {
  after = () => morning(id, score, first);
  put(
    'The minutes',
    false,
    make('p', { className: 'sung' }, CAROL, make('br'), verse(id)),
    para(minutes(id)),
    para(`It’s ${rank(score)}, with ${score} approval.${score >= drawer.best && drawer.built > 1 ? ' That’s your best yet.' : ''}`),
    para(`${first ? 'That’s somewhere new for it to happen. ' : ''}You’ve seen ${drawer.ended.length} of ${ENDINGS.length}.`, 'small'),
    row(button('Build another city', fresh), button('Where it happened', places, 'plain')),
  );
}
function places(): void {
  put(
    'Where it happened',
    false,
    para('It has to happen somewhere. If the shed’s gone, it’s wherever people liked least.'),
    make('ul', { className: 'places' }, ...ENDINGS.map((id) => {
      const seen = drawer.ended.includes(id);
      const item = make('li', { className: seen ? '' : 'no' });
      if (seen) item.append(thumbnail(id, 72, 66), lowly(id));
      else item.append(make('span', {}, '?'), make('span', { className: 'unseen' }, 'Not yet'));
      return item;
    })),
    row(button('Back', () => {
      if (ending) after();
      else title();
    })),
  );
}

/* ---- Hands ---- */
let touch = false;
/** Lets go of a plot that was only tapped. */
const forget = (): void => {
  if (held < 0) return;
  held = -1;
  refresh();
};
const plots = $('plots');
plots.addEventListener('pointerdown', (event) => {
  touch = event.pointerType !== 'mouse';
});
plots.addEventListener('click', (event) => {
  const { at: which } = (event.target as HTMLElement).dataset;
  if (which === undefined || !playing()) return;
  const at = Number(which);
  // A finger can’t point at something without pressing it, so the first press is only to look. event.detail is 0 from a keyboard.
  if (touch && event.detail && held !== at) {
    held = free(city, at) ? at : -1;
    refresh();
    $('heard').textContent = held < 0 ? label(at) : `${label(at)}. Press again to build.`;
    return;
  }
  if (free(city, at)) build(at);
  else $('heard').textContent = label(at);
});
plots.addEventListener('pointerover', (event) => {
  const { at } = (event.target as HTMLElement).dataset;
  over = event.pointerType === 'mouse' && at !== undefined ? Number(at) : -1;
  if (over >= 0) forget();
  redraw();
});
plots.addEventListener('pointerleave', () => {
  over = -1;
  redraw();
});
plots.addEventListener('focusin', (event) => {
  const target = event.target as HTMLElement;
  for (const each of buttons) each.tabIndex = each === target ? 0 : -1;
  if (target.matches(':focus-visible')) {
    over = Number(target.dataset.at);
    forget();
  }
  redraw();
});
plots.addEventListener('focusout', () => {
  over = -1;
  redraw();
});
plots.addEventListener('keydown', (event) => {
  const from = Number((event.target as HTMLElement).dataset.at);
  const x = from % WIDE;
  const y = Math.floor(from / WIDE);
  const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
  if (!way || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const [tx, ty] = [x + way[0]!, y + way[1]!];
  if (tx >= 0 && tx < WIDE && ty >= 0 && ty < WIDE) buttons[ty * WIDE + tx]!.focus();
});
$('approve').onclick = () => {
  if (held >= 0) build(held);
};
$('refuse').onclick = () => decide({ do: 'refuse', card });
$('back').onclick = undo;
$('on').onclick = onward;
const sound = $('sound');
const hush = (on: boolean): void => {
  noise.playing = on;
  sound.setAttribute('aria-pressed', String(on));
  write(SOUND_AS, on ? 'on' : 'off');
};
sound.setAttribute('aria-pressed', String(noise.playing));
sound.onclick = () => hush(!noise.playing);
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === 'm' || event.key === 'M') hush(!noise.playing);
  if ($('desk').inert) return;
  if (event.key === 'u' || event.key === 'U') undo();
  if (['1', '2', '3'].includes(event.key)) choose(Number(event.key) - 1);
  if (event.key === 'Escape') forget();
});
document.addEventListener('visibilitychange', () => noise.wait(document.hidden));
// Another tab’s been at the plans. This one catches up, unless it’s in the middle of the night.
addEventListener('storage', (event) => {
  if (event.key !== DRAWER_AS || ending) return;
  drawer = readDrawer(event.newValue);
  ({ city } = replay(drawer.seed, drawer.moves));
  held = -1;
  refresh();
  title();
});
new ResizeObserver(fit).observe($('site'));
void document.fonts.load('800 20px Archivo').then(refresh, () => undefined);
letter('', '', '');
refresh();
title();
