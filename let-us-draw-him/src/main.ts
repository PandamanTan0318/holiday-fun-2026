import { random, shuffled } from './chance';
import { canvas, drawStroke } from './crayon';
import { cutOut, type Cutout } from './cutouts';
import { gazette, headline, STORY } from './gazette';
import { look } from './look';
import { LETTERS, NIBS, OLD_ONE } from './nibs';
import { FRAME, portrait } from './portraits';
import { castOf, type Cast } from './puppet';
import { STANDS, type SceneName, type Props } from './scenes';
import { Screen } from './screen';
import { RUBBER, Sheet } from './sheet';
import { Sounds } from './sound';
import { CONFESSION, CUTAWAYS, ENOUGH, FLIGHT, ITS_HIM, LAST_QUESTION, LET_GO, MORNING, NOT_HIM, PARADE, QUESTIONS, remark, statement, type Kind, type Suspect } from './statements';
import { close, drawn, newCase, next, readFiles, SAVED_AS, writeFiles, type Case, type Files } from './store';
import { CRAYONS, WIDTH_NAMES } from './strokes';

const SOUND_AS = 'let-us-draw-him:sound';
/** A press straight after something changes was meant for whatever was there before. */
const SETTLE_MS = 300;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
/** Nothing’s been kept since, so what’s been kept is out of date. */
let unkept = false;
function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    unkept = false;
  } catch {
    unkept = true;
    // Nowhere to keep it. It’s still here until the page is closed.
  }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const film = find<HTMLCanvasElement>('#film');
const screen = new Screen(film);
const sheet = new Sheet(find('#sheet'), find('#mark'));
const sounds = new Sounds(load(SOUND_AS) !== 'off');
let files: Files = readFiles(load(SAVED_AS));
let changedAt = 0;
let kind: Kind = 'face';
let heard = 0;
/** Goes up every time the story moves on, so that nothing late gets a say. */
let scene = 0;

const NOBODY: Props = { cast: {}, before: [], parade: [], picked: -1, old: null, speaking: null };
let props: Props = NOBODY;

type Stage = 'title' | 'desk' | 'film' | 'page';
function stage(name: Stage): void {
  document.body.dataset.stage = name;
  for (const [id, on] of [['#title', 'title'], ['#desk', 'desk'], ['#caption', 'film'], ['#page', 'page']] as const) find<HTMLElement>(id).hidden = name !== on;
  find<HTMLElement>('#station').hidden = name === 'title';
  find<HTMLElement>('#numbers').hidden = true;
  film.style.visibility = name === 'desk' || name === 'page' ? 'hidden' : '';
  changedAt = performance.now();
  scene++;
  fitFilm();
}
/** The words go under the picture, and not over it. */
function fitFilm(): void {
  const caption = find<HTMLElement>('#caption');
  const words = caption.hidden ? find<HTMLElement>('#title') : caption;
  // The title’s only underneath when the screen’s upright.
  const under = !words.hidden && (words === caption || innerHeight >= innerWidth);
  screen.size(under ? words.clientHeight - parseFloat(getComputedStyle(words).paddingTop) : 0);
  line();
}
/** Runs a press, unless it came too soon to have been meant. */
function pressed(element: HTMLElement, act: () => void): void {
  element.addEventListener('click', () => {
    if (performance.now() - changedAt < SETTLE_MS) return;
    sounds.wake();
    act();
  });
}
// Enter held down would press one button after another.
document.addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
});

interface Act {
  readonly label: string;
  readonly act: () => void;
  readonly big?: boolean;
}
function offer(into: string, acts: readonly Act[], focus = true): HTMLButtonElement[] {
  const buttons = acts.map(({ label, act, big }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.classList.toggle('big', !!big);
    pressed(button, act);
    return button;
  });
  find(into).replaceChildren(...buttons);
  changedAt = performance.now();
  if (focus) buttons[0]?.focus({ preventScroll: true });
  return buttons;
}

