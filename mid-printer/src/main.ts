import { diagram, picture, stage } from './art';
import { act, callOut, DOORS, FINE, INKS, type Act, type Ink, type Machine, type Paper, type Print } from './machine';
import { Noise } from './sound';
import { KEPT_AS, LONGEST, readKept, SOUND_AS, type Kept } from './store';
import { CLIENTS, ENDING, helpline, HOLDS, JOBS, LAST, LETTERS, MANUAL, NEST, noteB, noteC, REPLY, ROBIN, screen } from './words';

const $ = <T extends Element = HTMLElement>(id: string): T => document.getElementById(id) as unknown as T;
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
/** Only ever for pictures that were drawn here. */
const drawn = (svg: string, className: string): HTMLElement => make('div', { className, innerHTML: svg });
const noise = new Noise(read(SOUND_AS) !== 'off');
const printer = $<SVGSVGElement>('printer');

let kept: Kept = readKept(read(KEPT_AS));
let it: Machine = FINE;
/** Which job it is, or a call-out, or nothing yet. */
let on: { readonly job: number } | { readonly client: string; readonly since: number } | null = null;
let nest: 'bare' | 'made' | null = null;
let rung = 0;
/** It’s asked for a letter, and it won’t have forgotten. */
let asked = false;
let printing = false;
let draft = '';
const save = (some: Partial<Kept>): void => {
  // Another tab might have been mending things too.
  const text = read(KEPT_AS);
  kept = { ...(text === null ? kept : readKept(text)), ...some };
  write(KEPT_AS, JSON.stringify(kept));
};
const last = (): boolean => !!on && 'job' in on && on.job === LAST;

/* ---- The office ---- */
let turned = -Infinity;
let clicked = -Infinity;
let showing = '';
const shown = (): string => (nest ? 'SHH' : screen(it));
function refresh(): void {
  if (it.lonely && it.tried) asked = true;
  const active = document.activeElement;
  const from = active && printer.contains(active) ? active.getAttribute('data-do') : null;
  printer.innerHTML = stage(it, { lonely: it.lonely && asked, letter: last() && !!kept.letter, ...(nest ? { nest } : {}) });
  const view = it.open ?? 'front';
  const left = showing;
  if (view !== showing) {
    showing = view;
    turned = performance.now();
    printer.classList.remove('close', 'back');
    void printer.getBoundingClientRect();
    printer.classList.add(view === 'front' ? 'back' : 'close');
  }
  if (from) {
    const [same, nearby] = [part(from), part(`door:${it.open ?? left}`) ?? part('door:a')];
    (same ?? nearby)?.focus({ preventScroll: true });
  }
  const words = shown();
  $('lcd').textContent = words;
  $('lcd').classList.toggle('off', !it.on);
  $('lcd').classList.toggle('worry', it.on && it.tried && !it.menu);
  $('note').classList.toggle('away', !!it.open);

}
const part = (act_: string): SVGGElement | null => printer.querySelector<SVGGElement>(`[data-do="${act_}"]`);
function say(words: string): void {
  $('said').textContent = words;
  $('heard').textContent = [words, it.on ? `The screen says: ${shown().toLowerCase()}` : 'The screen’s blank'].filter(Boolean).join(' ');
}
function understand(words: string): Act | null {
  const [verb, what = ''] = words.split(':');
  const door = DOORS.find((each) => each === what);
  if (verb === 'door' && door) return { do: 'door', which: door };
  if (verb === 'latch' || verb === 'slot') return { do: verb, at: Number(what) };
  if (verb === 'ink') return { do: 'ink', ink: what as Ink };
  if (verb === 'knob') return { do: 'knob', way: what === 'left' ? 'left' : 'right' };
  if (verb === 'load') return { do: 'load', paper: what as Paper };
  const plain = (['power', 'tinsel', 'sheet', 'heaven', 'guide', 'go', 'menu', 'up', 'down', 'ok'] as const).find((each) => each === verb);
  return plain ? { do: plain } : null;
}
function press(words: string): void {
  if (nest) {
    if (words === 'door:c' && nest === 'made') return tuck();
    if (words === 'robin') noise.chirp();
    say(words === 'robin' ? 'It opens one eye, and shuts it again.' : 'Not now. You’ll wake it.');
    return;
  }
  if (words === 'pen') return pen();
  const what = understand(words);
  if (!what) return;
  const did = act(it, what);
  ({ it } = did);
  noise.play(did.noise);
  refresh();
  if (did.print) return out(did.print);
  const note = it.code && what.do === 'door' && (it.open === 'b' ? noteB(it) : it.open === 'c' ? noteC(it) : '');
  say(did.said ?? (note ? `There’s a note stuck inside: “${note}”` : ''));
}
let waiting: ReturnType<typeof setTimeout> | undefined;
function out(print: Print): void {
  say('');
  $('heard').textContent = 'Printing.';
  $('lcd').textContent = it.loud ? 'PRINTING!!' : 'PRINTING';
  $('lcd').classList.add('busy');
  $('office').inert = printing = true;
  if (print === 'good' && on && 'job' in on) noise.sing(on.job);
  clearTimeout(waiting);
  waiting = setTimeout(() => {
    $('lcd').classList.remove('busy');
    if (print !== 'good') spoilt(print);
    else if (last()) reply();
    else if (on && 'job' in on) printed(on.job);
    else mended();
  }, 1100);
}

