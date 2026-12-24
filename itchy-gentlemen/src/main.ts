import { Sound } from './audio';
import { Board } from './board';
import { portrait } from './figure';
import { cousin, GENTS, gent, type Gent } from './gents';
import { complete, dropped, fair, finished, lines, lookAt, runs, says, squares, workOut, chart, type Line, type Mark, type Stitch } from './knit';
import { blank, read as readLetter, SIDES, tidy, wearer, write as writeLetter, type Draft } from './share';
import { DRAFT_AS, dressed, next, open, pack, readBook, SAVED_AS, SOUND_AS, unpack, without, type Book } from './store';
import { BEAT, LONG, NOTES, wordsAt } from './tune';
import { ink, shade, wool, WOOLS } from './wools';

const find = <T extends Element = HTMLElement>(what: string): T => document.querySelector<T>(what)!;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Then it's only for today.
    }
  },
};

let book: Book = readBook(store.get(SAVED_AS));
const keep = (changes: Partial<Book>): void => {
  book = { ...book, ...changes };
  store.set(SAVED_AS, JSON.stringify(book));
};
const sound = new Sound(store.get(SOUND_AS) !== 'off');
/** Presses in the first moment after a change belong to what was there before it. */
let since = -Infinity;
const early = (): boolean => performance.now() - since < 400;

// ---------------------------------------------------------------- The choir

const choir = find('#choir');
const singButton = find<HTMLButtonElement>('#sing');
const lyric = find('#lyric');
let singing: { from: number; upTo: number; raf: number } | null = null;
let singers: HTMLElement[] = [];
let shiverers: HTMLElement[] = [];
let solo: ReturnType<typeof setTimeout> | undefined;

function assemble(): void {
  choir.replaceChildren(...GENTS.map(({ id, looks, pattern, wools }, i) => {
    const one = document.createElement('div');
    one.className = 'singer';
    one.dataset.id = id;
    one.dataset.row = i % 2 ? 'front' : 'back';
    one.style.setProperty('--place', String(Math.floor(i / 2)));
    one.style.setProperty('--lag', `${-((i * 37) % 23) / 10}s`);
    one.innerHTML = portrait(looks, id in book.done ? { pattern, wools } : null);
    return one;
  }));
  singers = GENTS.flatMap(({ id }, i) => (id in book.done ? [choir.children[i] as HTMLElement] : []));
  shiverers = [...choir.children].filter((one) => !singers.includes(one as HTMLElement)) as HTMLElement[];
}
choir.addEventListener('pointerdown', (event) => {
  const one = (event.target as Element).closest<HTMLElement>('.singer');
  if (!one || singing) return;
  const warm = singers.includes(one);
  const note = NOTES[(GENTS.findIndex(({ id }) => id === one.dataset.id) * 2 + 1) % NOTES.length]!;
  void sound.wake().then(() => {
    if (singing) return;
    if (warm) {
      sound.gather(1);
      sound.sing(note, 0.55);
    } else sound.chatter(note.parts[0]);
  });
  one.classList.add('open');
  clearTimeout(solo);
  solo = setTimeout(() => {
    if (singing) return;
    sound.hush();
    for (const each of choir.children) each.classList.remove('open');
  }, 600);
});

async function sing(): Promise<void> {
  hush();
  const mine = { from: 0, upTo: 0, raf: 0 };
  singing = mine;
  singButton.textContent = 'Hush';
  await sound.wake();
  if (singing !== mine) return;
  sound.gather(singers.length);
  mine.from = performance.now() + 250;
  const beat = (now: number): void => {
    const at = (now - mine.from) / 1000 / BEAT;
    while (mine.upTo < NOTES.length && NOTES[mine.upTo]!.at <= at) {
      const note = NOTES[mine.upTo++]!;
      sound.sing(note, note.long * BEAT);
      if (shiverers.length > 0) sound.chatter(note.parts[0], singers.length > 0 ? 0.3 : 0.8);
      const words = wordsAt(note.at);
      if (lyric.textContent !== words) lyric.textContent = words;
    }
    const note = NOTES[mine.upTo - 1];
    const wide = note !== undefined && at < note.at + note.long - 0.5;
    for (const one of choir.children) one.classList.toggle('open', wide);
    if (at < LONG + 1) mine.raf = requestAnimationFrame(beat);
    else hush();
  };
  mine.raf = requestAnimationFrame(beat);
}
function hush(): void {
  if (!singing) return;
  cancelAnimationFrame(singing.raf);
  singing = null;
  sound.hush();
  lyric.textContent = '';
  singButton.textContent = singers.length > 0 ? 'Have them sing' : 'Have them sing anyway';
  for (const one of choir.children) one.classList.remove('open');
}
singButton.addEventListener('click', () => (singing ? hush() : void sing()));

