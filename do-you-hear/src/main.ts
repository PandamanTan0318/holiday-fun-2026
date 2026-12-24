import { Sound } from './audio';
import { BAR, BARS, EIGHTH, WORDS } from './carol';
import { Cords, type Point } from './cords';
import { connect, evening, happy, next, over, request, written, type Heard, type Night } from './night';
import { HINTS, PEOPLE, SOCKETS, TURNS, VILLAGE, type Turn, type Who } from './people';
import { lonely, room } from './rooms';
import { curl, read, settled, type Line, type Mood } from './script';
import { BEST_AS, readBest, readNight, SAVED_AS, SOUND_AS, writeNight } from './store';

const find = <T extends Element>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`No ${selector}`);
  return found;
};
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, looks: string, text = ''): HTMLElementTagNameMap[K] => {
  const made = document.createElement(tag);
  if (looks) made.className = looks;
  made.textContent = text;
  return made;
};
const load = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const save = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // It'll have to be remembered in the old-fashioned way.
  }
};

type Stage = 'title' | 'board' | 'asking' | 'talking' | 'gather' | 'carol' | 'end';
const body = document.body;
const film = find<HTMLElement>('#film');
const panes = [...document.querySelectorAll<HTMLElement>('.pane')] as [HTMLElement, HTMLElement];
const crowd = find<HTMLElement>('#crowd');
const words = find<HTMLElement>('#words');
const on = find<HTMLButtonElement>('#on');
const again = find<HTMLButtonElement>('#again');
const board = find<HTMLElement>('#board');
const desk = [...document.querySelectorAll<HTMLElement>('#desk i')];
const notebook = find<HTMLDialogElement>('#notebook');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const sound = new Sound(load(SOUND_AS) !== 'off');
const cords = new Cords(find<SVGSVGElement>('#cords'), () => calm.matches);
const RED = '#d8412f';
const CREAM = '#f1e6cc';
const COLOURS = ['#d8412f', '#f1e6cc', '#e0ae48', '#6fb7c9', '#e88aa0', '#8cc27a', '#b795d6'];

let stage: Stage = 'title';
let night: Night = readNight(load(SAVED_AS)) ?? evening();
let caller: Who | null = null;
/** The call going on, how far it has got, and when it turns out well. */
let call: { to: Who; heard: Heard; at: number; turns: number } | null = null;
let singers: Who[] = [];
let mouse: Point | null = null;
let hinted: Turn | null = null;
/** Until when a press is only the end of a double click on something that has gone. */
let held = 0;
let moved = 0;
const hold = (long = 450): void => {
  held = performance.now() + long;
};
const early = (): boolean => performance.now() < held;

// ---- The switchboard ----

const sockets = new Map<Who, HTMLButtonElement>();
for (const who of SOCKETS) {
  const item = make('li', '');
  const button = make('button', 'socket');
  button.type = 'button';
  button.dataset.who = who;
  button.append(make('span', 'lamp'), make('span', 'hole'), make('span', 'plate', PEOPLE[who].label));
  button.addEventListener('click', () => press(who));
  item.append(button);
  find('#sockets').append(item);
  sockets.set(who, button);
}
const socket = (who: Who): HTMLButtonElement => sockets.get(who)!;
function middle(thing: Element): Point {
  const all = board.getBoundingClientRect();
  const { left, top, width, height } = thing.getBoundingClientRect();
  return { x: left - all.left + width / 2, y: top - all.top + height / 2 };
}
const hole = (who: Who): Point => middle(socket(who).querySelector('.hole')!);

/** Put every cord where it should be. */
function plugIn(now = false): void {
  const [first, second] = desk.map(middle) as [Point, Point];
  if (stage === 'gather' || stage === 'carol' || stage === 'end') {
    singers.forEach((who, i) => cords.pull(who, { x: first.x + ((second.x - first.x) * (i % 7)) / 6, y: first.y }, hole(who), COLOURS[i % COLOURS.length]!, now));
    return;
  }
  if (!caller) return cords.clear();
  cords.pull('caller', first, hole(caller), RED, now);
  cords.pull('to', second, call ? hole(call.to) : (mouse ?? { x: second.x, y: second.y - 34 }), CREAM, now);
}

