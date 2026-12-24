import { face, type Haunting, type Held, type Spirit } from './cards';
import { emblem, trinket } from './emblems';
import type { Haunt } from './haunt';
import { KEEPSAKES, type KeepsakeId } from './keepsakes';
import { MISER_IDS, MISERS, QUIRKS } from './misers';
import { CALLS, canBuy, canChoose, canPractise, COLDEST, COLDS, DECLINE, lampLight, type Night, type Offer, type Stage } from './night';
import { mornings, SPIRITS, type Book } from './store';
import { STRANGERS } from './strangers';
import { crowd, door, knocker, portrait, roofs, snuffed, spirit } from './street';
import { describe, HAUNTINGS, STOPS, SUITS, TERMS } from './words';

export const NAME = 'More of Gravy Than of Grave';

/** A card, as a button that does `act`. In a visit it says what it would do now. */
export function cardButton(card: Pick<Held, 'id' | 'better'>, act: string, value: string | number, haunt?: Haunt): string {
  const { name, suit, cost, line } = face(card);
  const price = haunt ? haunt.cost(card as Held) : cost;
  const text = describe(card, haunt);
  const can = !haunt || haunt.canPlay(card as Held);
  const faint = haunt?.wouldFaint(card as Held) ?? false;
  const hot = haunt && haunt.visit.fright > 0 && /Warm \d/.test(text);
  return `<button type="button" class="card ${suit}${card.better ? ' better' : ''}${hot ? ' hot' : ''}" data-act="${act}" data-value="${value}"${can ? '' : ' aria-disabled="true"'} title="${line}"
    aria-label="${name}${card.better ? ', practised' : ''}. Costs ${price}. ${text}${faint ? ' Would make them faint.' : ''}">
    <span class="cost">${price}</span><span class="name">${name}</span>${emblem(card.id)}<span class="text">${text}</span>${faint ? '<span class="warn">They’d faint</span>' : ''}</button>`;
}

const heading = (text: string): string => `<h2 tabindex="-1">${text}</h2>`;
const keepsake = (id: KeepsakeId): string => `<span class="keepsake">${trinket(id)}<span><b>${KEEPSAKES[id].name}</b> ${KEEPSAKES[id].about}</span></span>`;

/** The seven calls of the night, as the chain you wear. A link goes with everybody who thaws. */
export function chain(night: Night): string {
  const done = night.thawed.length;
  const links = Array.from({ length: CALLS }, (_, i) => `<path class="${i < done ? 'gone' : i === done ? 'now' : ''}" d="M${8 + i * 34} 20a16 9 0 1 0 32 0a16 9 0 1 0 -32 0"${i < done ? ` transform="rotate(${i % 2 ? 24 : -20} ${24 + i * 34} 20) translate(0 5)"` : ''}/>`);
  return `<p class="chain"><svg viewBox="0 0 252 42" role="img" aria-label="${done} of ${CALLS} links gone">${links.join('')}</svg><span>${CLOCK[done]}</span><span class="wick">Candle <b>${night.candle}</b> of ${night.candleMax}</span></p>`;
}
const CLOCK = ['Midnight', 'One o’clock', 'Two o’clock', 'Three o’clock', 'Four o’clock', 'Five o’clock', 'Nearly dawn'];

const page = (name: string, inside: string): string => `<section class="page ${name}">${roofs}<div class="snow" aria-hidden="true"></div><div class="inside">${inside}</div></section>`;

export function title(book: Book, saved: Night | null): string {
  const met = book.thawed.length;
  return `<section class="title"><div class="words"><h1 tabindex="-1">${NAME}</h1>
    <p>You’re Jacob Marley. You’ve been dead for years, and business is good. You have one night, one candle, and a street full of misers to haunt until they thaw.</p>
    <p class="keys">${saved ? `<button type="button" class="main" data-act="resume">Carry on, ${CLOCK[saved.thawed.length]!.replace(/^[MON]/, (c) => c.toLowerCase())}</button><button type="button" data-act="company">New night</button>` : '<button type="button" class="main" data-act="company">Go haunting</button>'}${met ? `<button type="button" data-act="book">Who’s thawed: ${met} of ${MISER_IDS.length}</button>` : ''}</p>
    </div><div class="door">${knocker}</div><div class="snow" aria-hidden="true"></div></section>`;
}