// ---------------------------------------------------------------- The patterns

const leaflets = find('#leaflets');
const number = (id: string): string => (id.startsWith('cousin') ? 'Cousins’ Edition' : id === 'letter' ? 'Special' : `No. ${GENTS.findIndex((one) => one.id === id) + 1}`);

/** The front of a leaflet, with him on it. */
function cover(one: Gent, warm: boolean): string {
  return `<span class="masthead"><b>Merry Knits</b><i>${number(one.id)}</i></span><span class="photo" style="--behind:${one.behind};--stripe:${shade(one.behind, 0.22)}">${portrait(one.looks, warm ? one : null)}</span>`;
}
function leaflet(html: string, name: string, about: string, press: () => void, kind = ''): HTMLLIElement {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `leaflet ${kind}`;
  button.innerHTML = html;
  const foot = document.createElement('span');
  foot.className = 'foot';
  const [who, what] = [document.createElement('strong'), document.createElement('small')];
  who.textContent = name;
  what.textContent = about;
  foot.append(who, ' ', what);
  button.append(foot);
  button.addEventListener('click', () => !early() && press());
  item.append(button);
  return item;
}
function showRack(): void {
  assemble();
  const count = dressed(book);
  const after = next(book);
  find('#begin').textContent = after === null ? 'Knit for a cousin' : count === 0 ? 'Start knitting' : `Knit for ${gent(after)!.name}`;
  singButton.textContent = count > 0 ? 'Have them sing' : 'Have them sing anyway';
  find('#so-far').textContent =
    count === 0 ? 'Twelve gentlemen, twelve vests, and it’s starting to snow.'
    : count < GENTS.length ? `${count} in ${count === 1 ? 'a jumper' : 'jumpers'}, ${GENTS.length - count} still in ${GENTS.length - count === 1 ? 'a vest' : 'their vests'}.`
    : `Everybody’s warm, and everybody itches.${book.cousins > 0 ? ` ${book.cousins} ${book.cousins === 1 ? 'cousin' : 'cousins'} too.` : ''}`;
  leaflets.replaceChildren(
    ...GENTS.map((one) => {
      const help = book.done[one.id];
      const about = help !== undefined ? (help === 0 ? '★ All your own work' : 'In his jumper').replace('his', one.looks.pair ? 'their' : 'his')
        : !open(book, one.id) ? 'Says he’ll wait till last' : one.id in book.going ? 'On the needles' : one.id === after ? 'Next, please' : `${one.pattern.wide} by ${one.pattern.tall}`;
      const item = leaflet(cover(one, help !== undefined), one.name, about, () => (help !== undefined ? showDone(one, true) : knit(one)), help === undefined && one.id === after ? 'next' : '');
      if (!open(book, one.id)) item.querySelector('button')!.disabled = true;
      return item;
    }),
    leaflet(`<span class="masthead"><b>Merry Knits</b><i>Cousins’ Edition</i></span><span class="photo crowd" style="--behind:#35606e;--stripe:#4f7a88">${[0, 1, 2].map((i) => portrait(cousin(book.cousins + 1 + i).looks, null)).join('')}</span>`, 'Everybody’s cousins', book.cousins > 0 ? `${book.cousins} seen to, no end of them left` : 'A new pattern every time', nextCousin),
    leaflet(`<span class="masthead"><b>Merry Knits</b><i>Yours</i></span><span class="photo paper"><svg viewBox="0 0 200 250" aria-hidden="true"><path d="M70 60 30 82l14 48 18-6v72h76v-72l18 6 14-48-40-22q-30 20-60 0z" fill="none" stroke="#2b1d1a" stroke-width="4" stroke-dasharray="9 7" stroke-linejoin="round"/><path d="M100 112v44M78 134h44" stroke="#c8332a" stroke-width="9" stroke-linecap="round"/></svg></span>`, 'Make one up', 'And send it to somebody cold', make),
  );
}
function nextCousin(): void {
  knit(cousin(book.cousins + 1));
}
find('#begin').addEventListener('click', () => {
  if (early()) return;
  const after = next(book);
  if (after === null) nextCousin();
  else knit(gent(after)!);
});