interface Line {
  readonly text: string;
  readonly who?: string;
  /** When it’s said. */
  readonly then?: () => void;
}
/** For anybody listening. It’s always on the page, because a place that’s only just appeared isn’t read out. */
function speak(text: string): void {
  find('#aloud').textContent = text;
}
function caption(text: string, who?: string): void {
  const said = find('#said');
  const words = document.createElement('span');
  words.textContent = text;
  speak(who ? `${who}: ${text}` : text);
  if (!who) return said.replaceChildren(words);
  const name = document.createElement('b');
  name.textContent = who;
  said.replaceChildren(name, words);
}
/** One line after another, each until it’s been read. */
function say(lines: readonly Line[], last: string, done: () => void): void {
  let at = 0;
  const [button] = offer('#next', [{ label: '', big: true, act: () => {
    at++;
    if (at === lines.length) done();
    else show();
  } }]);
  const show = (): void => {
    const { text, who, then } = lines[at]!;
    changedAt = performance.now();
    then?.();
    caption(text, who);
    button!.textContent = at === lines.length - 1 ? last : 'Go on';
  };
  show();
}

const LABELS: Readonly<Record<SceneName, string>> = {
  title: 'A brick wall under a street lamp, in the snow, with wanted posters on it.',
  face: 'Wanted posters going up along a wall, with your drawing of his face on every one.',
  hand: 'A fireplace. The hand you drew comes down the chimney and takes a mince pie, then a carrot.',
  coat: 'The man you’ve drawn goes along behind a wall, and only his top half shows.',
  boot: 'He tiptoes along a rooftop in front of the moon, and goes down the chimney.',
  beast: 'Eight of the animal you drew, on a roof, in a row.',
  ride: 'A flash, and a photograph from a speed camera. He’s waving.',
  parade: 'Five of them in a row, against a wall with heights marked on it. One’s your drawing.',
  interview: 'He’s sitting at a table under a lamp, across from Sergeant Holt.',
  flight: 'He flies over the town, and behind him it turns from black and white to colour.',
  morning: 'Your desk, in colour, on Christmas morning. The box on it opens, and what you drew is inside. He’s waving at the window.',
};
function roll(name: SceneName, again = true): void {
  screen.show(name, again);
  film.setAttribute('aria-label', LABELS[name]);
  sounds.play(name === 'flight' || name === 'morning' ? 'colour' : 'film');
}

/** There may be another tab with cases of its own. */
function reread(): void {
  if (unkept) return;
  const saved = load(SAVED_AS);
  if (saved !== null) files = readFiles(saved);
}
function keep(open: Case): Case {
  reread();
  const theirs = files.open;
  // The same case, in two tabs. Neither loses anything.
  if (theirs?.number === open.number) open = { ...open, drawings: { ...theirs.drawings, ...open.drawings }, free: theirs.free || open.free };
  files = { ...files, open };
  save(SAVED_AS, writeFiles(files));
  return open;
}
const MAN = ['face', 'hand', 'coat', 'boot'] as const;
const men = new Map<number, Cast>();
/** Everybody from the cases before this one. */
function before(number: number): Cast[] {
  return files.closed.filter((each) => each.number !== number).map((each) => {
    const had = men.get(each.number) ?? castOf(each.drawings, 300, 1, MAN);
    men.set(each.number, had);
    return had;
  });
}

// The station door.
let tearing = false;
function title(): void {
  reread();
  stage('title');
  roll('title', false);
  tearing = false;
  const { open, closed } = files;
  const last = open?.drawings.face ? open : closed.at(-1);
  props = { ...NOBODY, cast: last ? castOf(last.drawings, 420, 3, ['face']) : {}, before: before(last?.number ?? 0) };
  if (open && (open.draft?.length || Object.keys(open.drawings).length)) {
    const [, tear] = offer('#start', [
      { label: `Carry on with case ${open.number}`, big: true, act: () => resume(open) },
      { label: 'Tear it up', act: () => {
        if (tearing) return begin();
        tearing = true;
        changedAt = performance.now();
        tear!.textContent = 'Tear up every drawing in it?';
      } },
    ], false);
  } else offer('#start', [{ label: closed.length ? 'He’s been seen again' : 'Take the case', big: true, act: begin }], false);
  find<HTMLElement>('#old').hidden = !closed.length;
  find('#cases').replaceChildren(...closed.map((each) => {
    const [item, button, picture] = [document.createElement('li'), document.createElement('button'), document.createElement('canvas')];
    [picture.width, picture.height] = [132, 124];
    const face = each.drawings.face && cutOut(each.drawings.face, 112, 1);
    if (face) {
      const scale = Math.min(118 / face.w, 110 / face.h);
      picture.getContext('2d')!.drawImage(face.takes[0]!, 66 - (face.w * scale) / 2, 64 - (face.h * scale) / 2, face.w * scale, face.h * scale);
    }
    button.type = 'button';
    button.append(picture, `Case ${each.number}`);
    pressed(button, () => paper(each, false));
    item.append(button);
    return item;
  }));
  find('#title').scrollTop = 0;
}
function begin(): void {
  reread();
  const made = newCase(files);
  keep(made);
  resume(made);
}
function resume(open: Case): void {
  const wanted = next(open);
  if (wanted === 'wish' && !open.free) parade(open);
  else if (wanted) desk(open, wanted);
  else title();
}

