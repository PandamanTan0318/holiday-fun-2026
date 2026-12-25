import { chapter, circle, type Event, fair, type Guise, names, pick, plan, questions, shuffled } from './evening';
import { described, type Look, type Mood, picture } from './face';
import { EVERYONE, type Guest, guest, invited, lookAt, PARTIES } from './guests';
import { crowd, door, outside, room } from './room';
import { LONG, Noise, type Singer } from './sound';
import { type Book, BOOK_AS, NAMELESS, readBook, SOUND_AS, tidy, TO_TELL, told } from './store';
import {
  ABOUT, AFTER, AWKWARD, BACKS, CONFESSIONS, CRISPS, DARK, GOODBYES, GREETINGS, KNOCK, LATE, type Line, LYRICS, MASKED, MISTAKES, NOBODY, NOT_MINE, RIGHT, THANKS, WRONG, YEARS,
} from './words';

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
const [who, says, prompt, fuse, choices, next, tricks, hand, ring] = [get('who'), get('says'), get('prompt'), get('fuse'), get('choices'), get<HTMLButtonElement>('next'), get('tricks'), get('hand'), get('circle')];
const random = Math.random;
let book: Book = readBook(read(BOOK_AS));
function keep(some: Partial<Book>): void {
  book = { ...book, ...some };
  write(BOOK_AS, JSON.stringify(book));
}
/** Last New Year’s Eve until the summer, and the next one after it. */
const thisYear = ((now) => now.getFullYear() - (now.getMonth() < 6 ? 1 : 0))(new Date());

// Time, which stops when nobody’s looking.

interface Timer {
  left: number;
  readonly then: () => void;
}
let timers: Timer[] = [];
let burning: { left: number; readonly whole: number; readonly face: ((mood: Mood) => void) | null; mood: Mood } | null = null;
let settle: ((answer: number) => void) | null = null;
let clock = 0;
let ready = 0;
const wait = (seconds: number): Promise<void> => new Promise((done) => timers.push({ left: seconds, then: done }));
function answer(which: number): void {
  const done = settle;
  settle = null;
  burning = null;
  fuse.classList.remove('lit');
  done?.(which);
}
let last = performance.now();
function round(now: number): void {
  const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  requestAnimationFrame(round);
  if (document.querySelector('dialog[open]')) return;
  clock += seconds;
  for (const timer of [...timers]) {
    timer.left -= seconds;
    if (timer.left <= 0) {
      timers = timers.filter((each) => each !== timer);
      timer.then();
    }
  }
  if (burning) {
    burning.left -= seconds;
    const part = Math.max(0, burning.left / burning.whole);
    (fuse.firstElementChild as HTMLElement).style.width = `${part * 100}%`;
    const mood: Mood = part > 0.55 ? 'calm' : part > 0.25 ? 'fixed' : 'worry';
    if (mood !== burning.mood) {
      burning.mood = mood;
      burning.face?.(mood);
    }
    if (burning.left <= 0) answer(-1);
  }
  if (who.classList.contains('dark') && !still.matches) {
    who.style.setProperty('--x', `${50 + Math.sin(clock * 0.9) * 24}%`);
    who.style.setProperty('--y', `${44 + Math.sin(clock * 0.57 + 1) * 27}%`);
  }
}
requestAnimationFrame(round);

// What’s on the screen.

