import { CARDS, COMPANY, face, findable, STARTERS, type CardId, type Held, type Spirit } from './cards';
import { below, roll, shuffle, some } from './chance';
import { Haunt, type Haunter, type Visit } from './haunt';
import { SHOP, type KeepsakeId } from './keepsakes';
import { MISERS, ofTier, type MiserId } from './misers';
import { STRANGER_IDS, STRANGERS, type StrangerId } from './strangers';

export const CANDLE = 60;
/** Six doors, and then the last name on the list. */
export const CALLS = 7;
export const COLDEST = 5;
export const LAMP = 0.25;
export const REST = 4;
export const TOY_COST = 6;
export const DECLINE = 4;

/** What each colder night adds to the ones before it. */
export const COLDS: readonly string[] = ['An ordinary night', 'Every huff is 1 stronger', 'Everybody has more Frost', 'You start with a Humbug', 'Your candle is 8 shorter', 'Everybody faints 1 Fright sooner'];

export type Stop = 'lamp' | 'tinker' | 'barrow' | 'shop' | 'stranger';

export interface Offer {
  readonly id: CardId;
  readonly better: boolean;
}

export type Stage =
  | { readonly at: 'doors'; readonly doors: readonly MiserId[] }
  | { readonly at: 'visit' }
  | { readonly at: 'thanks'; readonly who: MiserId; readonly cards: readonly Offer[] }
  | { readonly at: 'road'; readonly stops: readonly Stop[] }
  | { readonly at: 'tinker' | 'barrow' }
  | { readonly at: 'shop'; readonly toys: readonly KeepsakeId[] }
  | { readonly at: 'stranger'; readonly id: StrangerId }
  | { readonly at: 'told'; readonly id: StrangerId; readonly choice: number; readonly got: readonly string[] }
  | { readonly at: 'morning' | 'dark' };

export interface Night extends Haunter {
  /** Tells one night from another, for two tabs. */
  readonly id: number;
  readonly spirit: Spirit;
  deck: Held[];
  thawed: MiserId[];
  /** Strangers you have already met. */
  met: StrangerId[];
  stage: Stage;
  visit: Visit | null;
}

const SPIRIT_KEEPSAKE: Readonly<Record<Spirit, KeepsakeId>> = { past: 'sprig', present: 'horn', yet: 'sleeve' };

export function startNight(spirit: Spirit, cold: number, seed: number): Night {
  const ids = [...STARTERS, ...COMPANY[spirit], ...(cold >= 3 ? (['humbug'] as const) : [])];
  const candle = CANDLE - (cold >= 4 ? 8 : 0);
  const night: Night = {
    id: Math.abs(seed | 0),
    dice: seed | 0,
    spirit,
    cold,
    candle,
    candleMax: candle,
    keepsakes: [SPIRIT_KEEPSAKE[spirit]],
    crowned: false,
    deck: ids.map((id, key) => ({ key: key + 1, id, better: false })),
    thawed: [],
    met: [],
    stage: { at: 'morning' },
    visit: null,
  };
  toDoors(night);
  return night;
}

/** The current visit, to play. */
export const haunting = (night: Night): Haunt | null => (night.stage.at === 'visit' && night.visit ? new Haunt(night, night.visit) : null);

function toDoors(night: Night): void {
  const call = night.thawed.length;
  if (call === CALLS - 1) {
    night.stage = { at: 'doors', doors: ['marley'] };
    return;
  }
  const left = ofTier(1 + Math.floor(call / 2)).filter((id) => !night.thawed.includes(id));
  night.stage = { at: 'doors', doors: some(night, left, 2) };
}

export function knock(night: Night, who: MiserId): boolean {
  if (night.stage.at !== 'doors' || !night.stage.doors.includes(who)) return false;
  night.visit = Haunt.start(night, who, night.deck).visit;
  night.stage = { at: 'visit' };
  return true;
}

const relight = (night: Night, n: number): void => {
  night.candle = Math.min(night.candleMax, night.candle + n);
};
export const gain = (night: Night, id: KeepsakeId): void => {
  if (night.keepsakes.includes(id)) return;
  night.keepsakes.push(id);
  if (id === 'pie') {
    night.candleMax += 12;
    night.candle += 12;
  }
};
const addCard = (night: Night, { id, better }: Offer): void => {
  night.deck.push({ key: Math.max(0, ...night.deck.map(({ key }) => key)) + 1, id, better });
};
export const canPractise = (card: Held): boolean => !card.better && CARDS[card.id].suit !== 'nuisance';

/** After somebody has thawed, or your candle has gone out. */
export function leave(night: Night): boolean {
  const { visit } = night;
  if (night.stage.at !== 'visit' || !visit?.over) return false;
  night.visit = null;
  if (visit.over === 'out') {
    night.stage = { at: 'dark' };
    return true;
  }
  const { who } = visit;
  night.thawed.push(who);
  if (who === 'marley') {
    night.stage = { at: 'morning' };
    return true;
  }
  const gift = MISERS[who].gift;
  if (gift) gain(night, gift);
  relight(night, REST + (night.keepsakes.includes('horn') ? 5 : 0) + (night.keepsakes.includes('toffee') ? 4 : 0));
  night.stage = { at: 'thanks', who, cards: offers(night) };
  return true;
}

/** Three cards, more often from whoever came with you, and better ones later on. */
function offers(night: Night): Offer[] {
  const call = night.thawed.length;
  const chosen: Offer[] = [];
  while (chosen.length < 3) {
    const luck = roll(night);
    const rare = luck < 0.02 + call * 0.03 ? 3 : luck < 0.3 + call * 0.06 ? 2 : 1;
    const pool = findable(rare)
      .flatMap((id) => (CARDS[id].suit === night.spirit ? [id, id] : [id]))
      .filter((id) => !chosen.some((offer) => offer.id === id));
    const id = pool[below(night, pool.length)]!;
    chosen.push({ id, better: roll(night) < (call - 2) * 0.12 });
  }
  return chosen;
}