// ---------------------------------------------------------------- Getting about

type Stage = 'rack' | 'knit' | 'make';
let stage: Stage = 'rack';
const PITCH = find('#pitch').textContent;
function go(to: Stage): void {
  hush();
  sound.hush();
  stage = to;
  since = performance.now();
  document.body.dataset.stage = to;
  find('#rack').hidden = to !== 'rack';
  find('#knit').hidden = to === 'rack';
  find('#making').hidden = to !== 'make';
  find('#ask').hidden = to !== 'knit';
  find('#pitch').textContent = PITCH;
  if (who?.id !== 'letter' && location.hash.startsWith('#p=')) history.replaceState(null, '', location.pathname + location.search);
  if (to === 'rack') showRack();
  scrollTo(0, 0);
}
function toRack(id?: string): void {
  board.rest();
  who = null;
  go('rack');
  const place = id?.startsWith('cousin') ? GENTS.length : id === 'making' ? GENTS.length + 1 : GENTS.findIndex((one) => one.id === id);
  const at = leaflets.children[place]?.querySelector('button');
  // Put the keyboard back where it was, without moving the choir out of sight.
  (at && !at.disabled ? at : find('#begin')).focus({ preventScroll: true });
}
find('#leave').addEventListener('click', () => !early() && toRack(stage === 'make' ? 'making' : who?.id));

// ---------------------------------------------------------------- Knitting

const nan = find('#nan');
const reader = find('#reader');
const undoButton = find<HTMLButtonElement>('#undo');
const askButton = find<HTMLButtonElement>('#ask');
const toolRow = find('#wools');
let who: Gent | null = null;
let help = 0;
/** What Nan has just pointed at, and will do herself if asked again. */
let pointed: { at: number; stitch: Stitch }[] | null = null;
let right = 0;
let ending = 0;

const board = new Board(find('#board'), find('#room'), {
  marked: (put) => (put === null ? sound.unpick() : sound.click(put === 0)),
  settled,
  say: (words) => (reader.textContent = words),
});
const tally = (): number => lines(board.pattern).filter((line) => says(board.pattern, line).length > 0 && complete(board.pattern, board.marks, line)).length;

const INTROS: Record<string, string> = {
  percy: 'Knit where you’re sure, and use Plain to mark what isn’t wool. If you’re stuck, ask me.',
  sunny: 'If a number’s more than half the row, the middle’s always knitted. That’s the whole secret.',
  wilf: 'Two wools now. Two lots of the same wool always have a gap between. Different wools might not.',
  twins: 'Look at the wools as well as the numbers. These are packed in tight.',
  bassini: 'Something’s been at this one. A hole could have been any number, but it was never nothing.',
  smith: 'More holes! I had these in a drawer with a lid on.',
  moth: 'Well. Now we know what happened to the jumpers. Knit him one anyway, he’s shivering.',
  letter: 'This came in the post. Whoever sent it checked it can be worked out.',
};

