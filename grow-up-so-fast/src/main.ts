import { MONTHS, nextYear, written } from './calendar';
import { endingOf, ENDINGS, JOBS } from './endings';
import { type Blip, type Key, Pans, type Play, Rates, Skip } from './games';
import { Glass, Lcd } from './lcd';
import {
  born, choose, dose, feed, type Food, type Game, type Happening, highlights, leap, type Life, lights, momentOf, month, type Need, needs, played,
  refuses, step, sweep, talk, type Talk, verdict,
} from './life';
import { REPLIES } from './moments';
import { ageIn, drawPet } from './pet';
import { Speaker, type Tune } from './sound';
import { type Act, drawCount, drawHome, drawLeaving, drawStep, LONG } from './stage';
import { kinds, LIFE_AS, type Past, readLife, readShelf, SHELF_AS, SOUND_AS } from './store';
import { World } from './world';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
/** For when there’s nowhere to keep things. */
const kept = new Map<string, string | null>();
const read = (key: string): string | null => {
  if (kept.has(key)) return kept.get(key)!;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null): void => {
  kept.delete(key);
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    kept.set(key, value);
  }
};

const still = matchMedia('(prefers-reduced-motion: reduce)');
const lcd = new Lcd();
const glass = new Glass(get<HTMLCanvasElement>('screen'));
const world = new World(get<HTMLCanvasElement>('world'), () => still.matches);
const speaker = new Speaker(read(SOUND_AS) !== 'off');
const [question, options, never, call, news, hurry] = [get('question'), get('options'), get('never'), get('call'), get('news'), get('hurry')];
const choices = [...options.querySelectorAll('button')];
const acts = [...document.querySelectorAll<HTMLButtonElement>('.act')];

type Mode = 'title' | 'live' | 'menu' | 'moment' | 'game' | 'leaving' | 'over';
let mode: Mode = 'title';
let life: Life = born(nextYear(new Date()), 1);
let game: Play | null = null;
let act: Act | null = null;
let acting = 0;
let clock = 0;
let fast = false;
let picked: ((key: Key) => void) | null = null;
let changed = 0;
let before: HTMLElement | null = null;
let beeped = 0;
let saved = 0;
let leaving = 0;
let said = '';
let saying = 0;

function turn(next: Mode): void {
  mode = next;
  changed = performance.now();
  document.body.dataset.mode = next;
}
const tooSoon = (long = 260): boolean => performance.now() - changed < long;

// The paper.

function say(text: string, seconds = 3): void {
  said = text;
  saying = seconds;
}
const WANTS: Readonly<Record<Need, string>> = {
  ill: 'It’s poorly. Dose, quick.', tum: 'It’s hungry. It eats news.', pep: 'It’s worn out. Lights off?', fun: 'It’s bored.',
  naughty: 'It’s making a fuss about nothing. Have a word.', mondays: 'The Mondays are piling up.',
};
function tell(): void {
  let text = saying > 0 ? said : '';
  const [need] = needs(life);
  if (!text && mode === 'live') text = need ? WANTS[need] : life.asleep ? 'It’s asleep. So’s everybody.' : '';
  if (call.textContent !== text) call.textContent = text;
  const wanted: Partial<Record<Need, string>> = { ill: 'dose', tum: 'feed', pep: 'lights', fun: 'play', naughty: 'talk', mondays: 'sweep' };
  for (const button of acts) button.classList.toggle('wanted', mode === 'live' && !!need && !act && wanted[need] === button.dataset.act);
}
let printed = '';
function print(): void {
  const latest = life.news.slice(-4).reverse();
  const key = `${life.year}:${life.news.length}`;
  if (key !== printed) {
    printed = key;
    news.replaceChildren(
      ...latest.map(({ day, text }, i) => {
        const item = document.createElement('li');
        item.textContent = i ? `${written(day, leap(life))}: ${text}` : text;
        if (!i) item.className = 'fresh';
        return item;
      }),
    );
  }
  const today = `${written(life.day, leap(life))} ${life.year}`;
  if (get('today').textContent !== today) get('today').textContent = today;
}