function paintBoard(): void {
  const glad = new Set<Who>(stage === 'talking' && call ? happy(progress()) : happy(night.done));
  const midnight = stage === 'gather' || stage === 'carol' || stage === 'end';
  if (midnight) glad.add('vicar');
  for (const [who, button] of sockets) {
    const lit = stage === 'board' ? night.lit.includes(who) : stage === 'gather' ? (singers.length ? glad.has(who) && !singers.includes(who) : who === 'vicar') : false;
    const waiting = (stage === 'asking' || stage === 'talking') && night.lit.includes(who) && who !== caller;
    const live = who === caller || who === call?.to || (midnight && singers.includes(who));
    button.classList.toggle('lit', lit);
    button.classList.toggle('waiting', waiting);
    button.classList.toggle('live', live);
    button.classList.toggle('glad', glad.has(who));
    const open = stage === 'asking' ? true : lit;
    button.setAttribute('aria-disabled', String(!open));
    button.setAttribute('aria-label', PEOPLE[who].label + (lit || waiting ? ', ringing' : live ? ', on the line' : ''));
  }
  body.dataset.stage = stage;
  const time = find('#time');
  time.replaceChildren();
  if (stage === 'title') return;
  time.append(make('b', '', stage === 'gather' ? '11.55' : stage === 'carol' || stage === 'end' ? '12.00' : written(night.calls)));
  const voices = make('span', '', ` ${glad.size} of ${VILLAGE.length}`);
  voices.append(make('i', '', ' for midnight'));
  time.append(voices);
}

// ---- The film ----

const drawn = new Map<HTMLElement, string>();
/** Draw somebody at home, unless that's what is there already. */
function show(pane: HTMLElement, who: Who, mood: Mood, done: ReadonlySet<Turn>, speaking: boolean): void {
  const key = `${who} ${mood} ${[...done].join(' ')}`;
  if (drawn.get(pane) !== key) {
    pane.innerHTML = room(who, mood, done);
    pane.append(make('span', 'where', PEOPLE[who].label));
    drawn.set(pane, key);
  }
  pane.classList.remove('speaking');
  // So that the mouth starts again, and not only when the face changes.
  void pane.offsetWidth;
  pane.classList.toggle('speaking', speaking);
  pane.classList.toggle('colour', happy(done).includes(who));
}
function village(): void {
  film.className = 'one colour-night';
  panes[0].innerHTML = lonely();
  panes[0].className = 'pane colour';
  drawn.delete(panes[0]);
}
function gathered(singing: boolean): void {
  film.className = 'many';
  const cells = singers.length;
  const rows = Math.ceil(cells / Math.ceil(Math.sqrt(cells * 1.1)));
  crowd.replaceChildren();
  let placed = 0;
  for (let r = 0; r < rows; r++) {
    const strip = make('div', 'strip');
    const width = Math.ceil((cells - placed) / (rows - r));
    for (const who of singers.slice(placed, placed + width)) {
      const cell = make('div', `cell${singing ? ' singing' : ''}`);
      cell.innerHTML = room(who, 'glad', night.done);
      cell.style.setProperty('--late', `${(placed % 5) * -0.17}s`);
      strip.append(cell);
      placed++;
    }
    crowd.append(strip);
  }
}

function say(line: Line | null, extra: readonly HTMLElement[] = []): void {
  words.replaceChildren();
  if (line) {
    if (line.who) words.append(make('b', 'name', PEOPLE[line.who].name));
    words.append(make('p', line.who ? 'speech' : 'aside', line.text));
  }
  words.append(...extra);
}
const tell = (text: string): HTMLElement => make('p', 'aside', curl(text));
function choices(go: string | null, soft: string | null = null): void {
  on.hidden = go === null;
  if (go !== null) on.textContent = go;
  again.hidden = soft === null;
  if (soft !== null) again.textContent = soft;
}

// ---- The evening ----

