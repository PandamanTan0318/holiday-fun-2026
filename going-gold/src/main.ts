import { ANOTHER, ENDING, LAST, PEOPLE, SALES, type Kind, type RivalId, type Sale } from './lots';
import { COLS, Mosaic, ROWS } from './mosaic';
import { Room, type News } from './room';
import { drawKing, drawRoom, drawStable } from './scene';
import { Sounds } from './sound';
import { doneSoFar, merge, readBook, SAVED_AS, type Book } from './store';
import { gone, nameOf, reckoned, shekels, shortOf, told } from './words';

const MUTED_AS = 'going-gold:muted';
const SLOW_AS = 'going-gold:slow';
/** Seconds to look at a lot before anybody bids on it. */
const LOOK = 1.8;
/** Seconds a giveaway stays up, whatever else gets said. */
const LINGER = 1.4;
const ROOM = 'The auction room, all in little gold tiles';
/** The tiles are put in this many times a second. Any more and it stops looking like tiles. */
const FRAMES = 14;
const KNOWS: Readonly<Record<Kind, string>> = { china: 'china', art: 'art and music', tools: 'tools and useful things', animals: 'animals', clothes: 'clothes', odd: 'odd things' };

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage can be blocked.
  }
}
function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // It lasts as long as the page is open.
  }
}

