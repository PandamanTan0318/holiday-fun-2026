import { jetty, type Berth, type Goods, type Point } from './chart';

/** What comes in. */
export type Kind = 'ship' | 'skiff' | 'barge' | 'tug' | 'ferry' | 'three' | 'swan';
export interface Rig {
  readonly speed: number;
  /** How much room it takes up. */
  readonly room: number;
  /** Anything it’s towing, by how far behind it is. */
  readonly tail: readonly number[];
}
export const RIGS: Readonly<Record<Kind, Rig>> = {
  ship: { speed: 32, room: 17, tail: [] },
  skiff: { speed: 58, room: 13, tail: [] },
  barge: { speed: 19, room: 23, tail: [] },
  tug: { speed: 27, room: 13, tail: [36, 62] },
  ferry: { speed: 38, room: 17, tail: [] },
  three: { speed: 26, room: 17, tail: [54, 108] },
  swan: { speed: 22, room: 20, tail: [] },
};

type Jetty = readonly [goods: Goods, from: Point, degrees: number];
export interface Watch {
  readonly id: string;
  readonly hour: string;
  /** How far up the sea’s come. */
  readonly sea: number;
  readonly jetties: readonly Jetty[];
  /** How many to bring in. */
  readonly ships: number;
  /** Seconds between them, to begin with and by the end. */
  readonly gaps: readonly [number, number];
  /** The most there can be out there at once. */
  readonly most: number;
  /** What sort, one after another, over and over. */
  readonly mix: readonly Kind[];
  /** When the three ships go through, in ships brought out. */
  readonly passes: readonly number[];
  readonly swans?: number;
  readonly fog?: boolean;
  /** What’s going on, before it starts. */
  readonly letter: readonly string[];
  readonly after: string;
}

const TOWN: Point = [620, 170];
const FIELDS: Point = [735, 300];
const INN: Point = [330, 215];
const POST: Point = [395, 430];
const SHEEP: Point = [180, 420];
const SOUTH: Point = [310, 640];
const EAST: Point = [625, 560];