/* ---- Paper ---- */
// The second half of a double click belongs to whatever was there for the first.
addEventListener('click', (event) => {
  const now = performance.now();
  if (event.detail > 1 && clicked <= turned && now - turned < 400) {
    event.preventDefault();
    event.stopPropagation();
  }
  clicked = now;
}, true);
// Nor should a key that’s being held down carry on into whatever comes next.
let began: EventTarget | null = null;
addEventListener('keydown', (event) => {
  if (!event.repeat) began = event.target;
  else if ((event.key === 'Enter' || event.key === ' ') && (event.target instanceof HTMLButtonElement || event.target !== began)) event.preventDefault();
}, true);
addEventListener('mousedown', (event) => {
  if (event.detail > 1 && clicked <= turned && performance.now() - turned < 400) event.preventDefault();
}, true);
const button = (words: string, onclick: () => void, className = 'big'): HTMLButtonElement => make('button', { type: 'button', className, onclick }, words);
const row = (...inside: readonly HTMLElement[]): HTMLElement => make('div', { className: 'row' }, ...inside);
const para = (words: string, className = ''): HTMLElement => make('p', { className }, words);
function put(name: string, kind: string, words: readonly HTMLElement[], ...buttons: readonly HTMLElement[]): void {
  clearTimeout(waiting);
  printing = false;
  $('sheet').className = kind;
  $('sheet').replaceChildren(make(kind === 'cover' ? 'h1' : 'h2', { id: 'sheet-name' }, name), make('div', { id: 'sheet-words' }, ...words), row(...buttons));
  $('sheet').setAttribute('aria-describedby', 'sheet-words');
  $('over').hidden = false;
  manual(false);
  $('office').inert = $('manual').inert = true;
  turned = performance.now();
  scrollTo(0, 0);
  $('sheet').focus({ preventScroll: true });
}
function lift(): void {
  $('over').hidden = true;
  $('office').inert = $('manual').inert = false;
  turned = performance.now();
  refresh();
  $('go').focus({ preventScroll: true });
}
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function title(): void {
  on = null;
  nest = null;
  it = FINE;
  $('job').hidden = true;
  $('note').textContent = '';
  $('tuck').hidden = true;
  $('help').hidden = false;
  refresh();
  const { job, done, fixed, quick } = kept;
  const middle = job > 0 && job < JOBS.length;
  put('In the Bleak Mid-Printer', 'cover', [
    para('It’s Christmas Eve, and the carol sheets have to be done by six. All that you’ve got to do is press Go.'),
    ...(fixed ? [para(`${fixed} ${fixed === 1 ? 'call-out' : 'call-outs'} so far${quick ? `, and the quickest took ${clock(quick)}` : ''}.`, 'small')] : []),
  ],
    ...(done && !middle ? [button('Take a call-out', visit), button('Christmas Eve again', () => begin(0), 'plain')] : [button(middle ? `Carry on from ${JOBS[job]!.time}` : 'Start', () => begin(middle ? job : 0)), ...(done ? [button('Take a call-out', visit, 'plain')] : [])]),
  );
}
function begin(job: number): void {
  const { time, name, note, machine } = JOBS[job]!;
  on = { job };
  it = machine;
  nest = null;
  asked = false;
  draft = '';
  rung = 0;
  if (kept.job !== job) save({ job, ...(job === 0 ? { letter: '' } : {}) });
  $('job').hidden = false;
  $('clock').textContent = time;
  $('name').textContent = name;
  $('note').textContent = note;
  $('tuck').hidden = true;
  $('help').hidden = false;
  lift();
  $('said').textContent = '';
  $('heard').textContent = `${time}. ${name}. A note on the front says: ${note}`;
}
function printed(job: number): void {
  const { name, lines, after } = JOBS[job]!;
  save({ job: job + 1 });
  put(name, 'printed', [drawn(picture(job, it.slots), 'picture'), make('p', { className: 'verse' }, ...lines.flatMap((line, i) => (i ? [make('br'), line] : [line]))), para(after, 'small')], button('Next', () => begin(job + 1)));
}
function spoilt(print: Print): void {
  const blank = print === 'blank';
  put(
    blank ? 'Snow' : 'Not quite',
    'printed',
    [blank ? drawn('', 'picture') : drawn(picture(on && 'job' in on ? on.job : 5, it.slots), 'picture'), para(blank ? 'It’s completely blank. The printer says that went very well.' : 'The colours have all come out in each other’s places. The printer can’t see what you mean.')],
    button('Have another look', lift),
  );
}

