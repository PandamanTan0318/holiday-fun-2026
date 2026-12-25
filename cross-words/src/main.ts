import { INSIDE, SEATS, table } from './art';
import type { Entry } from './grid';
import { Noise } from './sound';
import { full, KEPT_AS, NEW, readKept, solved, SOUND_AS, tidy, type Kept } from './store';
import { AFTER, another, BLURB, ENDING, LAST, PEOPLE, PUZZLES, story, type Person, type Sheet } from './words';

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
const noise = new Noise(read(SOUND_AS) !== 'off');
const still = matchMedia('(prefers-reduced-motion: reduce)');

let kept: Kept = readKept(read(KEPT_AS));
let sheet: Sheet = story(0);
/** Whether it’s one of the other ones, and not dinner. */
let extra = false;
let letters: string[] = [];
let entry: Entry = sheet.grid.entries[0]!;
let at = entry.cells[0]!;
let wrong = new Set<number>();
let cells = new Map<number, HTMLButtonElement>();
let leaving: ReturnType<typeof setTimeout> | undefined;
let turned = -Infinity;
/** A phone on its side. There’s only room for all of it once the top’s been scrolled off. */
const short = matchMedia('(min-width: 480px) and (max-height: 500px)');
const save = (some: Partial<Kept>): void => {
  kept = { ...kept, ...some };
  write(KEPT_AS, JSON.stringify(kept));
};
const keep = (): void => {
  const all = letters.join('');
  save(extra && kept.extra ? { extra: { ...kept.extra, letters: all } } : { letters: /[A-Z]/.test(all) ? all : '' });
};

/* ---- The crossword ---- */
const clueOf = (which: Entry): (typeof sheet.clues)[number] => sheet.clues[sheet.grid.entries.indexOf(which)]!;
const nameOf = ({ number, down }: Entry): string => `${number} ${down ? 'down' : 'across'}`;
const through = (cell: number): readonly Entry[] => sheet.grid.entries.filter(({ cells: all }) => all.includes(cell));
const isFull = (which: Entry): boolean => which.cells.every((cell) => letters[cell] !== '.');
const over = (): boolean => solved(sheet, letters.join(''));