/** For anybody listening rather than looking. */
function aloud(text: string): void {
  if (get('aloud').textContent !== text) get('aloud').textContent = text;
}
function put(asks: string, says: readonly string[], then: (key: Key) => void, cancel: string | null): void {
  question.textContent = asks;
  choices.forEach((button, i) => {
    button.textContent = says[i] ?? '';
    button.hidden = !says[i];
  });
  picked = then;
  aloud([asks, ...says.filter(Boolean)].join(' '));
  never.hidden = cancel === null;
  never.textContent = cancel;
  if (get('ask').hidden) {
    before = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    get('ask').hidden = false;
  }
  news.hidden = true;
  hurry.hidden = true;
  if (before) question.focus({ preventScroll: true });
}
function unask(): void {
  if (get('ask').hidden) return;
  const inside = get('ask').contains(document.activeElement);
  get('ask').hidden = true;
  aloud('');
  news.hidden = hurry.hidden = false;
  picked = null;
  if (inside) (before?.isConnected && before.offsetParent ? before : acts[0]!).focus({ preventScroll: true });
  before = null;
}

// What you do to it.

function start(what: Act, tune?: Tune): void {
  act = what;
  acting = 0;
  if (tune) speaker.play(tune);
}
function live(): void {
  unask();
  turn('live');
  save();
}
const FOODS: readonly Food[] = ['good', 'proper', 'gossip'];
const TALKS: readonly Talk[] = ['there', 'told', 'story'];
const GAMES: readonly Game[] = ['skip', 'rates', 'pans'];

function doing(what: string): void {
  if (mode === 'menu' && !tooSoon()) live();
  if (mode !== 'live' || due || act === 'flew' || life.asking) return;
  const no = refuses(life, what as Parameters<typeof refuses>[1]);
  if (no) {
    say(no);
    if (!life.asleep) start('no');
    speaker.play('no');
    return;
  }
  speaker.play('press');
  if (what === 'sweep') {
    start('sweep', 'sweep');
    later(LONG.sweep, () => sweep(life));
  } else if (what === 'dose') {
    start('dose');
    later(LONG.dose, () => {
      dose(life);
      start('yes', 'yes');
    });
  } else if (what === 'lights') {
    const was = life.asleep;
    lights(life);
    speaker.play(life.asleep ? 'sleep' : 'wake');
    if (!was && !life.asleep) {
      say('It wasn’t tired. You’ve only made it cross.');
      start('no');
    }
  } else {
    turn('menu');
    if (what === 'feed')
      put('What’s it having?', ['Good news. A treat', 'Proper news. It’s good for it', 'Gossip. It loves it'], (key) => {
        live();
        start('eat', 'eat');
        later(LONG.eat, () => {
          feed(life, FOODS[key]!);
          if (life.ill) say('Too much good news in a row. It’s feeling a bit sick.');
          else start('yes');
        });
      }, 'Never mind');
    else if (what === 'talk')
      put(life.naughty ? 'It’s making a fuss. What do you say?' : 'What do you say to it?', ['“There, there”', '“Now then, that’s enough”', 'Tell it a story'], (key) => {
        const fuss = life.naughty > 0;
        live();
        talk(life, TALKS[key]!);
        start((['there', 'told', 'story'] as const)[key], key === 1 ? 'tut' : 'yes');
        if (key === 1 && !fuss) say('It hadn’t done anything.');
        if (key === 0 && fuss) say('It’s stopped. It’s also learnt something.');
      }, 'Never mind');
    else put('What are you playing?', ['Skipping', 'Higher or lower', 'Pots and pans'], (key) => begin(GAMES[key]!), 'Never mind');
  }
}
let due: { at: number; then: () => void } | null = null;
/** Once what it’s doing is done. */
function later(at: number, then: () => void): void {
  due = { at, then };
}