function knit(one: Gent): void {
  if (!open(book, one.id)) return;
  board.rest();
  who = one;
  const { pattern } = one;
  const saved = book.going[one.id];
  const kept = unpack(saved?.marks, pattern.stitches.length);
  const marks = kept && !finished(pattern, kept) ? kept : null;
  help = marks ? saved!.help : 0;
  pointed = null;
  ending++;
  go('knit');
  find('#whose').textContent = one.name;
  find('#sitter').innerHTML = portrait(one.looks, null);
  find('#sitter').style.setProperty('--behind', one.behind);
  find('#speech').textContent = `“${one.asks}”`;
  board.start(pattern, one.wools, marks ?? pattern.stitches.map(() => null));
  right = tally();
  showTools();
  reader.textContent = '';
  say(INTROS[one.id] ?? (one.id.startsWith('cousin') ? 'Everybody’s cousins want the same thing. The same all the way round, if that helps.' : 'Knit what the numbers tell you. I’m here if you want me.'));
  if (one.id === 'albert') coach();
  find('#whose').focus({ preventScroll: true });
}
function say(words: string): void {
  nan.replaceChildren(Object.assign(document.createElement('b'), { textContent: 'Nan: ' }), words);
}

function showTools(): void {
  const { wools, tool, drawing } = board;
  const kinds: Stitch[] = drawing ? [1, 2, 0] : wools[1] === wools[2] ? [1, 0] : [1, 2, 0];
  if (!kinds.includes(tool)) board.tool = 1;
  if (toolRow.children.length !== kinds.length) toolRow.replaceChildren(...kinds.map(() => Object.assign(document.createElement('button'), { type: 'button', className: 'tool ball' })));
  kinds.forEach((kind, i) => {
    const button = toolRow.children[i] as HTMLButtonElement;
    const plain = kind === 0 && !drawing;
    const hex = plain ? '#fffaf0' : wool(wools[kind]);
    button.dataset.kind = String(kind);
    button.setAttribute('aria-pressed', String(board.tool === kind));
    button.style.setProperty('--wool', hex);
    button.style.setProperty('--ink', ink(hex));
    button.textContent = plain ? 'Plain' : WOOLS[wools[kind]]!.name;
  });
  undoButton.setAttribute('aria-disabled', String(!board.canUndo));
  askButton.textContent = pointed ? 'Let Nan do it' : 'Ask Nan';
}
toolRow.addEventListener('click', (event) => {
  const kind = (event.target as Element).closest<HTMLElement>('[data-kind]')?.dataset.kind;
  if (kind === undefined || early()) return;
  board.tool = Number(kind) as Stitch;
  showTools();
  if (stage === 'make') showMaking();
});
const undo = (): void => {
  if (board.back()) sound.unpick();
};
undoButton.addEventListener('click', undo);
addEventListener('keydown', (event) => {
  if (stage === 'rack' || event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || (event.target instanceof HTMLInputElement && event.target.type === 'text') || dialog.open) return;
  event.preventDefault();
  undo();
});

/** Remember how far this has got. */
function putDown({ id }: Gent): void {
  if (id === 'letter') return;
  const going = without(book, id);
  keep({ going: help > 0 || board.marks.some((mark) => mark !== null) ? { ...going, [id]: { marks: pack(board.marks), help } } : going });
}
function settled(): void {
  pointed = null;
  if (stage === 'make') {
    drawn();
    whole = draft;
    return;
  }
  if (!who) return;
  const { pattern, marks } = board;
  if (finished(pattern, marks)) {
    finish(who);
    return;
  }
  putDown(who);
  const now = tally();
  if (now > right) sound.row(now - 1);
  right = now;
  showTools();
  if (who.id === 'albert') coach();
}