const [salesList, letter, said, go, again, kingsBox, purse, roomList] = [find<HTMLElement>('#sales'), find<HTMLElement>('#letter'), find<HTMLElement>('#said'), find<HTMLButtonElement>('#go'), find<HTMLButtonElement>('#again'), find<HTMLElement>('#kings'), find<HTMLElement>('#purse'), find<HTMLElement>('#room')];
const [which, lotName, about, guess, price, holder] = [find<HTMLElement>('#which'), find<HTMLElement>('#name'), find<HTMLElement>('#about'), find<HTMLElement>('#guess'), find<HTMLElement>('#price'), find<HTMLElement>('#holder')];
const [book, aloud] = [find<HTMLDialogElement>('#book'), find<HTMLElement>('#aloud')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wall = new Mosaic(find<HTMLCanvasElement>('#wall'), COLS, ROWS);
const sounds = new Sounds(read(MUTED_AS) !== 'yes');

type Stage = 'title' | 'lot' | 'sold' | 'end' | 'stable';
let stage: Stage = 'title';
let kept: Book = readBook(read(SAVED_AS));
let sale: Sale = SALES[Math.min(doneSoFar(kept), LAST)]!;
let room = new Room(sale, Math.random);
let slow = read(SLOW_AS) === 'yes';
let time = 0;
/** The same, but it goes on when nothing’s to move. */
let clock = 0;
let shown = 0;
let looking = 0;
let knocked = 0;
let chat = 0;
/** When the last lot came up, so a double press isn’t a bid. */
let openedAt = -1000;
/** The giveaways that are being said, and until when, and the last bid or call. */
let slips: { text: string; until: number }[] = [];
let line = { text: '', extra: '', until: 0 };
/** Which of the three have had their go. */
let used = [false, false, false];
/** Whether Melchior’s told you when they’ll all stop. */
let told3 = false;
let caspar = '';

/* The panel. */

function to(next: Stage): void {
  stage = next;
  document.body.dataset.stage = next;
}
/** Fade out the bottom while there’s more to read. */
function fade(): void {
  letter.classList.toggle('more', letter.scrollTop + letter.clientHeight < letter.scrollHeight - 3);
}
letter.addEventListener('scroll', fade, { passive: true });
new ResizeObserver(fade).observe(letter);
function letterOf(title: string, lines: readonly string[]): void {
  const h2 = document.createElement('h2');
  h2.textContent = title;
  letter.replaceChildren(h2, ...lines.map((line) => {
    const p = document.createElement('p');
    p.textContent = line;
    return p;
  }));
  letter.scrollTop = 0;
  fade();
}
let act: () => void = () => undefined;
let changedAt = -1000;
/** The big button. It’s the same one all the way through, so nobody loses their place. */
function button(label: string, does: () => void, on = true): void {
  if (go.textContent !== label && act !== does) changedAt = performance.now();
  act = does;
  go.textContent = label;
  go.setAttribute('aria-disabled', String(!on));
}
go.addEventListener('click', () => {
  // A bid that lands just after the hammer isn’t a press for the next lot.
  if (go.getAttribute('aria-disabled') === 'true' || performance.now() - (stage === 'lot' ? openedAt : changedAt) < 450) return;
  sounds.wake();
  act();
});
let other: () => void = () => undefined;
again.addEventListener('click', () => {
  if (performance.now() - changedAt < 450) return;
  sounds.wake();
  other();
});
function second(label: string, does: () => void): void {
  if (!label && document.activeElement === again) go.focus({ preventScroll: true });
  again.hidden = !label;
  again.textContent = label;
  other = does;
}

const allSales = (): readonly Sale[] => [...SALES, ANOTHER];
const isOpen = (one: Sale): boolean => (one === ANOTHER ? doneSoFar(kept) > LAST : SALES.indexOf(one) <= doneSoFar(kept));
function showSales(): void {
  salesList.replaceChildren(...allSales().map((one, i) => {
    const [li, open] = [document.createElement('li'), document.createElement('button')];
    open.type = 'button';
    open.disabled = !isOpen(one);
    open.setAttribute('aria-pressed', String(one === sale));
    const done = one !== ANOTHER && kept.sales[one.id] !== undefined;
    open.setAttribute('aria-label', `${one.title}${done ? ', done' : ''}`);
    open.innerHTML = `${one === ANOTHER ? '∞' : i + 1}<span>${done ? '★' : ''}</span>`;
    open.addEventListener('click', () => {
      choose(one);
      salesList.querySelectorAll('button')[i]!.focus({ preventScroll: true });
    });
    li.append(open);
    return li;
  }));
}
function choose(one: Sale): void {
  sale = one;
  room = new Room(sale, Math.random);
  [shown, used, told3, caspar] = [0, [false, false, false], false, ''];
  to('title');
  const best = one === ANOTHER ? kept.best : kept.sales[one.id];
  letterOf(one.title, [...one.letter, ...(best ? [`The most you’ve gone home with is ${shekels(best)}.`] : [])]);
  find('#wall').setAttribute('aria-label', ROOM);
  sounds.hush();
  say('');
  showSales();
  showPurse();
  showRoom();
  showKings();
  button('Go in', next);
  second('', () => undefined);
}

function showPurse(): void {
  purse.innerHTML = `<b>${room.purse}</b> <span>in the purse</span>`;
}
function showRoom(): void {
  if (stage === 'stable') {
    // Everybody else has gone home.
    roomList.style.setProperty('--many', '3');
    roomList.setAttribute('aria-label', 'Who’s brought what');
    roomList.innerHTML = [['Caspar', 'gold'], ['Melchior', 'frankincense'], ['Balthazar', 'myrrh']].map(([who, what]) => `<li><span>${who}</span> <b>${what}</b></li>`).join('');
    return;
  }
  roomList.setAttribute('aria-label', 'Who’s in, and what’s on their knees');
  roomList.style.setProperty('--many', String(room.rivals.length));
  roomList.replaceChildren(...room.rivals.map((rival) => {
    const li = document.createElement('li');
    li.classList.toggle('has', room.holder === rival.id && stage === 'lot');
    li.classList.toggle('out', (rival.out || rival.away) && stage === 'lot');
    const doing = stage !== 'lot' ? '' : room.holder === rival.id ? ', winning' : rival.away ? ', gone out' : rival.out ? ', stopped' : '';
    li.innerHTML = `<span>${shortOf(rival.id)}</span> <b>${told3 && stage === 'lot' && !rival.away ? `up to ${rival.limit}` : rival.purse}</b><span class="unseen">${doing}</span>`;
    return li;
  }));
}
const KINGS = [
  { name: 'Caspar', does: 'says what it’s really worth' },
  { name: 'Melchior', does: 'says when they’ll all stop' },
  { name: 'Balthazar', does: 'gets somebody called away' },
] as const;
function showKings(): void {
  if (stage !== 'lot' && kingsBox.contains(document.activeElement)) go.focus({ preventScroll: true });
  kingsBox.hidden = stage === 'end' || stage === 'stable';
  [...kingsBox.children].forEach((element, i) => {
    const king = element as HTMLButtonElement;
    king.hidden = i >= sale.kings;
    const spent = used[i]! || (i !== 1 && room.isLast);
    const off = stage !== 'lot' || spent;
    king.setAttribute('aria-disabled', String(off));
    king.classList.toggle('spent', spent && stage !== 'title');
    if (king.dataset.spent !== String(used[i])) {
      king.dataset.spent = String(used[i]);
      const small = new Mosaic(king.querySelector('canvas')!, 26, 26);
      drawKing(small.pen, i, used[i]!);
      small.fit();
      small.lay();
    }
  });
}
kingsBox.replaceChildren(...KINGS.map(({ name, does }, i) => {
  const king = document.createElement('button');
  king.type = 'button';
  king.innerHTML = `<canvas aria-hidden="true"></canvas><span><b>${name}</b> ${does}</span>`;
  king.addEventListener('click', () => summon(i));
  return king;
}));

function showLot(): void {
  const { lot } = room;
  which.textContent = lot ? `Lot ${room.at + 1} of ${room.lots.length + 1}` : 'The last lot, and what you came for';
  lotName.textContent = lot?.name ?? sale.goal.name;
  about.textContent = lot?.about ?? sale.goal.about;
  guess.textContent = lot ? caspar || `Should be worth ${lot.low} to ${lot.high}` : 'Whatever it costs';
  find('#guess').classList.toggle('sure', Boolean(caspar));
}
function showBid(): void {
  const { holder: has } = room;
  price.textContent = has ? String(room.price) : '';
  holder.textContent = has ? (has === 'you' ? 'and it’s yours, so far' : shortOf(has)) : 'Nobody yet';
  price.parentElement!.dataset.called = String(room.called);
  price.parentElement!.classList.toggle('yours', has === 'you');
  if (stage !== 'lot') return;
  if (has === 'you') button('That’s you', bid, false);
  else if (room.purse < room.asking) button(`${room.asking}? You’ve only got ${room.purse}`, bid, false);
  else button(`Bid ${room.asking}`, bid);
}
/** Say it, and say it out loud with whatever else you’d have to look for. */
function say(text: string, extra = ''): void {
  slips = [];
  line.until = 0;
  said.textContent = text;
  aloud.textContent = `${text} ${extra}`.trim();
}
function sayNews(news: News): void {
  const text = told(news, chat, sale.goal);
  if (news.kind === 'lot') return say(text, `${news.lot ? `Should be worth ${news.lot.low} to ${news.lot.high}. ` : ''}Starts at ${room.asking}.`);
  if (news.kind === 'sold') return say(text);
  const until = clock + LINGER;
  slips = slips.filter((slip) => slip.until > clock);
  const fresh = line.until > clock;
  if (news.kind === 'fidget' || news.kind === 'out') {
    // A giveaway, or a price, is worth more than somebody looking at your shoes.
    if (slips.length || fresh) return;
    said.textContent = text;
    if (news.kind === 'out') aloud.textContent = text;
    return;
  }
  if (news.kind === 'tell') slips.push({ text, until });
  else line = { text, extra: news.kind === 'bid' && news.who !== 'you' ? `${room.asking} to beat it.` : '', until };
  const both = line.until > clock;
  // There’s room for two things at once.
  said.textContent = [...slips.slice(both ? -1 : -2).map((slip) => slip.text), ...(both ? [line.text] : [])].join(' ');
  aloud.textContent = `${said.textContent} ${both ? line.extra : ''}`.trim();
}

/* A sale. */

function next(): void {
  caspar = '';
  told3 = false;
  shown = 0;
  openedAt = performance.now();
  looking = slow ? LOOK * 1.5 : LOOK;
  const news = room.open();
  to('lot');
  second('', () => undefined);
  sounds.open();
  showLot();
  hear([news]);
  showKings();
  showRoom();
  showPurse();
  showBid();
}
function bid(): void {
  const news = room.bid();
  if (!news) return;
  // You can get in while they’re still looking at it.
  looking = 0;
  hear([news]);
  showBid();
  showRoom();
}
function hear(all: readonly News[]): void {
  for (const news of all) {
    chat++;
    sayNews(news);
    if (news.kind === 'bid') sounds.bid(news.who === 'you');
    else if (news.kind === 'call') sounds.call(news.times);
    else if (news.kind === 'tell') {
      sounds.tell();
      if (!kept.notes.includes(news.who)) keep({ sales: {}, notes: [news.who], best: 0 });
    } else if (news.kind === 'sold') sold(news);
  }
}
function sold({ who, price: paid, lot }: Extract<News, { kind: 'sold' }>): void {
  knocked = 0.6;
  sounds.hammer(who === 'you');
  if (!lot) return finish(who === 'you');
  to('sold');
  if (who === 'you') sounds.coins(lot.worth >= paid);
  const outcome = reckoned(who, paid, lot);
  aloud.textContent = `${said.textContent} ${outcome}`;
  letterOf(who ? `Sold to ${who === 'you' ? 'you' : nameOf(who)}, for ${paid}` : 'Not sold', [outcome, ...(room.at === room.lots.length - 1 ? [`That’s everything but the last lot, and you’ve got ${shekels(room.purse)}.`] : [])]);
  button(room.at === room.lots.length - 1 ? 'The last lot' : 'Next lot', next);
  showPurse();
  showRoom();
  showKings();
}
function keep(found: Book): void {
  kept = merge(merge(kept, readBook(read(SAVED_AS))), found);
  save(SAVED_AS, JSON.stringify(kept));
}
function finish(won: boolean): void {
  ended(won);
  aloud.textContent = [...letter.children].map((line) => line.textContent).join('. ');
}
function ended(won: boolean): void {
  const had = kept.sales[sale.id] !== undefined;
  if (won) keep(sale === ANOTHER ? { sales: {}, notes: [], best: room.purse } : { sales: { [sale.id]: room.purse }, notes: [], best: 0 });
  to('end');
  showPurse();
  showRoom();
  showKings();
  if (!won) {
    sounds.lost();
    letterOf(`${shortOf(room.holder ?? 'grype')} got it`, gone(room.rivals.some(({ id }) => id === 'grype'), chat));
    button('Have another go', () => choose(sale));
    return;
  }
  if (sale.id === 'stable') {
    letterOf(`Sold, to you, for ${room.price}`, ENDING.won);
    button('Give them the key', stable);
    return;
  }
  letterOf(`Sold, to you, for ${room.price}`, [sale.won, `You’re going home with ${shekels(room.purse)}${had ? '' : ' left over'}.`]);
  const after = SALES[SALES.indexOf(sale) + 1];
  if (sale === ANOTHER) button('Another one', () => choose(ANOTHER));
  else button(after!.title, () => choose(after!));
  second('Same sale again', () => choose(sale));
}
function stable(): void {
  to('stable');
  showRoom();
  wall.fit();
  sounds.song();
  letterOf('You’d better knock', ENDING.given);
  aloud.textContent = [...letter.children].map((line) => line.textContent).join('. ');
  button('Another sale', () => choose(ANOTHER));
  second('From the start', () => choose(SALES[0]!));
  find('#wall').setAttribute('aria-label', 'A stable at night with a star over it, a baby, two people who’ve finally sat down, and three wise men, all in little gold tiles');
}

/** One of the three, once a sale. */
function summon(i: number): void {
  if (stage !== 'lot' || used[i] || i >= sale.kings) return;
  if (i !== 1 && room.isLast) return say(i ? 'Balthazar’s not moving the camel now. You’d never get parked again.' : 'Caspar says there’s no price on it. He says it like that, too.');
  if (i === 2) {
    const news = room.callAway();
    if (!news) return say('Balthazar can’t see anybody worth calling away.');
    hear([news]);
  } else if (i === 1) {
    told3 = true;
    say('Melchior’s been round behind everybody and had a look.', `${room.rivals.filter((rival) => !rival.away).map((rival) => `${shortOf(rival.id)} stops at ${rival.limit}`).join(', ')}.`);
  } else {
    caspar = `Caspar says ${room.lot!.worth}`;
    say(`Caspar turns it over, breathes on it and says ${room.lot!.worth}.`);
    showLot();
  }
  used = used.map((one, n) => one || n === i);
  showKings();
  showRoom();
}

/* Everything else. */

function openBook(): void {
  if (book.open) return;
  const ids = Object.keys(PEOPLE) as RivalId[];
  const met = ids.filter((id) => SALES.some((one) => isOpen(one) && one.room.some(([who]) => who === id)));
  find('#list').innerHTML = met.map((id) => {
    const { name, knows, note, nerve } = PEOPLE[id];
    const seen = kept.notes.includes(id);
    return `<li><b>${name}</b> Knows about ${knows.map((kind) => KNOWS[kind]).join(', and ')}. ${seen ? `${note} ${nerve > 1.1 ? 'Pays too much, if you let it happen.' : nerve > 1 ? 'Goes right up to what it’s worth, and hardly ever past it.' : 'Stops well short of what it’s worth.'}` : 'Must do something when it gets too much. Haven’t caught it yet.'}</li>`;
  }).join('');
  book.showModal();
  book.scrollTop = 0;
}
find('#notes').addEventListener('click', openBook);
find('#shut').addEventListener('click', () => book.close());
book.addEventListener('click', (event) => {
  const { left, right, top, bottom } = book.getBoundingClientRect();
  if (event.target === book && event.detail && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)) book.close();
});
find('#leave').addEventListener('click', () => {
  choose(sale);
  go.focus({ preventScroll: true });
});
const [soundButton, slowButton] = [find<HTMLButtonElement>('#sound'), find<HTMLButtonElement>('#slow')];
soundButton.setAttribute('aria-pressed', String(sounds.playing));
soundButton.addEventListener('click', () => {
  sounds.playing = !sounds.playing;
  soundButton.setAttribute('aria-pressed', String(sounds.playing));
  save(MUTED_AS, sounds.playing ? 'no' : 'yes');
  sounds.wake();
});
function slower(): void {
  slow = !slow;
  slowButton.setAttribute('aria-pressed', String(slow));
  save(SLOW_AS, slow ? 'yes' : 'no');
}
slowButton.setAttribute('aria-pressed', String(slow));
slowButton.addEventListener('click', slower);
addEventListener('keydown', (event) => {
  // Leaning on a key isn’t bidding over and over.
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && document.activeElement instanceof HTMLButtonElement) event.preventDefault();
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || book.open) return;
  const key = event.key.toLowerCase();
  if (key === 'n') openBook();
  else if (key === 's') slower();
  else if (key === 'b' && stage === 'lot') go.click();
  else if ('123'.includes(key)) summon(Number(key) - 1);
  else if ((event.key === ' ' || event.key === 'Enter') && document.activeElement === document.body) {
    event.preventDefault();
    go.click();
  }
});