const an = (text: string): string => text.replace(/\ba (?=[AEIO])/g, 'an ');
const fill = (text: string, said: string, name: string): string => an(text.replaceAll('#', said).replaceAll('@', name));
function speak(text: string, voice?: number): void {
  says.textContent = text;
  if (voice !== undefined) noise.chatter(voice, text.split(' ').length);
}
/** Says what can only be seen, to whoever’s listening instead. */
function tell(text: string): void {
  get('told').textContent = text;
}
/** Puts somebody in front of you. */
function show(look: Look, guise: Guise = {}, mood: Mood = 'calm', arriving = false): void {
  const label = `${guise.dark ? 'Somebody in the dark: ' : ''}${described(look)}${guise.back ? ', facing the other way' : ''}${guise.mask === undefined ? '' : ', in a mask'}`;
  who.className = guise.dark ? 'dark' : '';
  document.body.dataset.dark = guise.dark ? 'yes' : 'no';
  who.innerHTML = picture(look, { ...guise, mood }, label);
  if (!arriving) return;
  who.classList.add('in');
  tell(label);
}
function showPair(one: Guest, two: Guest, party: number, now: 0 | 1 | 2, moods: readonly [Mood, Mood]): void {
  who.className = 'pair';
  document.body.dataset.dark = 'no';
  who.innerHTML = [one, two].map((each, i) => picture(lookAt(each, party), { mood: moods[i as 0 | 1] }, described(lookAt(each, party)))).join('');
  if (now === 2) return;
  who.children[1 - now]!.classList.add('off');
  tell(described(lookAt(now ? two : one, party)));
}
/** Whether whoever’s playing is doing it from the keyboard, and so needs putting back where they were. */
let held = false;
function clear(): void {
  held = get('panel').contains(document.activeElement);
  choices.replaceChildren();
  choices.className = '';
  next.hidden = tricks.hidden = true;
  fuse.classList.remove('lit');
  ready = performance.now() + 260;
}
interface Asking {
  readonly seconds?: number;
  readonly kind?: 'long' | 'four' | 'faces';
  readonly face?: (mood: Mood) => void;
}
function choose(asks: string, answers: readonly string[], { seconds, kind, face }: Asking = {}, pictures?: readonly string[]): Promise<number> {
  clear();
  prompt.textContent = asks;
  if (kind) choices.classList.add(kind);
  if (kind === 'faces' && answers.length === 4) choices.classList.add('fours');
  answers.forEach((text, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    if (pictures) {
      button.innerHTML = pictures[i]!;
      button.setAttribute('aria-label', text);
    } else button.textContent = text;
    button.addEventListener('click', () => performance.now() > ready && !button.disabled && answer(i));
    choices.append(button);
  });
  if (held) prompt.focus({ preventScroll: true });
  if (seconds && !book.patient) {
    burning = { left: seconds, whole: seconds, face: face ?? null, mood: 'calm' };
    (fuse.firstElementChild as HTMLElement).style.width = '100%';
    fuse.classList.add('lit');
  }
  return new Promise((done) => (settle = done));
}
/** Whatever had the focus is going, so the question has it instead. */
function steady(): void {
  if (get('panel').contains(document.activeElement)) prompt.focus({ preventScroll: true });
}
/** Shows which was right, and which you said. */
function mark(right: number, said: number): void {
  steady();
  [...choices.children].forEach((child, i) => {
    const button = child as HTMLButtonElement;
    button.disabled = true;
    if (i === right) button.classList.add('right');
    else if (i === said) button.classList.add('wrong');
  });
  tricks.hidden = true;
}
/** Waits for a press, with room on your hand if there’s somebody worth writing on it. */
async function onward(label: string, about?: { person: Guest; look: Look }): Promise<void> {
  const inside = get('panel').contains(document.activeElement) || held;
  next.textContent = label;
  next.hidden = false;
  ready = performance.now() + 260;
  let writing: HTMLButtonElement | null = null;
  if (about && written.length < 3 && !written.some((note) => note.startsWith(`${about.person.name}:`))) {
    clear();
    next.hidden = false;
    writing = document.createElement('button');
    writing.type = 'button';
    writing.textContent = `Write “${about.person.name}” on your hand (${3 - written.length} ${written.length === 2 ? 'space' : 'spaces'} left)`;
    choices.classList.add('long');
    choices.append(writing);
    writing.addEventListener('click', () => {
      if (performance.now() < ready) return;
      written.push(`${about.person.name}: ${described(about.look)}`);
      palm();
      writing!.remove();
      next.focus({ preventScroll: true });
    });
  }
  if (inside) next.focus({ preventScroll: true });
  await new Promise<number>((done) => (settle = done));
  held = inside;
}
next.addEventListener('click', () => performance.now() > ready && !next.hidden && answer(0));