/* ---- A letter ---- */
const HELLO = 'Dear Printer, ';
const bare = (words: string): boolean => /^(dear printer)?[^\p{L}\p{N}]*$/iu.test(words.trim());
function pen(): void {
  if (!last() || !asked) {
    noise.play('no');
    return say(last() ? 'You could write to somebody, but you’ve got the last verse to print first.' : 'There’s nobody you need to write to at the moment.');
  }
  const words = make('textarea', { value: draft || kept.letter || HELLO, maxLength: LONGEST, rows: 6, id: 'words' });
  words.setAttribute('aria-label', 'Your letter');
  const stuck = para('Or, if you’re stuck:', 'small');
  const post = button('Fold it up', () => {
    const all = words.value.trim();
    if (bare(all)) {
      stuck.textContent = 'You haven’t said anything yet. If you’re stuck:';
      $('heard').textContent = 'You haven’t said anything yet.';
      return words.focus();
    }
    draft = '';
    save({ letter: all });
    noise.play('paper');
    lift();
    say('It’s by the paper tray. You haven’t put a stamp on it, but it isn’t going far.');
  });
  put('A letter', 'letter', [words, stuck, make('div', { className: 'starts' }, ...LETTERS.map((each, i) => button(['Say thank you', 'Ask how it is', 'Say sorry'][i]!, () => {
    // It mustn’t rub out anything that somebody’s thought of for themselves.
    const theirs = words.value.trim();
    const fresh = bare(theirs) || LETTERS.some((other) => other === theirs);
    const more = `${theirs} ${each.slice(HELLO.length).replace(/^./, (letter) => letter.toUpperCase())}`;
    if (fresh) words.value = each;
    else if (more.length <= LONGEST && !theirs.includes(each.slice(HELLO.length + 1))) words.value = more;
    words.focus();
  }, 'plain')))], post, button('Not now', () => {
    draft = words.value;
    lift();
  }, 'plain'));
  words.focus({ preventScroll: true });
  words.setSelectionRange(words.value.length, words.value.length);
}
function reply(): void {
  put('It’s written back', 'letter', REPLY.map((each) => para(each, 'typed')), button('Look behind door C', () => {
    nest = 'bare';
    it = { ...it, open: 'c', tinsel: 0 };
    lift();
    $('help').hidden = true;
    $('tuck').hidden = false;
    $('tuck').textContent = 'Put the tinsel back';
    $('tuck').focus({ preventScroll: true });
    say(ROBIN);
    $('heard').textContent = ROBIN;
    noise.chirp();
  }));
}
function tuck(): void {
  if (nest === 'bare') {
    nest = 'made';
    turned = performance.now();
    noise.play('paper');
    refresh();
    $('tuck').textContent = 'Shut the door, quietly';
    say(NEST);
    $('heard').textContent = NEST;
    return;
  }
  const { lines } = JOBS[LAST]!;
  save({ job: JOBS.length, done: true });
  noise.carol();
  put('The end of the last verse', 'printed', [drawn(picture(LAST, INKS), 'picture'), make('p', { className: 'verse' }, ...lines.flatMap((line, i) => (i ? [make('br'), line] : [line]))), para(ENDING)], button('Go and sing', after));
}
function after(): void {
  $('job').hidden = true;
  put('Word gets round', 'printed', [para('You’re the one who’s good with printers now. There’s nothing that you can do about it.'), para('Other people’s have several things wrong with them at once, and nobody leaves a note.')], button('Take a call-out', visit), button('Back to the start', title, 'plain'));
}

