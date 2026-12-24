/** Whose trick a card is. Nuisances belong to the misers. */
export type Suit = 'marley' | 'past' | 'present' | 'yet' | 'nuisance';
export type Spirit = 'past' | 'present' | 'yet';

/** Things that stay in the room until the visit is over. */
export type Haunting = 'links' | 'fiddler' | 'road' | 'robe' | 'open' | 'carols' | 'hood' | 'dark';

export type Effect =
  /** Thaws, once or several times. His fright is added to each. */
  | { readonly do: 'warm'; readonly n: number; readonly times?: number }
  /** Thaws once, by so much for each of something. */
  | { readonly do: 'warmPer'; readonly n: number; readonly per: Counted }
  /** Takes all his fright away and thaws by so much for each. */
  | { readonly do: 'spend'; readonly n: number }
  /** Does more if he is at least halfway to fainting. */
  | { readonly do: 'warmScared'; readonly n: number }
  | { readonly do: 'fright' | 'shelter' | 'draw' | 'wisps' | 'relight' | 'burn' | 'homesick' | 'drowsy'; readonly n: number }
  | { readonly do: 'shelterPer'; readonly n: number; readonly per: Counted }
  /** Doubt taken away. */
  | { readonly do: 'clear'; readonly n: number | 'all' }
  | { readonly do: 'double'; readonly what: 'fright' | 'homesick' }
  | { readonly do: 'tidy' }
  | { readonly do: 'next'; readonly wisps: number; readonly draw: number }
  | { readonly do: 'haunt'; readonly what: Haunting; readonly n: number };
export type Counted = 'fright' | 'hand' | 'chains';

export interface Card {
  readonly name: string;
  readonly suit: Suit;
  readonly cost: number;
  /** 0 comes with you, 1 is common and 3 is rare. */
  readonly rare: 0 | 1 | 2 | 3;
  /** Gone for the rest of the visit once it is played. */
  readonly once?: boolean;
  readonly does: readonly Effect[];
  /** What changes when it has been practised. */
  readonly better: { readonly cost?: number; readonly does?: readonly Effect[]; readonly once?: boolean };
  readonly line: string;
}

const warm = (n: number, times = 1): Effect => ({ do: 'warm', n, times });
const fright = (n: number): Effect => ({ do: 'fright', n });
const shelter = (n: number): Effect => ({ do: 'shelter', n });
const draw = (n: number): Effect => ({ do: 'draw', n });
const homesick = (n: number): Effect => ({ do: 'homesick', n });
const drowsy = (n: number): Effect => ({ do: 'drowsy', n });
const haunt = (what: Haunting, n: number): Effect => ({ do: 'haunt', what, n });

