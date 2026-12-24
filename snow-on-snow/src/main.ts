import type { Complaint, Effect } from './complaints';
import { COMPLAINTS } from './complaints';
import { CREW } from './crew';
import { drawEnding, OUT, SETTLED } from './ending';
import { describe, drawFlake, matching } from './flake';
import { HELPERS, KNACKS, PERKS } from './helpers';
import { covered, depthOf, LANDMARKS } from './landmarks';
import { count, deep, rate, spell } from './numbers';
import { Scene } from './scene';
import { Sounds } from './sound';
import { read, type Saved, SAVED_AS, SOUND_AS, write } from './store';
import {
  affordable, answer, atGlass, away, blow, carrotWorth, costOf, finish, fresh, gain, gustLong, handiness, has, hire, known, learn, lessons, match,
  pairWait, pass, perSecond, plant, rateOf, spare, startOver, steady, tap, thaw, waiting, windy, type Winter,
} from './winter';

const find = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const make = (kind: string, name = '', text = ''): HTMLElement => {
  const element = document.createElement(kind);
  if (name) element.className = name;
  element.textContent = text;
  return element;
};
/** Only touches the page when something has changed. */
const say = (element: HTMLElement, text: string): void => {
  if (element.textContent !== text) element.textContent = text;
};
const mark = (element: HTMLElement, name: string, value: string): void => {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
};
const load = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const keep = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows can refuse. It still snows, it just won’t be remembered.
  }
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const scene = new Scene(find<HTMLCanvasElement>('#view'));
const sounds = new Sounds(load(SOUND_AS) !== 'off');
let winter: Winter = fresh();
/** When it was last saved, in milliseconds since 1970. */
let savedAt = 0;
/** What’s been said about landmarks so far. */
let told = 0;
/** This winter’s landmarks, for the robin. */
let under = 0;

/** Whether this is the window that was used last. Only that one saves by itself. */
let lead = true;
/** When another window last saved. */
let heard = 0;
/** Up to when the snow has been counted, in milliseconds since 1970. */
let counted = Date.now();
/** This is the window being used now, whatever the others think. */
function use(): void {
  if (lead) return;
  lead = true;
  if (winter.total > 0) save();
}
function save(): void {
  savedAt = Date.now();
  keep(SAVED_AS, write(winter, savedAt));
}

// ——— What people say ———

const bubble = find('#bubble');
let bubbleLeft = 0;
function chirp(text: string, seconds = 5): void {
  bubble.textContent = text;
  bubble.hidden = false;
  bubbleLeft = seconds;
}
const paper = find('#paper');
let paperLeft = 0;
function print(text: string): void {
  find('#headline').textContent = text;
  paper.hidden = false;
  paperLeft = 5.5;
  announce(text);
}
const announce = (text: string): void => {
  find('#aloud').textContent = text;
};
const said = new Set<string>();
function once(id: string, text: string): void {
  if (said.has(id)) return;
  said.add(id);
  chirp(text, 7);
}

// ——— The sky ———

const sky = find<HTMLButtonElement>('#sky');
const HOLD = { wait: 0.35, every: 0.17 };
/** Everything holding the sky down, and when it next makes a flake. */
let held: { by: number | string; x: number; y: number; next: number }[] = [];
/** When the sky was last pressed, and when a dialog last shut. */
let pressed = -1e9;
let shut = -1e9;

