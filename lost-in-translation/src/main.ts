import { drawing } from './cuts';
import { DAFT, DAFTS } from './daft';
import { MEANS, PAGES, PETTIGREW, VERSES } from './notes';
import { flower, svg, WHITE } from './paper';
import { answer, PLACES, type Line, type State } from './places';
import { crowd, scene, type Prop } from './scenes';
import { Choir, length } from './sound';
import { BLANK, finished, guess, hear, isDone, isFull, isInked, isOpen, known, pencil, readNotebook, rightOn, SAVED_AS, SOUND_AS, stateOf, type Notebook } from './store';
import { english, MOST, read, spell, type Token, type Word, WORDS } from './tongue';

const find = <T extends Element = HTMLElement>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`There’s no ${selector}`);
  return found;
};
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name = '', text = ''): HTMLElementTagNameMap[K] => {
  const made = document.createElement(tag);
  if (name) made.className = name;
  if (text) made.textContent = text;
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
    // It’s only a notebook.
  }
};

let book: Notebook = readNotebook(load(SAVED_AS));
const choir = new Choir(load(SOUND_AS) !== 'off');
let phrase: { word: Word; long: boolean }[] = [];
/** The drawing in the notebook that’s waiting for a word. */
let chosen: Word | null = null;
let hinted = '';
/** Whoever spoke last, for when the bubble has to move. */
let speaker = '';
let asked = -Infinity;

const el = {
  scene: find<SVGSVGElement>('#scene'),
  bubble: find('#bubble'),
  words: find('#bubble p'),
  tail: find<SVGPathElement>('#tail path'),
  news: find('#news p'),
  english: find('#english'),
  aloud: find('#aloud'),
  phrase: find('#phrase'),
  say: find<HTMLButtonElement>('#say'),
  rub: find<HTMLButtonElement>('#rub'),
  chips: find('#words'),
  name: find('#name'),
  before: find<HTMLButtonElement>('#before'),
  after: find<HTMLButtonElement>('#after'),
  on: find<HTMLButtonElement>('#on'),
  notebook: find<HTMLDialogElement>('#notebook'),
  dinner: find<HTMLDialogElement>('#dinner'),
  verdict: find('#verdict'),
};

const place = () => PLACES[book.at]!;
function keep(next: Notebook): void {
  book = next;
  save(SAVED_AS, JSON.stringify(book));
}

// ——— The scene ———

let props: readonly Prop[] = [];
const FLAKES = Array.from({ length: 26 }, (_, i) => {
  const [x, slow] = [(i * 137) % 840, 7 + ((i * 5) % 7)];
  return `<g transform="translate(${x} -20)"><g class="fall" style="--slow:${slow}s;--late:-${(i * 1.7) % slow}s">${svg(flower(0, ((i * 97) % 5) * 4, 4 + (i % 3) * 2, WHITE, WHITE))}</g></g>`;
}).join('');
function draw(state: State): void {
  const old = new Set(props.map(({ id }) => id));
  const same = el.scene.dataset.place === place().id;
  const at = document.activeElement?.getAttribute('data-prop');
  const now = scene(place().id, state);
  props = now.props;
  el.scene.dataset.place = place().id;
  el.scene.style.background = now.sky;
  el.scene.innerHTML =
    svg(now.back) +
    props.map(({ id, x, y, w, h, label, art }) => `<g class="prop" data-prop="${id}" role="button" tabindex="0" aria-label="${label}" transform="translate(${x} ${y})"><g><g class="${same && !old.has(id) ? 'come' : ''}">${svg(art)}</g></g><rect class="hit" x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="10"/></g>`).join('') +
    `<g pointer-events="none">${svg(now.front ?? [])}${now.snowing ? FLAKES : ''}</g>`;
  // Drawing it again would otherwise lose your place on the keyboard.
  if (at) (propAt(at) ?? propAt(place().host) ?? el.scene.querySelector<SVGGElement>('.prop'))?.focus({ preventScroll: true });
}
const propAt = (id: string): SVGGElement | null => el.scene.querySelector<SVGGElement>(`[data-prop="${id}"]`);

// ——— Talking ———