const CARD_LIST = {
  // Your own. You have been dead these seven years and more.
  rattle: { name: 'Rattle the Chain', suit: 'marley', cost: 1, rare: 0, does: [fright(3)], better: { does: [fright(5)] }, line: 'I wear the chain I forged in life.' },
  word: { name: 'A Kind Word', suit: 'marley', cost: 1, rare: 0, does: [warm(5)], better: { does: [warm(8)] }, line: 'It costs nothing. They hate that.' },
  hands: { name: 'Cupped Hands', suit: 'marley', cost: 1, rare: 0, does: [shelter(5)], better: { does: [shelter(8)] }, line: 'Transparent, but they keep the draught off.' },
  drag: { name: 'Drag It Upstairs', suit: 'marley', cost: 1, rare: 1, does: [fright(2), shelter(5)], better: { does: [fright(3), shelter(8)] }, line: 'Every step. Slowly. Twice, if there’s a landing.' },
  door: { name: 'Through the Door', suit: 'marley', cost: 1, rare: 1, does: [fright(3), draw(1)], better: { does: [fright(4), draw(2)] }, line: 'Double-locked, was it?' },
  knocker: { name: 'Be the Knocker', suit: 'marley', cost: 0, rare: 1, does: [fright(2)], better: { does: [fright(4)] }, line: 'Not angry. Only looking.' },
  kerchief: { name: 'Undo the Kerchief', suit: 'marley', cost: 2, rare: 1, does: [fright(7), shelter(4)], better: { does: [fright(9), shelter(7)] }, line: 'The jaw comes right down. It never fails.' },
  boxes: { name: 'Cash-Boxes and Keys', suit: 'marley', cost: 1, rare: 2, does: [{ do: 'shelterPer', n: 4, per: 'chains' }], better: { does: [{ do: 'shelterPer', n: 6, per: 'chains' }] }, line: 'All that locking up, and good for something at last.' },
  links: { name: 'Link by Link', suit: 'marley', cost: 1, rare: 2, does: [haunt('links', 2)], better: { does: [haunt('links', 3)] }, line: 'And yard by yard.' },
  grave: { name: 'More Grave Than Gravy', suit: 'marley', cost: 1, rare: 2, does: [{ do: 'clear', n: 'all' }, draw(1)], better: { does: [{ do: 'clear', n: 'all' }, draw(2)] }, line: 'An undigested bit of beef, am I?' },
  howl: { name: 'The Long Howl', suit: 'marley', cost: 1, rare: 3, once: true, does: [{ do: 'double', what: 'fright' }], better: { cost: 0 }, line: 'It was the same in life, before coffee.' },
  business: { name: 'Mankind Was My Business', suit: 'marley', cost: 2, rare: 3, does: [warm(3, 3)], better: { does: [warm(3, 4)] }, line: 'The only speech you ever really practised.' },

  // Christmas Past remembers.
  school: { name: 'The Empty Schoolroom', suit: 'past', cost: 1, rare: 1, does: [homesick(4)], better: { does: [homesick(6)] }, line: 'One boy left behind, reading by a poor fire.' },
  dance: { name: 'A Turn With Fezziwig', suit: 'past', cost: 1, rare: 1, does: [warm(3, 2)], better: { does: [warm(4, 2)] }, line: 'His calves shone like moons.' },
  fan: { name: 'Home, Little Fan!', suit: 'past', cost: 1, rare: 1, does: [warm(4), draw(1)], better: { does: [warm(7), draw(1)] }, line: 'She had come to bring him home, in a coach.' },
  holly: { name: 'A Branch of Holly', suit: 'past', cost: 1, rare: 1, does: [homesick(2), shelter(5)], better: { does: [homesick(3), shelter(7)] }, line: 'Fresh and green, with summer flowers on the same coat.' },
  parrot: { name: 'Ali Baba at the Window', suit: 'past', cost: 0, rare: 1, does: [homesick(2)], better: { does: [homesick(3)] }, line: 'And the parrot! There’s the parrot!' },
  clear: { name: 'Clear Away, My Lads', suit: 'past', cost: 1, rare: 2, does: [draw(3)], better: { does: [draw(4)] }, line: 'There was nothing they wouldn’t have cleared away.' },
  belle: { name: 'The One Who Left', suit: 'past', cost: 2, rare: 2, does: [warm(14)], better: { does: [warm(19)] }, line: 'May you be happy in the life you have chosen.' },
  cap: { name: 'Down With the Cap', suit: 'past', cost: 1, rare: 2, does: [{ do: 'spend', n: 3 }], better: { does: [{ do: 'spend', n: 4 }] }, line: 'You can press it right down. The light still gets out.' },
  fiddler: { name: 'The Fiddler Tunes Up', suit: 'past', cost: 1, rare: 2, does: [haunt('fiddler', 2)], better: { does: [haunt('fiddler', 3)] }, line: 'It sounded like fifty stomach-aches.' },
  orchard: { name: 'The Smell of the Orchard', suit: 'past', cost: 1, rare: 3, once: true, does: [{ do: 'double', what: 'homesick' }], better: { cost: 0 }, line: 'A thousand odours, each with its own thought.' },
  road: { name: 'The Road Home', suit: 'past', cost: 2, rare: 3, does: [haunt('road', 2)], better: { does: [haunt('road', 3)] }, line: 'He’d have known it blindfold.' },

  // Christmas Present has brought food.
  torch: { name: 'A Sprinkle From the Torch', suit: 'present', cost: 1, rare: 1, once: true, does: [{ do: 'relight', n: 4 }, shelter(4)], better: { does: [{ do: 'relight', n: 6 }, shelter(7)] }, line: 'Good on any dinner. On a poor one, most.' },
  seconds: { name: 'Second Helpings', suit: 'present', cost: 1, rare: 1, does: [draw(2)], better: { does: [draw(3)] }, line: 'There’s an atom of bone left on the dish.' },
  pudding: { name: 'The Pudding, Alight', suit: 'present', cost: 1, rare: 1, does: [warm(4), shelter(5)], better: { does: [warm(6), shelter(7)] }, line: 'Like a speckled cannon-ball. With holly in it.' },
  goose: { name: 'Goose for Seven', suit: 'present', cost: 2, rare: 1, does: [shelter(12)], better: { does: [shelter(16)] }, line: 'You can hide behind it.' },
  buff: { name: 'Blind Man’s Buff', suit: 'present', cost: 1, rare: 1, does: [fright(2), drowsy(2)], better: { does: [fright(4), drowsy(2)] }, line: 'He can see perfectly well, you know.' },
  punch: { name: 'Hot Punch', suit: 'present', cost: 0, rare: 2, once: true, does: [{ do: 'wisps', n: 2 }], better: { does: [{ do: 'wisps', n: 2 }, draw(1)] }, line: 'It goes straight through you. Everything does.' },
  shovel: { name: 'Shovel the Step', suit: 'present', cost: 0, rare: 2, does: [{ do: 'tidy' }, shelter(3)], better: { does: [{ do: 'tidy' }, shelter(6)] }, line: 'And a snowball for the neighbours.' },
  robe: { name: 'The Green Robe', suit: 'present', cost: 1, rare: 2, does: [haunt('robe', 4)], better: { does: [haunt('robe', 6)] }, line: 'There’s room in here for everybody.' },
  carols: { name: 'Carols Through the Wall', suit: 'present', cost: 1, rare: 2, does: [haunt('carols', 3)], better: { does: [haunt('carols', 5)] }, line: 'The miners sang it, and the lighthouse, and the ship.' },
  children: { name: 'Two Children, Hiding', suit: 'present', cost: 2, rare: 2, does: [fright(6), warm(5)], better: { does: [fright(7), warm(9)] }, line: 'This boy is Ignorance. This girl is Want.' },
  bless: { name: 'Every One', suit: 'present', cost: 1, rare: 3, does: [{ do: 'warmPer', n: 3, per: 'hand' }], better: { does: [{ do: 'warmPer', n: 4, per: 'hand' }] }, line: 'It’s the smallest one who says it.' },
  open: { name: 'Open House', suit: 'present', cost: 2, rare: 3, does: [haunt('open', 1)], better: { cost: 1 }, line: 'Come in! And know me better, man!' },

  // Christmas Yet to Come says nothing.
  finger: { name: 'The Finger', suit: 'yet', cost: 0, rare: 1, does: [fright(4), { do: 'burn', n: 2 }], better: { does: [fright(6), { do: 'burn', n: 2 }] }, line: '…' },
  silence: { name: 'Say Nothing', suit: 'yet', cost: 1, rare: 1, does: [fright(2), drowsy(1), draw(1)], better: { does: [fright(3), drowsy(2), draw(1)] }, line: '……' },
  curtains: { name: 'Bed Curtains, Sold', suit: 'yet', cost: 1, rare: 1, does: [{ do: 'clear', n: 6 }, warm(5)], better: { does: [{ do: 'clear', n: 10 }, warm(8)] }, line: 'Rings and all. With him lying there.' },
  gossip: { name: 'Talk at the Exchange', suit: 'yet', cost: 1, rare: 1, does: [fright(3), homesick(2)], better: { does: [fright(4), homesick(3)] }, line: 'I don’t mind going, if a lunch is provided.' },
  comfort: { name: 'Cold Comfort', suit: 'yet', cost: 1, rare: 1, does: [shelter(3), { do: 'shelterPer', n: 1, per: 'fright' }], better: { does: [shelter(6), { do: 'shelterPer', n: 1, per: 'fright' }] }, line: 'Stand behind it. Everybody else does.' },
  stone: { name: 'The Name on the Stone', suit: 'yet', cost: 2, rare: 2, does: [warm(9), { do: 'warmScared', n: 9 }], better: { does: [warm(11), { do: 'warmScared', n: 12 }] }, line: 'It’s spelled right, too. That’s what gets them.' },
  stool: { name: 'A Small Stool, Empty', suit: 'yet', cost: 1, rare: 2, once: true, does: [warm(9), homesick(3)], better: { does: [warm(12), homesick(4)] }, line: 'And a crutch, carefully kept.' },
  hood: { name: 'The Hood', suit: 'yet', cost: 1, rare: 2, does: [haunt('hood', 2)], better: { does: [haunt('hood', 3)] }, line: 'There’s something in there. It’s looking at you.' },
  one: { name: 'Expect Another at One', suit: 'yet', cost: 1, rare: 2, does: [shelter(6), { do: 'next', wisps: 1, draw: 1 }], better: { does: [shelter(8), { do: 'next', wisps: 1, draw: 2 }] }, line: 'Couldn’t I take ’em all at once?' },
  sponge: { name: 'Sponge the Writing', suit: 'yet', cost: 2, rare: 3, does: [{ do: 'clear', n: 'all' }, fright(5), warm(8)], better: { does: [{ do: 'clear', n: 'all' }, fright(7), warm(12)] }, line: 'Are these the shadows of things that must be?' },
  dark: { name: 'The Dark Lengthens', suit: 'yet', cost: 2, rare: 3, does: [haunt('dark', 1)], better: { cost: 1 }, line: 'The hand was steady. The hand’s always steady.' },

  // What misers throw back.
  humbug: { name: 'Humbug', suit: 'nuisance', cost: 1, rare: 0, once: true, does: [], better: {}, line: 'Bah.' },
  bill: { name: 'An Invoice', suit: 'nuisance', cost: 1, rare: 0, once: true, does: [], better: {}, line: 'For candle-light, by the minute.' },
  lecture: { name: 'A Lecture', suit: 'nuisance', cost: 1, rare: 0, once: true, does: [], better: {}, line: 'Sit up. You’re slouching through the floor.' },
  beef: { name: 'A Bit of Beef', suit: 'nuisance', cost: 1, rare: 0, once: true, does: [], better: {}, line: 'Undigested. That’s all you are.' },
} as const satisfies Record<string, Card>;