function snowflake(x: number, y: number): void {
  const flakes = tap(winter);
  scene.make(x, y, winter.taps, `+${rate(flakes)}`);
  sounds.tap();
  begin(true);
}
/** Takes the title away, or puts it back. */
function begin(begun: boolean): void {
  find('#intro').classList.toggle('gone', begun);
  find('#depth').hidden = !begun;
}
const somewhere = (): { x: number; y: number } => ({ x: sky.clientWidth * (0.25 + Math.random() * 0.5), y: Math.max(scene.cloud + 12, sky.clientHeight * 0.34) });
sky.addEventListener('pointerdown', (event) => {
  pressed = performance.now();
  if (event.button !== 0 || pressed - shut < 400) return;
  const box = sky.getBoundingClientRect();
  const at = { x: event.clientX - box.left, y: event.clientY - box.top };
  sky.setPointerCapture(event.pointerId);
  snowflake(at.x, at.y);
  held.push({ by: event.pointerId, ...at, next: HOLD.wait });
});
sky.addEventListener('pointermove', (event) => {
  const hold = held.find(({ by }) => by === event.pointerId);
  if (!hold) return;
  const box = sky.getBoundingClientRect();
  hold.x = event.clientX - box.left;
  hold.y = event.clientY - box.top;
});
const letGo = (by: number | string): void => {
  held = held.filter((hold) => hold.by !== by);
};
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) sky.addEventListener(kind, (event) => {
  pressed = performance.now();
  letGo(event.pointerId);
});
sky.addEventListener('contextmenu', (event) => event.preventDefault());
sky.addEventListener('keydown', (event) => {
  if ((event.key !== ' ' && event.key !== 'Enter') || event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  pressed = performance.now();
  if (event.repeat || held.some(({ by }) => by === event.key)) return;
  const at = somewhere();
  snowflake(at.x, at.y);
  held.push({ by: event.key, ...at, next: HOLD.wait });
});
sky.addEventListener('keyup', (event) => letGo(event.key));
sky.addEventListener('blur', () => (held = held.filter(({ by }) => typeof by === 'number')));
addEventListener('blur', () => (held = []));
// Screen readers click without pressing anything.
sky.addEventListener('click', () => {
  if (performance.now() - Math.max(pressed, shut) < 400) return;
  const at = somewhere();
  snowflake(at.x, at.y);
});
// Nothing else on the page should happen again and again because a key is stuck down.
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLElement && event.target.closest('button, summary')) event.preventDefault();
}, true);

// ——— Tabs ———