function toBoard(first = false): void {
  caller = null;
  call = null;
  mouse = null;
  if (over(night)) return gather();
  stage = 'board';
  village();
  paintBoard();
  plugIn();
  const many = night.lit.length;
  say(null, [
    tell(
      first && night.calls === 0
        ? "There's a lamp lit on the board. Somebody wants to make a call. Press it to answer."
        : many === 1
          ? 'One lamp lit. Press it to answer.'
          : `${many === 2 ? 'Two' : 'Three'} lamps lit. Answer whichever you like. The others will wait.`,
    ),
  ]);
  choices(null);
  find<HTMLElement>('#open').hidden = false;
  void sound.wake().then(() => sound.buzz());
  socket(night.lit[0]!).focus({ preventScroll: true });
}
function answer(who: Who): void {
  caller = who;
  call = null;
  stage = 'asking';
  hold();
  const ask = request(night, who);
  sound.plug();
  film.style.setProperty('--wait', '0s');
  sound.speak(ask.line);
  film.className = 'one';
  show(panes[0], who, ask.line.mood, night.done, true);
  const slip = make('p', 'slip');
  if (ask.to) slip.append('Asked for ', make('b', '', PEOPLE[ask.to].label), night.calls === 0 ? '. Press that socket to put them through.' : '. Put them through, or don’t.');
  else slip.append('Didn’t ask for anybody. Who do you think?');
  say(ask.line, [slip]);
  choices(null, 'Keep them waiting');
  paintBoard();
  plugIn();
}
function putThrough(to: Who): void {
  if (!caller) return;
  held = 0;
  moved = performance.now() + 350;
  const heard = connect(night, caller, to);
  const { lines } = heard;
  const glad = lines.findIndex((line, i) => line.mood === 'glad' && i >= lines.length * 0.55);
  call = { to, heard, at: 0, turns: heard.does ? (glad < 0 ? lines.length - 1 : glad) : Infinity };
  stage = 'talking';
  save(SAVED_AS, writeNight(heard.night));
  sound.hush();
  sound.plug();
  sound.ring();
  step(0.95);
  // On a small phone the board is a scroll away from what they say.
  scrollTo({ top: 0 });
  plugIn();
  on.focus({ preventScroll: true });
}
/** What has been put right, as far as this conversation has got. */
const progress = (): ReadonlySet<Turn> => (call && call.at >= call.turns ? call.heard.night.done : night.done);

function step(wait = 0): void {
  if (!call || !caller) return;
  const { heard, at, to } = call;
  const line = heard.lines[at]!;
  const done = progress();
  film.className = 'two';
  // Whoever isn't speaking keeps the face they had.
  const face = (who: Who): Mood => heard.lines.slice(0, at + 1).filter((said) => said.who === who).at(-1)?.mood ?? 'plain';
  show(panes[0], caller, face(caller), done, line.who === caller);
  show(panes[1], to, face(to), done, line.who === to);
  if (at === call.turns) sound.bloom();
  film.style.setProperty('--wait', `${wait}s`);
  sound.speak(line, wait);
  const last = at === heard.lines.length - 1;
  if (last) hold(300);
  const extra: HTMLElement[] = [];
  if (last && heard.does) {
    const now = happy(heard.night.done).filter((who) => !happy(night.done).includes(who));
    if (now.length) extra.push(make('p', 'slip gladly', `${names(now)} will be by the telephone at midnight.`));
  }
  if (last && heard.learnt.length && !heard.does) extra.push(make('p', 'slip', 'You’ve put that in your notebook.'));
  say(line, extra);
  choices(last ? 'Pull the cords out' : 'Go on');
  paintBoard();
}
function names(who: readonly Who[]): string {
  const all = who.map((one) => (one === 'surgery' ? 'the parrot' : PEOPLE[one].name.replace(/,.*/, '')));
  const text = all.length < 2 ? (all[0] ?? '') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)!}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
function onward(event?: MouseEvent): void {
  // The page can scroll under a finger as somebody is put through. Keys can be as quick as they like.
  if (early() || (event?.detail && performance.now() < moved)) return;
  if (stage === 'title') {
    void sound.wake();
    sureAgain.forget();
    toBoard(true);
  } else if (stage === 'talking' && call) {
    if (call.at < call.heard.lines.length - 1) {
      call.at++;
      sound.hush();
      step();
    } else {
      night = call.heard.night;
      sound.hush();
      sound.unplug();
      cords.clear();
      toBoard();
    }
  } else if (stage === 'gather') {
    if (singers.length) return carol();
    singers = ['vicar'];
    sound.hush();
    sound.plug();
    sound.hello('vicar', 0);
    gatherMore();
  } else if (stage === 'carol') finish();
}

// ---- Midnight ----