const COMPANY_LINES: Readonly<Record<Spirit, readonly [string, KeepsakeId]>> = {
  past: ['Small and bright, with a cap to put it out. Leaves people homesick, and warms them through a bit at a time.', 'sprig'],
  present: ['Enormous, and has brought dinner. Keeps your candle burning, and there’s always one more card.', 'horn'],
  yet: ['Doesn’t speak. Frightens people right to the edge of fainting, so that one kind word goes through them like a bell.', 'sleeve'],
};

export function company(book: Book, cold: number): string {
  const colds = book.cold
    ? `<fieldset class="colds"><legend>How cold a night?</legend>${Array.from({ length: book.cold + 1 }, (_, i) => `<label><input type="radio" name="cold" value="${i}"${i === cold ? ' checked' : ''}><span>${i}</span></label>`).join('')}<p id="cold-about">${coldAbout(cold)}</p></fieldset>`
    : '';
  return page(
    'company',
    `${heading('Who’s coming with you?')}<p>You’ll find more of their cards tonight, and you start with two of them.</p><ul class="spirits">${SPIRITS.map((id) => {
      const [about, gift] = COMPANY_LINES[id];
      const won = book.mornings[id];
      return `<li><button type="button" class="spirit ${id}" data-act="set-out" data-value="${id}">${spirit(id)}<strong>${SUITS[id]}</strong><span>${about}</span>${keepsake(gift)}${won ? `<em>${won === 1 ? 'One morning' : `${won} mornings`} together</em>` : ''}</button></li>`;
    }).join('')}</ul>${colds}`,
  );
}
export const coldAbout = (cold: number): string => (cold ? `${COLDS.slice(1, cold + 1).join('. ')}.` : `${COLDS[0]}.`) + (cold === COLDEST ? ' It doesn’t get colder than this.' : '');

function doors(night: Night, ids: Extract<Stage, { at: 'doors' }>['doors']): string {
  const last = ids[0] === 'marley';
  const about = last ? 'There’s one more name on the list. You’ve been folding the paper over it all night.' : 'One of them will be asleep, and the other can wait until next year.';
  return page(
    'doors',
    `${chain(night)}${heading(last ? 'The last name' : 'Whose door?')}<p>${about}</p><ul class="choices">${ids
      .map((id) => {
        const { name, trade, address, frost, nerve, quirk, gift } = MISERS[id];
        return `<li><button type="button" class="call" data-act="knock" data-value="${id}">${door(id)}<span class="plate"><small>${address}</small><strong>${name}</strong><i>${trade}</i><span class="facts"><b>${Math.round(frost * (night.cold >= 2 ? 1.08 : 1))}</b> Frost, faints at <b>${nerve + (night.keepsakes.includes('mind') ? 3 : 0) - (night.cold >= 5 ? 1 : 0)}</b></span>${quirk ? `<span><b>${QUIRKS[quirk].name}.</b> ${QUIRKS[quirk].about}</span>` : ''}${gift ? `<span class="gift">Has ${lower(KEEPSAKES[gift].name)} to give: ${lower(KEEPSAKES[gift].about)}</span>` : ''}</span></button></li>`;
      })
      .join('')}</ul>`,
  );
}
const lower = (text: string): string => text[0]!.toLowerCase() + text.slice(1);

const offer = (card: Offer, i: number): string => `<li>${cardButton(card, 'thank', i)}</li>`;

function thanks(night: Night, { who, cards }: Extract<Stage, { at: 'thanks' }>): string {
  const { name, lines, gift } = MISERS[who];
  return page(
    'thanks',
    `${chain(night)}<div class="thawing">${portrait(who)}<div>${heading(`${name} ${MISERS[who].plural ? 'have' : 'has'} thawed`)}<p>By breakfast, ${name} ${lines.after}</p>${gift ? keepsake(gift) : ''}</div></div>
    <h3>Learn a new trick</h3><ul class="offers">${cards.map(offer).join('')}</ul><p class="keys"><button type="button" data-act="decline">None of these. ${DECLINE} back on your candle instead</button></p>`,
  );
}