const TABS = ['helpers', 'tricks', 'letters', 'carrots'] as const;
type Tab = (typeof TABS)[number];
let open: Tab = 'helpers';
const tabOf = (tab: Tab): HTMLButtonElement => find<HTMLButtonElement>(`#tab-${tab}`);
function show(tab: Tab): void {
  open = tab;
  for (const other of TABS) {
    tabOf(other).setAttribute('aria-selected', String(other === tab));
    tabOf(other).tabIndex = other === tab ? 0 : -1;
    find(`#${other}`).hidden = other !== tab;
  }
  desk();
}
for (const tab of TABS) tabOf(tab).addEventListener('click', () => show(tab));
find('#tabs').addEventListener('keydown', (event) => {
  const step = { ArrowRight: 1, ArrowLeft: -1, Home: -9, End: 9 }[event.key];
  if (!step || event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  const at = TABS.indexOf(open);
  const to = step === -9 ? 0 : step === 9 ? TABS.length - 1 : (at + step + TABS.length) % TABS.length;
  show(TABS[to]!);
  tabOf(TABS[to]!).focus();
});

// ——— Helpers ———

type Many = 1 | 10 | 'max';
let many: Many = 1;
for (const button of document.querySelectorAll<HTMLButtonElement>('#amount button')) {
  button.addEventListener('click', () => {
    many = button.dataset.many === 'max' ? 'max' : (Number(button.dataset.many) as Many);
    for (const other of document.querySelectorAll('#amount button')) other.setAttribute('aria-pressed', String(other === button));
    desk();
  });
}
const wanted = (kind: number): number => (many === 'max' ? Math.max(1, affordable(winter, kind)) : many);

const rows = HELPERS.map((helper, kind) => {
  const item = make('li');
  const button = make('button', 'row') as HTMLButtonElement;
  button.type = 'button';
  const picture = document.createElement('canvas');
  picture.width = picture.height = 162;
  const pen = picture.getContext('2d')!;
  pen.translate(81, 156);
  pen.scale(1.5, 1.5);
  CREW[helper.id]!(pen, 0.3);
  const [name, cost, about, each] = [make('span', 'name'), make('span', 'cost'), make('span', 'about'), make('span', 'about each')];
  button.append(picture, name, cost, about, each);
  button.addEventListener('click', () => {
    if (!known(winter, kind)) return;
    const asked = wanted(kind);
    if (!hire(winter, kind, asked)) return sounds.miss();
    sounds.hire();
    scene.cheer();
    announce(`${count(winter.owned[kind]!)} ${winter.owned[kind] === 1 ? helper.name : helper.many}`);
    save();
    desk();
  });
  item.append(button);
  find('#hire').append(item);
  return { item, button, name: name, cost: cost, about: about, each: each };
});

function showHelpers(): void {
  let strangers = 0;
  rows.forEach((row, kind) => {
    const helper = HELPERS[kind]!;
    const met = known(winter, kind);
    // One more than you know, to look forward to.
    row.item.hidden = !met && ++strangers > 1;
    if (row.item.hidden) return;
    const asked = wanted(kind);
    const cost = costOf(winter, kind, met ? asked : 1);
    const owned = winter.owned[kind]!;
    row.button.classList.toggle('strange', !met);
    mark(row.button, 'aria-disabled', String(!met || cost > winter.flakes));
    say(row.name, met ? `${helper.name}${owned ? ` × ${count(owned)}` : ''}` : 'Somebody else');
    say(row.cost, `${asked > 1 && met ? `${count(asked)} for ` : ''}${count(cost)}`);
    say(row.about, met ? helper.about : 'They’ll hear about you from the ones before.');
    const makes = rateOf(winter, kind);
    say(row.each, !met ? '' : owned ? `${rate(makes * owned)} a second between them` : `${rate(makes)} a second`);
  });
}

// ——— Tricks ———

let taught = '';
function row(name: string, cost: string, about: string, does: string): HTMLButtonElement {
  const button = make('button', 'row') as HTMLButtonElement;
  button.type = 'button';
  button.append(make('span', 'name', name), make('span', 'cost', cost), make('span', 'about', about), make('span', 'does', does));
  return button;
}
function trickDoes(id: string): string {
  const knack = KNACKS.find((one) => one.id === id);
  if (knack) return knack.double ? 'Your own snowflakes count double' : `Your own snowflakes get ${Math.round(knack.share! * handiness(winter) * 100)}% of a second’s snow each`;
  const helper = HELPERS.find((one) => id.startsWith(one.id))!;
  return `Three times the snow from your ${helper.many}`;
}
function showTricks(): void {
  const list = lessons(winter);
  const ids = `${list.map((lesson) => lesson.id).join()}|${handiness(winter)}`;
  if (ids !== taught) {
    taught = ids;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.trick : undefined;
    find('#teach').replaceChildren(...list.map((lesson) => {
      const button = row(lesson.name, count(lesson.cost), lesson.about, trickDoes(lesson.id));
      button.dataset.trick = lesson.id;
      button.addEventListener('click', (event) => {
        // The next one has moved up under the second half of a double click.
        if (event.detail > 1) return;
        const place = lessons(winter).findIndex((one) => one.id === lesson.id);
        if (!learn(winter, lesson.id)) return sounds.miss();
        sounds.learn();
        announce(`Learnt: ${lesson.name}`);
        save();
        desk();
        const left = document.querySelectorAll<HTMLButtonElement>('#teach button');
        (left[Math.min(place, left.length - 1)] ?? tabOf('tricks')).focus();
      });
      const item = make('li');
      item.append(button);
      return item;
    }));
    if (focused) find('#teach').querySelector<HTMLElement>(`[data-trick="${focused}"]`)?.focus();
  }
  find('#no-tricks').hidden = list.length > 0;
  for (const lesson of list) {
    const button = find('#teach').querySelector<HTMLElement>(`[data-trick="${lesson.id}"]`);
    if (button) mark(button, 'aria-disabled', String(lesson.cost > winter.flakes));
  }
}

// ——— Letters ———

function effectWords(effect: Effect): string {
  if ('tap' in effect) return effect.tap === 2 ? 'Your own snowflakes count double' : `Your own snowflakes count ${effect.tap} times over`;
  if ('all' in effect) return effect.all === 2 ? 'Twice as much of all snow' : `${Math.round((effect.all - 1) * 100)}% more of all snow`;
  if ('helper' in effect) return `Twice the snow from your ${HELPERS[effect.helper]!.many}`;
  if ('gust' in effect) return 'Gusts of wind last half as long again';
  if ('pairs' in effect) return 'Matching snowflakes turn up half as often again';
  return `Helpers cost ${Math.round((1 - effect.cheap) * 100)}% less`;
}
let onDesk = '';
let onFile = '';
let answered: { who: string; reply: string } | null = null;
function showLetter(letter: Complaint | undefined): void {
  const place = find('#letter');
  place.replaceChildren();
  if (answered) {
    const note = make('div', 'letter');
    const reply = make('p', '', answered.reply);
    reply.tabIndex = -1;
    reply.id = 'reply';
    note.append(reply);
    place.append(note);
  }
  if (letter) {
    const sheet = make('article', 'letter');
    sheet.append(make('p', 'who', letter.who), make('p', 'text', letter.text));
    letter.answers.forEach((choice, which) => {
      const button = row(choice.say, '', '', effectWords(choice.effect));
      button.querySelector('.about')!.remove();
      button.addEventListener('click', (event) => {
        if (event.detail > 1 || !answer(winter, letter.id, which as 0 | 1)) return;
        answered = { who: letter.who, reply: choice.reply };
        sounds.learn();
        save();
        desk();
        find('#letters').scrollTop = 0;
        find('#reply').focus({ preventScroll: true });
      });
      sheet.append(button);
    });
    place.append(sheet);
  } else if (!answered) place.append(make('p', 'empty', Object.keys(winter.answers).length ? 'Nobody’s complaining. Give it a minute.' : 'Nobody’s written in yet. They will.'));
}
function showLetters(): void {
  const letter = waiting(winter)[0];
  const state = `${letter?.id ?? ''}|${answered?.reply ?? ''}|${Object.keys(winter.answers).length}`;
  if (state !== onDesk) {
    onDesk = state;
    showLetter(letter);
  }
  const papers = `${Object.keys(winter.answers).length}|${winter.highest}`;
  if (papers === onFile) return;
  onFile = papers;
  const filed = COMPLAINTS.filter(({ id }) => winter.answers[id] !== undefined).reverse();
  find('#filed').hidden = filed.length === 0;
  find('#filed ul').replaceChildren(...filed.map((one) => {
    const choice = one.answers[winter.answers[one.id]!];
    const item = make('li');
    item.append(make('strong', '', one.who), ` “${one.text}” You: “${choice.say}${/[?!.]$/.test(choice.say) ? '' : '.'}” ${choice.reply} (${effectWords(choice.effect)}.)`);
    return item;
  }));
  find('#papers').hidden = winter.highest === 0;
  find('#papers ol').replaceChildren(...LANDMARKS.slice(0, winter.highest).reverse().map(({ news }) => make('li', '', news)));
}

// ——— Carrots ———

let basket = '';
function showCarrots(): void {
  const more = gain(winter);
  const has2 = winter.carrots > 0;
  const loose = spare(winter);
  const worth = Math.round(carrotWorth(winter) * 100);
  say(find('#basket'), has2 ? `${count(winter.carrots)} ${winter.carrots === 1 ? 'carrot' : 'carrots'}, ${count(loose)} to spend` : 'No carrots yet');
  say(find('#about-carrots'), `When snow melts, the snowmen leave their noses behind. Every carrot you’ve ever had makes ${worth}% more snow, for good, even once it’s spent. ${
    more ? `Thaw now and there’d be ${count(more)} more.` : has2 ? 'It has to be deeper than it’s been before to leave any more.' : 'It has to be a bit deeper than the chimneys first.'}`);
  mark(find('#thaw'), 'aria-disabled', String(more < 1));
  const state = `${winter.perks.join()}|${loose}`;
  if (state !== basket) {
    basket = state;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.perk : undefined;
    find('#perks').replaceChildren(...PERKS.map((perk) => {
      const got = has(winter, perk.id);
      const button = row(perk.name, got ? 'Yours' : `${perk.cost} carrots`, perk.about, '');
      button.querySelector('.does')!.remove();
      button.dataset.perk = perk.id;
      button.classList.toggle('got', got);
      button.setAttribute('aria-disabled', String(got || loose < perk.cost));
      button.addEventListener('click', () => {
        if (got) return;
        if (!plant(winter, perk.id)) return sounds.miss();
        sounds.learn();
        save();
        desk();
      });
      const item = make('li');
      item.append(button);
      return item;
    }));
    if (focused) find('#perks').querySelector<HTMLElement>(`[data-perk="${focused}"]`)?.focus();
  }
  find('#order').hidden = !has(winter, 'list');
  find<HTMLInputElement>('#order input').checked = winter.order;
  find('#again').hidden = winter.ended === null;
}
find('#order input').addEventListener('change', (event) => {
  winter.order = (event.target as HTMLInputElement).checked;
  save();
});

const ask = find<HTMLDialogElement>('#ask');
let agreed: (() => void) | null = null;
function question(title: string, text: string, yes: string, no: string, then: () => void): void {
  find('#ask-title').textContent = title;
  find('#ask-text').textContent = text;
  find('#yes').textContent = yes;
  find('#no').textContent = no;
  agreed = then;
  held = [];
  ask.showModal();
  find('#ask-title').focus();
}
find('#yes').addEventListener('click', () => {
  const then = agreed;
  ask.close();
  then?.();
});
find('#no').addEventListener('click', () => ask.close());
ask.addEventListener('close', () => {
  agreed = null;
  shut = performance.now();
});
find('#thaw').addEventListener('click', () => {
  const more = gain(winter);
  if (more < 1) return sounds.miss();
  question(
    'Let it all melt?',
    `You’ll get at least ${count(more)} ${more === 1 ? 'carrot' : 'carrots'}, and keep everybody’s letters. The snow goes, and so do your helpers and ${has(winter, 'notes') ? 'most of their tricks' : 'their tricks'}. It comes back much quicker every time.`,
    'Bring on the spring', 'Not yet',
    () => {
      // The snow didn’t wait for an answer.
      if (atGlass(winter) && winter.ended === null) return theEnd();
      const had = winter.carrots;
      if (!thaw(winter)) return;
      const found = winter.carrots - had;
      sounds.thaw();
      under = 0;
      clearPairs();
      held = [];
      save();
      print(`SPRING! ${count(found)} ${found === 1 ? 'carrot' : 'carrots'} found on village green. Winter number ${count(winter.number)} on its way`);
      chirp('Well, that was nice. Shall we go again?', 7);
      show('carrots');
      tabOf('carrots').focus();
    },
  );
});
find('#reset').addEventListener('click', () => question(
  'Start all over?', `Everything goes: snow, helpers, letters and carrots.${winter.best ? ' Your record stays.' : ''} It can’t be undone.`, 'Start all over', 'Keep it',
  () => {
    winter = startOver(winter);
    told = under = 0;
    answered = null;
    onDesk = onFile = '';
    said.clear();
    clearPairs();
    pairIn = pairWait(winter, Math.random());
    save();
    begin(false);
    show('helpers');
    sky.focus();
  },
));

// ——— Wind ———

const gust = find<HTMLButtonElement>('#gust');
gust.addEventListener('click', () => {
  if (blow(winter)) {
    sounds.gust();
    announce('A gust of wind. Four times the snow.');
    save();
  } else sounds.miss();
});
function showWind(): void {
  gust.hidden = !windy(winter);
  if (gust.hidden) return;
  const blowing = winter.gust > 0;
  const ready = !blowing && winter.wind >= 1;
  gust.classList.toggle('ready', ready);
  mark(gust, 'aria-disabled', String(!ready));
  say(gust.querySelector('span')!, blowing ? 'Whoosh! ×4' : ready ? 'Let it blow' : 'Wind');
  gust.querySelector('i')!.style.transform = `scaleX(${blowing ? winter.gust / gustLong(winter) : winter.wind})`;
}

// ——— Two the same ———

interface Odd {
  readonly button: HTMLButtonElement;
  readonly shape: number;
  readonly at: number;
  readonly drop: number;
}
let odds: Odd[] = [];
let oddsAge = 0;
let picked: Odd | null = null;
let pairIn = 70;
const DRIFT = 15;
function clearPairs(): void {
  if (odds.some(({ button }) => button === document.activeElement)) sky.focus();
  odds.forEach(({ button }) => button.remove());
  odds = [];
  picked = null;
}
function dropPairs(): void {
  const { flakes, pair } = matching(sky.clientWidth < 420 ? 4 : 5, Math.random);
  oddsAge = 0;
  odds = flakes.map((flake, i) => {
    const button = make('button', 'odd') as HTMLButtonElement;
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `Snowflake: ${describe(flake)}`);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 144;
    drawFlake(canvas.getContext('2d')!, flake, 72, 72, 54, 0, '#fff', 0.1);
    button.append(canvas);
    const odd: Odd = { button, shape: pair.includes(i) ? pair[0] : i, at: (i + 0.5) / flakes.length, drop: Math.random() * 0.25 };
    button.addEventListener('click', () => pick(odd));
    find('#pairs').append(button);
    return odd;
  });
  placePairs();
  once('pairs', 'No two alike, they say. Two of those are.');
  announce('Some big snowflakes. Two of them are the same.');
}
function pick(odd: Odd): void {
  if (picked === odd) {
    odd.button.setAttribute('aria-pressed', 'false');
    picked = null;
    return;
  }
  if (picked && picked.shape === odd.shape) {
    clearPairs();
    const won = match(winter, Math.random());
    const words = won === 'flurry' ? 'Two the same! Five times the snow for 20 seconds.' : `Two the same! ${count(won.flakes)} snowflakes.`;
    sounds.match();
    scene.cheer();
    chirp(words, 5);
    announce(words);
    save();
    return;
  }
  if (picked) sounds.miss();
  else sounds.hire();
  picked?.button.setAttribute('aria-pressed', 'false');
  picked = odd;
  odd.button.setAttribute('aria-pressed', 'true');
}
function placePairs(): void {
  const wide = sky.clientWidth;
  const top = scene.cloud + 40;
  const floor = Math.max(top + 30, sky.clientHeight - (sky.clientHeight < 420 ? 130 : 150));
  const share = calm.matches ? 0.4 : oddsAge / DRIFT;
  for (const { button, at, drop } of odds) {
    const sway = calm.matches ? 0 : Math.sin(oddsAge * 1.3 + at * 9) * Math.min(14, wide * 0.02);
    button.style.transform = `translate(${(at * wide * 0.94 + wide * 0.03 + sway).toFixed(1)}px, ${(top + (floor - top) * Math.min(1, share * 0.8 + drop)).toFixed(1)}px)`;
  }
}