function begin(which: Game): void {
  const who = { age: ageIn(month(life)), job: life.job };
  game = which === 'skip' ? new Skip(who) : which === 'rates' ? new Rates(who, Math.random) : new Pans(who, Math.random);
  turn('game');
  put(game.how, which === 'skip' ? ['', 'Jump'] : game.keys, () => undefined, null);
}
function finish(): void {
  const { name, went, skips } = game!;
  const [could, long] = [!life.leapt, leap(life)];
  played(life, name, went, skips);
  game = null;
  live();
  start(went >= 0.4 ? 'party' : 'yes', went >= 0.4 ? 'yes' : undefined);
  if (went >= 0.4) world.cheer();
  if (could && life.leapt) say(long ? 'It jumped so well, it went right over the twenty-ninth!' : 'It jumped so well, there’s an extra day in February!', 5);
}
const hear = (blips: readonly Blip[]): void => blips.forEach((blip) => speaker.blip(blip));

function press(key: Key): void {
  if (mode === 'game') {
    // Which button it was doesn’t matter when they all jump.
    if (!tooSoon(300)) hear(game!.press(key));
    return;
  }
  if (tooSoon(mode === 'moment' ? 550 : 260) || !picked) return;
  speaker.play('press');
  picked(key);
}

function ask(): void {
  const asked = momentOf(life);
  const last = life.next >= 11;
  act = null;
  due = null;
  turn('moment');
  speaker.play('moment');
  put(asked.ask, asked.options.map((option) => option.say), (key) => {
    choose(life, key);
    if (last) leave(REPLIES[key]);
    else {
      live();
      start('yes', 'yes');
    }
  }, null);
}

// The end of it.

function leave(reply: string): void {
  shelf = readShelf(read(SHELF_AS));
  if (!shelf.some((past) => past.year === life.year)) shelf.push({ year: life.year, ending: verdict(life) });
  write(SHELF_AS, JSON.stringify(shelf));
  // Kept until its review’s been read.
  write(LIFE_AS, JSON.stringify(life));
  turn('leaving');
  leaving = 0;
  put(reply, [], () => undefined, 'Straight to midnight');
}
const WALK = 6;
const COUNTED = WALK + 10;
const PARTY = COUNTED + 6;
function leavingStep(seconds: number): void {
  const was = leaving;
  leaving += seconds;
  if (leaving >= WALK && was < COUNTED) {
    const left = Math.max(0, 10 - Math.floor(leaving - WALK));
    if (was < WALK || Math.floor(was - WALK) !== Math.floor(leaving - WALK)) if (left) speaker.count(left);
    if (was < WALK) aloud((question.textContent = 'Everybody’s counting. You can hear them through the wall.'));
    if (left === 0) {
      aloud((question.textContent = 'There’s a noise on the doorstep.'));
      if (document.activeElement === never) question.focus({ preventScroll: true });
      never.hidden = true;
      speaker.auld();
      world.cheer();
    }
  }
  if (leaving >= PARTY) review();
}
function review(): void {
  turn('over');
  const ending = endingOf(verdict(life))!;
  get('review-year').textContent = String(life.year);
  get('review-name').textContent = ending.name;
  get('review-says').textContent = ending.says;
  get('review-news').replaceChildren(
    ...highlights(life).map(({ day, text }) => {
      const item = document.createElement('li');
      const when = document.createElement('span');
      when.textContent = written(day, leap(life));
      item.append(when, text);
      return item;
    }),
  );
  const plural = (many: number, one: string, more: string): string => `${many} ${many === 1 ? one : more}`;
  get('review-sums').textContent = `${plural(life.meals, 'helping', 'helpings')} of news, ${plural(life.games, 'game', 'games')}, ${plural(life.swept, 'Monday', 'Mondays')} swept up${life.flights ? `, and ${plural(life.flights, 'fortnight', 'fortnights')} that just went` : ''}.`;
  get('another').textContent = `${following()}’s crying`;
  const picture = new Lcd();
  picture.box(0, 71, 96, 1);
  drawPet(picture, 44, 70, 'grown', life.job, { face: 'grin', arms: 'up' });
  const portrait = get<HTMLCanvasElement>('portrait').getContext('2d')!;
  portrait.fillStyle = '#c3d0a2';
  portrait.fillRect(0, 0, 96, 80);
  portrait.fillStyle = '#26321c';
  picture.dots.forEach((on, i) => on && portrait.fillRect(i % 96, Math.floor(i / 96), 1, 1));
  aloud('');
  const page = get<HTMLDialogElement>('review');
  page.showModal();
  get('review-name').focus({ preventScroll: true });
  page.scrollTop = 0;
}