// The desk.
const [note, done, more, undo, redo, clear, nibs] = ['#note', '#done', '#more', '#undo', '#redo', '#clear', '#nibs'].map((id) => find<HTMLButtonElement>(id)) as [HTMLElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
let current: Case | null = null;
let noted = 0;
let drafted = 0;
/** Something’s been drawn, or undone, since it was last kept. */
let touched = false;
/** What’s on the desk is kept as well, for anybody who’s called away. */
function draft(): void {
  clearTimeout(drafted);
  drafted = 0;
  if (!current || !touched) return;
  reread();
  const theirs = files.open;
  // Another tab’s got further than this one, or finished.
  if (files.closed.some(({ number }) => number === current!.number) || (theirs && (theirs.number !== current.number || drawn(theirs) > drawn(current)))) return;
  touched = false;
  current = { ...current, draft: sheet.drawing };
  keep(current);
}
function mention(text: string): void {
  clearTimeout(noted);
  note.textContent = text;
  speak(text);
  noted = window.setTimeout(() => (note.textContent = ''), 5000);
}
/** Greyed out, but still there to be found: a button that vanishes takes the keyboard’s place with it. */
const allow = (button: HTMLElement, on: boolean): void => button.setAttribute('aria-disabled', String(!on));
const allowed = (button: HTMLElement): boolean => button.getAttribute('aria-disabled') !== 'true';

function tellMore(open: Case): void {
  const { tellings } = statement(kind);
  const lines = tellings[open.telling % tellings.length]!;
  const line = document.createElement('p');
  line.textContent = lines[heard]!;
  heard++;
  speak(line.textContent);
  const box = find<HTMLElement>('#lines');
  box.append(line);
  box.scrollTop = box.scrollHeight;
  allow(more, heard < lines.length);
}
function desk(open: Case, wanted: Kind): void {
  [current, kind, heard] = [null, wanted, 0];
  const { form, rule, arrow, who, where, done: finished } = statement(kind);
  stage('desk');
  sounds.play('desk');
  find('#form b').textContent = form;
  find('#form span').textContent = rule;
  find<HTMLElement>('#arrow').hidden = !arrow;
  find('#name').textContent = who;
  find('#where').textContent = where;
  find('#lines').replaceChildren();
  nibs.textContent = kind === 'wish' ? 'Show me what Nibs wanted' : 'Let Constable Nibs do it';
  done.textContent = finished;
  note.textContent = '';
  tellMore(open);
  sheet.size();
  sheet.leave();
  sheet.lay(open.draft);
  choose(kind === 'wish' ? 5 : 0, 1);
  face();
  [current, touched] = [open, false];
  find<HTMLElement>('#name').focus({ preventScroll: true });
}
function offDesk(): void {
  clearTimeout(drafted);
  drafted = 0;
  current = null;
}
function face(blink = false): void {
  const pen = find<HTMLCanvasElement>('#who').getContext('2d')!;
  pen.clearRect(0, 0, FRAME, FRAME);
  portrait(pen, kind, blink);
}
sheet.changed = () => {
  allow(undo, sheet.canUndo);
  allow(redo, sheet.canRedo);
  allow(clear, sheet.drawing.length > 0);
  allow(done, sheet.drawing.length > 0 && !sheet.helping);
  touched = true;
  if (current && !drafted) drafted = window.setTimeout(draft, 700);
};
sheet.rubbing = (speed) => sounds.scratch(speed);
sheet.full = () => mention('That’s all the wax this sheet will take. Undo some, or it’s finished.');

pressed(more, () => {
  if (current && allowed(more)) tellMore(current);
});
undo.addEventListener('click', () => sheet.undo());
redo.addEventListener('click', () => sheet.redo());
clear.addEventListener('click', () => {
  if (!allowed(clear)) return;
  sheet.clear();
  mention('A clean sheet. Undo brings it back.');
});
pressed(nibs, () => sheet.help(NIBS[kind], calm.matches));
pressed(done, () => {
  if (!current || !allowed(done)) return;
  const { drawing } = sheet;
  if (!look(drawing)) return mention('There’s nothing on it yet.');
  sounds.stamp();
  const open: Case = { ...current, draft: undefined, drawings: { ...current.drawings, [kind]: drawing } };
  offDesk();
  if (kind === 'wish') {
    reread();
    const [after, closed] = close(files, open);
    files = after;
    save(SAVED_AS, writeFiles(files));
    morning(closed);
  } else {
    cutaway(keep(open), kind);
  }
});
addEventListener('keydown', (event) => {
  if (document.body.dataset.stage !== 'desk' || event.altKey || !(event.ctrlKey || event.metaKey)) return;
  const letter = event.key.toLowerCase();
  if (letter !== 'z' && letter !== 'y') return;
  event.preventDefault();
  if (letter === 'y' || event.shiftKey) sheet.redo();
  else sheet.undo();
});

/** A row where one’s chosen, that the arrow keys go along. */
function radios(id: string, names: readonly string[], fill: (button: HTMLButtonElement, i: number) => void, pick: (i: number) => void): (i: number) => void {
  const buttons = names.map((name, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-label', name);
    button.title = name;
    fill(button, i);
    button.addEventListener('click', () => pick(i));
    button.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const to = (i + step + names.length) % names.length;
      pick(to);
      buttons[to]!.focus();
    });
    return button;
  });
  find(id).replaceChildren(...buttons);
  return (chosen) => buttons.forEach((button, i) => {
    button.setAttribute('aria-checked', String(i === chosen));
    button.tabIndex = i === chosen || (chosen < 0 && i === 0) ? 0 : -1;
  });
}
let [wax, held] = [0, 1];
function choose(colour: number, width: number): void {
  if (!sheet.swap(() => {
    sheet.colour = colour;
    sheet.width = width;
  })) return;
  if (colour !== RUBBER) [wax, held] = [colour, width];
  showWax(colour === RUBBER ? -1 : colour);
  showWidth(colour === RUBBER ? 3 : width);
}
const showWax = radios('#crayons', CRAYONS.map(({ name }) => name), (button, i) => {
  button.style.setProperty('--wax', CRAYONS[i]!.hex);
  button.append(document.createElement('i'));
}, (i) => choose(i, held));
const WAYS = ['M5 20q8-16 12-6t14-8', 'M5 18q8-12 12-4t14-6', 'M8 13h19', 'm7 15 9-10 12 7-9 10h-8zM12 9l11 8'] as const;
const showWidth = radios('#widths', [...WIDTH_NAMES, 'Rubber'], (button, i) => {
  button.innerHTML = `<svg viewBox="0 0 34 26" aria-hidden="true"><path d="${WAYS[i]}" stroke-width="${[2, 5, 15, 2][i]}" /></svg>`;
}, (i) => (i === 3 ? choose(RUBBER, 1) : choose(wax, i)));

