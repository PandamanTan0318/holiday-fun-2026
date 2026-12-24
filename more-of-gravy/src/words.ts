import { face, type CardId, type Effect, type Haunting, type Held, type Suit } from './cards';
import type { Haunt } from './haunt';
import type { Move } from './misers';
import type { Stop } from './night';

export const SUITS: Readonly<Record<Suit, string>> = {
  marley: 'Marley',
  past: 'Christmas Past',
  present: 'Christmas Present',
  yet: 'Christmas Yet to Come',
  nuisance: 'Nuisance',
};

/** The words worth explaining. */
export const TERMS = {
  frost: ['Frost', 'What you’re here to melt. At 0 they thaw, and you’ve done it.'],
  warm: ['Warm', 'Melts Frost. Every bit of Fright makes it 1 warmer. Doubt soaks it up first.'],
  melt: ['Melt', 'Takes off Frost directly. Doubt can’t stop it, and Fright doesn’t help it.'],
  fright: ['Fright', 'Makes every Warm stronger. Half of it fades after their go. Too much and they faint.'],
  faint: ['Faint', 'Ends your turn and puts off their next go. They lose all their Fright, wake up with 6 Doubt, and get harder to frighten.'],
  doubt: ['Doubt', 'You’re only a bit of cheese. Soaks up your Warm and the Fright you give, until it’s gone.'],
  shelter: ['Shelter', 'Keeps huffs off your candle until your next turn.'],
  homesick: ['Homesick', 'Melts that much Frost after each of your turns, then drops by 1.'],
  drowsy: ['Drowsy', 'Huffs are a third weaker. Drops by 1 on each of their goes.'],
  cross: ['Cross', 'Adds to every huff.'],
  wisps: ['Wisps', 'What you spend to play cards. You have 3 each turn.'],
  candle: ['Candle', 'If it goes out, so do you.'],
} as const;
export type Term = keyof typeof TERMS;

export const HAUNTINGS: Readonly<Record<Haunting, { readonly name: string; about(n: number): string }>> = {
  links: { name: 'Link by Link', about: (n) => `Every Marley card gives ${n} Shelter` },
  fiddler: { name: 'The Fiddler', about: (n) => `Every Christmas Past card melts ${n}` },
  road: { name: 'The Road Home', about: (n) => `Every turn starts with ${n} Homesick` },
  robe: { name: 'The Green Robe', about: (n) => `Every turn starts with ${n} Shelter` },
  open: { name: 'Open House', about: (n) => `Draw ${n} more every turn` },
  carols: { name: 'Carols', about: (n) => `Every turn melts ${n}` },
  hood: { name: 'The Hood', about: (n) => `Every turn starts with ${n} Fright, stopping short of a faint` },
  dark: { name: 'The Dark', about: () => 'Fright no longer fades' },
};

const HELD: Partial<Record<CardId, string>> = {
  humbug: 'If you’re still holding it when your turn ends, they get 3 Doubt.',
  bill: 'If you’re still holding it when your turn ends, it takes 3 off your candle.',
  lecture: 'If you’re still holding it when your turn ends, you draw 1 card fewer next turn.',
  beef: 'If you’re still holding it when your turn ends, they lose 3 Fright.',
};

const cards = (n: number): string => (n === 1 ? 'a card' : `${n} cards`);