// ——— The end ———

const end = find<HTMLDialogElement>('#end');
const outside = find<HTMLCanvasElement>('#outside');
let ending = 0;
/** What another window saved while the end was being watched. */
let news: Saved | null = null;
function theEnd(): void {
  const first = winter.ended === null;
  finish(winter);
  save();
  clearPairs();
  held = [];
  paper.hidden = bubble.hidden = true;
  paperLeft = bubbleLeft = 0;
  ending = calm.matches ? SETTLED : 0;
  find('#end-words').classList.toggle('in', calm.matches);
  const { time: taken, number, taps } = winter.ended!;
  find('#sum').textContent = `It took you ${spell(taken)}, ${count(number)} ${number === 1 ? 'winter' : 'winters'} and ${count(taps)} ${taps === 1 ? 'snowflake' : 'snowflakes'} made by hand.${winter.best !== null && winter.best < taken - 30 ? ` Your quickest is ${spell(winter.best)}.` : ''}`;
  end.showModal();
  end.scrollTop = 0;
  if (calm.matches) find('#end-title').focus({ preventScroll: true });
  if (first || !calm.matches) sounds.end();
}
function showEnd(seconds: number): void {
  const before = ending;
  if (!calm.matches || before < SETTLED) ending += seconds;
  if (before < OUT + 1 && ending >= OUT + 1) {
    find('#end-words').classList.add('in');
    find('#end-title').focus({ preventScroll: true });
  }
  const w = outside.clientWidth;
  const h = outside.clientHeight;
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (outside.width !== Math.round(w * dpr) || outside.height !== Math.round(h * dpr)) {
    outside.width = Math.round(w * dpr);
    outside.height = Math.round(h * dpr);
  }
  const pen = outside.getContext('2d')!;
  pen.setTransform(dpr, 0, 0, dpr, 0, 0);
  // The words are in the bottom part.
  pen.fillStyle = '#4a2115';
  pen.fillRect(0, 0, w, h);
  drawEnding(pen, w, h * (w < h || h < 480 ? 0.56 : 0.66), ending);
}
find('#go-on').addEventListener('click', () => end.close());
find('#again').addEventListener('click', theEnd);
end.addEventListener('close', () => {
  if (news) adopt(news);
  news = null;
  shut = performance.now();
  show(open);
  chirp('Same again next year?', 6);
});
end.addEventListener('cancel', (event) => {
  // Escape skips to the words first.
  if (ending < OUT + 1) {
    event.preventDefault();
    ending = OUT + 0.99;
  }
});
end.addEventListener('click', () => {
  if (ending < OUT) ending = OUT;
});