function road(night: Night, { stops }: Extract<Stage, { at: 'road' }>): string {
  return page('road', `${chain(night)}${heading('On the way')}<p>There’s time for one thing before the next door.</p><ul class="stops">${stops.map((stop) => `<li><button type="button" data-act="stop" data-value="${stop}"><strong>${STOPS[stop].name}</strong><span>${STOPS[stop].about(lampLight(night))}</span></button></li>`).join('')}</ul>`);
}

const walk = '<p class="keys"><button type="button" data-act="walk">Walk on</button></p>';
const byName = (a: Held, b: Held): number => face(a).suit.localeCompare(face(b).suit) || face(a).name.localeCompare(face(b).name);

/** What `card` would be like if it were practised, next to what it is. */
const practised = (card: Held): string => {
  const { cost, once } = face(card);
  const next = face({ ...card, better: true });
  const change = [next.cost !== cost ? `Costs ${next.cost}.` : '', describe({ ...card, better: true }) !== describe(card) || next.once !== once ? describe({ ...card, better: true }) : ''].filter(Boolean).join(' ');
  return `<p class="then"><b>Practised:</b> ${change}</p>`;
};

function bench(night: Night, at: 'tinker' | 'barrow'): string {
  const able = [...night.deck].sort(byName).filter((card) => at === 'barrow' || canPractise(card));
  const words = at === 'tinker' ? ['The tinker', '“Show me what you’ve got, and I’ll show you what you’re doing wrong.” Pick a card to practise.'] : ['The rag-and-bone cart', '“Rags, bones, old habits.” Pick a card to be rid of for good.'];
  return page(at, `${chain(night)}${heading(words[0]!)}<p>${words[1]}</p><ul class="pick">${able.map((card) => `<li>${cardButton(card, at, card.key)}${at === 'tinker' ? practised(card) : ''}</li>`).join('')}</ul>${walk}`);
}

function shop(night: Night, { toys }: Extract<Stage, { at: 'shop' }>): string {
  const can = canBuy(night);
  return page('shop', `${chain(night)}${heading('The toyshop')}<p>Shut, but the door’s only wood. One keepsake costs 6 of your candle.${can ? '' : ' You haven’t enough to spare.'}</p><ul class="stops">${toys.map((id) => `<li><button type="button" data-act="buy" data-value="${id}"${can ? '' : ' disabled'}>${keepsake(id)}</button></li>`).join('')}</ul>${walk}`);
}

function stranger(night: Night, { id }: Extract<Stage, { at: 'stranger' }>): string {
  const { name, about, choices } = STRANGERS[id];
  return page('stranger', `${chain(night)}${heading(name)}<p class="tale">${about}</p><ul class="stops">${choices.map(({ say }, i) => `<li><button type="button" data-act="choose" data-value="${i}"${canChoose(night, i) ? '' : ' disabled'}><strong>${say}</strong>${canChoose(night, i) ? '' : '<span>You haven’t enough candle left</span>'}</button></li>`).join('')}</ul>`);
}

function told(night: Night, { id, choice, got }: Extract<Stage, { at: 'told' }>): string {
  const lines = got.map((line) => `<li>${line.startsWith('keepsake:') ? keepsake(line.slice(9) as KeepsakeId) : line}</li>`);
  return page('stranger', `${chain(night)}${heading(STRANGERS[id].name)}<p class="tale">${STRANGERS[id].choices[choice]!.then}</p><ul class="got">${lines.join('')}</ul><p class="keys"><button type="button" class="main" data-act="walk">Walk on</button></p>`);
}

function morning(night: Night, book: Book): string {
  const colder = night.cold < COLDEST && mornings(book) === 1 ? ' If you’d like, there are colder nights than that one.' : '';
  return `<section class="page morning"><div class="inside">${heading('You put it down')}
    <p>All of it: the keys, the padlocks, the ledgers. It makes a very small noise in the snow. It turns out that you were allowed to do that at any time, and nobody had thought to tell you.</p>
    <div class="crowd">${crowd(night.thawed)}</div>
    <p>“What’s today?” you call down. “Today?” they all shout back. “Why, it’s CHRISTMAS DAY!”${colder}</p>
    <p class="keys"><button type="button" class="main" data-act="company">Another night</button><button type="button" data-act="book">Who’s thawed</button></p>
    <ul class="afters">${night.thawed.filter((id) => id !== 'marley').map((id) => `<li><b>${MISERS[id].name}</b> ${MISERS[id].lines.after}</li>`).join('')}</ul></div></section>`;
}

