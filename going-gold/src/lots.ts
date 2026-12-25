export type Kind = 'china' | 'art' | 'tools' | 'animals' | 'clothes' | 'odd';
export interface Item {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly kind: Kind;
  /** What the catalogue thinks. */
  readonly low: number;
  readonly high: number;
}
const item = (id: string, kind: Kind, low: number, high: number, name: string, about: string): Item => ({ id, kind, low, high, name, about });

export const ITEMS: readonly Item[] = [
  item('dinner', 'china', 14, 26, 'Half a dinner service', 'Serves six, if three of them aren’t hungry.'),
  item('jug', 'china', 6, 12, 'A jug', 'It’s got a handle and everything.'),
  item('pig', 'china', 8, 18, 'A teapot shaped like a pig', 'Pours from where you’d hope.'),
  item('gravy', 'china', 7, 14, 'A gravy boat', 'Seaworthy. We did check.'),
  item('uncle', 'art', 12, 28, 'A portrait of somebody’s uncle', 'Not yours. We asked around.'),
  item('landscape', 'art', 10, 24, 'A mountain, in oils', 'Or a lake, if it’s upside down.'),
  item('bust', 'art', 15, 30, 'A bust with no nose', 'The nose is lot nine at another sale.'),
  item('harp', 'art', 14, 28, 'A harp with four strings', 'Enough for most carols.'),
  item('ladder', 'tools', 6, 13, 'A ladder', 'Goes up. Also goes down.'),
  item('wheel', 'tools', 5, 12, 'A cartwheel', 'The other three are being sold separately.'),
  item('bell', 'tools', 12, 24, 'A bell with a crack in', 'Goes dong, then has a think about it.'),
  item('hinges', 'tools', 4, 10, 'A box of hinges', 'Opens. Shuts. Opens.'),
  item('goat', 'animals', 9, 18, 'A goat', 'Sold as seen. He’s seen you as well.'),
  item('doves', 'animals', 8, 16, 'Two turtle doves', 'Not speaking at the moment.'),
  item('goose', 'animals', 7, 16, 'A goose', 'The last owner’s in the next room with a bandage on.'),
  item('bees', 'animals', 10, 20, 'A hive of bees', 'About four thousand. You’re welcome to count.'),
  item('coat', 'clothes', 16, 32, 'A coat of many colours', 'And one sleeve.'),
  item('fruit', 'clothes', 6, 14, 'A hat with fruit on', 'Some of it’s real. You’ll know by Thursday.'),
  item('slipper', 'clothes', 9, 22, 'One glass slipper', 'Would suit somebody with one glass foot.'),
  item('cloak', 'clothes', 11, 22, 'A cloak', 'Warm. Slightly haunted. Mostly warm.'),
  item('lamp', 'odd', 8, 24, 'A lamp', 'Please don’t rub the lamp.'),
  item('box', 'odd', 5, 26, 'A box marked DO NOT OPEN', 'We haven’t.'),
  item('carpet', 'odd', 14, 32, 'A flying carpet', 'Needs a push to get going.'),
  item('wishes', 'odd', 10, 30, 'Three wishes', 'Two used.'),
];

export type RivalId = 'ormerod' | 'colonel' | 'pym' | 'abner' | 'dot' | 'grype';
export type Tell = 'fan' | 'red' | 'hide' | 'drink' | 'hat' | 'phone';
export interface Person {
  readonly id: RivalId;
  readonly name: string;
  readonly knows: readonly Kind[];
  /** What they’ll pay for a thing, for what they think it’s worth. */
  readonly nerve: number;
  readonly tell: Tell;
  /** What the notebook says, once you’ve seen it. */
  readonly note: string;
  readonly tells: string;
  /** Something else they do, that doesn’t mean anything. */
  readonly fidgets: string;
}
export const PEOPLE: Readonly<Record<RivalId, Person>> = {
  ormerod: { id: 'ormerod', name: 'Mrs Ormerod', knows: ['china', 'clothes'], nerve: 0.68, tell: 'fan', note: 'Gets her fan out when she’s nearly had enough.', tells: 'Mrs Ormerod’s got her fan out.', fidgets: 'Mrs Ormerod’s looking at your shoes.' },
  colonel: { id: 'colonel', name: 'The Colonel', knows: ['animals', 'tools'], nerve: 1.02, tell: 'red', note: 'Goes red just before he stops.', tells: 'The Colonel’s gone red.', fidgets: 'The Colonel’s telling somebody about a goose.' },
  pym: { id: 'pym', name: 'Miss Pym', knows: ['art', 'odd'], nerve: 0.62, tell: 'hide', note: 'Hides behind her paddle when it’s getting too much.', tells: 'Miss Pym’s behind her paddle.', fidgets: 'Miss Pym’s writing something down.' },
  abner: { id: 'abner', name: 'Abner, from the inn', knows: ['china', 'tools'], nerve: 0.7, tell: 'drink', note: 'Has a drink before he gives up.', tells: 'Abner’s having a drink.', fidgets: 'Abner says there’s no room, to nobody in particular.' },
  dot: { id: 'dot', name: 'Little Dot', knows: ['animals', 'odd'], nerve: 1.25, tell: 'hat', note: 'Pulls her hat down when the pocket money’s going.', tells: 'Little Dot’s pulled her hat down.', fidgets: 'Little Dot’s waving at the goat.' },
  grype: { id: 'grype', name: 'Mr Grype', knows: ['art', 'clothes'], nerve: 0.74, tell: 'phone', note: 'Holds the telephone away from his ear when Herod’s shouting about the money.', tells: 'Somebody’s shouting at Mr Grype down the telephone.', fidgets: 'Mr Grype says “Yes, Your Majesty” into the telephone.' },
};

