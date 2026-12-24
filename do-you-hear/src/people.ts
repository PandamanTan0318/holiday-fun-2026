/** Everyone on the switchboard, in the order of their sockets. */
export const PEOPLE = {
  vicar: { label: 'The Vicarage', name: 'The Reverend Loft', pitch: 150 },
  tripp: { label: 'Post Office', name: 'Winifred Tripp', pitch: 265 },
  dunnock: { label: 'Police House', name: 'Constable Dunnock', pitch: 128 },
  queenie: { label: 'Fox & Firkin', name: 'Queenie Marsh', pitch: 205 },
  augusta: { label: 'Muffling Hall', name: 'Lady Augusta', pitch: 235 },
  surgery: { label: 'The Surgery', name: 'The Surgery parrot', pitch: 420 },
  ted: { label: 'Mossop’s Farm', name: 'Ted Mossop', pitch: 98 },
  pym: { label: 'School House', name: 'Enid Pym', pitch: 230 },
  gale: { label: 'Railway Halt', name: 'Mr. Gale', pitch: 138 },
  joan: { label: 'Garage', name: 'Joan Spriggs', pitch: 190 },
  desmond: { label: 'Bakery', name: 'Desmond Clarke', pitch: 115 },
  pocket: { label: '9 Church Lane', name: 'Abel Pocket', pitch: 86 },
  toby: { label: '12 Church Lane', name: 'Toby, aged six', pitch: 330 },
  clock: { label: 'Speaking Clock', name: 'The Speaking Clock', pitch: 220 },
  trunks: { label: 'Trunks', name: 'Beryl at Stoat Magna', pitch: 245 },
} as const;

export type Who = keyof typeof PEOPLE;
export const SOCKETS = Object.keys(PEOPLE) as Who[];
/** The thirteen who can sing at midnight. The clock and Trunks are only on the board. */
export const VILLAGE = SOCKETS.filter((who) => who !== 'clock' && who !== 'trunks');
export const isWho = (text: unknown): text is Who => typeof text === 'string' && Object.hasOwn(PEOPLE, text);

/** What can be put right in a night. */
export const TURNS = ['pig', 'plough', 'pearl', 'supper', 'baby', 'sisters', 'engaged', 'santa', 'admiral', 'carols'] as const;
export type Turn = (typeof TURNS)[number];
export const isTurn = (text: unknown): text is Turn => (TURNS as readonly unknown[]).includes(text);

/** What has to happen first. */
export const NEEDS: Partial<Record<Turn, readonly Turn[]>> = {
  plough: ['pig'],
  supper: ['plough', 'pearl'],
  sisters: ['baby'],
  admiral: ['plough'],
};
/** Who is happy afterwards, and will be by the telephone at midnight. */
export const CHEERS: Record<Turn, readonly Who[]> = {
  pig: [],
  plough: ['ted', 'joan'],
  pearl: ['desmond'],
  supper: ['gale'],
  baby: ['queenie'],
  sisters: ['tripp'],
  engaged: ['dunnock', 'pym'],
  santa: ['toby', 'pocket'],
  admiral: ['augusta', 'surgery'],
  carols: ['vicar'],
};
/** A nudge, and then a shove. */
export const HINTS: Record<Turn, readonly [string, string]> = {
  pig: ['Ted Mossop has lost somebody stout. Lady Augusta has found somebody stout.', 'Put Ted Mossop and Lady Augusta through to each other.'],
  plough: ['One of them has a plough and nothing to push it. One of them has a tractor and it won’t go.', 'Put Ted Mossop and Joan Spriggs through to each other.'],
  pearl: ['Somebody’s sister never got off the train. The train never got to the platform.', 'Put Desmond Clarke and Mr. Gale at the Halt through to each other.'],
  supper: ['There’s bread at the bakery, nineteen hungry people at the Halt, and a plough on the road.', 'Put Desmond Clarke or Mr. Gale through to Joan Spriggs.'],
  baby: ['The doctor isn’t at the Surgery. Who’s got a gentleman with a black bag?', 'Put Queenie Marsh and Mr. Gale at the Halt through to each other.'],
  sisters: ['There’s a new baby at the Fox, and Winifred Tripp has something put by in tissue paper.', 'Put Winifred Tripp and her sister Queenie through to each other.'],
  engaged: ['Constable Dunnock is very good at saying it to a clock.', 'Next time the constable asks for the Speaking Clock, put him through to Enid Pym.'],
  santa: ['Toby wants a man with a beard and a red suit. Somebody has both, and nobody to talk to.', 'Put Toby and Abel Pocket through to each other.'],
  admiral: ['The parrot wants a Gussie. Somebody at a big house hasn’t been called Gussie for years.', 'Put Lady Augusta and the Surgery through to each other.'],
  carols: ['The Vicar has nobody to sing. Enid Pym has eleven children who won’t stop.', 'Put the Vicar and Enid Pym through to each other.'],
};