/** What somebody said, with the gap filled in as far as it’s got. */
function said(which: Entry): (Node | string)[] {
  return clueOf(which).line.split('____').flatMap((part, i): (Node | string)[] => {
    if (!i) return [part];
    const gap = make('span', { className: 'gap', ariaHidden: 'true' }, ...which.cells.map((cell) => make('i', {}, letters[cell] === '.' ? '\u00a0' : letters[cell]!)));
    return [gap, make('span', { className: 'unseen' }, 'something'), part];
  });
}
function lay(): void {
  const { grid, rings } = sheet;
  $('play').style.setProperty('--wide', String(grid.wide));
  $('play').style.setProperty('--high', String(grid.high));
  cells = new Map();
  $('grid').replaceChildren(
    ...grid.letters.flatMap((letter, cell) => {
      if (!letter) return [];
      const button = make('button', { type: 'button' });
      button.style.gridArea = `${Math.floor(cell / grid.wide) + 1} / ${(cell % grid.wide) + 1}`;
      button.dataset.at = String(cell);
      if (rings.includes(cell)) button.classList.add('ring');
      const number = grid.entries.find((each) => each.cells[0] === cell)?.number;
      button.append(...(number ? [make('small', {}, String(number))] : []), make('b'));
      cells.set(cell, button);
      return [button];
    }),
  );
  for (const down of [false, true]) {
    $(down ? 'down' : 'across').replaceChildren(
      ...grid.entries.filter((each) => each.down === down).map((each) => {
        const button = make('button', { type: 'button', onclick: () => choose(each) });
        button.dataset.clue = nameOf(each);
        return make('li', {}, button);
      }),
    );
  }
}
function refresh(): void {
  const { rings, grid } = sheet;
  for (const [cell, button] of cells) {
    const letter = letters[cell]!;
    button.querySelector('b')!.textContent = letter === '.' ? '' : letter;
    button.classList.toggle('in', entry.cells.includes(cell));
    button.classList.toggle('here', cell === at);
    button.classList.toggle('wrong', wrong.has(cell));
    button.tabIndex = cell === at ? 0 : -1;
    const all = through(cell).map((each) => `${nameOf(each)}, letter ${each.cells.indexOf(cell) + 1} of ${each.word.length}`);
    button.setAttribute('aria-label', `${letter === '.' ? 'Empty' : letter}${wrong.has(cell) ? ', not right' : ''}. ${all.join('. ')}${rings.includes(cell) ? '. Ringed' : ''}`);
  }
  for (const each of grid.entries) {
    const button = document.querySelector<HTMLButtonElement>(`[data-clue="${nameOf(each)}"]`)!;
    button.replaceChildren(make('b', {}, String(each.number)), make('span', {}, ...(extra ? [] : [make('em', {}, `${PEOPLE[clueOf(each).who]}: `)]), ...said(each), ` (${each.word.length})`));
    button.classList.toggle('full', isFull(each));
    if (each === entry) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  $('line').replaceChildren(...said(entry));
}
let talking: string | null = null;
/** Turns to whoever said it. */
function turn(): void {
  const { who, line } = clueOf(entry);
  const speaker = `${PEOPLE[who]}, ${nameOf(entry)}`;
  $('who').textContent = `${speaker} (${entry.word.length})`;
  $('talk').style.setProperty('--at', String(SEATS[who] / 1000));
  look(who);
  $('heard').textContent = `${speaker}, ${entry.word.length} letters. ${line.replaceAll('____', 'something')}`;
}
function look(who: Person | null): void {
  const course = extra ? 4 : Math.min(kept.stop, LAST);
  if (talking === `${course}${who}`) return;
  talking = `${course}${who}`;
  $('table').innerHTML = table(course, who);
}
function choose(which: Entry, cell?: number): void {
  const same = which === entry;
  entry = which;
  // Always from the start of a word, so that typing the whole of it works.
  at = cell ?? which.cells[0]!;
  refresh();
  if (!same) turn();
  settle();
}
/** Puts the keyboard where the pencil is, out from under anything that’s stuck to the top or the bottom. */
function settle(focus = true): void {
  const button = cells.get(at)!;
  if (focus) button.focus({ preventScroll: true });
  const box = button.getBoundingClientRect();
  const stuck = (id: string): DOMRect | null => {
    const bar = $(id).getBoundingClientRect();
    return getComputedStyle($(id)).position === 'sticky' && bar.left < box.right && bar.right > box.left ? bar : null;
  };
  const top = Math.max(0, stuck('talk')?.bottom ?? 0) + 6;
  const bottom = Math.min(innerHeight, stuck('dock')?.top ?? innerHeight) - 6;
  if (box.top < top) scrollBy(0, box.top - top);
  else if (box.bottom > bottom) scrollBy(0, box.bottom - bottom);
}
function step(by: number, unfinished = false): void {
  const all = sheet.grid.entries;
  const from = all.indexOf(entry);
  for (let i = 1; i <= all.length; i += 1) {
    const next = all[(from + by * i + all.length * i) % all.length]!;
    if (!unfinished || !isFull(next)) return choose(next);
  }
}
const NEARLY = 'That’s all of it, but something isn’t right. Check it, and you’ll see what.';
const say = (words: string, aloud = true): void => {
  $('said').textContent = words;
  if (words && aloud) $('heard').textContent = words;
};
function put(letter: string): void {
  if (over()) return;
  const wasFull = full(sheet, letters.join(''));
  letters[at] = letter;
  wrong.delete(at);
  noise.write();
  keep();
  say('');
  if (over()) return finishSoon();
  const all = full(sheet, letters.join(''));
  if (all) say(NEARLY, !wasFull);
  // Always through to the end of the word, whatever’s there, so that typing the whole of it works.
  const next = entry.cells[entry.cells.indexOf(at) + 1];
  if (next !== undefined) return choose(entry, next);
  if (all) return choose(entry, at);
  const gap = entry.cells.find((cell) => letters[cell] === '.');
  if (gap !== undefined) return choose(entry, gap);
  noise.ting();
  step(1, true);
}
function rub(): void {
  if (over()) return;
  if (letters[at] === '.') at = entry.cells[Math.max(0, entry.cells.indexOf(at) - 1)]!;
  if (letters[at] !== '.') noise.rub();
  letters[at] = '.';
  wrong.delete(at);
  keep();
  say('');
  choose(entry, at);
}
function check(): void {
  if (over()) return;
  wrong = new Set([...cells.keys()].filter((cell) => letters[cell] !== '.' && letters[cell] !== sheet.grid.letters[cell]));
  refresh();
  if (wrong.size) noise.wrong();
  else noise.ting();
  const some = letters.some((letter) => letter !== '.');
  say(wrong.size ? `${wrong.size === 1 ? 'One letter isn’t' : `${wrong.size} letters aren’t`} right. ${wrong.size === 1 ? 'It’s' : 'They’re'} crossed out.` : some ? 'It’s all right so far.' : 'There’s nothing to check yet.');
  settle();
}
const JOSH = ['I looked it up.', 'It took two seconds.', 'You’re welcome.', 'I’m on four per cent, by the way.', 'Is that everything?', 'I’d have said something else.'];
function ask(): void {
  if (over()) return;
  const right = (cell: number): boolean => letters[cell] === sheet.grid.letters[cell];
  const cell = [at, ...entry.cells, ...cells.keys()].find((each) => !right(each))!;
  const which = entry.cells.includes(cell) ? entry : through(cell)[0]!;
  const letter = sheet.grid.letters[cell]!;
  if (!extra) save({ asked: kept.asked + 1 });
  const was = entry;
  if (which !== entry) choose(which, cell);
  at = cell;
  const words = `Josh: ‘It’s ${/[AEFHILMNORSX]/.test(letter) ? 'an' : 'a'} ${letter}. ${JOSH[(kept.asked + cell) % JOSH.length]!}’`;
  put(letter);
  if (over()) return;
  const next = $('heard').textContent;
  say(full(sheet, letters.join('')) ? `${words} Something else isn’t right, though.` : words);
  // Whoever’s listening gets both.
  if (entry !== was) $('heard').textContent = `${words} ${next}`;
  settle();
}
/** The rings are what it was for. */
function finishSoon(): void {
  wrong.clear();
  refresh();
  $('play').inert = true;
  $('grid').classList.add('done');
  say('That’s all of it.');
  noise.ting();
  leaving = setTimeout(finish, still.matches ? 400 : 1700);
}

/* ---- Cards ---- */
addEventListener('click', (event) => {
  // The rest of a double click belongs to whatever was there for the first of it.
  if (event.detail > 1 && performance.now() - turned < 600) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
}, true);
const button = (words: string, onclick: () => void, className = 'big'): HTMLButtonElement => make('button', { type: 'button', className, onclick }, words);
const para = (words: string, className = ''): HTMLElement => make('p', { className }, words);
const drawn = (svg: string, className: string): HTMLElement => make('div', { className, innerHTML: svg });
function show(name: string, big: boolean, words: readonly HTMLElement[], ...buttons: readonly HTMLElement[]): void {
  turned = performance.now();
  $('card').replaceChildren(make(big ? 'h1' : 'h2', { id: 'card-name' }, name), make('div', { id: 'card-words' }, ...words), make('div', { className: 'row' }, ...buttons));
  $('over').hidden = false;
  $('play').inert = true;
  $('play').classList.add('away');
  scrollTo(0, 0);
  $('card').focus({ preventScroll: true });
}
/** Nothing that was about to happen should happen now. */
function rest(): void {
  clearTimeout(leaving);
  $('grid').classList.remove('done');
}
function title(): void {
  rest();
  extra = false;
  $('where').textContent = '';
  look(null);
  const { stop, letters: some, done, more, asked, extra: other } = kept;
  const middle = stop <= LAST && (stop > 0 || !!some);
  show(
    'Cross Words',
    true,
    [para(done ? AFTER : BLURB), ...(more ? [para(`You’ve done ${more} of those.`, 'small')] : stop > LAST ? [para(asked ? `Josh looked up ${asked} ${asked === 1 ? 'letter' : 'letters'} for you.` : 'You never asked Josh for anything.', 'small')] : [])],
    ...(middle ? [button(done ? 'Carry on with dinner' : 'Carry on', () => (some ? enter() : arrive()))] : done ? [] : [button('Sit down', arrive)]),
    ...(done ? [...(other ? [button('Carry on with this one', () => pick(other.seed))] : []), button('Do another one', () => pick(Math.floor(Math.random() * 0xffffffff), true), 'plain')] : []),
    ...(done && !middle ? [button('Have Christmas dinner again', again, 'plain')] : []),
  );
}
function again(): void {
  save({ stop: 0, letters: '', asked: 0 });
  arrive();
}
function arrive(): void {
  const { name, before } = PUZZLES[Math.min(kept.stop, LAST)]!;
  look(null);
  if (kept.stop === LAST) noise.knock();
  show(name, false, before.map((each) => para(each)), button('Have a look', enter));
}
function pick(seed: number, fresh = false): void {
  if (fresh || kept.extra?.seed !== seed) save({ extra: { seed, letters: '' } });
  extra = true;
  sheet = another(seed);
  open(kept.extra!.letters, 'roll', 'Another one');
}
function enter(): void {
  const stop = Math.min(kept.stop, LAST);
  extra = false;
  sheet = story(stop);
  open(kept.letters, PUZZLES[stop]!.paper, PUZZLES[stop]!.name);
}
function open(some: string, paper: string, name: string): void {
  rest();
  letters = [...tidy(sheet, some)];
  wrong = new Set();
  $('paper').className = paper;
  $('where').textContent = name;
  lay();
  $('play').classList.remove('away');
  $('over').hidden = true;
  $('play').inert = false;
  turned = performance.now();
  $('said').textContent = '';
  scrollTo(0, short.matches ? $('play').offsetTop : 0);
  entry = sheet.grid.entries.find((each) => !isFull(each)) ?? sheet.grid.entries[0]!;
  at = entry.cells[0]!;
  refresh();
  if (over()) return finish();
  turn();
  if (full(sheet, some)) say(NEARLY);
  settle();
}
function finish(): void {
  if (extra) {
    save({ extra: null, more: kept.more + 1 });
    noise.sing(kept.more);
    return show('That’s that one', false, [para('It goes back under the door. After a bit, there’s a tick on it.')], button('Do another one', () => pick(Math.floor(Math.random() * 0xffffffff), true)), button('Leave it there', title, 'plain'));
  }
  const { says, after, on } = PUZZLES[Math.min(kept.stop, LAST)]!;
  noise.sing(kept.stop);
  const spelt = make('p', { className: 'spelt' }, make('span', { className: 'unseen' }, `The squares with rings round them say ${says}.`), ...[...says].map((letter) => make('span', { ariaHidden: 'true', className: /[A-Z]/.test(letter) ? 'tile' : 'space' }, letter)));
  if (kept.stop >= LAST) return show('It says', false, [spelt, ...after.map((each) => para(each))], button(on, inside));
  show('It says', false, [spelt, ...after.map((each) => para(each))], button(on, () => {
    save({ stop: kept.stop + 1, letters: '' });
    arrive();
  }));
}
function inside(): void {
  const [one, two] = ENDING;
  show(one.name, false, [drawn(INSIDE, 'inside'), ...one.words.map((each) => para(each))], button(one.on, () => {
    save({ stop: LAST + 1, letters: '', done: true });
    noise.verse();
    show(two.name, false, two.words.map((each) => para(each)), button(two.on, title));
  }));
}

/* ---- Hands ---- */
$('grid').addEventListener('click', (event) => {
  const cell = Number((event.target as HTMLElement).closest<HTMLElement>('[data-at]')?.dataset.at ?? NaN);
  if (!cells.has(cell)) return;
  const all = through(cell);
  const other = all.find((each) => each !== entry);
  if (cell === at && other) choose(other, cell);
  else choose(all.includes(entry) ? entry : (all.find(({ down }) => down === entry.down) ?? all[0]!), cell);
});
// Tabbing back in lands on the same square.
$('keys').append(
  ...['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, i) =>
    make('div', {}, ...[...row].map((letter) => make('button', { type: 'button', onclick: () => put(letter) }, letter)), ...(i === 2 ? [make('button', { type: 'button', className: 'rub', ariaLabel: 'Rub out', onclick: rub, innerHTML: '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M10 3h19v18H10L2 12zM15 8l8 8m0-8l-8 8" /></svg>' })] : [])),
  ),
);
// A tap on a key shouldn’t take the square’s place.
$('keys').addEventListener('pointerdown', (event) => event.preventDefault());
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || !$('over').hidden || $('play').inert) return;
  const inGrid = document.activeElement === document.body || $('grid').contains(document.activeElement);
  if (/^[a-z]$/i.test(event.key)) {
    if (!event.repeat) put(event.key.toUpperCase());
  } else if (event.key === 'Backspace' || event.key === 'Delete') {
    event.preventDefault();
    rub();
  } else if (!inGrid) return;
  else if (event.key === 'Enter') {
    event.preventDefault();
    if (!event.repeat) step(event.shiftKey ? -1 : 1);
  } else if (event.key === ' ') {
    event.preventDefault();
    const other = through(at).find((each) => each !== entry);
    if (other && !event.repeat) choose(other, at);
  } else {
    const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
    if (!way) return;
    event.preventDefault();
    const { wide, high } = sheet.grid;
    let [x, y] = [(at % wide) + way[0]!, Math.floor(at / wide) + way[1]!];
    // Over the gaps, to whatever’s next.
    while (x >= 0 && x < wide && y >= 0 && y < high && !cells.has(y * wide + x)) [x, y] = [x + way[0]!, y + way[1]!];
    if (x < 0 || x >= wide || y < 0 || y >= high) return;
    const next = y * wide + x;
    const all = through(next);
    choose(all.find((each) => each === entry) ?? all.find(({ down }) => down === !!way[1]) ?? all[0]!, next);
  }
});
$('back').onclick = () => step(-1);
$('on').onclick = () => step(1);
$('check').onclick = check;
$('josh').onclick = ask;
const sound = $('sound');
sound.setAttribute('aria-pressed', String(noise.playing));
sound.onclick = (event) => {
  noise.playing = !noise.playing;
  sound.setAttribute('aria-pressed', String(noise.playing));
  write(SOUND_AS, noise.playing ? 'on' : 'off');
  // Back to the crossword, unless it was done from the keyboard.
  if (event.detail && !$('play').inert) settle();
};
document.addEventListener('visibilitychange', () => noise.wait(document.hidden));
addEventListener('resize', () => {
  if (!$('play').inert) settle(false);
});
// Another tab’s been doing it. This one catches up.
addEventListener('storage', (event) => {
  if (event.key !== KEPT_AS && event.key !== null) return;
  const was = JSON.stringify(kept);
  kept = event.newValue === null ? NEW : readKept(event.newValue);
  if (JSON.stringify(kept) !== was) title();
});
title();