// ——— All together ———

const badge = (tab: Tab, many: number): void => {
  const mark = tabOf(tab).querySelector('b')!;
  mark.hidden = many < 1;
  say(mark, String(many));
};
function desk(): void {
  if (open === 'helpers') showHelpers();
  if (open === 'tricks') showTricks();
  if (open === 'letters') showLetters();
  if (open === 'carrots') showCarrots();
  badge('tricks', lessons(winter).filter(({ cost }) => cost <= winter.flakes).length);
  badge('letters', waiting(winter).length);
  badge('carrots', gain(winter) >= Math.max(4, winter.carrots * 0.4) ? gain(winter) : 0);
}
function top(): void {
  say(find('#flakes'), count(winter.flakes));
  say(find('#unit'), Math.floor(winter.flakes) === 1 ? 'snowflake' : 'snowflakes');
  const falling = perSecond(winter);
  const extra = [winter.gust > 0 ? 'gust ×4' : '', winter.flurry > 0 ? 'flurry ×5' : ''].filter(Boolean).join(', ');
  const speed = falling > 0 ? `${rate(falling)} a second${extra ? ` (${extra})` : ''}` : '';
  say(find('#speed'), speed);
  const metres = depthOf(winter.total);
  const so = covered(winter.total);
  const next = LANDMARKS[so];
  say(find('#deep'), metres > 0 ? deep(metres) : 'No snow');
  say(find('#over'), so ? `deep, over ${LANDMARKS[so - 1]!.name}` : metres > 0 ? 'deep' : 'at all');
  say(find('#next'), next ? `Next, ${next.name} at ${deep(next.metres)}` : 'There’s nowhere further to go');
  const from = so ? LANDMARKS[so - 1]!.at : 0;
  const share = next ? (so ? (Math.log10(Math.max(1, winter.total)) - from) / (next.at - from) : winter.total / 10 ** next.at) : 1;
  find('#bar i').style.transform = `scaleX(${Math.max(0, Math.min(1, share)).toFixed(3)})`;
  showWind();
}
/** Says something about whatever has just gone under. */
function tell(): void {
  const so = covered(winter.total);
  // Once there’s been time to read about it.
  if (so === LANDMARKS.length && so === under && winter.ended === null && paper.hidden && Math.abs(shown - Math.log10(depthOf(winter.total))) < 0.1 && !ask.open) theEnd();
  if (so > under) {
    const landmark = LANDMARKS[so - 1]!;
    under = so;
    scene.cheer();
    if (so > told) {
      told = so;
      print(landmark.news);
      sounds.news();
      chirp(landmark.robin, 6);
      save();
    }
  } else if (winter.owned[0] === 0 && winter.number === 1) {
    if (winter.flakes >= 12) once('scissors', 'You could get some scissors for that. Under Helpers.');
  } else if (waiting(winter).length && !Object.keys(winter.answers).length) once('letter', 'There’s a letter for you.');
  else if (lessons(winter).some(({ cost }) => cost <= winter.flakes) && !winter.tricks.length && winter.number === 1) once('trick', 'You can teach them tricks, you know.');
  else if (windy(winter) && winter.wind >= 1 && winter.number === 1) once('wind', 'It’s got windy. That button lets it blow.');
  else if (gain(winter) >= 5 && winter.number === 1) once('thaw', 'If it’s slowing down, let it thaw. Look under Carrots.');
}