let written: string[] = [];
function palm(): void {
  hand.hidden = written.length === 0;
  hand.querySelector('ul')!.replaceChildren(
    ...written.map((note) => {
      const item = document.createElement('li');
      item.textContent = note;
      return item;
    }),
  );
}
function time(part: number): void {
  // From nine until midnight.
  const hour = 270 + part * 90;
  document.getElementById('hour')?.setAttribute('transform', `rotate(${hour} 1010 196)`);
  document.getElementById('minute')?.setAttribute('transform', `rotate(${part * 1080} 1010 196)`);
}
let about: readonly string[] = [];
function fillRoom(party: number, but: readonly string[]): void {
  const others = shuffled(invited(Math.min(5, party)).filter((each) => !but.includes(each.id)), random).slice(0, 6);
  about = others.map((each) => each.id);
  document.getElementById('crowd')!.innerHTML = crowd(others, Math.min(5, party));
}

// The party.

type Trick = 'spell' | 'met' | 'crisps';
let spent = new Set<Trick>();
let trick: ((which: Trick) => void) | null = null;
for (const button of tricks.querySelectorAll('button')) button.addEventListener('click', () => performance.now() > ready && trick?.(button.dataset.trick as Trick));

const patience = (party: number): number => (party < 3 ? 18 : 15);
/** Resolves to false if you left them to it, and they’ll be back. */
async function greet(id: string, guise: Guise, party: number, canLeave: boolean): Promise<boolean> {
  const person = guest(id);
  const look = lookAt(person, party);
  const face = (mood: Mood): void => show(look, guise, mood);
  show(look, guise, 'calm', true);
  speak(pick(guise.dark ? DARK : guise.back ? BACKS : guise.mask === undefined ? GREETINGS : MASKED, random), person.voice);
  const here = invited(party).map((each) => each.id);
  const offered = names(id, here, 6, random);
  const right = offered.indexOf(person.name);
  const asked = choose('“Hello…”', offered, { seconds: patience(party), face });
  tricks.hidden = false;
  for (const button of tricks.querySelectorAll('button')) button.disabled = spent.has(button.dataset.trick as Trick) || (button.dataset.trick === 'crisps' && !canLeave);
  const only = (keeps: (name: string) => boolean): void => [...choices.children].forEach((child, i) => ((child as HTMLButtonElement).disabled ||= !keeps(offered[i]!)));
  trick = (which) => {
    if (spent.has(which) || !settle) return;
    spent.add(which);
    const used = tricks.querySelector<HTMLButtonElement>(`[data-trick="${which}"]`)!;
    const focused = document.activeElement === used;
    used.disabled = true;
    if (burning) burning.left = Math.min(burning.whole, burning.left + 6);
    if (which === 'spell') {
      speak(person.spelt, person.voice);
      only((name) => name[0] === person.name[0]);
    } else if (which === 'met') {
      const other = pick(here.filter((each) => each !== id), random);
      speak(`“I’m ${person.name},” they say. “And I’m ${guest(other).name},” says ${guest(other).name}.`, person.voice);
      only((name) => name === person.name);
    } else {
      answer(-2);
      return;
    }
    if (focused) prompt.focus({ preventScroll: true });
  };
  const said = await asked;
  trick = null;
  if (said === -2) {
    steady();
    tricks.hidden = true;
    choices.replaceChildren();
    prompt.textContent = '';
    speak(pick(CRISPS, random));
    who.replaceChildren();
    document.body.dataset.dark = 'no';
    noise.clink();
    await wait(1.7);
    return false;
  }
  mark(right, said);
  const open: Guise = guise.hat === undefined ? {} : { hat: guise.hat };
  if (said !== right) {
    show(look, open, 'hurt');
    noise.wrong();
    const name = offered[said];
    const real = EVERYONE.some((each) => each.name === name);
    speak(name === undefined ? fill(pick(LATE, random), '', person.name) : fill(pick(real ? WRONG : NOBODY, random), name, person.name), person.voice);
    prompt.textContent = `${person.name}. ${person.name}, ${person.name}, ${person.name}.`;
    await onward('Sorry, sorry', { person, look });
    return true;
  }
  show(look, open, 'beam');
  noise.right();
  speak(pick(RIGHT, random), person.voice);
  prompt.textContent = `“${person.name}!”`;
  await wait(1.1);
  const asks = questions(person, book.heard, party, here, random);
  const at = chapter(person, book.heard[id] ?? 0, party);
  const good = asks.indexOf(person.story[at]!.ask);
  const question = await choose(`Ask ${person.name} something`, asks, { kind: 'long', seconds: patience(party), face: (mood) => show(look, open, mood) });
  mark(good, question);
  if (question === good) {
    show(look, open, 'beam');
    speak(person.story[at]!.says, person.voice);
    keep({ heard: { ...book.heard, [id]: Math.max(book.heard[id] ?? 0, at + 1) } });
  } else {
    show(look, open, 'fixed');
    speak(question < 0 ? 'Lovely to see you. Anyway.' : pick(NOT_MINE, random), person.voice);
  }
  await onward('Mingle');
  return true;
}