// The shelf.

let shelf: Past[] = readShelf(read(SHELF_AS));
function openShelf(): void {
  shelf = readShelf(read(SHELF_AS));
  const had = kinds(shelf);
  get('shelf-sum').textContent = shelf.length
    ? `You’ve brought up ${shelf.length === 1 ? 'one year' : `${shelf.length} years`}, and had ${had} of the ${ENDINGS.length} kinds there are.${had === ENDINGS.length ? ' That’s all of them. You should write a book.' : ''}`
    : `None yet. There are ${ENDINGS.length} kinds of year to have, and they start on doorsteps.`;
  get('years').replaceChildren(
    ...ENDINGS.map(({ id, name, says, hint }) => {
      const item = document.createElement('li');
      const years = shelf.filter((past) => past.ending === id).map((past) => past.year);
      const [title, text] = [document.createElement('strong'), document.createElement('span')];
      title.textContent = years.length ? name : '?';
      text.textContent = years.length ? says : hint;
      item.append(title, text);
      if (years.length) {
        item.className = 'had';
        const when = document.createElement('span');
        when.textContent = years.length > 6 ? `${years.slice(0, 5).join(', ')} and ${years.length - 5} more` : years.join(', ');
        item.append(when);
      }
      return item;
    }),
  );
  const page = get<HTMLDialogElement>('shelf');
  page.showModal();
  get('shelf-name').focus({ preventScroll: true });
  page.scrollTop = 0;
}

// Starting, saving and stopping.

function save(): void {
  // Whatever it was in the middle of has happened, if anybody asks.
  if (document.hidden && due && mode === 'live') {
    const { then } = due;
    due = null;
    then();
  }
  if (mode !== 'title' && mode !== 'leaving' && mode !== 'over' && !life.over) write(LIFE_AS, JSON.stringify(life));
  saved = 0;
}
function arrive(next: Life): void {
  life = next;
  act = due = game = null;
  acting = 0;
  said = '';
  saying = 0;
  printed = '';
  get('title').hidden = true;
  get('daily').hidden = false;
  document.body.classList.add('pulled');
  unask();
  acts[0]!.focus({ preventScroll: true });
  if (life.over) {
    leaving = PARTY;
    review();
    return;
  }
  turn('live');
  if (life.asking) ask();
  else if (life.day < 1) say('It’s yours now. Feed it, play with it, talk to it.', 6);
  save();
}
/** The next year nobody’s had yet. */
function following(): number {
  return Math.max(nextYear(new Date()), ...readShelf(read(SHELF_AS)).map((past) => past.year + 1));
}
const newborn = (): Life => born(following(), Math.floor(Math.random() * 2 ** 32));
const half = readLife(read(LIFE_AS));
if (half?.over) get('begin').textContent = `Read the review of ${half.year}`;
else if (half) {
  get('begin').textContent = `Carry on, it’s ${MONTHS[month(half)]}`;
  get('resume').textContent = 'Start again with a new one';
  get('resume').hidden = false;
}
get('begin').addEventListener('click', () => {
  speaker.play('grow');
  arrive(half ?? newborn());
});
get('resume').addEventListener('click', () => {
  const at = month(half!);
  const sure = at < 8 ? `Really? It’s only ${MONTHS[at]}. Yes, start again` : 'Really? It’s nearly done. Yes, start again';
  if (get('resume').textContent !== sure) {
    get('resume').textContent = sure;
    return;
  }
  speaker.play('grow');
  arrive(newborn());
});
get('another').addEventListener('click', () => {
  if (tooSoon(500)) return;
  get<HTMLDialogElement>('review').close();
});
get('review').addEventListener('close', () => {
  if (mode !== 'over') return;
  speaker.play('grow');
  write(LIFE_AS, null);
  arrive(newborn());
});
get('review').addEventListener('cancel', (event) => event.preventDefault());
// Pressed twice, a browser would shut it anyway.
get('review').addEventListener('keydown', (event) => event.key === 'Escape' && event.preventDefault());
get('to-shelf').addEventListener('click', openShelf);
get('open-shelf').addEventListener('click', openShelf);
get('shelf').querySelector('.shut')!.addEventListener('click', () => get<HTMLDialogElement>('shelf').close());
get('shelf').addEventListener('click', (event) => {
  const { left, right, top, bottom } = get('shelf').getBoundingClientRect();
  if (event.detail && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)) get<HTMLDialogElement>('shelf').close();
});