/** A sentence for an effect. With a visit going on, it says what the effect comes to now. */
function sentence(effect: Effect, haunt?: Haunt): string {
  const fright = haunt?.visit.fright ?? 0;
  const now = (n: number): string => (haunt ? ` (${n} now)` : '');
  switch (effect.do) {
    case 'warm': {
      const times = effect.times ?? 1;
      return `Warm ${effect.n + fright}${times === 1 ? '' : times === 2 ? ', twice' : `, ${times} times`}.`;
    }
    case 'warmPer': {
      const each = effect.per === 'hand' ? 'card left in your hand' : effect.per === 'chains' ? 'Marley card this turn' : 'Fright';
      return `Warm ${effect.n} for every ${each}${now(effect.n * (haunt?.count(effect.per) ?? 0) + fright)}.`;
    }
    case 'warmScared':
      return `Warm ${effect.n + fright} more if they’re halfway to fainting.`;
    case 'spend':
      return `Take away all their Fright. Warm ${effect.n} for each${now(effect.n * fright)}.`;
    case 'fright':
      return `${effect.n} Fright.`;
    case 'shelter':
      return `${effect.n} Shelter.`;
    case 'shelterPer':
      return `${effect.n} Shelter for ${effect.per === 'chains' ? 'every Marley card this turn, this one too' : 'each Fright they have'}${now(effect.n * (haunt?.count(effect.per) ?? 0))}.`;
    case 'draw':
      return `Draw ${cards(effect.n)}.`;
    case 'wisps':
      return `Gain ${effect.n} wisps.`;
    case 'relight':
      return `Your candle gets ${effect.n} back.`;
    case 'burn':
      return `Takes ${effect.n} off your candle.`;
    case 'homesick':
      return `${effect.n} Homesick.`;
    case 'drowsy':
      return `${effect.n} Drowsy.`;
    case 'clear':
      return effect.n === 'all' ? 'Clear away all their Doubt.' : `Clear away ${effect.n} Doubt.`;
    case 'double':
      return `Double their ${effect.what === 'fright' ? 'Fright' : 'Homesick'}.`;
    case 'tidy':
      return 'Throw out every nuisance in your hand, and draw as many cards.';
    case 'next':
      return `Next turn, ${effect.wisps} more wisp and ${cards(effect.draw)} more.`.replace('a card more', '1 more card').replace('cards more', 'more cards');
    case 'haunt':
      return `${HAUNTINGS[effect.what].about(effect.n)}.`;
  }
}

/** What a card says. In a visit, each effect counts on the ones before it. */
export function describe(card: Pick<Held, 'id' | 'better'>, haunt?: Haunt): string {
  const { does, once, suit } = face(card);
  const stays = does.some((effect) => effect.do === 'haunt');
  const trial = haunt?.trial(card);
  const said = does.map((effect) => {
    const words = sentence(effect, trial);
    trial?.apply(effect);
    return words;
  });
  if (stays) return `For the rest of the visit: ${said[0]![0]!.toLowerCase()}${said[0]!.slice(1)}`;
  if (suit === 'nuisance') said.push(HELD[card.id] ?? '', 'Play it to be rid of it.');
  else if (once) said.push('Once a visit.');
  return said.filter(Boolean).join(' ');
}

/** What somebody is about to do. */
export function foretell(move: Move, haunt: Haunt): string {
  const said: string[] = [];
  const huff = haunt.huff(move);
  const verb = (one: string, two: string): string => (haunt.miser.plural ? two : one);
  if (move.huff) said.push(`${verb('huffs', 'huff')} ${huff}${(move.times ?? 1) > 1 ? `\u00a0×\u00a0${move.times}` : ''}`);
  if (move.doubt) said.push(`${verb('gains', 'gain')} ${move.doubt} Doubt`);
  if (move.freeze) said.push(`${verb('freezes', 'freeze')} over by ${move.freeze}`);
  if (move.cross) said.push(`${verb('adds', 'add')} ${move.cross} to every huff after this`);
  if (move.nuisance) said.push(`${verb('gives', 'give')} you ${move.nuisance.n === 1 ? 'a nuisance' : `${move.nuisance.n} nuisances`}`);
  return said.join(', ');
}

export const STOPS: Readonly<Record<Stop, { readonly name: string; about(light: number): string }>> = {
  lamp: { name: 'Rest under a lamp', about: (light) => (light ? `Your candle gets ${light} back.` : 'Your candle’s full already.') },
  tinker: { name: 'See the tinker', about: () => 'Practise one card, so it’s better from now on.' },
  barrow: { name: 'Stop the rag-and-bone cart', about: () => 'Get rid of one card for good.' },
  shop: { name: 'Look in the toyshop', about: () => 'Swap 6 of your candle for a keepsake.' },
  stranger: { name: 'See who that is', about: () => 'Somebody’s standing in the snow.' },
};
