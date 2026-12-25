import { building, glass, hex, INK, plants, spot, span, sprig, sunshine, wallpaper, type Lay, type Pen, type Showing } from './art';
import { allowed, inSun, dueIn, holder, line, play, score, singing, steps, winner, other, count, SIDES, type Gift, type Leaf, type Match, type News, type Side, type Step } from './rules';
import { Noise, LONG } from './sound';
import { ALL_IVY, giftsFor, LEVELS, owed, readRecord, RECORD_AS, replay, SOUND_AS, type Level, type Record_, type Sitting } from './store';
import { think, type Wits } from './think';
import { PLANS, WAYS, go } from './wall';
import { CHORUS, DOES, FIRST, HEARINGS, HOLLYS, HOW, IVYS, LETTER, offered, OPEN, ORDER, PLANT, REMARKS, RESTS, verse, VERDICTS, type Hearing, type Verdict } from './words';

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
type Child = Node | string;
function make<K extends keyof HTMLElementTagNameMap>(tag: K, with_: Partial<HTMLElementTagNameMap[K]> & { className?: string } = {}, ...inside: readonly Child[]): HTMLElementTagNameMap[K] {
  const made = Object.assign(document.createElement(tag), with_);
  made.append(...inside);
  return made;
}

let record: Record_ = readRecord(read(RECORD_AS));
let sitting: Sitting | null = null;
let match: Match | null = null;
let roll: () => number = Math.random;
let gift: Gift | null = null;
/** Where the pointer or the keyboard is. */
let over = -1;
/** What’s waiting to happen. Leaving the wall calls it off. */
let pending: ReturnType<typeof setTimeout> | undefined;
let singer: ReturnType<typeof setTimeout> | undefined;
const noise = new Noise(read(SOUND_AS) !== 'off');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const save = (some: Partial<Record_>): void => {
  record = { ...record, ...some };
  write(RECORD_AS, JSON.stringify(record));
};
/** A hearing and open court are kept apart, so that one can wait for the other. */
const keep = (now: Sitting | null): void => save((now ?? sitting)!.hearing < 0 ? { open: now } : { sitting: now });
const yours = (side: Side): boolean => sitting?.you === side || sitting?.you === 'both';