for (const button of acts) button.addEventListener('click', () => doing(button.dataset.act!));
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
  const key = Number(button.dataset.key) as Key;
  // Games want it the moment it’s down. Everything else can wait for it to come up.
  button.addEventListener('pointerdown', (event) => mode === 'game' && event.button === 0 && press(key));
  button.addEventListener('click', (event) => {
    if (mode !== 'game' || event.detail === 0) press(key);
  });
}
never.addEventListener('click', () => {
  if (tooSoon()) return;
  if (mode === 'menu') live();
  else if (mode === 'leaving') leaving = Math.max(leaving, COUNTED - 0.01);
});
hurry.addEventListener('click', () => {
  fast = !fast;
  hurry.setAttribute('aria-pressed', String(fast));
});
function sound(): void {
  speaker.playing = !speaker.playing;
  write(SOUND_AS, speaker.playing ? null : 'off');
  get('sound').setAttribute('aria-pressed', String(speaker.playing));
}
get('sound').setAttribute('aria-pressed', String(speaker.playing));
get('sound').addEventListener('click', sound);

const busy = (): boolean => document.querySelector('dialog[open]') !== null;
const LETTERS: Readonly<Record<string, string>> = { f: 'feed', p: 'play', t: 'talk', s: 'sweep', l: 'lights', d: 'dose' };
const KEYS: Readonly<Record<string, Key>> = { 1: 0, 2: 1, 3: 2, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 1, ArrowRight: 2 };
document.addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || busy()) return;
  const letter = event.key.toLowerCase();
  if (letter === 'm') sound();
  else if (mode === 'title') return;
  else if (event.key in KEYS && (mode === 'game' || mode === 'menu' || mode === 'moment')) {
    event.preventDefault();
    press(KEYS[event.key]!);
  } else if (event.key === ' ' && mode === 'game' && game!.name === 'skip') {
    event.preventDefault();
    press(1);
  } else if (event.key === 'Escape' && mode === 'menu') live();
  else if (letter in LETTERS) doing(LETTERS[letter]!);
});

// And round it goes.