// The film.
function cutaway(open: Case, shown: Exclude<Kind, 'wish'>): void {
  stage('film');
  props = { ...NOBODY, cast: castOf(open.drawings) };
  roll(shown);
  if (shown === 'beast') sounds.bells();
  if (shown === 'ride') {
    const now = scene;
    window.setTimeout(() => {
      if (scene === now && !document.hidden) sounds.flash();
    }, calm.matches ? 0 : 1400);
  }
  const { who } = statement(shown);
  const words = remark(shown, look(open.drawings[shown]!)!);
  say([...CUTAWAYS[shown].map((text) => ({ text, who: 'Sergeant Holt' })), { text: words, who: who.split(',')[0]! }], shown === 'ride' ? 'And then?' : 'Next witness', () => resume(open));
}

function parade(open: Case): void {
  stage('film');
  const past = before(open.number);
  const others: Suspect[] = ['kevin', 'gnome', 'clive', 'stand'];
  // Men from other years take the hat stand’s place first.
  for (let i = 0; i < Math.min(3, past.length); i++) others[3 - i] = 'before';
  const row = shuffled<Suspect>(['him', ...others], random(open.number * 17 + 4));
  props = { ...NOBODY, cast: castOf(open.drawings), before: past, parade: row };
  roll('parade');
  const HOLT = 'Sergeant Holt';
  say(PARADE.map((text) => ({ text, who: HOLT })), 'Have a look', () => {
    const numbers = find<HTMLElement>('#numbers');
    numbers.hidden = false;
    caption('Which one is it? Take your time.', HOLT);
    find('#next').replaceChildren();
    const about: Readonly<Record<Suspect, string>> = { him: 'just like your drawing', clive: 'his beard’s slipping', gnome: 'very short, with a fishing rod', kevin: 'melting', stand: 'thin, in a hat', before: 'also in crayon' };
    const buttons = row.map((who, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = String(i + 1);
      button.setAttribute('aria-label', `Number ${i + 1}: ${about[who]}`);
      const point = (on: boolean) => (): void => {
        if (props.parade === row) props = { ...props, picked: on ? i : -1 };
      };
      button.addEventListener('pointerenter', point(true));
      button.addEventListener('focus', point(true));
      button.addEventListener('pointerleave', point(false));
      button.addEventListener('blur', point(false));
      pressed(button, () => {
        props = { ...props, picked: i };
        if (who !== 'him') return caption(NOT_HIM[who], HOLT);
        numbers.hidden = true;
        sounds.stamp();
        say([{ text: ITS_HIM, who: 'Mrs Edna Pell' }], 'Ask him some questions', () => interview(open));
        props = { ...props, picked: i };
      });
      return button;
    });
    numbers.replaceChildren(...buttons);
    line();
    changedAt = performance.now();
    buttons[0]!.focus({ preventScroll: true });
  });
}
/** A number under everybody’s feet. */
function line(): void {
  find('#numbers').querySelectorAll<HTMLElement>('button').forEach((button, i) => {
    button.style.left = `${screen.across(STANDS[i]!) * 100}%`;
  });
}
film.addEventListener('click', (event) => {
  const numbers = find<HTMLElement>('#numbers');
  if (numbers.hidden || screen.showing !== 'parade') return;
  const { left, top } = film.getBoundingClientRect();
  const [x] = screen.spot(event.clientX - left, event.clientY - top);
  const nearest = STANDS.findIndex((stand) => Math.abs(stand - x) < 72);
  if (nearest >= 0) numbers.querySelectorAll('button')[nearest]!.click();
});