function gloss(word: Word): HTMLElement {
  const sure = known(book).includes(word);
  const maybe = guess(book, word);
  return make('small', sure ? 'ink' : '', sure ? MEANS[word] : maybe ? `${MEANS[maybe]}?` : '');
}
const spoken = ({ word, long, after }: Token): HTMLElement => {
  const span = make('span', 'word', spell({ word, long }) + after);
  span.append(gloss(word));
  return span;
};
let timers: number[] = [];
const later = (what: () => void, seconds: number): void => void timers.push(window.setTimeout(what, seconds * 1000));
/** What’s left of what people were saying, and what to do afterwards. */
let queue: Line[] = [];
let then: (() => void) | null = null;
function perform(lines: readonly Line[], after: (() => void) | null = null): void {
  hushed();
  queue = [...lines];
  then = after;
  step();
}
/** Stops everybody. Whatever was going to happen has already been written down. */
function hushed(): void {
  timers.forEach(clearTimeout);
  timers = [];
  queue = [];
  then = null;
  choir.hush();
  el.scene.querySelectorAll('.talking').forEach((talker) => talker.classList.remove('talking'));
}
function step(): void {
  el.scene.querySelectorAll('.talking').forEach((talker) => talker.classList.remove('talking'));
  const line = queue.shift();
  if (!line) {
    then?.();
    then = null;
    return;
  }
  draw(line.look ?? stateOf(book, book.at));
  const tokens = line.say ? read(line.say) : [];
  const words = [...new Set(tokens.map(({ word }) => word))];
  if (words.some((word) => !book.heard.includes(word))) {
    keep(hear(book, words));
    showWords();
    el.phrase.classList.remove('wordless');
  }
  el.news.textContent = line.act ?? '';
  const sure = known(book);
  el.english.textContent = words.length && words.every((word) => sure.includes(word)) ? `“${english(line.say!)}”` : '';
  // A bubble’s only a picture, so this is where it’s said out loud.
  el.aloud.textContent = tokens.map((token) => spell(token) + token.after).join(' ');
  clear();
  let long = 0;
  el.bubble.hidden = tokens.length === 0;
  if (tokens.length && line.who) {
    choir.say(tokens, line.who);
    const spans = tokens.map(spoken);
    el.words.replaceChildren(...spans);
    speaker = line.who;
    aim(speaker);
    const talker = propAt(line.who);
    talker?.classList.add('talking');
    tokens.forEach((token, i) => {
      later(() => spans[i]!.classList.add('said'), long);
      long += length(token) + (token.after ? 0.2 : 0);
    });
    later(() => talker?.classList.remove('talking'), long);
  }
  // Long enough to read whatever it was.
  const reading = 0.7 + (line.act?.length ?? 0) * 0.034;
  if (queue.length || then) later(step, Math.max(long + 0.5, reading));
}
/** Puts the bubble over whoever’s talking, and points it at them. */
function aim(who: string): void {
  const prop = props.find(({ id }) => id === who) ?? props.find(({ id }) => id === place().host);
  const wide = el.bubble.clientWidth;
  const scale = wide / 800;
  const x = (prop?.x ?? 400) * scale;
  const half = el.words.offsetWidth / 2;
  const left = Math.max(half + 6, Math.min(wide - half - 6, x));
  el.words.style.left = `${left - half}px`;
  const bottom = (el.words.offsetTop + el.words.offsetHeight) / scale;
  const top = prop ? prop.y - prop.h - 4 : bottom + 30;
  const from = Math.max((left - half) / scale + 24, Math.min((left + half) / scale - 24, prop?.x ?? 400));
  // Somebody in the way of the bubble doesn’t need pointing at.
  el.tail.setAttribute('d', top > bottom + 4 ? `M${from - 15} ${bottom - 6}H${from + 15}L${prop?.x ?? 400} ${Math.min(top, bottom + 90)}z` : '');
}
addEventListener('resize', () => {
  if (!el.bubble.hidden) aim(speaker);
});