async function meet(id: string, party: number): Promise<void> {
  const person = guest(id);
  const look = lookAt(person, party);
  show(look, {}, 'calm', true);
  clear();
  prompt.textContent = 'Somebody new';
  speak(person.hello, person.voice);
  await onward('Lovely to meet you', { person, look });
}
async function fetch(event: Extract<Event, { kind: 'fetch' }>, party: number): Promise<void> {
  const host = guest(event.who === 'moira' ? 'desmond' : 'moira');
  const person = guest(event.who);
  show(lookAt(host, party), {}, 'calm', true);
  speak(`Be a love and take ${event.item} to ${person.name}, would you?`, host.voice);
  const looks = event.faces.map((id) => lookAt(guest(id), party));
  const right = event.faces.indexOf(event.who);
  const said = await choose(`Which one’s ${person.name}?`, looks.map(described), { kind: 'faces', seconds: patience(party) }, looks.map((look) => picture(look, { mood: 'calm' })));
  mark(right, said);
  if (said === right) {
    show(looks[right]!, {}, 'beam');
    noise.right();
    speak(pick(THANKS, random), person.voice);
    prompt.textContent = person.name;
    await onward('Any time');
  } else if (said < 0) {
    show(lookAt(host, party), {}, 'worry');
    speak('Never mind, I’ll do it.', host.voice);
    prompt.textContent = `That one’s ${person.name}.`;
    await onward('Right. Yes', { person, look: looks[right]! });
  } else {
    const wrong = guest(event.faces[said]!);
    show(looks[said]!, {}, 'worry');
    noise.wrong();
    speak(fill(pick(MISTAKES, random), person.name, wrong.name), wrong.voice);
    prompt.textContent = `That one’s ${wrong.name}. The other one’s ${person.name}.`;
    await onward('Wrong tray', { person, look: looks[right]! });
  }
}
async function introduce(event: Extract<Event, { kind: 'introduce' }>, party: number): Promise<void> {
  const pair = [guest(event.who), guest(event.to)] as const;
  const here = invited(party).map((each) => each.id);
  speak('I don’t think we two have met! You know everybody. Go on, introduce us.', pair[0].voice);
  const moods: [Mood, Mood] = ['calm', 'calm'];
  let good = 0;
  for (const at of [0, 1] as const) {
    showPair(...pair, party, at, moods);
    const offered = names(pair[at].id, here, 6, random);
    const right = offered.indexOf(pair[at].name);
    const said = await choose(at ? '“And this is…”' : '“This is…”', offered, { seconds: patience(party) });
    mark(right, said);
    if (said === right) good++;
    moods[at] = said === right ? 'beam' : 'hurt';
    showPair(...pair, party, 2, moods);
    if (said === right) noise.right();
    else noise.wrong();
    if (said !== right) speak(`It’s ${pair[at].name}, actually.`, pair[at].voice);
    else if (at) speak(good === 2 ? 'What a pleasure! You’ve got a gift.' : 'Well, one of us is.', pair[at].voice);
    else speak('How do you do?', pair[0].voice);
    await wait(at ? 0.3 : 1.6);
  }
  prompt.textContent = `${pair[0].name} and ${pair[1].name}`;
  await onward('I’ll leave you to it');
}
async function awkward(party: number): Promise<void> {
  const moment = AWKWARD[party];
  if (!moment) return;
  const person = guest(moment.who);
  const look = lookAt(person, party);
  show(look, {}, 'fixed', true);
  speak(moment.says, person.voice);
  const said = await choose('Um', moment.replies.map(([say]) => say), { kind: 'long' });
  show(look, {}, 'calm');
  mark(-1, -1);
  speak(moment.replies[said]![1], person.voice);
  prompt.textContent = 'That was close';
  await onward('Mingle');
}