function interview(open: Case): void {
  stage('film');
  props = { ...NOBODY, cast: castOf(open.drawings, 640) };
  roll('interview');
  const asked = new Set<number>();
  const turn = (who: Props['speaking']): void => {
    props = { ...props, speaking: who };
  };
  const list = (): void => {
    turn(null);
    caption(asked.size ? 'Anything else?' : 'He’s all yours. Ask him what you like.', 'Sergeant Holt');
    const left = QUESTIONS.map(({ ask, answer }, i) => ({ i, label: ask, act: () => {
      asked.add(i);
      say([{ text: answer, who: 'Him', then: () => turn('him') }], 'I see', list);
    } })).filter(({ i }) => !asked.has(i));
    offer('#next', asked.size >= ENOUGH ? [{ label: LAST_QUESTION, big: true, act: confess }, ...left] : left);
  };
  const confess = (): void => {
    let old: Cutout | null = null;
    say(
      CONFESSION.map(({ who, line: text, old: out }) => ({ text, who: who === 'him' ? 'Him' : 'Sergeant Holt', then: () => {
        if (out && !old) {
          old = cutOut(OLD_ONE);
          screen.restart();
        }
        props = { ...props, speaking: who, old };
      } })),
      'Let him go',
      () => {
        const freed: Case = { ...open, free: true };
        keep(freed);
        flight(freed);
      },
    );
  };
  list();
}
function flight(open: Case): void {
  stage('film');
  props = { ...NOBODY, cast: castOf(open.drawings) };
  roll('flight');
  sounds.bells();
  say([LET_GO, ...FLIGHT].map((text) => ({ text, who: 'Sergeant Holt' })), 'One more thing', () => desk(open, 'wish'));
}
function morning(open: Case): void {
  stage('film');
  props = { ...NOBODY, cast: castOf(open.drawings) };
  roll('morning');
  sounds.bells();
  say(MORNING.map((text) => ({ text })), 'Read the paper', () => paper(open, true));
}