/* ---- The wall ---- */
const picture = $<HTMLCanvasElement>('picture');
const pen = picture.getContext('2d')!;
const stones = $('stones');
let lay: Lay = { size: 20, left: 0, top: 0 };
let backdrop: HTMLCanvasElement | null = null;
interface Change {
  readonly from: Leaf;
  readonly to: Leaf;
  readonly at: number;
}
const changes = new Map<number, Change>();
const GROW = 420;
let frame = 0;
const redraw = (): void => {
  frame ||= requestAnimationFrame(draw);
};
const AROUND = 1.1;
function fit(): void {
  if (!match) return;
  const [across, down] = span(match.wall);
  const shape = (across + AROUND * 2) / (down + AROUND * 2 + 0.2);
  $('wall').style.setProperty('--shape', shape.toFixed(4));
  const { width, height } = $('wall').getBoundingClientRect();
  if (!width) return;
  const dots = Math.min(2.5, devicePixelRatio || 1);
  picture.width = Math.round(width * dots);
  picture.height = Math.round(height * dots);
  const size = picture.width / (across + AROUND * 2);
  lay = { size, left: AROUND * size, top: (AROUND + 0.2) * size };
  backdrop = document.createElement('canvas');
  backdrop.width = picture.width;
  backdrop.height = picture.height;
  building(backdrop.getContext('2d')!, match.wall, lay);
  draw();
}
const spring = (part: number): number => (part <= 0 ? 0 : part >= 1 ? 1 : 1 + 1.9 * (part - 1) ** 3 + 0.9 * (part - 1) ** 2);
function showing(at: number, now: number): Showing {
  const change = changes.get(at);
  const kind = match!.leaves[at]!;
  if (!change) return { kind, grown: 1, flip: 1 };
  const part = Math.max(0, (now - change.at) / GROW);
  if (!change.from) return { kind: change.to, grown: spring(part), flip: 1 };
  if (!change.to) return { kind: change.from, grown: Math.max(0, 1 - part), flip: 1 };
  return { kind: part < 0.5 ? change.from : change.to, grown: 1, flip: Math.max(0.05, Math.abs(Math.cos(part * Math.PI))) };
}
/** The step a stone stands for, with whatever verse is out. */
function stepAt(at: number): Step | null {
  if (!match || match.over || !yours(match.turn)) return null;
  if (gift === 'line') {
    // A line’s chosen by where it gets to, and the longest one that gets there.
    let top: { step: Step; long: number } | null = null;
    for (const step of steps(match, ['line'])) {
      if (step.gift !== 'line') continue;
      const cells = line(match, step.at, step.way!);
      if (cells.at(-1) === at && cells.length > (top?.long ?? 0)) top = { step, long: cells.length };
    }
    return top?.step ?? null;
  }
  const step: Step = gift ? { at, gift } : { at };
  return allowed(match, step) ? step : null;
}
let options = new Set<number>();
function draw(): void {
  frame = 0;
  if (!match || $('court').hidden) return;
  const now = performance.now();
  const time = still.matches ? 0 : now / 1000;
  for (const [at, change] of changes) if (now >= change.at + GROW) changes.delete(at);
  const { wall } = match;
  pen.clearRect(0, 0, picture.width, picture.height);
  if (backdrop) pen.drawImage(backdrop, 0, 0);
  if (!match.over) sunshine(pen, match, lay);
  for (const side of SIDES) {
    pen.strokeStyle = side === 'ivy' ? '#a4362b' : '#4c6b1f';
    pen.lineWidth = lay.size * 0.09;
    for (const at of match.shut[side]) {
      if (match.leaves[at]) continue;
      const [x, y] = spot(wall, at, lay);
      const d = lay.size * 0.3;
      pen.beginPath();
      for (const way of [-1, 1]) {
        pen.moveTo(x - d * way, y - d);
        pen.lineTo(x + d * way, y + d);
      }
      pen.stroke();
    }
  }
  wall.panes.forEach((pane, i) => glass(pen, wall, pane, lay, holder(match!, i), time, !match!.over && singing(match!) === i));
  const mine = match.turn;
  const live = !match.over && yours(mine) && !pending;
  if (live) {
    for (const at of options) {
      const [x, y] = spot(wall, at, lay);
      if (match.leaves[at]) {
        const ring = new Path2D();
        hex(ring, x, y, lay.size * 0.86);
        pen.strokeStyle = '#e2b13c';
        pen.lineWidth = lay.size * 0.16;
        pen.stroke(ring);
        continue;
      }
      pen.beginPath();
      pen.arc(x, y, lay.size * (gift ? 0.24 : 0.17), 0, 7);
      pen.fillStyle = mine === 'ivy' ? '#5d7a2c' : '#1f5a49';
      pen.fill();
    }
  }
  plants(pen, wall, lay, (at) => showing(at, now), match.kept);
  if (live && over >= 0) preview(over);
  if (document.activeElement?.parentElement === stones && document.activeElement.matches(':focus-visible')) {
    const [x, y] = spot(wall, Number((document.activeElement as HTMLElement).dataset.at), lay);
    const ring = new Path2D();
    hex(ring, x, y, lay.size * 0.94);
    for (const [colour, wide] of [[INK, 0.3], ['#ffd457', 0.16]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = lay.size * wide;
      pen.stroke(ring);
    }
  }
  if (changes.size || (singing(match) >= 0 && !match.over && !still.matches)) redraw();
}
/** What growing here would do. */
function preview(at: number): void {
  const step = stepAt(at);
  if (!step || !match) return;
  const { match: after } = play(match, step, () => 0);
  const grown = step.gift === 'line' ? line(match, step.at, step.way!) : [step.at];
  pen.save();
  pen.globalAlpha = 0.62;
  for (const each of grown) sprig(pen, match.turn, ...spot(match.wall, each, lay), lay.size, each);
  pen.restore();
  const them = other(match.turn);
  match.leaves.forEach((leaf, i) => {
    if (leaf !== them || after.leaves[i] !== match!.turn || grown.includes(i)) return;
    const ring = new Path2D();
    hex(ring, ...spot(match!.wall, i, lay), lay.size * 0.84);
    pen.strokeStyle = '#e2b13c';
    pen.lineWidth = lay.size * 0.17;
    pen.stroke(ring);
  });
}

/* ---- The stones, as buttons ---- */
let buttons: (HTMLButtonElement | null)[] = [];
function lay_out(): void {
  const { wall } = match!;
  const [across, down] = span(wall);
  const [w, h] = [across + AROUND * 2, down + AROUND * 2 + 0.2];
  buttons = wall.wallAt.map((is, at) => {
    if (!is) return null;
    const [x, y] = spot(wall, at, { size: 1, left: AROUND, top: AROUND + 0.2 });
    const button = make('button', { type: 'button', tabIndex: -1 });
    button.dataset.at = String(at);
    button.style.cssText = `left:${((x - Math.sqrt(3) / 2) / w) * 100}%;top:${((y - 1) / h) * 100}%;width:${(Math.sqrt(3) / w) * 100}%;height:${(2 / h) * 100}%`;
    return button;
  });
  stones.replaceChildren(...buttons.filter((each) => each !== null));
  const first = buttons[wall.starts[match!.turn][0]!];
  if (first) first.tabIndex = 0;
}
function label(at: number): string {
  const { wall, leaves, kept } = match!;
  const row = Math.floor(at / wall.wide) + 1;
  const place = `Line ${row}, stone ${at % wall.wide + 1}`;
  const leaf = leaves[at];
  const near = wall.next[at]!;
  const touching = (side: Side): number => count(match!, near, side);
  const window = wall.panes
    .flatMap((pane, i) => {
      if (!pane.round.includes(at)) return [];
      const side = holder(match!, i);
      return [`, beside window ${i + 1} (${side ? `the ${side}’s` : 'nobody’s'}${pane.worth > 1 ? `, worth ${pane.worth}` : ''}${!match!.over && singing(match!) === i ? ', singing' : ''})`];
    })
    .join('');
  const here = match!.over || leaf ? '' : `${inSun(match!, at) ? ', in the sun' : ''}${match!.shut[match!.turn].includes(at) ? ', but you can’t grow here this turn' : ''}`;
  const what = leaf ? (leaf === 'mistletoe' ? 'mistletoe' : `${leaf}${kept.includes(at) ? ' that can’t be turned' : `, touching ${touching(other(leaf))} of the ${other(leaf)}’s`}`) : 'bare';
  return `${place}: ${what}${here}${window}${options.has(at) ? '. You can choose this' : ''}`;
}
/** The stone the keyboard would go to. */
const stone = (): HTMLElement | null => buttons.find((each) => each?.tabIndex === 0) ?? null;
const STOP: Step = { at: 0, rest: true };
const resting = (): boolean => !!match && !pending && yours(match.turn) && allowed(match, STOP);
function refresh(): void {
  if (!match) return;
  const now = match;
  options = new Set(now.over || !yours(now.turn) || pending ? [] : buttons.flatMap((button, at) => (button && stepAt(at) ? [at] : [])));
  buttons.forEach((button, at) => {
    if (!button) return;
    button.setAttribute('aria-label', label(at));
    button.setAttribute('aria-disabled', String(!options.has(at)));
    button.classList.toggle('can', options.has(at));
  });
  for (const side of SIDES) {
    $(`${side}-score`).textContent = String(score(now, side));
    const list = $(`${side}-gifts`);
    const held = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.gift : undefined;
    const had = sitting!.gifts[side];
    const names = side === 'ivy' ? IVYS : HOLLYS;
    list.replaceChildren(
      ...names.filter((each) => had.includes(each.gift)).map((each) => {
        const spent = !now.gifts[side].includes(each.gift);
        const inside = [make('b', {}, each.name), spent ? 'Used.' : DOES[each.gift]];
        if (!yours(side)) return make('li', {}, make('div', { className: `gift${spent ? ' used' : ''}` }, ...inside));
        const button = make('button', { type: 'button', className: `gift${spent ? ' used' : ''}`, disabled: spent || now.over || now.turn !== side || !!pending }, ...inside);
        button.dataset.gift = each.gift;
        button.setAttribute('aria-pressed', String(gift === each.gift && now.turn === side));
        button.onclick = () => pick(each.gift);
        return make('li', {}, button);
      }),
    );
    if (held && had.includes(held as Gift) && !document.activeElement?.matches('[data-gift]')) (list.querySelector<HTMLElement>(`[data-gift="${held}"]:not(:disabled)`) ?? stone())?.focus({ preventScroll: true });
  }
  $('ivy-side').classList.toggle('bare', !sitting!.gifts.ivy.length);
  const due = dueIn(now);
  const what = now.wall.quirk === 'organ' ? 'The organ plays' : 'The deer come';
  $('rule').textContent = now.over ? '' : due ? `${what} ${due === 1 ? 'after this round' : `in ${due} rounds`}` : now.wall.quirk === 'sun' ? 'The first leaf in the sun is free' : singing(now) >= 0 ? 'The glowing window’s singing' : '';
  const back = $<HTMLButtonElement>('back');
  const was = document.activeElement;
  back.disabled = !undoable();
  $('rest').hidden = !resting();
  if ((was === back && back.disabled) || (was === $('rest') && $('rest').hidden)) stone()?.focus({ preventScroll: true });
  const turn = sitting!.you === 'both' ? `${PLANT[now.turn]}: ` : '';
  $('status').textContent = now.over ? verdictLine() : !yours(now.turn) ? `The ${now.turn}’s growing.` : gift ? HOW[gift] : resting() ? `${turn}there’s nowhere to grow next to your own. Use a verse, or leave it there.` : `${turn}${['no leaves', 'one leaf', 'two leaves', 'three leaves', 'four leaves'][now.left] ?? 'more leaves'} to grow${turn ? '' : ', next to your own'}.`;
  $('status').textContent = $('status').textContent.replace(/^./, (first) => first.toUpperCase());
  redraw();
}
function verdictLine(): string {
  const side = winner(match!);
  const [ivy, holly] = [score(match!, 'ivy'), score(match!, 'holly')];
  const tied = ivy === holly ? (count(match!, match!.leaves.map((_, i) => i), 'ivy') === count(match!, match!.leaves.map((_, i) => i), 'holly') ? ' It was level, so it stays with the holly.' : ' It was level, so it went on leaves.') : '';
  return `The ${side} has it, ${Math.max(ivy, holly)} to ${Math.min(ivy, holly)}.${tied}`;
}

/* ---- Taking turns ---- */
const chance = <T>(from: readonly T[]): T => from[Math.floor(Math.random() * from.length)]!;
let said = '';
function say(kind: keyof typeof REMARKS): void {
  if (sitting?.you !== 'ivy') return;
  const fresh = REMARKS[kind].filter((each) => each !== said);
  said = chance(fresh);
  $('says').textContent = said;
}
function tell(news: readonly News[]): string {
  const bits: string[] = [];
  for (const each of news) {
    if (each.kind === 'grew') bits.push(`The ${each.side} grew ${each.cells.length > 1 ? `${each.cells.length} leaves` : `at line ${Math.floor(each.cells[0]! / match!.wall.wide) + 1}, stone ${(each.cells[0]! % match!.wall.wide) + 1}`}.`);
    if (each.kind === 'turned') bits.push(`${each.cells.length > 1 ? `${each.cells.length} leaves` : 'A leaf'} turned to ${each.side}.`);
    if (each.kind === 'warmed') bits.push('The sun made that one free.');
    if (each.kind === 'deer') bits.push(each.cells.length ? `The deer ate ${each.cells.length === 1 ? 'a leaf' : `${each.cells.length} leaves`}.` : 'The deer came, but there was nothing to eat.');
    if (each.kind === 'organ') bits.push(each.cells.length ? `The organ shook off ${each.cells.length === 1 ? 'a leaf' : `${each.cells.length} leaves`}.` : 'The organ played, and everybody held on.');
    if (each.kind === 'sang') bits.push(each.side ? `The window sang for the ${each.side}. That’s a point.` : 'The window sang, but nobody had it.');
    if (each.kind === 'mistletoe') bits.push('Some mistletoe turned up.');
    if (each.kind === 'settled') bits.push('The rest of the wall’s settled.');
  }
  return bits.join(' ');
}
let notice: ReturnType<typeof setTimeout> | undefined;
function perform(before: Match, news: readonly News[]): void {
  const now = performance.now();
  const when = new Map<number, number>();
  let late = 0;
  const quick = still.matches ? 0 : 1;
  for (const each of news) {
    const cells = 'cells' in each ? each.cells : 'at' in each && each.kind === 'mistletoe' ? [each.at] : [];
    if (each.kind !== 'grew' && each.kind !== 'turned' && each.kind !== 'warmed') late = Math.max(late, 380);
    cells.forEach((at, i) => when.set(at, now + quick * (late + i * (each.kind === 'settled' ? 45 : 90))));
    if (each.kind === 'grew') late += cells.length * 90 + 120;
    const wall = before.wall;
    if (each.kind === 'grew') noise.grow(1 - Math.floor(cells[0]! / wall.wide) / wall.high, each.side === 'holly');
    if (each.kind === 'turned') noise.turn(cells.length, each.side === 'holly');
    if (each.kind === 'deer') noise.deer();
    if (each.kind === 'organ') noise.organ();
    if (each.kind === 'sang') noise.sing(each.pane);
  }
  match!.leaves.forEach((leaf, at) => {
    const from = before.leaves[at]!;
    if (leaf !== from) changes.set(at, { from, to: leaf, at: quick ? (when.get(at) ?? now) : now - GROW });
  });
}
/** What’s been said since whoever’s turn it is started, so that nothing’s talked over. */
let heard = '';
let spoke: Side | null = null;
function hear_(words: string, side: Side): void {
  heard = words.trim();
  spoke = side;
  const now = match!;
  const left = ['', 'One leaf', 'Two leaves', 'Three leaves', 'Four leaves'][now.left] ?? 'More leaves';
  const go_ = now.over || !yours(now.turn) ? '' : ` ${sitting!.you === 'both' ? `${PLANT[now.turn]}’s turn` : 'Your turn'}: ${resting() ? 'nowhere to grow next to your own' : `${left.toLowerCase()} to grow`}. Ivy ${score(now, 'ivy')}, holly ${score(now, 'holly')}.`;
  $('heard').textContent = `${heard}${go_}`;
}
function take(step: Step): void {
  if (!match || !sitting) return;
  const before = match;
  const { match: after, news } = play(before, step, roll);
  match = after;
  gift = null;
  sitting = { ...sitting, steps: [...sitting.steps, step] };
  if (step.gift) noise.gift();
  perform(before, news);
  hear_(`${before.turn === spoke ? heard : ''} ${step.rest ? `The ${before.turn} left it there.` : tell(news)}`, before.turn);
  const turned = news.some((each) => each.kind === 'turned');
  if (step.gift && !yours(before.turn)) say('gift');
  else if (turned) say(before.turn === 'ivy' ? 'turned' : 'turning');
  else if (after.turn === 'ivy' && before.turn === 'holly' && Math.random() < 0.4) {
    const lead = score(after, 'holly') - score(after, 'ivy');
    say(lead > 1 ? 'ahead' : lead < -1 ? 'behind' : 'quiet');
  }
  clearTimeout(notice);
  const big = news.filter((each) => ['deer', 'organ', 'sang', 'mistletoe', 'settled'].includes(each.kind));
  keep(after.over ? null : sitting);
  settle(big.length ? 2300 : 0);
  if (big.length && !after.over) {
    const words = tell(big);
    $('status').textContent = words;
    notice = setTimeout(refresh, 2600);
  }
}
/** Sees whose go it is, once anything’s changed. */
function settle(linger = 0): void {
  clearTimeout(pending);
  pending = undefined;
  if (!match || !sitting) return;
  if (match.over) {
    finish();
    return;
  }
  if (!yours(match.turn)) {
    const busy = changes.size ? 900 : 700;
    pending = setTimeout(() => {
      pending = undefined;
      if (!match || !sitting || match.over || yours(match.turn)) return;
      const step = think(match, wits(sitting));
      if (step) take(step);
    }, Math.max(linger, still.matches ? 450 : busy));
  }
  refresh();
}
const WITS: readonly Wits[] = [
  { ideas: 1, ahead: false, muddle: 2.4 },
  { ideas: 1, ahead: false, muddle: 1.3 },
  { ideas: 1, ahead: false, muddle: 0.5 },
  { ideas: 3, ahead: true, muddle: 1.2 },
  { ideas: 5, ahead: true, muddle: 0.7 },
  { ideas: 8, ahead: true, muddle: 0.25 },
];
function wits({ hearing, level }: Sitting): Wits {
  const base = hearing < 0 ? 3 : [0, 1, 2, 2, 3, 4][hearing]!;
  return WITS[Math.max(0, Math.min(5, base + (level === 'gentle' ? -2 : level === 'fierce' ? 2 : 0)))]!;
}
function pick(which: Gift): void {
  if (!match || pending || !yours(match.turn) || !match.gifts[match.turn].includes(which)) return;
  if (which === 'more') {
    take({ at: match.wall.wallAt.indexOf(true), gift: which });
    return;
  }
  gift = gift === which ? null : which;
  refresh();
  if (gift && !options.size) {
    gift = null;
    refresh();
    $('status').textContent = 'There’s nowhere to use that just now.';
  }
  $('heard').textContent = $('status').textContent;
  if (gift) $('wall').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
}
function press(at: number): void {
  if (pending) return;
  const step = stepAt(at);
  if (step) take(step);
  else if (match && !match.over && yours(match.turn)) $('heard').textContent = `You can’t choose that. ${label(at)}`;
}
/** How many steps are left if you take back your last leaf, and anything the other plant’s done since, or -1. */
function backTo(): number {
  if (!sitting || !match || match.over || pending || !yours(match.turn)) return -1;
  const { steps: all } = sitting;
  for (let many = all.length - 1; many >= 0; many -= 1) {
    const { match: then } = replay({ ...sitting, steps: all.slice(0, many) });
    if (yours(then.turn)) return many;
  }
  return -1;
}
const undoable = (): boolean => !!sitting?.steps.length && backTo() >= 0;
function takeBack(): void {
  const many = backTo();
  if (many < 0 || !sitting) return;
  sitting = { ...sitting, steps: sitting.steps.slice(0, many) };
  const before = match!;
  ({ match, roll } = replay(sitting));
  gift = null;
  clearTimeout(notice);
  const now = performance.now();
  changes.clear();
  match.leaves.forEach((leaf, at) => {
    if (leaf !== before.leaves[at]) changes.set(at, { from: before.leaves[at]!, to: leaf, at: still.matches ? now - GROW : now });
  });
  keep(sitting);
  hear_('Taken back.', match.turn);
  spoke = null;
  settle();
}

/* ---- Sitting down and getting up ---- */
function show(what: 'paper' | 'court'): void {
  $('paper').hidden = what !== 'paper';
  $('court').hidden = what !== 'court';
  $('open-carol').hidden = what !== 'paper';
  scrollTo(0, 0);
}
function sit(next: Sitting): void {
  clearTimeout(pending);
  clearTimeout(notice);
  pending = undefined;
  noise.hush();
  clearTimeout(singer);
  sitting = next;
  ({ match, roll } = replay(next));
  gift = null;
  over = -1;
  said = '';
  changes.clear();
  keep(next);
  spoke = null;
  const plan = PLANS.findIndex(({ id }) => id === next.wall);
  $('wall-name').textContent = HEARINGS[plan]!.name;
  $('ivy-name').textContent = next.you === 'ivy' ? 'You, the ivy' : 'The ivy';
  $('holly-name').textContent = next.you === 'holly' ? 'You, the holly' : 'The holly';
  $('says').textContent = next.you === 'ivy' ? (next.steps.length ? 'Oh, you’re back. I kept your place.' : 'After you.') : next.you === 'holly' ? 'The ivy isn’t speaking to you.' : '';
  $('heard').textContent = '';
  $('onward').hidden = true;
  $('court').classList.toggle('both', next.you === 'both');
  $('back').hidden = false;
  $('stop').hidden = false;
  lay_out();
  show('court');
  fit();
  settle();
  $('wall-name').focus({ preventScroll: true });
}
const seed = (): number => Math.floor(Math.random() * 0xffffffff);
const hear = (hearing: number): Sitting => ({ wall: PLANS[hearing]!.id, mistletoe: false, hearing, you: 'ivy', level: record.level, gifts: giftsFor(hearing, record.verses), seed: seed(), steps: [] });
function finish(): void {
  const side = winner(match!);
  const now = sitting!;
  const { hearing } = now;
  const won = now.you === 'both' || side === now.you;
  if (won && hearing >= 0) save({ won: Math.max(record.won, hearing + 1) });
  if (won && hearing < 0 && now.you !== 'both') save({ appeals: record.appeals + 1 });
  refresh();
  singer = setTimeout(() => noise.end(won), still.matches ? 0 : 700);
  if (now.you === 'ivy') $('says').textContent = hearing >= 0 ? HEARINGS[hearing]![won ? 'won' : 'lost'] : won ? 'That’s one more to you. You’re getting good.' : 'Sorry. I get carried away.';
  if (now.you === 'holly') $('says').textContent = won ? 'The ivy says it wasn’t trying.' : 'The ivy’s being quite smug about it.';
  $('rest').hidden = true;
  $('heard').textContent = `${heard} ${verdictLine()} ${$('says').textContent ?? ''}`;
  $('back').hidden = true;
  $('stop').hidden = true;
  const onward = $('onward');
  onward.hidden = false;
  onward.textContent = hearing < 0 ? 'Back to open court' : !won ? 'Try it again' : hearing === 5 ? 'Hear the judgment' : owed(record) ? 'Write yourself a verse' : 'Next, please';
  onward.onclick = () => {
    stand();
    if (hearing < 0) open(now);
    else if (!won) sit(hear(hearing));
    else next();
  };
  onward.focus({ preventScroll: true });
}
function stand(): void {
  clearTimeout(pending);
  clearTimeout(notice);
  clearTimeout(singer);
  pending = undefined;
  sitting = null;
  match = null;
}

/* ---- Papers ---- */
const paper = $('paper');
let laid = 0;
function lay_down(where: string, ...inside: readonly Child[]): void {
  laid = performance.now();
  clearTimeout(singer);
  noise.hush();
  paper.replaceChildren(...inside);
  $('where').textContent = '';
  paper.setAttribute('aria-label', where);
  show('paper');
  paper.focus({ preventScroll: true });
}
const button = (text: string, onclick: () => void, className = 'big'): HTMLButtonElement => make('button', { type: 'button', className, onclick }, text);
function face(on: HTMLCanvasElement, side: Side): void {
  const at = on.getContext('2d')!;
  const { width } = on;
  at.clearRect(0, 0, width, width);
  at.beginPath();
  at.arc(width / 2, width / 2, width * 0.47, 0, 7);
  at.fillStyle = side === 'ivy' ? '#e3cf97' : '#d9b9a0';
  at.fill();
  at.lineWidth = width * 0.03;
  at.strokeStyle = INK;
  at.stroke();
  sprig(at, side, width / 2, width * 0.6, width * 0.44, side === 'ivy' ? 6 : 2);
  for (const way of [-1, 1]) {
    at.beginPath();
    at.arc(width * (0.5 + way * 0.115), width * 0.4, width * 0.09, 0, 7);
    at.fillStyle = '#fffaea';
    at.fill();
    at.lineWidth = width * 0.022;
    at.stroke();
    at.beginPath();
    // The holly looks at you. The ivy looks at the holly.
    at.arc(width * (0.5 + way * 0.115 + (side === 'ivy' ? 0.035 : 0)), width * (side === 'ivy' ? 0.4 : 0.42), width * 0.042, 0, 7);
    at.fillStyle = INK;
    at.fill();
    if (side !== 'ivy') continue;
    at.beginPath();
    at.moveTo(width * (0.5 + way * 0.22), width * 0.27);
    at.lineTo(width * (0.5 + way * 0.04), width * 0.33);
    at.lineWidth = width * 0.035;
    at.lineCap = 'round';
    at.stroke();
  }
}
const WREN = `<svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="36" fill="#a9b9b4" stroke="${INK}" stroke-width="2"/><g stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M57 45l12-20-17 9z" fill="#7a4a26"/><path d="M14 42c2-15 16-21 27-13 9 6 17 8 17 18 0 10-9 15-19 15-15 0-24-8-25-20z" fill="#a0673a"/><path d="M21 52c6 8 22 9 28 1-7-7-20-9-28-1z" fill="#ecd9b4"/><path d="M15 38L4 40l11 5z" fill="#e2b13c"/><path d="M14 33c-1-12 9-19 19-16 9 2 12 10 10 17 3 3 3 8 0 10-2 3-6 2-7-1-2-3 0-6-1-9-7-2-14-2-21-1z" fill="#f4f1e6"/><path d="M34 58v7m-3 1h7M43 58v7m-3 1h7" fill="none"/></g><path d="M35 37q4 1 7 0M36 42q3 1 6 0M20 24q5-3 9 0M31 22q5-1 8 3" fill="none" stroke="${INK}" stroke-width="1.400"/><circle cx="23" cy="38" r="2.600" fill="${INK}"/></svg>`;
function speech(who: 'wren' | 'holly', words: string): HTMLElement {
  const box = make('div', { className: 'speech' });
  if (who === 'wren') box.innerHTML = WREN;
  else {
    const canvas = make('canvas', { width: 160, height: 160 });
    canvas.setAttribute('aria-hidden', 'true');
    face(canvas, 'holly');
    box.append(canvas);
  }
  box.append(make('p', {}, make('span', { className: 'unseen' }, who === 'wren' ? 'Mr Justice Wren: ' : 'The holly: '), words));
  return box;
}
const list = (className: string, items: readonly Child[]): HTMLElement => make('ul', { className }, ...items.map((item) => (item instanceof HTMLLIElement ? item : make('li', {}, item))));
function radios<T extends string>(name: string, asks: string, from: readonly (readonly [T, string])[], now: T, change: (to: T) => void): HTMLElement {
  return make('fieldset', {}, make('legend', {}, asks), make('div', { className: 'picks' }, ...from.map(([value, text]) => make('label', {}, make('input', { type: 'radio', name, value, checked: value === now, onchange: () => change(value) }), make('span', {}, text)))));
}
const LEVEL_NAMES: Readonly<Record<Level, string>> = { gentle: 'Goes easy', fair: 'Plays fair', fierce: 'Means it' };
const levels = (): HTMLElement => radios('level', 'The holly', LEVELS.map((each) => [each, LEVEL_NAMES[each]] as const), record.level, (level) => save({ level }));

function title(): void {
  const { won, sitting: left, open: half, verdict } = record;
  const done = verdict !== null;
  const h1 = make('h1');
  h1.innerHTML = 'The Holly <i>v.</i><br>The Ivy';
  const going = left ? `Carry on at ${HEARINGS[left.hearing]!.name}` : won === 0 ? 'Begin the hearing' : owed(record) ? 'Write yourself a verse' : won < 6 ? `On to ${HEARINGS[won]!.name}` : done ? 'Open court' : 'Hear the judgment';
  lay_down(
    'The Holly v. The Ivy',
    h1,
    make('p', { className: 'initial' }, done ? 'The ivy’s in the carol now, and the case is closed. The court’s still sitting, because nobody’s told it to go home.' : 'The holly gets four whole verses, about its blossom, its berry, its prickle and its bark. The ivy gets the first line, and then nobody mentions it again. You’re the ivy, and you’re taking it to court.'),
    make('p', { className: 'small' }, done ? 'Any wall, either plant, on your own or with somebody.' : won ? `${won} of 6 hearings won.` : 'It was your idea to sue, and its name still went first.'),
    make('div', { className: 'row' }, button(going, () => (left ? sit(left) : next())), ...(half ? [button('Carry on in open court', () => sit(half), 'ribbon')] : []), ...(done ? [button('Hear the ending again', judgment, 'ribbon')] : [button('Open court', () => open(), 'ribbon')])),
  );
}
/** Whatever comes after what’s been done so far. */
function next(): void {
  if (owed(record)) write_verse();
  else if (record.won < 6) brief(record.won);
  else if (!record.verdict) judgment();
  else open();
}
const NUMBER = ['first', 'second', 'third', 'fourth', 'fifth', 'last'] as const;
function brief(hearing: number): void {
  const { name, line: sung, wren, holly, rule }: Hearing = HEARINGS[hearing]!;
  const rules = hearing === 0 ? ['Each turn, grow two leaves next to your own. The first turn’s just one.', 'A window belongs to whoever has the most leaves round it. One with a 2 on it counts twice.', 'If you grow next to one of theirs and that makes three of yours touching it, it turns into yours. It works the other way too.', 'It’s over when there’s nothing left to argue about.'] : [rule];
  const theirs = HOLLYS[hearing - 1];
  if (theirs) rules.push(`The holly’s got its ${theirs.name.toLowerCase()} this time. ${DOES[theirs.gift]}`);
  const mine = record.verses[hearing - 1];
  if (mine) rules.push(`You’ve got your ${verse(mine).name.toLowerCase()}. ${DOES[verse(mine).gift]}`);
  if (hearing === 1) rules.push('Each verse works once a wall.');
  lay_down(name, make('p', { className: 'small' }, `The ${NUMBER[hearing]!} hearing: “${sung}”`), make('h2', {}, name), speech('wren', wren), speech('holly', holly), list('rules', rules), levels(), button('Start growing', () => sit(hear(hearing))));
}
/** Too soon to have been read, so it’s the end of a double click. These can’t be changed afterwards. */
const hasty = (): boolean => performance.now() - laid < 450;
function write_verse(): void {
  const from = offered(record.verses);
  lay_down(
    'A verse for the ivy',
    make('p', { className: 'small' }, `Verse ${record.verses.length + 1} of 4`),
    make('h2', {}, 'A verse for the ivy'),
    make('p', {}, record.verses.length === 3 ? 'You won, so you can put one more in the carol. Choose from the ones you left out. Whatever you say about yourself will be true from now on.' : 'You won, so you can put a verse in the carol. Whatever you say about yourself will be true from now on.'),
    make('div', { className: 'verses' }, ...from.map((each) => {
      const choose = make('button', { type: 'button', className: 'verse' }, make('span', {}, each.lines[0]), make('span', {}, each.lines[1]), make('b', {}, `${each.name}. ${DOES[each.gift]}`));
      choose.onclick = () => {
        if (hasty() || !owed(record) || record.verses.includes(each.id)) return;
        save({ verses: [...record.verses, each.id] });
        noise.gift();
        next();
      };
      return choose;
    })),
  );
}
function judgment(): void {
  const say_ = (from: 'wren' | 'holly', words: string): HTMLElement => speech(from, words);
  lay_down(
    'Judgment',
    make('p', { className: 'small' }, 'In the matter of the holly and the ivy'),
    make('h2', {}, 'Judgment'),
    say_('wren', ORDER.first),
    say_('wren', ORDER.tree),
    say_('holly', ORDER.holly),
    make('h3', {}, 'What will you do with the crown?'),
    make('div', { className: 'verses' }, ...(Object.keys(VERDICTS) as Verdict[]).map((each) => {
      const { name, lines } = VERDICTS[each];
      const choose = make('button', { type: 'button', className: 'verse' }, make('b', {}, name), make('span', {}, lines[0]), make('span', {}, lines[1]));
      choose.onclick = () => {
        if (hasty()) return;
        save({ verdict: each });
        carol(true);
      };
      return choose;
    })),
  );
}
let stopSinging = (): void => undefined;
function carol(ending = false): void {
  const { verses, verdict } = record;
  const items: HTMLLIElement[] = [make('li', {}, make('p', {}, FIRST[0]), make('p', {}, FIRST[1]))];
  HOLLYS.forEach((theirs, i) => {
    items.push(make('li', {}, make('p', {}, theirs.lines.join(' ')), make('p', {}, RESTS[theirs.id]!)));
    const mine = verses[i];
    items.push(mine ? make('li', { className: 'ivys' }, ...verse(mine).lines.map((each) => make('p', {}, each))) : make('li', { className: 'none' }, 'Nothing about the ivy here.'));
  });
  if (verdict) items.push(make('li', { className: 'ivys' }, ...VERDICTS[verdict].lines.map((each) => make('p', {}, each))));
  const sung = items.filter((each) => !each.classList.contains('none'));
  let at = -1;
  const sing = make('button', { type: 'button', className: 'big' }, 'Sing it');
  const stop = (): void => {
    clearTimeout(singer);
    noise.hush();
    at = -1;
    items.forEach((each) => each.classList.remove('now'));
    sing.textContent = 'Sing it';
  };
  stopSinging = () => {
    if (at >= 0) stop();
  };
  const on = (): void => {
    at += 1;
    items.forEach((each) => each.classList.remove('now'));
    const now = sung[at];
    if (!now) {
      stop();
      return;
    }
    now.classList.add('now');
    now.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
    noise.carol(at);
    singer = setTimeout(on, LONG * 1000 + 350);
  };
  sing.onclick = () => {
    if (at >= 0) stop();
    else {
      sing.textContent = 'Stop';
      on();
    }
  };
  lay_down(
    'The carol',
    make('h2', {}, verdict ? 'The holly and the ivy' : 'The carol so far'),
    ...(ending && verdict ? [speech('holly', VERDICTS[verdict].holly)] : []),
    make('div', { className: 'row' }, sing, button(ending ? 'Is that everybody?' : 'Back', ending ? letter : title, 'ribbon')),
    list('carol', items),
    make('p', { className: 'small' }, CHORUS),
  );
}
function letter(): void {
  lay_down('A letter', make('p', { className: 'small' }, 'This has just come in, by hand'), make('div', { className: 'letter' }, ...LETTER.map((each) => make('p', {}, each))), speech('wren', 'Oh, for goodness’ sake.'), make('p', {}, 'There’s mistletoe in open court now, if you’ll have it.'), make('div', { className: 'row' }, button('Go to open court', () => open()), button('Not today', title, 'ribbon')));
}
let court: { wall: string; you: Sitting['you']; mistletoe: boolean } = { wall: PLANS[0]!.id, you: 'both', mistletoe: false };
function open(last?: Sitting): void {
  if (last) court = { wall: last.wall, you: last.you, mistletoe: last.mistletoe };
  const upTo = Math.max(1, Math.min(6, record.won + 1));
  const rule = make('p', { className: 'small' });
  const holly = levels();
  const about = (): void => {
    const plan = PLANS.find(({ id }) => id === court.wall)!;
    rule.textContent = court.mistletoe ? OPEN.mistletoe : OPEN[plan.quirk];
    rule.hidden = !rule.textContent;
    holly.hidden = court.you === 'both';
    holly.querySelector('legend')!.textContent = court.you === 'holly' ? 'The ivy' : 'The holly';
  };
  const mistletoe = record.verdict ? [radios('mistletoe', 'Mistletoe', [['no', 'Not today'], ['yes', 'Let it in']], court.mistletoe ? 'yes' : 'no', (to) => {
    court.mistletoe = to === 'yes';
    about();
  })] : [];
  about();
  lay_down(
    'Open court',
    make('h2', {}, 'Open court'),
    make('p', {}, 'Everybody has all four of their verses, and nothing here goes in the carol.'),
    radios('you', 'Who’s playing?', [['both', 'Two people'], ['ivy', 'You’re the ivy'], ['holly', 'You’re the holly']], court.you, (you) => {
      court.you = you;
      about();
    }),
    radios('wall', record.won < 5 ? 'Which wall? There are more once you’ve got to them.' : 'Which wall?', PLANS.slice(0, upTo).map(({ id }, i) => [id, HEARINGS[i]!.name] as const), court.wall, (wall) => {
      court.wall = wall;
      about();
    }),
    ...mistletoe,
    holly,
    rule,
    make('div', { className: 'row' }, button('Start growing', () => {
      const own = record.verses.map((id) => verse(id).gift);
      const ivy = [...own, ...ALL_IVY.filter((each) => !own.includes(each) && each !== 'more')].slice(0, 4);
      sit({ wall: court.wall, mistletoe: court.mistletoe, hearing: -1, you: court.you, level: record.level, gifts: { ivy, holly: HOLLYS.map((each) => each.gift) }, seed: seed(), steps: [] });
    }), button('Back', title, 'ribbon')),
  );
}

/* ---- Hands ---- */
stones.addEventListener('click', (event) => {
  const at = (event.target as HTMLElement).dataset.at;
  if (at !== undefined) press(Number(at));
});
stones.addEventListener('pointerover', (event) => {
  const at = (event.target as HTMLElement).dataset.at;
  over = event.pointerType === 'mouse' && at !== undefined ? Number(at) : -1;
  redraw();
});
stones.addEventListener('pointerleave', () => {
  over = -1;
  redraw();
});
stones.addEventListener('focusin', (event) => {
  const at = Number((event.target as HTMLElement).dataset.at);
  for (const each of buttons) if (each) each.tabIndex = Number(each.dataset.at) === at ? 0 : -1;
  if ((event.target as HTMLElement).matches(':focus-visible')) over = at;
  redraw();
});
stones.addEventListener('focusout', () => {
  over = -1;
  redraw();
});
stones.addEventListener('keydown', (event) => {
  if (!match) return;
  const { wide, high } = match.wall;
  const from = Number((event.target as HTMLElement).dataset.at);
  const inset = Math.floor(from / wide) % 2;
  // Up and down lean one way and then the other, so that they go straight.
  const way = { ArrowRight: 0, ArrowLeft: 3, ArrowDown: inset ? 2 : 1, ArrowUp: inset ? 4 : 5 }[event.key];
  if (way === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  let to = go(from, WAYS[way]!, wide, high);
  // Over any windows.
  for (let tries = 0; to >= 0 && !buttons[to] && tries < 12; tries += 1) {
    const row = Math.floor(to / wide) % 2;
    to = go(to, event.key === 'ArrowDown' ? (row ? 2 : 1) : event.key === 'ArrowUp' ? (row ? 4 : 5) : way, wide, high);
  }
  buttons[to]?.focus({ preventScroll: false });
});
$('back').onclick = takeBack;
$('rest').onclick = () => {
  if (resting()) take(STOP);
};
// Holding Enter down only presses something once.
document.addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
});
$('stop').onclick = () => {
  stand();
  title();
};
$('open-carol').onclick = () => carol();
const sound = $('sound');
const hush = (on: boolean): void => {
  noise.playing = on;
  sound.setAttribute('aria-pressed', String(on));
  write(SOUND_AS, on ? 'on' : 'off');
};
sound.setAttribute('aria-pressed', String(noise.playing));
sound.onclick = () => hush(!noise.playing);
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === 'm' || event.key === 'M') hush(!noise.playing);
  if ((event.key === 'u' || event.key === 'U') && !$('court').hidden) takeBack();
  if (event.key === 'Escape' && gift) {
    gift = null;
    refresh();
  }
});
document.addEventListener('visibilitychange', () => {
  noise.wait(document.hidden);
  if (document.hidden) stopSinging();
});
// Another tab’s been in court. What it won counts, but this wall’s still this one’s.
addEventListener('storage', (event) => {
  if (event.key !== RECORD_AS) return;
  record = readRecord(event.newValue);
  if (sitting && match && !match.over) record = { ...record, ...(sitting.hearing < 0 ? { open: sitting } : sitting.hearing === record.won && { sitting }) };
  else if (!sitting && paper.getAttribute('aria-label') !== 'The carol') title();
});
new ResizeObserver(() => fit()).observe($('wall'));

const roll_of = document.createElement('canvas');
roll_of.width = roll_of.height = 840;
wallpaper(roll_of.getContext('2d') as Pen, 840);
document.body.style.setProperty('--paper', `url(${roll_of.toDataURL('image/jpeg', 0.85)})`);
for (const canvas of document.querySelectorAll<HTMLCanvasElement>('canvas.face')) face(canvas, canvas.dataset.side as Side);
void document.fonts.load('20px "Goudy Bookletter 1911"').then(redraw, () => undefined);
title();