function showWords(): void {
  const at = (document.activeElement as HTMLElement | null)?.dataset?.word;
  const inside = el.chips.contains(document.activeElement);
  el.chips.replaceChildren(
    ...book.heard.map((word) => {
      const item = make('li');
      const chip = make('button', 'chip', word);
      chip.type = 'button';
      chip.dataset.word = word;
      chip.append(gloss(word));
      item.append(chip);
      return item;
    }),
  );
  if (inside && at) el.chips.querySelector<HTMLElement>(`[data-word="${at}"]`)?.focus();
}
function showPhrase(): void {
  el.phrase.classList.toggle('wordless', !book.heard.length);
  const items = [...el.phrase.querySelectorAll('button')];
  const at = items.indexOf(document.activeElement as HTMLButtonElement);
  el.phrase.replaceChildren(
    ...phrase.map((token, i) => {
      const item = make('li');
      const button = make('button', '', spell(token));
      button.type = 'button';
      button.setAttribute('aria-pressed', String(token.long));
      button.setAttribute('aria-label', `${token.word}, dragged out`);
      button.title = 'Tap to drag it out';
      button.addEventListener('click', () => {
        phrase[i] = { ...token, long: !token.long };
        showPhrase();
        choir.say([{ ...phrase[i], after: '' }], 'you');
      });
      item.append(button);
      return item;
    }),
  );
  if (at >= 0) (el.phrase.querySelectorAll('button')[Math.min(at, phrase.length - 1)] ?? el.say).focus();
  el.say.setAttribute('aria-disabled', String(!phrase.length));
  el.rub.setAttribute('aria-disabled', String(!phrase.length));
}
el.chips.addEventListener('click', (event) => {
  const word = (event.target as Element).closest<HTMLElement>('.chip')?.dataset.word as Word | undefined;
  if (!word || phrase.length >= MOST) return;
  phrase = [...phrase, { word, long: false }];
  showPhrase();
  // Somebody else may be halfway through a sentence.
  if (!el.scene.querySelector('.talking')) choir.say([{ word, long: false, after: '' }], 'you');
});
el.rub.addEventListener('click', () => {
  phrase = phrase.slice(0, -1);
  showPhrase();
});
el.say.addEventListener('click', () => {
  if (!phrase.length) return;
  const said = phrase;
  phrase = [];
  showPhrase();
  hinted = '';
  lookUp();
  const was = isDone(book, book.at);
  const before = stateOf(book, book.at);
  const { set, lines: plain, daft, from } = answer(place(), before, said);
  // Nothing’s changed until they get to the bit where it does.
  const lines = set ? plain.map((line, i) => (line.look || i >= (from ?? plain.length - 1) ? line : { ...line, look: before })) : plain;
  const places = set ? { ...book.places, [place().id]: { ...before, ...set } } : book.places;
  keep({ ...book, places, daft: daft && !book.daft.includes(daft) ? [...book.daft, daft] : book.daft });
  const now = isDone(book, book.at);
  perform(now && !was ? [...lines, ...place().leave] : lines, now && !was ? showWays : null);
  // Nobody has to wait for the talking to stop before moving on.
  showWays();
});

/** Back to whoever’s about to answer, if they’re off the top of a small screen. */
function lookUp(): void {
  if (el.scene.getBoundingClientRect().top < 0) scrollTo(0, 0);
}
/** On a small screen, moves what’s just been said out from under the bar at the bottom. */
function clear(): void {
  const under = Math.max(el.news.getBoundingClientRect().bottom, el.english.getBoundingClientRect().bottom, el.on.getBoundingClientRect().bottom);
  const over = under + 6 - find('#saying').getBoundingClientRect().top;
  if (over > 0) scrollBy(0, over);
}
function point(id: string): void {
  const lines = place().taps(stateOf(book, book.at))[id];
  if (!lines) return;
  hinted = '';
  perform(lines);
}
el.scene.addEventListener('click', (event) => {
  const id = (event.target as Element).closest('.prop')?.getAttribute('data-prop');
  if (id) point(id);
});
el.scene.addEventListener('keydown', (event) => {
  if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const id = (event.target as Element).getAttribute('data-prop');
  if (!id) return;
  event.preventDefault();
  point(id);
});

find('#stuck').addEventListener('click', () => {
  // Held down, it would tell you everything.
  if (performance.now() - asked < 600) return;
  asked = performance.now();
  lookUp();
  const state = stateOf(book, book.at);
  const key = `${place().id} ${JSON.stringify(state)}`;
  const { nudge, answer: exactly } = place().done(state) ? { nudge: 'There’s nothing left to sort out here. You can go on, or stay and talk.', answer: 'There’s nothing left to sort out here. You can go on, or stay and talk.' } : place().hint(state);
  hushed();
  draw(state);
  el.bubble.hidden = true;
  el.english.textContent = '';
  el.aloud.textContent = '';
  const strange = read(exactly.replace(/[“”]/g, ' ')).some(({ word }) => word !== 'in' && !book.heard.includes(word));
  el.news.textContent = strange ? 'You haven’t heard all the words you’ll need. Point at everybody and everything first.' : hinted === key ? exactly : `${nudge}${nudge === exactly ? '' : ' (Ask again to be told.)'}`;
  hinted = key;
  clear();
});