/* ---- Other people’s ---- */
function visit(): void {
  const seed = Math.floor(Math.random() * 0xffffffff);
  const client = CLIENTS[seed % CLIENTS.length]!;
  on = { client, since: performance.now() };
  it = callOut(seed, kept.fixed);
  nest = null;
  rung = 0;
  $('job').hidden = false;
  $('clock').textContent = `No. ${kept.fixed + 1}`;
  $('name').textContent = client;
  $('note').textContent = 'It’s broken.';
  $('tuck').hidden = true;
  $('help').hidden = false;
  lift();
  say('');
  $('heard').textContent = `Call-out ${kept.fixed + 1}, ${client}. They say that it’s broken.`;
}
function mended(): void {
  if (!on || 'job' in on) return;
  const took = Math.max(1, Math.round((performance.now() - on.since) / 1000));
  const best = kept.quick === null || took < kept.quick;
  save({ fixed: kept.fixed + 1, quick: best ? took : kept.quick });
  put('Mended', 'printed', [drawn(picture(kept.fixed, INKS), 'picture'), para(`That took you ${clock(took)}${rung ? `, and ${rung === 1 ? 'one call' : `${rung} calls`} to the helpline` : ''}.${best && kept.fixed > 1 ? ' That’s your quickest yet.' : ''}`), para(`${on.client} would like to know why it did that. Nobody knows.`, 'small')], button('Take another', visit), button('That’s enough', title, 'plain'));
}

/* ---- The manual ---- */
let page = 0;
function leaf(to: number): void {
  page = Math.max(0, Math.min(MANUAL.length - 1, to));
  const { name, words, table, picture: which } = MANUAL[page]!;
  const back = button('Back a page', () => leaf(page - 1), 'plain');
  const on_ = button('Next page', () => leaf(page + 1), 'plain');
  back.disabled = !page;
  on_.disabled = page === MANUAL.length - 1;
  const name_ = make('h2', { tabIndex: -1 }, name);
  const was = document.activeElement?.textContent;
  $('leaf').replaceChildren(
    make('p', { className: 'number' }, `Midwinter 4000 Owner’s Manual, page ${page + 1} of ${MANUAL.length}`),
    name_,
    ...(which ? [drawn(diagram(which), 'diagram')] : []),
    ...words.map((each) => para(each)),
    ...(table ? [make('dl', {}, ...table.map(([a, b]) => make('div', {}, make('dt', {}, a), make('dd', {}, b))))] : []),
    row(back, on_),
  );
  if (was === 'Back a page') (back.disabled ? on_ : back).focus({ preventScroll: true });
  if (was === 'Next page') (on_.disabled ? back : on_).focus({ preventScroll: true });
}
const beside = matchMedia('(min-width: 1080px)');
beside.addEventListener('change', () => {
  const within = $('manual').contains(document.activeElement);
  manual(false);
  if (within) (beside.matches ? $('leaf').querySelector('h2')! : $('read')).focus({ preventScroll: true });
});
function manual(open: boolean): void {
  const was = $('manual').classList.contains('open');
  $('manual').classList.toggle('open', open);
  $('office').inert = open || printing || !$('over').hidden;
  document.querySelector('header')!.inert = open;
  if (open) $('leaf').querySelector('h2')!.focus({ preventScroll: true });
  else if (was && !beside.matches && $('over').hidden) $('read').focus({ preventScroll: true });
}

/* ---- Hands ---- */
document.addEventListener('click', (event) => {
  const target = (event.target as Element).closest('[data-do]');
  if (target && !target.closest('[inert]')) press(target.getAttribute('data-do')!);
});
printer.addEventListener('keydown', (event) => {
  if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return;
  event.preventDefault();
  const target = (event.target as Element).closest('[data-do]');
  if (target) press(target.getAttribute('data-do')!);
});
$('ring').onclick = () => {
  const words = `${HOLDS[rung % HOLDS.length]!} ${helpline(it, asked)}`;
  rung += 1;
  noise.play('beep');
  say(words);
};
$('read').onclick = () => manual(true);
$('shut').onclick = () => manual(false);
$('tuck').onclick = tuck;
const sound = $('sound');
const hush = (loud: boolean): void => {
  noise.playing = loud;
  sound.setAttribute('aria-pressed', String(loud));
  write(SOUND_AS, loud ? 'on' : 'off');
};
sound.setAttribute('aria-pressed', String(noise.playing));
sound.onclick = () => hush(!noise.playing);
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.target instanceof HTMLTextAreaElement) return;
  if (event.key === 'm' || event.key === 'M') hush(!noise.playing);
  if (event.key !== 'Escape') return;
  if ($('manual').classList.contains('open')) manual(false);
  else if (it.open && !nest && !$('office').inert) press(`door:${it.open}`);
});
document.addEventListener('visibilitychange', () => noise.wait(document.hidden));
addEventListener('storage', (event) => {
  if (event.key !== KEPT_AS) return;
  const was = JSON.stringify(kept);
  kept = readKept(event.newValue);
  if (!on && JSON.stringify(kept) !== was) title();
});
leaf(0);
title();