const invited = (): Who[] => VILLAGE.filter((who) => who === 'vicar' || happy(night.done).includes(who));
function gather(): void {
  hold();
  scrollTo({ top: 0 });
  caller = null;
  call = null;
  singers = [];
  cords.clear();
  stage = 'gather';
  find<HTMLElement>('#open').hidden = true;
  const [line] = read(
    night.done.has('carols')
      ? "vicar:) Operator? It's nearly midnight, and the board's gone quiet. Would you put us all through? All of us, to all of us?"
      : "vicar:o Operator? Were you humming? I could hear you down the line. But if I can hear you, then anybody could hear anybody! Would you put us all through?",
  );
  film.className = 'one';
  show(panes[0], 'vicar', line!.mood, night.done, true);
  panes[0].classList.add('colour');
  sound.speak(line!);
  say(line!);
  choices('Put the Vicar through');
  paintBoard();
  on.focus({ preventScroll: true });
}
function gatherMore(): void {
  hold();
  const left = invited().length - singers.length;
  gathered(false);
  paintBoard();
  plugIn();
  say(null, [tell(left === 0 ? (singers.length === 1 ? 'Only the one voice, this year.' : `That's everybody who's still up. If you dropped a pin, they'd hear it in ${singers.length} places.`) : singers.length === 1 ? 'One voice, all by itself. Now plug in everybody else whose lamp is lit.' : `${left === 1 ? 'One more lamp' : `${left} more lamps`} lit.`)]);
  choices(left === 0 ? 'Silent Night' : 'Put the rest through');
}
function carol(): void {
  for (const who of invited()) if (!singers.includes(who)) singers.push(who);
  stage = 'carol';
  hold(1200);
  scrollTo({ top: 0 });
  sound.hush();
  sound.rests();
  gathered(true);
  paintBoard();
  plugIn();
  choices('Skip to the end');
  on.focus({ preventScroll: true });
  let at = -0.6;
  let bar = -1;
  let verse = -1;
  let last = performance.now();
  const beat = (now: number): void => {
    if (stage !== 'carol') return;
    // A tab in the background gets no frames, so the choir waits for you.
    at += Math.min(0.1, (now - last) / 1000);
    last = now;
    const long = BAR * EIGHTH;
    if (bar < BARS - 1 && at > (bar + 1) * long - 0.12) {
      bar++;
      sound.bar(singers, bar, Math.max(0, bar * long - at));
    }
    const singing = WORDS.filter(([from]) => at >= from * long).length - 1;
    if (singing !== verse) {
      verse = singing;
      words.replaceChildren(make('p', 'sung', WORDS[verse]![1]));
    }
    if (at > BARS * long) finish();
    else requestAnimationFrame(beat);
  };
  words.replaceChildren(tell('Midnight.'));
  requestAnimationFrame(beat);
}
function finish(): void {
  stage = 'end';
  hold();
  sound.rests();
  const count = singers.length;
  save(BEST_AS, String(Math.max(count, readBest(load(BEST_AS)))));
  save(SAVED_AS, '');
  gathered(false);
  paintBoard();
  const missing = VILLAGE.filter((who) => !singers.includes(who));
  const lines = [make('b', 'name', count === VILLAGE.length ? 'Everybody' : `${count} of ${VILLAGE.length} at midnight`)];
  if (missing.length) {
    lines.push(make('p', 'speech', `“Merry Christmas, Operator.”`));
    const who = missing.length > 4 ? `The other ${missing.length}` : names(missing);
    lines.push(tell(`${who} went to bed without a call. There's always another Christmas Eve on this board.`));
  } else {
    lines.push(make('p', 'speech', '“Merry Christmas, Operator! You’ve a lovely voice!”'));
    lines.push(tell("You'd left your own key open. They've been listening to you sing all along."));
  }
  say(null, lines);
  choices(null, missing.length ? 'Have the evening again' : 'Start the evening again');
  again.focus({ preventScroll: true });
}
function restart(): void {
  night = evening();
  singers = [];
  hinted = null;
  save(SAVED_AS, '');
  cords.clear();
  sound.hush();
  sound.rests();
  void sound.wake();
  toBoard(true);
}

// ---- Hands ----

