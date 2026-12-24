interface Keepsake {
  readonly name: string;
  readonly about: string;
  /** `spirit` comes with your company, `gift` from a miser, and `shop` from the toyshop. */
  readonly from: 'spirit' | 'gift' | 'shop';
}

const LIST = {
  sprig: { name: 'A Sprig From the Past', about: 'Every visit starts with 3 Homesick.', from: 'spirit' },
  horn: { name: 'A Horn of Plenty', about: 'Your candle gets 5 back after every visit.', from: 'spirit' },
  sleeve: { name: 'A Black Sleeve', about: 'Every visit starts with 3 Fright.', from: 'spirit' },

  rent: { name: 'Your Rent Back', about: 'You have 1 more wisp in the first turn of a visit.', from: 'gift' },
  toffee: { name: 'Half a Toffee', about: 'Your candle gets 4 back after every visit.', from: 'gift' },
  star: { name: 'A Gold Star', about: 'The third card you play in a turn draws a card.', from: 'gift' },
  pie: { name: 'The Last Mince Pie', about: 'Your candle is 12 longer.', from: 'gift' },
  mind: { name: 'An Open Mind', about: 'Everybody can take 3 more Fright before fainting.', from: 'gift' },
  mitten: { name: 'One Mitten Each', about: 'The first card you play on every visit happens twice, unless it stays in the room.', from: 'gift' },
  violet: { name: 'A Violet, Thawed', about: 'Whenever you give Homesick, give 1 more.', from: 'gift' },
  trumpet: { name: 'An Ear Trumpet', about: 'The first Fright you give each turn is 2 stronger.', from: 'gift' },
  plume: { name: 'A Cheerful Plume', about: 'Fainting melts 12 Frost, and leaves no Doubt.', from: 'gift' },
  ticket: { name: 'A Library Ticket', about: 'Draw 2 more cards in the first turn of a visit.', from: 'gift' },

  muffler: { name: 'A Wool Muffler', about: 'Every visit starts with 8 Shelter.', from: 'shop' },
  bell: { name: 'A Cracked Bell', about: 'Every third turn starts with 4 Fright.', from: 'shop' },
  crown: { name: 'A Paper Crown', about: 'The first time your candle goes out, it’s back at 15.', from: 'shop' },
  snuffbox: { name: 'An Empty Snuffbox', about: 'Every huff is 1 weaker.', from: 'shop' },
  slippers: { name: 'Odd Slippers', about: 'Nuisances cost nothing to get rid of.', from: 'shop' },
  matches: { name: 'Three Matches', about: 'Every third turn you have 1 more wisp.', from: 'shop' },
} as const satisfies Record<string, Keepsake>;

export type KeepsakeId = keyof typeof LIST;
export const KEEPSAKES: Readonly<Record<KeepsakeId, Keepsake>> = LIST;
export const KEEPSAKE_IDS = Object.keys(LIST) as KeepsakeId[];
export const isKeepsake = (id: unknown): id is KeepsakeId => typeof id === 'string' && Object.hasOwn(LIST, id);
export const SHOP = KEEPSAKE_IDS.filter((id) => KEEPSAKES[id].from === 'shop');