let shown = -4;
let clock = 0;
let slow = 0;
let sinceSave = 0;
let before = performance.now();
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.25, Math.max(0, (now - before) / 1000));
  before = now;
  const gap = (Date.now() - counted) / 1000;
  counted = Date.now();
  if (held.length || (!lead && counted - heard > 15_000)) use();
  if (gap > 5 && !end.open) missed(gap);
  clock += seconds;
  if (end.open) return showEnd(seconds);
  pass(winter, seconds);
  for (const hold of [...held]) {
    hold.next -= seconds;
    if (hold.next > 0) continue;
    hold.next = HOLD.every;
    snowflake(hold.x, hold.y);
  }

  if (odds.length) {
    oddsAge += seconds;
    if (oddsAge > DRIFT) clearPairs();
    else placePairs();
  } else if (steady(winter) > 0 && !ask.open && (pairIn -= seconds) <= 0) {
    pairIn = pairWait(winter, Math.random());
    dropPairs();
  }
  if ((paperLeft -= seconds) <= 0) paper.hidden = true;
  // Where there isn’t room for both, the robin waits for you to finish the paper.
  const hush = !paper.hidden && sky.clientHeight < 470;
  if (!hush) bubbleLeft -= seconds;
  bubble.hidden = hush || bubbleLeft <= 0;

  const metres = depthOf(winter.total);
  const target = Math.log10(Math.max(1e-4, metres));
  const jump = target - shown;
  shown = calm.matches || Math.abs(jump) < 1e-4 ? target : shown + jump * (1 - Math.exp(-seconds * (jump < -1 ? 1.3 : 3)));
  scene.draw({ depth: metres > 0 || shown > -3.9 ? 10 ** shown : 0, owned: winter.owned, falling: perSecond(winter), gust: winter.gust > 0, flurry: winter.flurry > 0, time: clock, still: calm.matches }, seconds);
  if (!bubble.hidden) {
    const { x, y, size } = scene.perch;
    const floor = find('#depth').offsetTop - bubble.offsetHeight - 6;
    const over = y - size * (metres > 38_000 ? 1.6 : 1) - bubble.offsetHeight - 12;
    // Beside the robin when there’s no room above, so as not to cover the count.
    const beside = over < find('#purse').offsetHeight + 14;
    bubble.classList.toggle('beside', beside);
    bubble.style.maxWidth = beside ? `${Math.max(120, x - size * 0.6 - 16).toFixed(0)}px` : '';
    const wide = bubble.offsetWidth;
    const left = beside ? x - size * 0.6 - wide - 8 : Math.min(sky.clientWidth - wide - 8, x - wide / 2);
    bubble.style.transform = `translate(${Math.max(8, left).toFixed(1)}px, ${(beside ? Math.max(find('#purse').offsetHeight + 14, Math.min(floor, y - size)) : over).toFixed(1)}px)`;
  }
  tell();
  if ((slow -= seconds) <= 0) {
    slow = 0.1;
    top();
    desk();
    sounds.breeze(Math.min(1, Math.max(0, target / 9)), winter.gust > 0, clock);
  }
  if ((sinceSave += seconds) > 10) {
    sinceSave = 0;
    if (winter.total > 0 && lead) save();
  }
}