// ——— Getting about ———

function showWays(): void {
  const last = book.at === PLACES.length - 1;
  const disable = (button: HTMLButtonElement, off: boolean): void => button.setAttribute('aria-disabled', String(off));
  disable(el.before, book.at === 0);
  disable(el.after, last || !isOpen(book, book.at + 1));
  el.on.hidden = !isDone(book, book.at);
  el.on.textContent = last ? 'Go in to dinner' : `On to ${PLACES[book.at + 1]!.name.replace('The', 'the')}`;
  el.name.textContent = place().name;
  // Pages that could be filled in with words you’ve already got.
  const heard = PAGES.some((page, i) => !isInked(book, i) && page.every(({ word }) => book.heard.includes(word)));
  find('#open-notebook').classList.toggle('ready', heard);
}
function visit(at: number): void {
  if (!isOpen(book, at)) return;
  hushed();
  keep({ ...book, at });
  phrase = [];
  hinted = '';
  document.body.dataset.stage = 'village';
  showPhrase();
  showWords();
  showWays();
  settle();
}
/** Nobody’s talking, and this is how things are. */
function settle(): void {
  el.bubble.hidden = true;
  el.english.textContent = '';
  el.aloud.textContent = '';
  draw(stateOf(book, book.at));
  el.news.textContent = isDone(book, book.at) ? 'You’ve sorted things out here. They’re always pleased to see you, though.' : place().arrive;
}
find('#begin').addEventListener('click', () => {
  visit(book.at);
  el.name.focus();
  scrollTo(0, 0);
});
el.before.addEventListener('click', () => visit(book.at - 1));
el.after.addEventListener('click', () => visit(book.at + 1));
el.on.addEventListener('click', () => {
  if (book.at === PLACES.length - 1) {
    openDinner();
    return;
  }
  visit(book.at + 1);
  el.name.focus();
  scrollTo(0, 0);
});

// ——— Dialogs ———

let opened = 0;
function open(dialog: HTMLDialogElement): void {
  if (dialog.open) return;
  hushed();
  dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  opened = performance.now();
}
for (const dialog of [el.notebook, el.dinner]) {
  dialog.querySelector('.shut')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog || performance.now() - opened < 350) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    choir.hush();
    if (document.body.dataset.stage !== 'village') return;
    showWords();
    showWays();
    settle();
  });
}