/** What you came for. It’s always the last lot. */
export interface Goal {
  readonly id: 'camel' | 'star' | 'gold' | 'incense' | 'myrrh' | 'stable' | 'anything';
  readonly name: string;
  readonly about: string;
}
export interface Sale {
  readonly id: string;
  readonly title: string;
  readonly goal: Goal;
  readonly purse: number;
  readonly lots: number;
  readonly room: readonly (readonly [who: RivalId, purse: number])[];
  /** How many of the three of you have woken up. */
  readonly kings: number;
  readonly letter: readonly string[];
  readonly won: string;
}
export const SALES: readonly Sale[] = [
  {
    id: 'camel', title: 'The first sale', purse: 36, lots: 4, kings: 1, room: [['ormerod', 48], ['colonel', 52]],
    goal: { id: 'camel', name: 'A camel', about: 'Three seats. Spits.' },
    letter: ['There’s a baby coming, and it’s a long way off. You’ve got a purse, one night and no camel.', 'The camel’s the last lot. Buy the others for less than they’re worth and the man at the back door gives you what they’re worth, so you’ll have more by the time you need it.', 'And everybody else has only got what’s on their knees. What they spend on a jug, they can’t spend on a camel.'],
    won: 'You’ve got a camel. It’s got you as well, by the sleeve.',
  },
  {
    id: 'star', title: 'The second sale', purse: 34, lots: 5, kings: 2, room: [['colonel', 58], ['pym', 56]],
    goal: { id: 'star', name: 'A star', about: 'One careful owner. Points at things.' },
    letter: ['Nobody’s got a map. There’s a star in the sale that’s meant to be good with directions.', 'Watch their faces. Everybody does something when they’re nearly out.'],
    won: 'One star. It’s pointing at the car park, but you’re sure it’ll settle down.',
  },
  {
    id: 'gold', title: 'The third sale', purse: 42, lots: 5, kings: 3, room: [['ormerod', 58], ['pym', 54], ['abner', 64]],
    goal: { id: 'gold', name: 'Gold', about: 'A lump. It’s what everybody gets everybody.' },
    letter: ['You can’t turn up to a baby with nothing. That’s one present each, and it’s Caspar’s turn first.', 'People who know about a thing bid on it like they know. If Miss Pym wants a picture, there might be something in it.'],
    won: 'Gold. Caspar’s kept the receipt.',
  },
  {
    id: 'incense', title: 'The fourth sale', purse: 47, lots: 6, kings: 3, room: [['ormerod', 60], ['dot', 48], ['grype', 62]],
    goal: { id: 'incense', name: 'Frankincense', about: 'Smells like church, or church smells like it.' },
    letter: ['There’s somebody new, with a telephone. He says he’s buying for a king. He won’t say which, but it isn’t one of you.', 'He keeps asking where you’re going.'],
    won: 'Frankincense. Melchior’s opened it already, and now you all smell of it.',
  },
  {
    id: 'myrrh', title: 'The fifth sale', purse: 49, lots: 6, kings: 3, room: [['ormerod', 58], ['abner', 60], ['dot', 50], ['grype', 68]],
    goal: { id: 'myrrh', name: 'Myrrh', about: 'Nobody knows. It comes in a nice pot.' },
    letter: ['Myrrh. Balthazar won’t be told.', 'Herod’s sent more money. If Mr Grype’s going to spend it, best he spends it on a harp.'],
    won: 'You’ve got the myrrh. Balthazar’s still explaining what it is.',
  },
  {
    id: 'stable', title: 'The last sale', purse: 47, lots: 7, kings: 3, room: [['colonel', 62], ['abner', 60], ['pym', 60], ['grype', 68]],
    goal: { id: 'stable', name: 'A stable, for the night', about: 'No star rating. Well, one. Straw included, and an ox.' },
    letter: ['This is as far as the star goes. It’s stopped over an auction.', 'There isn’t a room left in town, and the last lot’s a stable. Mr Grype wants it, to park in.', 'There’s a young couple standing at the back. They’ve got three shekels between them, and they’ve put their hands up for everything with a roof.'],
    won: '',
  },
];
export const LAST = SALES.length - 1;
/** After that, there’s always another sale. */
export const ANOTHER: Sale = {
  id: 'another', title: 'Another sale', purse: 48, lots: 7, kings: 3, room: [['ormerod', 60], ['abner', 60], ['dot', 50], ['grype', 66]],
  goal: { id: 'anything', name: 'Whatever’s under the cloth', about: 'It’s worth having. Probably.' },
  letter: ['You’re not going to be able to stop now, are you?', 'Go home with whatever’s under the cloth, and as much as you can on top.'],
  won: 'Under the cloth, there was another cloth. It’s a lovely one.',
};

/** What happens to the stable. */
export const ENDING = {
  won: ['The stable’s yours. Mr Grype’s gone outside to shout at a donkey.', 'The young couple at the back have sat down on their bags. She’s had a hand on her back all night, and he’s counting three shekels again in case there’s four.'],
  given: ['They try to give you the three shekels. You don’t take them.', 'And the star’s moved. It’s gone and stopped over the stable. It never was following the auction, it turns out. It was following them.', 'Caspar looks at the gold. Melchior looks at the frankincense. Balthazar looks at the myrrh.', '“I’ll wrap them,” says Balthazar.'],
} as const;