function enter(party: number, label: string): void {
  spent = new Set();
  written = [];
  palm();
  ring.replaceChildren();
  ring.hidden = true;
  get('title').hidden = true;
  get('party').hidden = false;
  get('party').classList.remove('telling');
  get('open-book').hidden = true;
  get('leave').hidden = false;
  get('when').textContent = label;
  document.body.dataset.scene = 'party';
  document.body.dataset.midnight = 'no';
  fillRoom(party, []);
  time(0);
  noise.bell();
  scrollTo(0, 0);
  prompt.focus({ preventScroll: true });
}
async function goTo(party: number): Promise<void> {
  enter(party, `New Year’s Eve, ${thisYear - PARTIES + 1 + party}`);
  const events = plan(party, random);
  for (let i = 0; i < events.length; i++) {
    const event = events[i]!;
    time((i / events.length) * 0.97);
    // Nobody’s at the back of the room and in front of you.
    if ('who' in event && about.includes(event.who)) fillRoom(party, [event.who, ...('to' in event ? [event.to] : [])]);
    if (event.kind === 'meet') await meet(event.who, party);
    else if (event.kind === 'greet') {
      const stayed = await greet(event.who, event.guise, party, i < events.length - 1);
      if (!stayed) events.push(event);
    } else if (event.kind === 'fetch') await fetch(event, party);
    else if (event.kind === 'introduce') await introduce(event, party);
    else await awkward(party);
  }
  const order = circle(party, random);
  const first = party === 5 && !book.ended;
  const sang = await midnight(party, order);
  if (first) {
    await ending();
    return;
  }
  const host = guest('moira');
  show(lookAt(host, party), {}, sang.length * 2 > order.length ? 'beam' : 'calm');
  who.classList.remove('singing');
  speak(book.you ? `“Same time next year, ${book.you}?” says Moira.` : GOODBYES[party]!, host.voice);
  clear();
  prompt.textContent = sang.length === order.length ? `All ${order.length} of them sang, because you knew all ${order.length} names.` : `${sang.length} of ${order.length} sang. The rest hummed.`;
  await onward('Happy New Year');
  home();
}