let last = performance.now();
let owed = 0;
function frame(at: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.1, (at - last) / 1000);
  last = at;
  clock += book.open ? 0 : seconds;
  time += calm.matches ? 0 : seconds;
  knocked = Math.max(0, knocked - seconds);
  if (stage === 'lot' && !book.open) {
    shown = calm.matches ? 1 : Math.min(1, shown + seconds * 1.6);
    if (looking > 0) looking -= seconds;
    else {
      const news = room.advance(seconds * (slow ? 0.55 : 1));
      if (news.length) {
        hear(news);
        showBid();
        showRoom();
      }
    }
  }
  owed += seconds;
  if (owed < 1 / FRAMES) return;
  owed = 0;
  draw();
}
function draw(): void {
  if (stage === 'stable') drawStable(wall.pen, time);
  else {
    const live = stage === 'lot';
    drawRoom(wall.pen, {
      thing: stage === 'title' ? sale.goal.id : room.at < 0 ? null : (room.lot?.id ?? sale.goal.id),
      shown: stage === 'title' ? 1 : shown,
      people: room.rivals.map((rival) => ({ id: rival.id, tell: PEOPLE[rival.id].tell, telling: rival.telling && live, out: rival.out && live, away: rival.away && live, bidding: room.holder === rival.id && stage !== 'title' })),
      yours: room.holder === 'you' && stage !== 'title',
      called: live ? room.called : 0,
      knock: knocked,
      couple: sale.id === 'stable',
    }, time);
  }
  wall.lay(calm.matches ? 0 : 60);
}
new ResizeObserver(() => {
  wall.fit();
  draw();
}).observe(find('#wall'));
document.addEventListener('visibilitychange', () => sounds.rest(document.hidden));
addEventListener('pageshow', () => sounds.rest(false));

choose(sale);
changedAt = -1000;
wall.fit();
draw();
requestAnimationFrame(frame);
document.body.dataset.ready = '';