// ——— Coming and going ———

const button = find('#sound');
const showSound = (): void => button.setAttribute('aria-pressed', String(sounds.playing));
button.addEventListener('click', () => {
  sounds.playing = !sounds.playing;
  keep(SOUND_AS, sounds.playing ? 'on' : 'off');
  showSound();
  if (sounds.playing) sounds.hire();
});
/** Catches up with what was saved, here or in another window, and with what’s fallen since. */
function welcome(first: boolean): void {
  const saved = read(load(SAVED_AS));
  if (saved && (first || saved.at > savedAt)) {
    adopt(saved);
    answered = null;
  }
  lead = true;
  if (winter.total <= 0) return;
  missed((Date.now() - counted) / 1000);
  counted = Date.now();
  save();
}
function adopt(saved: Saved): void {
  winter = saved.winter;
  savedAt = counted = saved.at;
  told = winter.highest;
  under = covered(winter.total);
  onDesk = onFile = '';
  begin(winter.taps > 0 || winter.total > 0);
}
/** What fell while nobody was looking. */
function missed(gone: number): void {
  const flakes = gone > 5 ? away(winter, gone) : 0;
  if (flakes < 1 || gone < 90) return;
  const so = covered(winter.total);
  const deeper = so > told ? `. It’s over ${LANDMARKS[so - 1]!.name}` : '';
  told = Math.max(told, so);
  under = so;
  print(`SNOW HAD FALLEN, SNOW ON SNOW. ${count(flakes)} snowflakes while you were out${deeper}`);
  paperLeft = 8;
}
// Another window has been playing. This one follows along until it’s used again.
addEventListener('storage', (event) => {
  if (event.key !== SAVED_AS) return;
  const saved = read(event.newValue);
  if (!saved) return;
  lead = false;
  heard = Date.now();
  if (end.open) news = saved;
  else {
    ask.close();
    adopt(saved);
  }
});
addEventListener('blur', () => {
  if (lead && winter.total > 0) save();
});
for (const kind of ['pointerdown', 'keydown'] as const) addEventListener(kind, use, true);
let left = false;
const leave = (): void => {
  if (left) return;
  left = true;
  held = [];
  if (winter.total > 0 && lead) save();
  sounds.rest();
};
const comeBack = (): void => {
  if (!left || document.hidden) return;
  left = false;
  welcome(false);
  before = performance.now();
  sounds.wake();
};
document.addEventListener('visibilitychange', () => (document.hidden ? leave() : comeBack()));
addEventListener('pagehide', leave);
addEventListener('pageshow', comeBack);

showSound();
welcome(true);
pairIn = pairWait(winter, Math.random());
begin(winter.taps > 0 || winter.total > 0);
shown = Math.log10(Math.max(1e-4, depthOf(winter.total)));
show('helpers');
top();
void document.fonts.load('18px Rowdies').catch(() => undefined);
requestAnimationFrame(frame);