function dark(night: Night): string {
  const count = night.thawed.length;
  return page('dark', `<div class="snuffed">${snuffed}</div>${heading('Your candle’s out')}<p>${count ? `${count === 1 ? 'One miser' : `${count} misers`} thawed tonight, and they’ll stay thawed.` : 'Nobody thawed tonight.'} You drift about over the chimneys until next Christmas Eve, moaning a bit, and thinking about what you’d do differently.</p><p class="keys"><button type="button" class="main" data-act="company">Try next year</button><button type="button" data-act="home">Back to the door</button></p>`);
}

/** Every step of the night but the visits. */
export function step(night: Night, book: Book): string {
  const { stage } = night;
  switch (stage.at) {
    case 'doors':
      return doors(night, stage.doors);
    case 'thanks':
      return thanks(night, stage);
    case 'road':
      return road(night, stage);
    case 'tinker':
    case 'barrow':
      return bench(night, stage.at);
    case 'shop':
      return shop(night, stage);
    case 'stranger':
      return stranger(night, stage);
    case 'told':
      return told(night, stage);
    case 'morning':
      return morning(night, book);
    case 'dark':
      return dark(night);
    case 'visit':
      return '';
  }
}

const sheet = (name: string, inside: string): string => `<h2 id="paper-name" tabindex="-1">${name}</h2>${inside}<p class="keys"><button type="button" class="main" data-act="close">Close</button></p>`;

export const helpSheet = (): string =>
  sheet(
    'How it works',
    `<p>Play cards to melt a miser’s Frost before your candle goes out. You have 3 wisps to spend each turn, and you always see what they’re about to do.</p>
    <p><b>Frighten them, and then be kind.</b> Every bit of Fright makes every Warm stronger, but if they faint you’ve wasted it.</p>
    <dl>${Object.values(TERMS).map(([name, about]) => `<div><dt>${name}</dt><dd>${about}</dd></div>`).join('')}</dl>
    <p>Keys: <kbd>1</kbd> to <kbd>0</kbd> play a card, <kbd>E</kbd> ends your turn, <kbd>M</kbd> is the sound.</p>`,
  );

export function deckSheet(night: Night): string {
  const cards = [...night.deck].sort(byName);
  const visit = night.stage.at === 'visit' ? night.visit : null;
  return sheet(
    `Your ${cards.length} cards`,
    `${visit ? `<p>${visit.pile.length} still to draw, and ${visit.discard.length} played or put down. When they run out, those get shuffled and come round again.</p>${Object.entries(visit.hauntings).map(([id, n]) => `<p><b>${HAUNTINGS[id as Haunting].name}.</b> ${HAUNTINGS[id as Haunting].about(n)}.</p>`).join('')}` : ''}<ul class="kept">${night.keepsakes.map((id) => `<li>${keepsake(id)}</li>`).join('')}</ul>
    <ul class="list">${cards.map((card) => `<li class="${face(card).suit}"><b>${face(card).name}${card.better ? ' <i>(practised)</i>' : ''}</b> <span>Costs ${face(card).cost}. ${describe(card)}</span></li>`).join('')}</ul>`,
  );
}

export const bookSheet = (book: Book): string =>
  sheet(
    'Who’s thawed',
    `<ul class="book">${MISER_IDS.map((id) => {
      const known = book.thawed.includes(id);
      const { name, lines, address } = MISERS[id];
      return `<li class="${known ? '' : 'unknown'}">${known ? portrait(id) : '<span class="who">?</span>'}<p>${known ? `<b>${name}</b> ${id === 'marley' ? 'has put it down, and isn’t sure what to do with his hands.' : lines.after}` : `<b>${id === 'marley' ? 'Somebody else' : 'Still frozen'}</b> ${address}`}</p></li>`;
    }).join('')}</ul>`,
  );