const ask = (): void => void (el.verdict.textContent = chosen ? `Which word goes with “${MEANS[chosen]}”?` : '');
const picture = (word: Word): string => `<svg viewBox="-60 -60 120 120" aria-hidden="true">${svg(drawing(word))}</svg>`;
function showNotebook(): void {
  const focused = (document.activeElement as HTMLElement | null)?.dataset;
  const [wasDrawing, wasWord] = [focused?.drawing, focused?.put];
  find('#pages').replaceChildren(
    ...PAGES.map((page, i) => {
      const inked = isInked(book, i);
      const section = make('section', inked ? 'page inked' : 'page');
      const missing = page.filter(({ word }) => !book.heard.includes(word)).length;
      section.append(make('p', '', inked ? `Page ${i + 1}. All correct, and in ink.` : missing === page.length ? `Page ${i + 1}. You haven’t heard any of these yet.` : missing ? `Page ${i + 1}. There ${missing === 1 ? 'is one word' : `are ${missing} words`} here you haven’t heard yet.` : `Page ${i + 1}. You’ve heard all of these.`));
      const list = make('ul');
      list.append(
        ...page.map(({ word, of }) => {
          const item = make('li');
          const button = make('button', 'drawing');
          const written = book.under[word];
          button.type = 'button';
          button.dataset.drawing = word;
          button.innerHTML = picture(word);
          button.append(make('b', '', written ?? ''), ...(inked ? [make('span', '', of)] : []));
          button.setAttribute('aria-label', `A drawing: ${of}. ${written ? `You’ve written “${written}”` : 'Nothing written yet'}`);
          if (inked) button.setAttribute('aria-disabled', 'true');
          else button.setAttribute('aria-pressed', String(chosen === word));
          button.addEventListener('click', () => {
            if (isInked(book, i)) return;
            chosen = chosen === word ? null : word;
            ask();
            showNotebook();
          });
          item.append(button);
          return item;
        }),
      );
      section.append(list);
      return section;
    }),
  );
  const sure = known(book);
  const left = book.heard.filter((word) => !sure.includes(word));
  find('#tray ul').replaceChildren(
    ...left.map((word) => {
      const item = make('li');
      const chip = make('button', guess(book, word) ? 'chip used' : 'chip', word);
      chip.type = 'button';
      chip.dataset.put = word;
      chip.addEventListener('click', () => write(word));
      item.append(chip);
      return item;
    }),
  );
  find('#tray').hidden = left.length === 0;
  find('#pettigrew').replaceChildren(
    ...book.heard.flatMap((word) => {
      const means = make('dd');
      if (sure.includes(word) && word !== 'in') means.append(make('s', '', PETTIGREW[word]), ' ', make('b', '', `${MEANS[word].charAt(0).toUpperCase()}${MEANS[word].slice(1)}.`));
      else means.textContent = PETTIGREW[word];
      return [make('dt', '', word), means];
    }),
  );
  if (!book.heard.length) find('#pettigrew').replaceChildren(make('dd', '', 'It starts with “hey”. You haven’t heard any of it yet.'));
  find('#daft-count').textContent = `${book.daft.length} of ${DAFTS.length}`;
  find('#daft').replaceChildren(...book.daft.map((id) => make('li', '', `${DAFT[id]}.`)), ...(book.daft.length < DAFTS.length ? [make('li', 'not', book.daft.length ? 'There are more. Say something you shouldn’t.' : 'Nothing yet. Say something you shouldn’t.')] : []));
  find('#keepsakes').hidden = !book.dined;
  if (wasDrawing) find('#pages').querySelector<HTMLElement>(`[data-drawing="${wasDrawing}"]`)?.focus({ preventScroll: true });
  if (wasWord && !el.notebook.contains(document.activeElement)) (find('#tray').querySelector<HTMLElement>(`[data-put="${wasWord}"]`) ?? find('#notebook-name')).focus({ preventScroll: true });
}
function write(word: Word): void {
  if (!chosen) {
    // Tapping a word that’s been used shows you where. Otherwise there’s nowhere to put it.
    const at = guess(book, word);
    el.verdict.textContent = at ? `You’ve put “${word}” with “${MEANS[at]}”.` : 'Choose a drawing first.';
    if (at) {
      chosen = at;
      showNotebook();
    }
    return;
  }
  const at = chosen;
  const page = PAGES.findIndex((drawings) => drawings.some((one) => one.word === at));
  keep(pencil(book, at, book.under[at] === word ? null : word));
  if (isInked(book, page)) {
    chosen = null;
    el.verdict.textContent = 'That’s the whole page right. It’s in ink now.';
    choir.right();
  } else if (isFull(book, page)) {
    const right = rightOn(book, page);
    el.verdict.textContent = `Something’s not right. ${right === 0 ? 'None of these are' : right === 1 ? 'Only one of these is' : `${right} of these are`} where ${right === 1 ? 'it' : 'they'} should be.`;
    choir.wrong();
  } else {
    // On to the next empty one, if there is one after it.
    const drawings = PAGES[page]!;
    const from = drawings.findIndex((one) => one.word === at);
    chosen = book.under[at] ? ([...drawings.slice(from + 1), ...drawings.slice(0, from)].find((one) => !book.under[one.word])?.word ?? null) : at;
    ask();
  }
  showNotebook();
}
find('#open-notebook').addEventListener('click', () => {
  // Start at the first page there’s something to do on.
  const page = PAGES.findIndex((drawings, i) => !isInked(book, i) && drawings.some(({ word }) => book.heard.includes(word)));
  chosen = page < 0 ? null : (PAGES[page]!.find(({ word }) => !book.under[word])?.word ?? null);
  ask();
  showNotebook();
  open(el.notebook);
  if (page > 0) find('#pages').children[page]?.scrollIntoView({ block: 'start' });
});

// ——— Dinner ———