const place = ({ way, at }: Line): string => `${way === 'row' ? 'Row' : 'Column'} ${at + 1}`;
/** Why some squares of a line can only be one thing. */
function why(line: Line, sure: readonly { stitch: Stitch }[]): string {
  const { pattern, marks } = board;
  const told = says(pattern, line);
  const here = squares(pattern, line).map((i) => marks[i]!);
  if (told.length === 0) return `${place(line)} says nothing at all, so it’s all plain.`;
  if (complete(pattern, marks, line)) return `${place(line)} has all its stitches. The rest is plain.`;
  if (told.length === 1 && told[0]!.long === here.length) return `${place(line)} says ${here.length}, and it’s only ${here.length} long. Knit all of it.`;
  const all = here.filter((mark) => mark === null).length === sure.length;
  const holes = told.some(({ long }) => long === null);
  const gaps = told.some(({ wool: which }, i) => told[i + 1]?.wool === which);
  if (all && here.every((mark) => mark === null)) return `${place(line)} says ${board.readLine(line)}. ${holes ? 'Even with a hole in it, there' : gaps ? 'Count the gaps too, and there' : 'There'}’s only one way that fits.`;
  if (all) return `${place(line)} says ${board.readLine(line)}. With what’s in already, there’s only one way to finish it.`;
  if (sure.every(({ stitch }) => stitch === 0)) return `${place(line)} says ${board.readLine(line)}. ${sure.length === 1 ? 'There’s one square no wool can get to' : `There are ${sure.length} squares no wool can get to`}, so that’s plain.`;
  if (holes || runs(here).length > 0) return `${place(line)} says ${board.readLine(line)}. Think of every way that could go from here. ${sure.length === 1 ? 'One square’s' : `${sure.length} squares are`} the same in all of them.`;
  return `${place(line)} says ${board.readLine(line)}. Slide that along as far as it goes both ways. ${sure.length === 1 ? 'One square never changes.' : `${sure.length} squares never change.`}`;
}
/** Nan sits next to you for the first one. */
function coach(): void {
  if (dropped(board.pattern, board.marks).length > 0) {
    say('Hm. One of those isn’t right. Press Undo, or press the stitch again to take it out.');
    return;
  }
  const spot = lookAt(board.pattern, board.marks);
  if (!spot) return;
  board.look = spot.line;
  board.paint();
  say(why(spot.line, spot.sure));
}
askButton.addEventListener('click', () => {
  if (board.locked || !who || early()) return;
  const { pattern, marks } = board;
  if (pointed) {
    const doing = pointed;
    sound.click(false);
    board.set(doing);
    if (!board.locked && who.id !== 'albert') say('There. What does that tell you?');
    return;
  }
  const wrong = dropped(pattern, marks);
  help++;
  if (wrong.length > 0) {
    board.set(wrong.map((at) => ({ at, stitch: null })));
    // With the wrong ones out it can turn out to be done.
    if (board.locked) return;
    sound.unpick();
    say(wrong.length === 1 ? 'You’d dropped a stitch. I’ve taken it out, and nobody saw.' : `${wrong.length} of those weren’t right. I’ve taken them out, and nobody saw.`);
    return;
  }
  const spot = lookAt(pattern, marks);
  if (!spot) return;
  board.look = spot.line;
  board.paint();
  say(why(spot.line, spot.sure));
  pointed = spot.sure;
  // The same button does it for you next, and that has to be meant.
  since = performance.now();
  putDown(who);
  showTools();
});

// ---------------------------------------------------------------- Finishing

const dialog = find<HTMLDialogElement>('#done');
let shown: { one: Gent; before: boolean } | null = null;