const TUNES: Partial<Record<Happening, Tune>> = { monday: 'monday', ill: 'cry', naughty: 'call', woke: 'wake', flew: 'flew', job: 'grow' };
function hearing(heard: readonly Happening[], was: number): void {
  for (const what of heard) {
    if (TUNES[what]) speaker.play(TUNES[what]);
    if (what === 'flew') {
      unask();
      due = null;
      start('flew');
      say('You looked away, and that was a fortnight. Look after it and it’ll slow down.', 6);
    } else if (what === 'job') say(JOBS[life.job!], 5);
    else if (what === 'month' && ageIn(month(life)) !== ageIn(was) && !heard.includes('flew')) {
      if (!act) start('grow', 'grow');
      if (!heard.includes('job')) say('Look at it. It’s grown.', 4);
    }
  }
}
let scene = '';
function describe(): void {
  const [need] = needs(life);
  const text =
    mode === 'title' ? 'A baby year crying in a basket' : mode === 'game' ? 'A game' : mode === 'leaving' || mode === 'over' ? 'The old year at the door' : `The year in ${MONTHS[month(life)]}, ${life.asleep ? 'asleep' : need ? { ill: 'poorly', tum: 'hungry', pep: 'tired', fun: 'bored', naughty: 'making a fuss', mondays: 'surrounded by Mondays' }[need] : 'quite happy'}`;
  if (text !== scene) get('screen').setAttribute('aria-label', (scene = text));
}
function draw(seconds: number): void {
  lcd.clear();
  if (mode === 'title') drawStep(lcd, clock, still.matches);
  else if (mode === 'game') game!.draw(lcd);
  else if (mode === 'leaving' || mode === 'over') {
    if (leaving < WALK) drawLeaving(lcd, life, Math.min(0.999, leaving / WALK), clock, still.matches);
    else if (leaving < COUNTED) drawCount(lcd, 10 - Math.floor(leaving - WALK), (leaving - WALK) % 1);
    else if (leaving < COUNTED + 3 || mode === 'over') drawCount(lcd, 0, still.matches ? 0.6 : (leaving / 1.4) % 1);
    else drawLeaving(lcd, life, 2, clock, still.matches);
  } else drawHome(lcd, life, { act, at: acting, clock, still: still.matches });
  glass.show(lcd, still.matches);
  const wants = needs(life);
  const alive = mode !== 'title' && mode !== 'over' && mode !== 'leaving';
  world.draw(seconds, {
    month: mode === 'title' ? 0 : month(life),
    night: alive ? life.asleep : true,
    rain: alive && !life.asleep && Math.min(life.tum, life.pep, life.fun) < 12,
    ill: alive && wants[0] === 'ill',
    mondays: life.mondays,
    fireworks: mode === 'title' || ((mode === 'leaving' || mode === 'over') && leaving >= COUNTED),
  });
}
function place(): void {
  const toy = get('toy').getBoundingClientRect();
  const beside = innerWidth > innerHeight;
  world.horizon = beside ? innerHeight * 0.68 : Math.max(110, toy.top + scrollY + 16);
  world.size();
}
function tick(seconds: number): void {
  clock += seconds;
  if (busy() && mode !== 'over') return;
  if (mode === 'live') saying = Math.max(0, saying - seconds);
  if (due && (act === null || acting + seconds >= due.at)) {
    const { then } = due;
    due = null;
    act = null;
    then();
  }
  if (act) {
    acting += seconds;
    if (acting >= LONG[act]) {
      if (act === 'grow' || act === 'flew') save();
      act = null;
    }
  }
  // Not until it’s landed.
  if (mode === 'live' && life.asking && act !== 'flew' && !due) ask();
  if (mode === 'game') {
    hear(game!.step(seconds));
    if (game!.over) finish();
    else if (game!.aloud) aloud(game!.aloud);
  } else if (mode === 'leaving') leavingStep(seconds);
  else if (mode === 'live' && act !== 'flew' && !due) {
    const was = month(life);
    // In small steps, so that hurrying doesn’t miss anything.
    for (let left = seconds * (fast ? 2.5 : 1); left > 0 && mode === 'live' && !life.asking; left -= 0.05) hearing(step(life, Math.min(0.05, left)), was);
    beeped += seconds;
    if (needs(life).length && beeped > 6) {
      beeped = 0;
      speaker.play(Math.min(life.tum, life.pep, life.fun) <= 0 ? 'cry' : 'call');
    }
    saved += seconds;
    if (saved > 3) save();
  }
}
let last = performance.now();
function round(now: number): void {
  const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  tick(seconds);
  if (mode !== 'title') {
    print();
    tell();
  }
  describe();
  draw(seconds);
  requestAnimationFrame(round);
}
document.addEventListener('visibilitychange', () => document.hidden && save());
addEventListener('pagehide', save);
addEventListener('resize', place);
new ResizeObserver(place).observe(get('toy'));
place();
requestAnimationFrame(round);