let verse = -1;
let told = false;
function openDinner(): void {
  verse = -1;
  told = false;
  find('#party').innerHTML = svg(crowd());
  showCard();
  open(el.dinner);
}
let turned = 0;
function showCard(): void {
  turned = performance.now();
  const card = find('#card');
  const next = find('#next');
  const name = find('#dinner-name');
  const one = VERSES[verse];
  if (!one) {
    name.textContent = verse < 0 ? 'Dinner' : 'The end of the snow';
    if (verse < 0) {
      card.replaceChildren(make('p', '', 'Everybody’s here. There are potatoes. The goose has a chair.'), make('p', '', 'After the pudding they ask you for some English songs. You sing them, and the whole village goes very quiet, because they know all the choruses. They’re only wondering why you’d sing them.'));
      next.textContent = 'Sing the first one';
      return;
    }
    const sure = known(book).length;
    card.replaceChildren(
      make('p', '', 'It turns out somebody English got lost here in about 1550, went home humming, and told everyone it was a chorus.'),
make('p', '', `The Society has asked for your report. You’ve worked out ${sure} of the ${WORDS.length} words, and said ${book.daft.length} ${book.daft.length === 1 ? 'thing' : 'things'} that nobody needed to say. ${sure === WORDS.length ? 'Dr Pettigrew asks if he can copy yours.' : sure > 1 ? 'Dr Pettigrew worked out one.' : 'Dr Pettigrew says it’s harder than it looks.'}`),
      make('p', '', 'The train’s running again. You think you might get the next one.'),
    );
    next.textContent = 'Stay a bit longer';
    return;
  }
  name.textContent = `${verse + 1} of ${VERSES.length}`;
  const tokens = read(one.refrain);
  const refrain = make('p', 'refrain');
  refrain.append(...tokens.map((token) => make('span', 'word', spell(token) + token.after)));
  card.replaceChildren(make('p', 'from', one.from), make('p', 'line', one.line), refrain);
  if (told) card.append(make('p', 'means', `“${one.means}”`), make('p', 'aside', one.aside));
  else choir.refrain(tokens, one.tune);
  next.textContent = told ? (verse === VERSES.length - 1 ? 'Sit back down' : 'Sing another') : 'And in English?';
}
find('#next').addEventListener('click', () => {
  // A second tap was meant for the last card.
  if (performance.now() - turned < 350) return;
  if (verse >= VERSES.length) {
    el.dinner.close();
    return;
  }
  if (verse >= 0 && !told) told = true;
  else {
    verse++;
    told = false;
    if (verse >= VERSES.length) keep({ ...book, dined: true });
  }
  choir.hush();
  showCard();
});
find('#encore').addEventListener('click', () => {
  el.notebook.close();
  openDinner();
});
let sure = 0;
let warned = 0;
find('#afresh').addEventListener('click', (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  if (!sure) {
    button.textContent = 'Press again to forget everything';
    warned = performance.now();
    sure = window.setTimeout(() => {
      sure = 0;
      button.textContent = 'Arrive all over again';
    }, 4000);
    return;
  }
  if (performance.now() - warned < 600) return;
  clearTimeout(sure);
  sure = 0;
  button.textContent = 'Arrive all over again';
  // What you’ve said can’t be unsaid.
  keep({ ...BLANK, daft: book.daft });
  el.notebook.close();
  visit(0);
  el.name.focus();
});

// ——— The rest ———

// Holding Enter down would press things again and again.
addEventListener('keydown', (event) => {
  if (event.repeat && event.key === 'Enter' && event.target instanceof HTMLButtonElement) event.preventDefault();
}, true);
// The same notebook, open in another window.
addEventListener('storage', (event) => {
  if (event.key !== SAVED_AS && event.key !== null) return;
  const at = book.at;
  const theirs = readNotebook(load(SAVED_AS));
  book = { ...theirs, at: isOpen(theirs, at) ? at : 0 };
  if (el.notebook.open) showNotebook();
  if (document.body.dataset.stage !== 'village' || el.dinner.open) return;
  hushed();
  phrase = phrase.filter(({ word }) => book.heard.includes(word));
  showPhrase();
  showWords();
  showWays();
  settle();
});

const soundButton = find<HTMLButtonElement>('#sound');
const showSound = (): void => soundButton.setAttribute('aria-pressed', String(choir.playing));
soundButton.addEventListener('click', () => {
  choir.playing = !choir.playing;
  save(SOUND_AS, choir.playing ? 'on' : 'off');
  showSound();
});
showSound();
if (book.heard.length) find('#begin').textContent = finished(book) ? 'Go back to the village' : 'Carry on';
draw(stateOf(book, book.at));