export const WATCHES: readonly Watch[] = [
  {
    id: 'four', hour: 'Four o’clock', sea: 13, ships: 8, gaps: [9, 7], most: 3, passes: [5], mix: ['ship'],
    jetties: [['holly', TOWN, 150], ['berry', EAST, 200]],
    letter: ['Bethlehem hasn’t got a harbour. It’s in the hills. Until ten to four this morning it hadn’t got a sea.', 'It has now, and there are ships on it, and you’re the only one up. Draw each of them a line to the jetty with its colours on.'],
    after: 'Eight in. Three others went by and wouldn’t say what they’d brought.',
  },
  {
    id: 'five', hour: 'Five o’clock', sea: 16, ships: 12, gaps: [8, 5.5], most: 4, passes: [4, 9], mix: ['ship', 'skiff', 'ship', 'ship', 'skiff'],
    jetties: [['holly', TOWN, 150], ['berry', EAST, 200], ['star', SHEEP, 20]],
    letter: ['The council’s made you harbourmaster. Yesterday you did the donkeys.', 'The little ones are express. They don’t slow down, and they don’t say sorry.'],
    after: 'The sea’s up to the bus stop. Those three came past again.',
  },
  {
    id: 'six', hour: 'Six o’clock', sea: 19, ships: 14, gaps: [8, 5], most: 5, passes: [3, 8, 12], mix: ['ship', 'barge', 'ship', 'skiff'],
    jetties: [['holly', TOWN, 148], ['berry', EAST, 215], ['star', SHEEP, 340], ['star', INN, 100]],
    letter: ['The innkeeper’s got a jetty now, and would like it known that there’s room.', 'Barges are full of figgy pudding, and handle like it.'],
    after: 'Fourteen in. The innkeeper’s full.',
  },
  {
    id: 'seven', hour: 'Seven o’clock', sea: 23, ships: 15, gaps: [7.5, 5], most: 5, passes: [4, 10], swans: 2, mix: ['ship', 'skiff', 'ship', 'ship', 'barge'],
    jetties: [['holly', TOWN, 140], ['berry', SOUTH, 280], ['star', INN, 80], ['frost', POST, 0]],
    letter: ['There were seven swans a-swimming. There’s some disagreement now about who’s in charge.', 'You can’t tell a swan where to go. Go round.'],
    after: 'The post office is an island. The second post was early.',
  },
  {
    id: 'eight', hour: 'Eight o’clock', sea: 28, ships: 15, gaps: [8, 5.5], most: 5, passes: [3, 9], mix: ['ship', 'tug', 'ship', 'skiff', 'tug'],
    jetties: [['holly', TOWN, 160], ['berry', EAST, 180], ['star', SHEEP, 0], ['frost', POST, 270]],
    letter: ['Somebody’s ordered Yule logs. They float, so they’ve been tied to the back of things.', 'Mind the logs as well as the boat.'],
    after: 'Everybody’s up. They’re all on the hill, in dressing gowns, with opinions.',
  },
  {
    id: 'nine', hour: 'Nine o’clock', sea: 33, ships: 14, gaps: [9, 6], most: 6, passes: [5, 11], mix: ['ferry', 'ship', 'skiff', 'ship'],
    jetties: [['holly', TOWN, 150], ['berry', SOUTH, 300], ['star', SHEEP, 330], ['frost', FIELDS, 115]],
    letter: ['The ferries have started. Nobody asked them to.', 'A ferry goes in, thinks better of it, and comes out. Then it wants to go home, off any edge of the chart you like.'],
    after: 'Nine ladies went over to the shepherds’ and nine came back, but not the same nine.',
  },
  {
    id: 'ten', hour: 'Ten o’clock', sea: 39, ships: 18, gaps: [7, 4.5], most: 6, passes: [4, 9, 15], swans: 1, fog: true, mix: ['ship', 'skiff', 'barge', 'ship', 'tug', 'ship', 'ferry'],
    jetties: [['holly', TOWN, 155], ['berry', EAST, 200], ['star', SHEEP, 0], ['frost', INN, 90]],
    letter: ['Fog. It’s the only thing this morning that’s normal for the time of year.', 'It moves about. They’ve got lamps on, if you look.'],
    after: 'The fog went. The sea didn’t. It’s at the church door, waiting to be asked.',
  },
  {
    id: 'eleven', hour: 'Eleven o’clock', sea: 46, ships: 18, gaps: [7, 4.5], most: 6, passes: [], swans: 1, mix: ['ship', 'skiff', 'ship', 'barge', 'ferry', 'ship', 'tug'],
    jetties: [['holly', TOWN, 160], ['berry', EAST, 180], ['star', SHEEP, 0], ['frost', FIELDS, 140]],
    letter: ['It’s nearly not the morning any more, and everybody’s noticed at once.', 'The three ships have sent a message. They’d like to come in now, please, if there’s room.'],
    after: '',
  },
];

export const berthsOf = (watch: Watch): readonly Berth[] => watch.jetties.map(([goods, from, degrees]) => jetty(watch.sea, goods, from, degrees));

/** After it’s all over, for as long as you can. */
export const ALWAYS: Watch = {
  id: 'always', hour: 'Every morning', sea: 36, ships: Infinity, gaps: [8, 3.2], most: 9, passes: [6, 16, 26, 36, 46, 56, 66, 76], swans: 1, mix: ['ship', 'skiff', 'ship', 'barge', 'ship', 'tug', 'ferry'],
  jetties: [['holly', TOWN, 155], ['berry', EAST, 190], ['star', SHEEP, 0], ['frost', INN, 90]],
  letter: ['They liked it. They’re coming every morning, until you’ve had three bumps.'],
  after: '',
};