function finish(one: Gent): void {
  const going = without(book, one.id);
  if (one.id.startsWith('cousin')) keep({ going, cousins: Math.max(book.cousins, Number(one.id.slice(7))) });
  else if (one.id !== 'letter') keep({ going, done: { ...book.done, [one.id]: Math.min(help, book.done[one.id] ?? Infinity) } });
  sound.done();
  say('That’s it! Casting off.');
  const mine = ++ending;
  board.reveal(still.matches, () => {
    setTimeout(() => {
      if (mine === ending && stage === 'knit') showDone(one, false);
    }, still.matches ? 300 : 650);
  });
}
function showDone(one: Gent, before: boolean): void {
  hush();
  shown = { one, before };
  since = performance.now();
  const most = one.id in book.done ? book.done[one.id]! : help;
  find('#cover').innerHTML = cover(one, true);
  find('#done-name').textContent = before ? one.name : `It’s ${one.picture}!`;
  find('#thanks').textContent = one.thanks.startsWith('“') ? one.thanks : `“${one.thanks}”`;
  const times = before ? most : help;
  find('#reckoning').textContent = times === 0 ? '★ All your own work.' : `Nan helped ${times === 1 ? 'once' : times === 2 ? 'twice' : `${times} times`}, and hasn’t told anybody.`;
  find('#on').textContent = before ? 'Knit it again' : after(one).words;
  dialog.showModal();
  find('#done-name').focus();
}
/** What to do when this one's done. */
function after(one: Gent): { words: string; go: () => void } {
  const left = next(book);
  if (one.id === 'moth' && left === null)
    return { words: 'Now have them sing', go: () => {
      toRack();
      void sing();
    } };
  if (left === null || one.id.startsWith('cousin') || one.id === 'letter') return { words: 'Another cousin', go: nextCousin };
  return { words: `Next: ${gent(left)!.name}`, go: () => knit(gent(left)!) };
}
function shut(): void {
  dialog.close();
}
find('#on').addEventListener('click', () => {
  if (!shown || early()) return;
  const { one, before } = shown;
  shown = null;
  shut();
  if (before) knit(one);
  else after(one).go();
});
find('#shut').addEventListener('click', () => !early() && shut());
// However it's shut, there is nothing left to do behind it.
dialog.addEventListener('close', () => {
  since = performance.now();
  if (!shown) return;
  const { one, before } = shown;
  shown = null;
  if (!before) toRack(one.id);
});

// ---------------------------------------------------------------- Making one up

const nameBox = find<HTMLInputElement>('#name');
const linkBox = find<HTMLInputElement>('#link');
const linkRow = find('#link-row');
const picks = find('#picks');
let draft: Draft = readLetter(store.get(DRAFT_AS) ?? '') ?? blank(10);
/** As it was last drawn, so that trying a smaller size cuts nothing off for good. */
let whole: Draft = draft;

for (const side of SIDES) {
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'side', value: String(side) });
  input.addEventListener('change', () => {
    const was = whole.side;
    const slip = Math.floor((side - was) / 2);
    const stitches = Array.from({ length: side * side }, (_, i): Stitch => {
      const [x, y] = [(i % side) - slip, Math.floor(i / side) - slip];
      return x < 0 || y < 0 || x >= was || y >= was ? 0 : whole.stitches[y * was + x]!;
    });
    draft = { ...draft, side, stitches };
    const { tool } = board;
    board.start(chart(side, stitches), draft.wools, stitches, true);
    board.tool = tool;
    drawn();
  });
  label.append(input, ` ${side}`);
  find('#sides').append(label);
}
WOOLS.forEach(({ name, hex }, i) => {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'swatch', title: name });
  button.setAttribute('aria-label', name);
  button.style.setProperty('--wool', hex);
  button.addEventListener('click', () => {
    const wools: [number, number, number] = [...draft.wools];
    const had = wools.indexOf(i);
    // Two the same would hide the picture, so they change places.
    if (had >= 0) wools[had] = wools[board.tool];
    wools[board.tool] = i;
    draft = { ...draft, wools };
    board.wools = draft.wools;
    board.paint();
    drawn();
  });
  picks.append(button);
});

