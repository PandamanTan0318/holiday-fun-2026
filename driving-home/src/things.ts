/** What sets things off, or gets set off by them. */
export type Kind = 'dog' | 'cat' | 'food' | 'hot' | 'cold' | 'noisy' | 'sharp' | 'smelly';

export interface Thing {
  readonly name: string;
  /** The squares it takes up, a row at a time, the right way up. */
  readonly shape: readonly string[];
  readonly kinds?: readonly Kind[];
  /** There's more than one of it, as far as grammar's concerned. */
  readonly many?: true;
  /** Can't be turned. */
  readonly up?: true;
  /** Can't have anything on top of it. */
  readonly bare?: true;
  /** Has to stand on the floor. */
  readonly floor?: true;
  /** Has to be able to see out, or mustn't be seen. */
  readonly window?: 'at' | 'away';
  /** Mustn't touch any of these. */
  readonly apart?: readonly Kind[];
  /** Has to touch this one. */
  readonly beside?: ThingId;
  /** How it went, if it wasn't packed the way it likes. */
  readonly sorry?: string;
}

const make = <T extends string>(things: Record<T, Omit<Thing, 'beside'> & { readonly beside?: NoInfer<T> }>) => things;
const ALL = make({
  suitcase: { name: 'Suitcase', shape: ['###', '###'] },
  holdall: { name: 'Holdall', shape: ['##'] },
  parcels: { name: 'Parcels', shape: ['#.', '##'] },
  crackers: { name: 'Crackers', shape: ['###'] },
  skis: { name: 'Skis', shape: ['#####'] },
  sledge: { name: 'Sledge', shape: ['...#', '####'] },
  scooter: { name: 'Scooter', shape: ['#..', '###'] },
  hockey: { name: 'Hockey stick', shape: ['#.', '#.', '##'] },
  ladder: { name: 'Stepladder', shape: ['#', '#', '#', '#'] },
  tree: { name: 'Small tree', shape: ['.#.', '###'] },
  cushion: { name: 'Cushion', shape: ['##', '##'] },
  sprout: { name: 'The sprout', shape: ['#'], sorry: 'There is one sprout. Everybody knows who it’s for.' },
  antlers: { name: 'Antlers', shape: ['#.#', '###'] },
  highchair: { name: 'High chair', shape: ['#.', '##', '##'] },
  horse: { name: 'Rocking horse', shape: ['#..', '###', '#.#'] },
  boots: { name: 'Wellingtons', shape: ['#.', '##'] },
  trifle: { name: 'Trifle', shape: ['##'], kinds: ['food'], up: true, bare: true, sorry: 'The trifle is now a soup. We had it in mugs.' },
  pie: { name: 'Mince pies', shape: ['##'], many: true, kinds: ['food'], bare: true, sorry: 'The mince pies are now one mince pie. It’s the shape of whatever was on it.' },
  log: { name: 'Yule log', shape: ['###'], kinds: ['food'], bare: true, sorry: 'The yule log has been felled.' },
  bauble: { name: 'The good bauble', shape: ['#'], bare: true, sorry: 'The good bauble was Grandma’s mother’s. It’s now about sixty baubles.' },
  goldfish: { name: 'Goldfish', shape: ['#'], up: true, bare: true, apart: ['cat'], sorry: 'The goldfish would rather not talk about it.' },
  clock: { name: 'Grandfather clock', shape: ['#', '#', '#', '#'], up: true, sorry: 'The clock’s been on its side. It’s now always quarter to.' },
  lamp: { name: 'Standard lamp', shape: ['###', '.#.', '.#.'], up: true, sorry: 'The lamp has never been the same.' },
  wine: { name: 'Sloe gin', shape: ['##', '##'], up: true, sorry: 'Everything smells of sloe gin. So does Auntie Jean, but she’s got no excuse.' },
  cake: { name: 'Fruit cake', shape: ['##'], kinds: ['food'], floor: true, sorry: 'The fruit cake went through everything beneath it. It’s undamaged.' },
  weights: { name: 'Dumbbell', shape: ['###'], floor: true, sorry: 'The dumbbell travelled further than we did.' },
  telly: { name: 'The big telly', shape: ['###', '###'], floor: true, up: true, sorry: 'The big telly’s now a wide telly.' },
  dog: { name: 'Sausage dog', shape: ['#...', '####'], kinds: ['dog'], up: true, window: 'at', apart: ['food'], sorry: 'The dog howled as far as Leicester. We joined in from there.' },
  plant: { name: 'Granny’s fern', shape: ['###', '.#.'], up: true, window: 'at', sorry: 'The fern had no light, and has let itself go.' },
  penguin: { name: 'Penguin costume', shape: ['#', '#', '#'], up: true, window: 'at', sorry: 'Kevin was in the penguin costume. He’d have liked to see out.' },
  cat: { name: 'Cat', shape: ['##', '##'], kinds: ['cat'], up: true, apart: ['dog'], sorry: 'The cat’s fine. Nothing else is.' },
  secret: { name: 'Mum’s surprise', shape: ['##'], window: 'away', sorry: 'Mum saw her surprise in the mirror at every set of lights. She was very good about it.' },
  bike: { name: 'Bike (it’s a secret)', shape: ['#.#', '###'], window: 'away', sorry: 'He knows about the bike. Everybody we overtook knows about the bike.' },
  pudding: { name: 'Hot pudding', shape: ['##', '##'], kinds: ['food', 'hot'], up: true, sorry: 'The pudding’s been upside down, and has slid out of the basin and into the seats.' },
  bottle: { name: 'Hot-water bottle', shape: ['#', '#'], kinds: ['hot'], sorry: 'The hot-water bottle’s gone cold.' },
  icecream: { name: 'Arctic roll', shape: ['###'], kinds: ['food', 'cold'], apart: ['hot'], sorry: 'The arctic roll has become a sea.' },
  snowman: { name: 'Snowman', shape: ['#', '#'], kinds: ['cold'], up: true, apart: ['hot'], sorry: 'We arrived with a carrot, a scarf and a puddle.' },
  cactus: { name: 'Christmas cactus', shape: ['.#.', '###', '.#.'], kinds: ['sharp'], sorry: 'The cactus made friends with everybody.' },
  swan: { name: 'Blow-up swan', shape: ['#..', '###'], apart: ['sharp'], sorry: 'The swan went off near Daventry. We thought it was a tyre.' },
  balloon: { name: 'Balloons', many: true, shape: ['##', '##'], apart: ['sharp'], sorry: 'The balloons all went at once. We’re still a bit deaf.' },
  bagpipes: { name: 'Bagpipes', shape: ['.##', '##.'], kinds: ['noisy'], sorry: 'The bagpipes went off by themselves.' },
  trombone: { name: 'Trombone', shape: ['###.', '..##'], kinds: ['noisy'], sorry: 'The trombone wasn’t happy.' },
  drum: { name: 'Drum', shape: ['##', '##'], kinds: ['noisy'], sorry: 'The drum wasn’t happy.' },
  baby: { name: 'Baby (asleep)', shape: ['###', '###'], up: true, bare: true, apart: ['noisy', 'smelly'], sorry: 'The baby woke up. So did Northampton.' },
  stilton: { name: 'The Stilton', shape: ['##', '#.'], kinds: ['food', 'smelly'], sorry: 'The Stilton has got into everything.' },
  grandad: { name: 'Grandad’s case', shape: ['##', '##'], sorry: 'Grandad’s case was fine.' },
  teeth: { name: 'Grandad’s teeth', many: true, shape: ['#'], beside: 'grandad', sorry: 'Nobody could find Grandad’s teeth. He had the soup.' },
  shepherd: { name: 'Shepherd', shape: ['#', '#', '#'], sorry: 'The shepherd was fine.' },
  sheep: { name: 'Sheep', shape: ['##'], beside: 'shepherd', sorry: 'The sheep lost its shepherd, and has been in three different nativities since.' },
  sack: { name: 'The sack', shape: ['.#.', '###', '###'], up: true, floor: true, sorry: 'The sack tipped over, and a street in Kettering has had a very good year.' },
  list: { name: 'The naughty list', shape: ['#####'], window: 'away', sorry: 'Everybody’s seen the list now. There have been letters.' },
  reindeer: { name: 'Spare reindeer', shape: ['#..', '###', '#.#'], up: true, window: 'at', apart: ['noisy'], sorry: 'The spare reindeer was sick. It doesn’t travel well when it isn’t in front.' },
  bells: { name: 'Sleigh bells', shape: ['##'], kinds: ['noisy'], sorry: 'The bells jingled all the way. All of it.' },
  carrots: { name: 'Carrots', shape: ['#', '#', '#'], kinds: ['food'], sorry: 'The carrots were fine.' },
});
export type ThingId = keyof typeof ALL;
export const THINGS: Readonly<Record<ThingId, Thing>> = ALL;
export const IDS = Object.keys(ALL) as ThingId[];
export const isThing = (id: unknown): id is ThingId => typeof id === 'string' && Object.hasOwn(ALL, id);