export type CardId = keyof typeof CARD_LIST;
export const CARDS: Readonly<Record<CardId, Card>> = CARD_LIST;
export const CARD_IDS = Object.keys(CARD_LIST) as CardId[];
export const isCard = (id: unknown): id is CardId => typeof id === 'string' && Object.hasOwn(CARD_LIST, id);

/** A card in the deck. */
export interface Held {
  /** Tells two of the same card apart. */
  readonly key: number;
  readonly id: CardId;
  readonly better: boolean;
}

export interface Face extends Omit<Card, 'better'> {
  readonly once: boolean;
}
export function face({ id, better }: Pick<Held, 'id' | 'better'>): Face {
  const { better: change, ...card } = CARDS[id];
  return { ...card, once: card.once ?? false, ...(better ? change : {}) };
}

/** Cards that can turn up to be chosen, of one rarity. */
export const findable = (rare: 1 | 2 | 3): CardId[] => CARD_IDS.filter((id) => CARDS[id].rare === rare);

export const STARTERS: readonly CardId[] = ['word', 'word', 'word', 'word', 'rattle', 'rattle', 'rattle', 'hands', 'hands', 'hands'];
export const COMPANY: Readonly<Record<Spirit, readonly CardId[]>> = {
  past: ['school', 'dance'],
  present: ['pudding', 'seconds'],
  yet: ['finger', 'comfort'],
};