/** Everybody holds hands, and it goes round until it’s got to all of them. */
async function midnight(party: number, order: readonly string[]): Promise<string[]> {
  clear();
  hand.hidden = true;
  time(1);
  prompt.textContent = 'Everybody hold hands!';
  document.body.dataset.dark = 'no';
  fillRoom(party, []);
  show(lookAt(guest('moira'), party), {}, 'beam', true);
  for (const count of ['Five!', 'Four!', 'Three!', 'Two!', 'One!']) {
    speak(count);
    noise.bong();
    await wait(0.8);
  }
  document.body.dataset.midnight = 'yes';
  speak('Happy New Year! Who knows the words?');
  noise.clink();
  await wait(1.9);
  ring.hidden = false;
  const singers: Singer[] = [];
  const sang: string[] = [];
  const here = order;
  for (const [i, id] of order.entries()) {
    const person = guest(id);
    const look = lookAt(person, party);
    show(look, {}, 'gasp', true);
    speak(LYRICS[i % 8]!);
    const offered = names(id, here, 4, random);
    const right = offered.indexOf(person.name);
    const said = await choose('Quick, who’s this?', offered, { kind: 'four', seconds: 8 });
    mark(right, said);
    const sings = said === right;
    if (sings) sang.push(id);
    singers.push({ voice: person.voice, sings });
    prompt.textContent = sings ? `${person.name}!` : `${person.name}. It’s ${person.name}.`;
    tell(`${person.name}, ${sings ? 'singing' : 'humming'}`);
    show(look, {}, sings ? 'sing' : 'worry');
    who.classList.add('singing');
    join(look, person.name, sings);
    noise.sing(i, singers);
    await wait(LONG * 0.94);
  }
  // Kept before the last verse, in case you go home in the middle of it.
  keep({ been: Math.max(book.been, party + 1), known: [...new Set([...book.known, ...sang])], sang: { ...book.sang, [party]: Math.max(book.sang[party] ?? 0, sang.length) } });
  // Round to the end of a verse, all together.
  clear();
  prompt.textContent = 'All together!';
  const from = order.length % 8 || 4;
  await together(party, LYRICS.slice(from), from, singers, order);
  return sang;
}
function join(look: Look, name: string, sings: boolean): void {
  const item = document.createElement('li');
  item.innerHTML = picture(look, { mood: sings ? 'sing' : 'worry' }, `${name}, ${sings ? 'singing' : 'humming'}`);
  if (!sings) item.className = 'hums';
  ring.append(item);
}
async function together(party: number, lines: readonly string[], from: number, singers: readonly Singer[], order: readonly string[]): Promise<void> {
  for (const [i, line] of lines.entries()) {
    const person = guest(order[i % order.length]!);
    show(lookAt(person, party), {}, 'sing');
    who.classList.add('singing');
    speak(line);
    noise.sing(from + i, singers);
    await wait(LONG);
  }
}

async function script(lines: readonly Line[], label: string): Promise<void> {
  for (const line of lines) {
    const person = guest(line.who);
    show(lookAt(person, 5), {}, line.mood, true);
    clear();
    prompt.textContent = person.name;
    speak(an(line.says.replaceAll('*', () => book.you)), person.voice);
    await onward(label);
  }
}
async function ending(): Promise<void> {
  ring.hidden = true;
  get('party').classList.add('telling');
  noise.bell();
  await script(KNOCK, 'Oh');
  who.className = '';
  who.innerHTML = door(false, []);
  clear();
  prompt.textContent = 'You go and look at the front door';
  speak('The number’s on a bit of string. It’s been swinging about for years.');
  await onward('Turn it the right way up');
  who.querySelector('.number')!.classList.add('turned');
  noise.clink();
  clear();
  prompt.textContent = 'Six';
  speak('Your invitation was the wrong way up. You’ve never met any of these people.');
  await onward('Go back in');
  await script(CONFESSIONS, 'Um');
  clear();
  prompt.textContent = 'Nobody’s ever asked you that before';
  get('name').hidden = false;
  const box = get<HTMLInputElement>('yours');
  box.value = book.you;
  box.focus({ preventScroll: true });
  await new Promise<number>((done) => (settle = done));
  keep({ you: tidy(box.value) || NAMELESS, ended: true, heard: { ...book.heard, quentin: 1 }, known: [...new Set([...book.known, 'quentin'])] });
  get('name').hidden = true;
  next.focus({ preventScroll: true });
  held = true;
  await script(AFTER, 'Happy New Year');
  clear();
  prompt.textContent = 'All together!';
  get('party').classList.remove('telling');
  ring.hidden = false;
  ring.replaceChildren();
  for (const person of EVERYONE) join(lookAt(person, 5), person.name, true);
  await together(5, [`For auld lang syne, dear ${book.you},`, ...LYRICS.slice(5)], 4, EVERYONE.map(({ voice }) => ({ voice, sings: true })), ['moira', 'dot', 'quentin', 'bob']);
  show(lookAt(guest('moira'), 5), {}, 'beam');
  speak(`Same time next year, ${book.you}? Quentin’s doing the quiche.`, guest('moira').voice);
  prompt.textContent = 'Nineteen of nineteen sang, and they knew your name';
  await onward('Wouldn’t miss it');
  home();
}
get('name').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!get('name').hidden) answer(0);
});