function make(): void {
  board.rest();
  who = null;
  ending++;
  go('make');
  find('#whose').textContent = 'Your own pattern';
  board.start(chart(draft.side, draft.stitches), draft.wools, draft.stitches, true);
  nameBox.value = draft.name;
  find('#speech').textContent = '“Is this one for me?”';
  reader.textContent = '';
  drawn();
  find('#whose').focus({ preventScroll: true });
}
const DRAW = 'Draw what you like. Pick a wool, then press a colour to change it. Then send it to somebody cold.';
function drawn(): void {
  draft = { ...draft, stitches: board.marks.map((mark: Mark) => mark ?? 0), name: tidy(nameBox.value) };
  store.set(DRAFT_AS, writeLetter(draft));
  linkRow.hidden = true;
  // The pins need what she said about them.
  if (board.pins.length === 0 && nan.textContent !== `Nan: ${DRAW}`) say(DRAW);
  showMaking();
  showTools();
}
function showMaking(): void {
  const one = wearer(draft);
  // As drawn, and not tidied into one wool.
  find('#sitter').innerHTML = portrait(one.looks, { pattern: chart(draft.side, draft.stitches), wools: draft.wools });
  find('#sitter').style.setProperty('--behind', one.behind);
  for (const input of find('#sides').querySelectorAll('input')) input.checked = input.value === String(draft.side);
  [...picks.querySelectorAll('button')].forEach((button, i) => button.setAttribute('aria-pressed', String(draft.wools[board.tool] === i)));
}
nameBox.addEventListener('input', drawn);
find('#clear').addEventListener('click', () => {
  if (!early() && board.marks.some((mark) => mark !== 0)) {
    sound.unpick();
    board.set(board.marks.map((_, at) => ({ at, stitch: 0 as const })));
  }
});
find('#making').addEventListener('submit', (event) => {
  event.preventDefault();
  // On a phone the knitting and what Nan says can be further up than the button. The pins are on the knitting.
  requestAnimationFrame(() => (board.pins.length > 0 ? find('#work') : nan).scrollIntoView({ block: 'nearest' }));
  if (draft.stitches.every((stitch) => stitch === 0)) {
    say('There’s nothing on it yet, love.');
    return;
  }
  const { pattern } = wearer(draft);
  const worked = workOut(pattern);
  const unsure = worked.flatMap((mark, i) => (mark === null ? [i] : []));
  if (unsure.length > 0) {
    board.pins = unsure;
    board.paint();
    say(`Nobody could work this one out for certain. I’ve pinned the ${unsure.length} squares that could go either way. Fill in or take out a few near them.`);
    return;
  }
  const link = `${location.href.split('#')[0]!}#p=${writeLetter(draft)}`;
  linkBox.value = link;
  linkRow.hidden = false;
  linkBox.focus();
  linkBox.select();
  requestAnimationFrame(() => linkRow.scrollIntoView({ block: 'nearest' }));
  say('It can be worked out. Here’s the link to send.');
  void navigator.clipboard?.writeText(link).then(() => !linkRow.hidden && say('It can be worked out. The link’s copied, so send it to somebody cold.'), () => undefined);
});

/** A pattern that came in a link. */
function post(): boolean {
  if (!location.hash.startsWith('#p=')) return false;
  const letter = readLetter(location.hash.slice(3));
  const one = letter?.stitches.some((stitch) => stitch > 0) ? wearer(letter) : null;
  if (dialog.open) {
    shown = null;
    dialog.close();
  }
  if (!one || !fair(one.pattern)) {
    toRack();
    find('#pitch').textContent = 'That link’s got in a tangle, and there’s no pattern left in it. There are plenty here, though.';
    return true;
  }
  knit(one);
  return true;
}
addEventListener('hashchange', post);

// ---------------------------------------------------------------- Everything else

const soundButton = find<HTMLButtonElement>('#sound');
const showSound = (): void => soundButton.setAttribute('aria-pressed', String(sound.on));
soundButton.addEventListener('click', () => {
  sound.set(!sound.on);
  if (sound.on && singing) void sound.wake().then(() => singing && sound.gather(singers.length));
  store.set(SOUND_AS, sound.on ? 'on' : 'off');
  showSound();
});
showSound();
// One press of Enter is one press, however long it's held.
addEventListener('keydown', (event) => {
  if (event.repeat && event.key === 'Enter' && (event.target as Element).closest('button')) event.preventDefault();
}, { capture: true });
for (const kind of ['pointerdown', 'keydown'] as const) addEventListener(kind, () => void sound.wake(), { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hush();
    sound.rest();
  } else sound.again();
});
void document.fonts.ready.then(() => board.paint());

if (!post()) go('rack');
// Nothing was here before, so the first press is meant.
since = -Infinity;