/** Take one of the cards, or none and a little candle-light. */
export function thank(night: Night, choice: number | null): boolean {
  if (night.stage.at !== 'thanks') return false;
  if (choice === null) relight(night, DECLINE);
  else {
    const card = night.stage.cards[choice];
    if (!card) return false;
    addCard(night, card);
  }
  const others: Stop[] = shuffle(night, ['tinker', 'barrow', 'stranger', 'shop'] as const);
  night.stage = { at: 'road', stops: ['lamp', ...others.filter((stop) => stop !== 'shop' || toysLeft(night).length).slice(0, 2)] };
  return true;
}

const toysLeft = (night: Night): KeepsakeId[] => SHOP.filter((id) => !night.keepsakes.includes(id));
export const lampLight = (night: Night): number => Math.min(night.candleMax - night.candle, Math.ceil(night.candleMax * LAMP));

export function stopAt(night: Night, stop: Stop): boolean {
  if (night.stage.at !== 'road' || !night.stage.stops.includes(stop)) return false;
  if (stop === 'lamp') {
    relight(night, lampLight(night));
    toDoors(night);
  } else if (stop === 'shop') night.stage = { at: 'shop', toys: some(night, toysLeft(night), 2) };
  else if (stop === 'stranger') {
    const fresh = STRANGER_IDS.filter((id) => !night.met.includes(id));
    const strangers = fresh.length ? fresh : STRANGER_IDS;
    const id = strangers[below(night, strangers.length)]!;
    night.met.push(id);
    night.stage = { at: 'stranger', id };
  } else night.stage = { at: stop };
  return true;
}

/** Walk on without buying or changing anything. */
export function walkOn(night: Night): boolean {
  if (!['tinker', 'barrow', 'shop', 'told'].includes(night.stage.at)) return false;
  toDoors(night);
  return true;
}

export function practise(night: Night, key: number): boolean {
  const at = night.deck.findIndex((card) => card.key === key);
  if (night.stage.at !== 'tinker' || at < 0 || !canPractise(night.deck[at]!)) return false;
  night.deck[at] = { ...night.deck[at]!, better: true };
  toDoors(night);
  return true;
}

export function throwOut(night: Night, key: number): boolean {
  if (night.stage.at !== 'barrow' || !night.deck.some((card) => card.key === key)) return false;
  night.deck = night.deck.filter((card) => card.key !== key);
  toDoors(night);
  return true;
}

export const canBuy = (night: Night): boolean => night.candle > TOY_COST;
export function buy(night: Night, id: KeepsakeId): boolean {
  if (night.stage.at !== 'shop' || !night.stage.toys.includes(id) || !canBuy(night)) return false;
  night.candle -= TOY_COST;
  gain(night, id);
  toDoors(night);
  return true;
}

/** Nuisances go first, and then the cards everybody starts with. */
function plainest(night: Night): Held | undefined {
  const order = (card: Held): number => (CARDS[card.id].suit === 'nuisance' ? 0 : card.id === 'rattle' || card.id === 'word' || card.id === 'hands' ? 1 : 2) * 2 + (card.better ? 1 : 0);
  return [...night.deck].sort((a, b) => order(a) - order(b))[0];
}

/** What you can afford is never more candle than you have. */
export const canChoose = (night: Night, choice: number): boolean =>
  night.stage.at === 'stranger' && night.candle > (STRANGERS[night.stage.id].choices[choice]?.gives.burn ?? 0);

export function choose(night: Night, choice: number): boolean {
  if (night.stage.at !== 'stranger' || !canChoose(night, choice)) return false;
  const { id } = night.stage;
  const chosen = STRANGERS[id].choices[choice];
  if (!chosen) return false;
  const { gives } = chosen;
  const got: string[] = [];
  if (gives.longer) {
    night.candleMax += gives.longer;
    night.candle += gives.longer;
    got.push(`Your candle is ${gives.longer} longer`);
  }
  if (gives.burn) {
    night.candle -= gives.burn;
    got.push(`${gives.burn} off your candle`);
  }
  if (gives.relight) {
    const back = Math.min(gives.relight, night.candleMax - night.candle);
    night.candle += back;
    got.push(back ? `${back} back on your candle` : 'Your candle was full already');
  }
  if (gives.card) {
    addCard(night, { id: gives.card, better: false });
    got.push(`New card: ${CARDS[gives.card].name}`);
  }
  for (let i = 0; i < (gives.practise ?? 0); i++) {
    const card = some(night, night.deck.filter(canPractise), 1)[0];
    if (!card) break;
    night.deck = night.deck.map((other) => (other.key === card.key ? { ...card, better: true } : other));
    got.push(`Practised: ${face(card).name}`);
  }
  for (let i = 0; i < (gives.lose ?? 0); i++) {
    const card = night.deck.length > 5 ? plainest(night) : undefined;
    if (!card) break;
    night.deck = night.deck.filter((other) => other !== card);
    got.push(`Gone: ${face(card).name}`);
  }
  if (gives.keepsake) {
    const toy = some(night, toysLeft(night), 1)[0];
    if (toy) gain(night, toy);
    got.push(toy ? 'A keepsake' : 'You have it already');
    night.stage = { at: 'told', id, choice, got: toy ? [...got.slice(0, -1), `keepsake:${toy}`] : got };
    return true;
  }
  night.stage = { at: 'told', id, choice, got };
  return true;
}