/** Everybody, in any order, from any year, until you’ve been wrong three times. */
const many = (names: number): string => `${names} ${names === 1 ? 'name' : 'names'}`;
async function asMany(): Promise<void> {
  enter(5, '');
  document.body.dataset.many = 'yes';
  let [knew, slips] = [0, 0];
  let before = '';
  const best = book.streak;
  while (slips < 3) {
    get('when').textContent = `${many(knew)}${['', ', one slip', ', two slips'][slips]}`;
    time((knew % 12) / 12);
    const person = pick(EVERYONE.filter((each) => each.id !== before), random);
    before = person.id;
    const party = person.from + Math.floor(random() * Math.max(1, 6 - person.from));
    const look = lookAt(person, party);
    const guises: readonly Guise[] = [{}, { hat: Math.floor(random() * 6) }, { mask: Math.floor(random() * 6) }, { back: true }, { dark: true }];
    const guise = knew < 5 ? {} : fair(person.id, pick(guises, random));
    show(look, guise, 'calm', true);
    speak(`Hello, ${book.you || 'you'}!`, person.voice);
    const offered = names(person.id, EVERYONE.map((each) => each.id), 6, random);
    const right = offered.indexOf(person.name);
    const said = await choose('“Hello…”', offered, { seconds: Math.max(3.5, 11 - knew * 0.25), face: (mood) => show(look, guise, mood) });
    mark(right, said);
    if (said === right) {
      knew++;
      noise.right();
      // Kept as you go, in case you get your coat.
      if (knew > best) keep({ streak: knew });
      show(look, {}, 'beam');
      prompt.textContent = `${person.name}!`;
      await wait(0.65);
    } else {
      slips++;
      noise.wrong();
      show(look, {}, 'hurt');
      speak(`It’s ${person.name}!`, person.voice);
      prompt.textContent = person.name;
      await onward(slips < 3 ? 'Sorry' : 'I’ll get my coat');
    }
  }
  const beaten = knew > best && best > 0;
  show(lookAt(guest('moira'), 5), {}, 'beam');
  speak('You’re still better than any of us.', guest('moira').voice);
  clear();
  prompt.textContent = `${many(knew)}. ${beaten ? 'That’s your best ever.' : `Your best is ${book.streak}.`}`;
  await onward('Happy New Year');
  home();
}

// The doorstep.