function press(who: Who): void {
  void sound.wake();
  if (stage === 'board') {
    if (night.lit.includes(who)) answer(who);
    else say(null, [tell(`Nobody's ringing from ${PEOPLE[who].label.replace(/^The /, 'the ')}. Answer one of the lamps that's lit.`)]);
  } else if (stage === 'asking') {
    if (who !== caller) putThrough(who);
    else if (!early()) wait();
  } else if (stage === 'gather') {
    if (!invited().includes(who) || singers.includes(who) || (who !== 'vicar' && !singers.length)) return;
    singers.push(who);
    sound.hush();
    sound.plug();
    sound.hello(who, singers.length - 1);
    gatherMore();
    const lit = invited().find((one) => !singers.includes(one));
    (lit ? socket(lit) : on).focus({ preventScroll: true });
  }
}
function wait(): void {
  if (stage !== 'asking') return;
  const was = caller;
  sound.hush();
  sound.unplug();
  toBoard();
  if (was) socket(was).focus({ preventScroll: true });
}
on.addEventListener('click', onward);
film.addEventListener('click', (event) => {
  if (stage === 'talking') onward(event);
});
/** Ask twice before a whole evening goes. */
function twice(button: HTMLButtonElement, then: () => void): { press: () => void; forget: () => void } {
  const asking = 'Lose this evening?';
  let was = '';
  let sure = false;
  let timers: number[] = [];
  const forget = (): void => {
    timers.forEach(clearTimeout);
    timers = [];
    sure = false;
    if (button.textContent === asking) button.textContent = was;
  };
  const press = (): void => {
    if (sure) {
      forget();
      then();
    } else if (!timers.length) {
      was = button.textContent;
      button.textContent = asking;
      // Not at once, or a double click would be a yes.
      timers = [window.setTimeout(() => (sure = true), 450), window.setTimeout(forget, 4450)];
    }
  };
  return { press, forget };
}
const sureAgain = twice(again, restart);
again.addEventListener('click', () => {
  if (stage === 'asking') {
    if (!early()) wait();
  } else if (stage === 'title') sureAgain.press();
  else if (!early()) restart();
});
// A held key says one thing, not the whole conversation.
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
  if (event.key === 'Escape' && !notebook.open) wait();
});
board.addEventListener('pointermove', (event) => {
  if (stage !== 'asking' || event.pointerType !== 'mouse') return;
  const all = board.getBoundingClientRect();
  mouse = { x: event.clientX - all.left, y: event.clientY - all.top + 14 };
  plugIn();
});
board.addEventListener('pointerleave', () => {
  mouse = null;
  if (stage === 'asking') plugIn();
});
new ResizeObserver(() => plugIn(true)).observe(board);

const mute = find<HTMLButtonElement>('#sound');
mute.setAttribute('aria-pressed', String(sound.on));
mute.addEventListener('click', () => {
  sound.set(!sound.on);
  mute.setAttribute('aria-pressed', String(sound.on));
  save(SOUND_AS, sound.on ? 'on' : 'off');
});
document.addEventListener('visibilitychange', () => (document.hidden ? sound.rest() : sound.again()));

// ---- The notebook ----

const hint = find<HTMLElement>('#hint');
/** The evening as far as you have heard it. */
function latest(): Pick<Night, 'done' | 'notes'> {
  if (!call || stage !== 'talking') return night;
  return call.at === call.heard.lines.length - 1 ? call.heard.night : { notes: night.notes, done: progress() };
}
function openNotebook(): void {
  const known = latest();
  const glad = happy(known.done);
  find('#tally').textContent = `${known.done.size} of ${TURNS.length} things put right. At midnight you’ll want everybody happy, and by a telephone.`;
  const cards = SOCKETS.flatMap((who) => {
    const facts = known.notes.filter((note) => note[0] === who && !settled(note, known.done));
    if (!facts.length) return [];
    const card = make('section', glad.includes(who) ? 'glad' : '');
    const list = make('ul', '');
    for (const [, text] of facts) list.append(make('li', '', text));
    card.append(make('h3', '', PEOPLE[who].label), make('p', 'who', PEOPLE[who].name), list);
    return [card];
  });
  find('#notes').replaceChildren(...(cards.length ? cards : [make('p', 'aside', 'Nothing yet. You’ll have to put somebody through first.')]));
  hint.textContent = '';
  notebook.showModal();
  find('#notes').scrollTop = 0;
}
find('#open').addEventListener('click', openNotebook);
find('#shut').addEventListener('click', () => notebook.close());
notebook.addEventListener('click', (event) => {
  // Not the padding, which is the notebook's too.
  const { left, right, top, bottom } = notebook.getBoundingClientRect();
  if (event.target === notebook && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)) notebook.close();
});
find('#stuck').addEventListener('click', () => {
  const turn = next(latest().done);
  if (!turn) hint.textContent = 'There’s nothing left to put right. Well done, you.';
  else {
    const [nudge, shove] = HINTS[turn];
    hint.textContent = hinted === turn && hint.textContent === nudge ? shove : nudge;
    hinted = turn;
  }
});
const sureRestart = twice(find('#restart'), () => {
  notebook.close();
  restart();
});
find('#restart').addEventListener('click', sureRestart.press);
notebook.addEventListener('close', sureRestart.forget);

// ---- Before anybody rings ----

village();
paintBoard();
if (night.calls > 0) {
  say(null, [tell(over(night) ? "It's nearly midnight at the Nether Muffling exchange." : `It's ${written(night.calls)} on Christmas Eve at the Nether Muffling exchange, and you've kept your headset warm.`)]);
  choices('Carry on', 'Start the evening again');
} else {
  say(null, [
    tell("Christmas Eve, 1957. Nether Muffling is snowed in, and you're on the telephone exchange."),
    tell("People will tell you who they want. You aren't supposed to listen in, and you aren't supposed to put them through to somebody better."),
  ]);
}