// The front page.
let printed = 0;
function paper(closed: Case, fresh: boolean): void {
  stage('page');
  const cast = castOf(closed.drawings, 640, 1);
  const picture = find<HTMLImageElement>('#gazette');
  const now = ++printed;
  picture.classList.remove('new');
  picture.removeAttribute('src');
  picture.alt = `The Dithering Gazette. ${headline(closed.telling)}. ${STORY.join(' ')} There’s a picture of the man you drew, waving, with his vehicle in the sky behind him.`;
  let page: HTMLCanvasElement | null = null;
  void Promise.all(['40px Poster', '20px Typed', 'italic 40px Molle'].map((font) => document.fonts.load(font))).catch(() => undefined).then(() => {
    if (now !== printed) return;
    page = gazette(cast, closed.number, closed.telling);
    picture.src = page.toDataURL('image/png');
    picture.classList.toggle('new', fresh);
  });
  offer('#after', [
    { label: 'Save the page', big: true, act: () => page?.toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `dithering-gazette-${closed.number}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    }) },
    { label: 'Back to the station', act: leave },
  ]);
}
function leave(): void {
  if (current) {
    sheet.leave();
    draft();
    offDesk();
  }
  title();
  find<HTMLElement>('#start button').focus({ preventScroll: true });
}

const station = find<HTMLButtonElement>('#station');
pressed(station, leave);
const speaker = find<HTMLButtonElement>('#sound');
speaker.setAttribute('aria-pressed', String(sounds.playing));
speaker.addEventListener('click', () => {
  sounds.playing = !sounds.playing;
  speaker.setAttribute('aria-pressed', String(sounds.playing));
  save(SOUND_AS, sounds.playing ? 'on' : 'off');
});
document.addEventListener('visibilitychange', () => {
  sounds.rest(document.hidden);
  if (document.hidden && current) draft();
});
addEventListener('storage', ({ key }) => {
  if ((key === SAVED_AS || key === null) && document.body.dataset.stage === 'title') {
    const focused = find('#start').contains(document.activeElement);
    title();
    if (focused) find<HTMLElement>('#start button').focus({ preventScroll: true });
  }
});

/** DRAW HIM, by hand. */
const scrawl = find<HTMLCanvasElement>('#scrawl');
const words = [0, 1].map((take) => {
  const [made, pen] = canvas(832, 640);
  pen.scale(0.64, 0.64);
  LETTERS.forEach((points, i) => drawStroke(pen, { colour: i < 7 ? 9 : 1, width: 1, points }, i, take + 1));
  return made;
});
[scrawl.width, scrawl.height] = [832, 640];

let lastFrame = performance.now();
let blinked = false;
let word = -1;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (document.body.dataset.stage === 'desk') {
    sheet.draw();
    const blink = !calm.matches && now % 4300 < 140;
    if (blink !== blinked) face((blinked = blink));
    return;
  }
  if (document.body.dataset.stage === 'page') return;
  if (document.body.dataset.stage === 'title') {
    const take = calm.matches ? 0 : Math.floor(now / 190) % 2;
    if (take !== word) {
      word = take;
      const pen = scrawl.getContext('2d')!;
      pen.clearRect(0, 0, 832, 640);
      pen.drawImage(words[take]!, 0, 0);
    }
  }
  screen.still = calm.matches;
  screen.draw(seconds, props);
}
const watcher = new ResizeObserver(() => {
  fitFilm();
  sheet.size();
});
watcher.observe(document.body);
watcher.observe(find('#caption'));
watcher.observe(find('#title'));

title();
void document.fonts.load('40px Poster').finally(() => {
  requestAnimationFrame(frame);
  document.body.dataset.ready = '';
});