function home(): void {
  timers = [];
  burning = settle = null;
  trick = null;
  noise.hush();
  clear();
  held = false;
  get('name').hidden = true;
  get('party').hidden = true;
  get('title').hidden = false;
  get('open-book').hidden = false;
  get('leave').hidden = true;
  get('when').textContent = '';
  says.textContent = '';
  tell('');
  document.body.dataset.many = 'no';
  document.body.dataset.scene = 'title';
  document.body.dataset.dark = document.body.dataset.midnight = 'no';
  doorstep();
  scrollTo(0, 0);
  get('begin').focus({ preventScroll: true });
}
function doorstep(): void {
  get('door').innerHTML = door(book.ended, book.been ? [pick(invited(Math.min(5, book.been - 1)), random)] : []);
  const { been, ended, you } = book;
  const waiting = !ended && been === PARTIES;
  const sum = ended ? null : been;
  get('blurb').textContent =
    sum === null
      ? `They all know your name now, ${you}. It’s Number 6 that’s the wrong house.`
      : waiting
        ? 'It’s gone midnight, everybody’s singing, and there’s somebody at the door.'
      : sum === 0
        ? 'You’ve been invited to a New Year’s party at number 9. You don’t know a soul. The odd thing is, they all seem to know you.'
        : `${YEARS[Math.min(5, sum)]}. ${ABOUT[Math.min(5, sum)]}`;
  get('begin').textContent = sum === null ? 'How many can you remember?' : waiting ? 'See who it is' : sum === 0 ? 'Ring the bell' : 'Go in';
  const any = get('any');
  any.hidden = sum !== null;
  any.textContent = 'Go to the last party again';
  get('open-book').hidden = been === 0;
}
/** For anybody who went home before finding out who was at the door. */
async function answerDoor(): Promise<void> {
  enter(5, `New Year’s Eve, ${thisYear}`);
  time(1);
  document.body.dataset.midnight = 'yes';
  await ending();
}
// Another tab may have got further.
addEventListener('storage', (event) => {
  if (event.key !== BOOK_AS) return;
  book = readBook(event.newValue);
  if (!get('title').hidden) doorstep();
});
get('begin').addEventListener('click', () => void (book.ended ? asMany() : book.been === PARTIES ? answerDoor() : goTo(book.been)));
get('any').addEventListener('click', () => void goTo(5));
get('leave').addEventListener('click', home);
const patient = get<HTMLInputElement>('patient');
patient.checked = book.patient;
patient.addEventListener('change', () => keep({ patient: patient.checked }));

function openBook(): void {
  const met = EVERYONE.filter((each) => each.from < book.been || book.known.includes(each.id));
  get('book-sum').textContent = `${book.known.length} ${book.known.length === 1 ? 'person' : 'people'} you can name, and ${told(book)} of ${TO_TELL} bits of news.${book.streak ? ` Your best is ${many(book.streak)}.` : ''}`;
  get('people').replaceChildren(
    ...met.map((person) => {
      const known = book.known.includes(person.id);
      const item = document.createElement('li');
      item.innerHTML = picture(lookAt(person, Math.max(person.from, Math.min(5, book.been - 1))), { mood: known ? 'beam' : 'calm' });
      const side = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = known ? person.name : `Something beginning with ${person.name[0]}`;
      side.append(name);
      for (const { says: said } of person.story.slice(0, book.heard[person.id] ?? 0)) {
        const line = document.createElement('p');
        line.textContent = said;
        side.append(line);
      }
      if (!known) item.className = 'unsure';
      item.append(side);
      return item;
    }),
  );
  get('again-name').hidden = book.been === 0;
  get('again').replaceChildren(
    ...YEARS.slice(0, book.been).map((title, party) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      const singing = document.createElement('span');
      singing.textContent = `${book.sang[party] ?? 0} of ${invited(party).length} sang`;
      button.append(title, singing);
      button.addEventListener('click', () => {
        get<HTMLDialogElement>('book').close();
        void goTo(party);
      });
      item.append(button);
      return item;
    }),
  );
  const page = get<HTMLDialogElement>('book');
  page.showModal();
  get('book-name').focus({ preventScroll: true });
  page.scrollTop = 0;
}
get('open-book').addEventListener('click', () => performance.now() > ready && openBook());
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
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return;
  if (event.key.toLowerCase() === 'm') sound();
  else if (/^[1-6]$/.test(event.key)) (choices.children[Number(event.key) - 1] as HTMLButtonElement | undefined)?.click();
});

get('room').innerHTML = `<div id="in">${room()}</div><div id="out">${outside()}</div>`;
time(0);
doorstep();
