import type { CardId } from './cards';
import type { KeepsakeId } from './keepsakes';

/** What somebody does when it is their turn. */
export interface Move {
  readonly name: string;
  /** Blows at the candle, this hard. */
  readonly huff?: number;
  readonly times?: number;
  readonly doubt?: number;
  /** Frost that comes back. */
  readonly freeze?: number;
  /** Adds to every huff from now on. */
  readonly cross?: number;
  readonly nuisance?: { readonly id: CardId; readonly n: number };
}

export type Quirk = 'corrects' | 'explains' | 'chatter' | 'rime' | 'deaf' | 'undertaker' | 'tantrum' | 'feast' | 'fines' | 'mirror';

type Said = readonly [string, ...string[]];
export interface Lines {
  readonly hello: string;
  readonly huff: Said;
  readonly doubt: Said;
  readonly fright: Said;
  readonly warm: Said;
  readonly faint: string;
  /** The last thing said, once the ice has gone. */
  readonly thaw: string;
  /** What became of them. */
  readonly after: string;
  /** If the candle goes out here. */
  readonly out: string;
}

export interface Miser {
  readonly name: string;
  readonly trade: string;
  readonly address: string;
  /** 1 for the first two calls, 2 for the next two, 3 for the two after, and 4 for the last. */
  readonly tier: 1 | 2 | 3 | 4;
  readonly frost: number;
  readonly nerve: number;
  readonly quirk?: Quirk;
  /** There are two of them. */
  readonly plural?: true;
  /** Played in order, round and round. */
  readonly moves: readonly [Move, ...Move[]];
  readonly gift?: KeepsakeId;
  readonly lines: Lines;
}

export const QUIRKS: Readonly<Record<Quirk, { readonly name: string; readonly about: string }>> = {
  tantrum: { name: 'Overtired', about: 'Faints easily, and each faint adds 2 to every huff.' },
  corrects: { name: 'Corrects you', about: 'Every third card you play in a turn gives her 4 Doubt.' },
  feast: { name: 'Eats in bed', about: 'If you have Shelter left over after his go, 4 Frost comes back.' },
  explains: { name: 'Explains everything', about: 'Two cards of the same colour in a row give him 3 Doubt.' },
  chatter: { name: 'Frighten each other', about: 'Their Fright never fades between turns.' },
  rime: { name: 'Frosts over', about: '4 Frost comes back on each of her goes, unless she has some Fright.' },
  deaf: { name: 'Deaf in one ear', about: 'Doesn’t hear the first Fright you give each turn.' },
  undertaker: { name: 'Has seen worse', about: 'Each Doubt soaks up 2 Fright instead of 1.' },
  fines: { name: 'Fines', about: 'Cards that cost nothing take 2 off your candle.' },
  mirror: { name: 'Old habits', about: 'The first card you play each turn gives him 3 Doubt.' },
};

const LIST = {
  pinch: {
    name: 'Mr Silas Pinch',
    trade: 'Landlord',
    address: '1 Skinflint Row',
    tier: 1,
    frost: 50,
    nerve: 10,
    moves: [
      { name: 'Huffs at your candle', huff: 7 },
      { name: 'Sends you a bill', huff: 4, nuisance: { id: 'bill', n: 1 } },
      { name: 'Pulls up the blanket', doubt: 6, huff: 3 },
    ],
    gift: 'rent',
    lines: {
      hello: 'A ghost? In my house? That’s an extra tenant, that is. That’s fourpence.',
      huff: ['Candles cost money!', 'Pfffff! That’s a farthing saved.', 'Put that light out. I’m not made of dark.'],
      doubt: ['You’re the drains. I’ve had letters about the drains.', 'It’s only the lodger. On stilts.'],
      fright: ['Is that chain fixed to anything? Is it a fixture?', 'That’s my floor you’re coming up through!'],
      warm: ['My mother let a room once. To a whole circus. She never charged the bear.', 'Stop that. It’s going all… stop it.'],
      faint: 'Oh! Oh, the *damages*…',
      thaw: 'Nine of them in the cellar. Nine! And the top floor empty. What have I been DOING?',
      after: 'has given the whole top floor to a family of nine, and lives in their hall. They’ve made him learn the names.',
      out: 'And you can leave by the wall you came in at.',
    },
  },
  percival: {
    name: 'Master Percival Stint',
    trade: 'Aged seven, lender of marbles',
    address: 'The Nursery, 4 Close Street',
    tier: 1,
    frost: 44,
    nerve: 7,
    quirk: 'tantrum',
    moves: [
      { name: 'Blows, with spit', huff: 5 },
      { name: 'Blows and blows', huff: 3, times: 3 },
      { name: 'Hides under the pillow', doubt: 7 },
    ],
    gift: 'toffee',
    lines: {
      hello: 'You owe me six marbles for coming in. It was three, but I saw you.',
      huff: ['I can blow out a hundred candles. I’m seven.', 'PFFFFTH!', 'It’s my dark and you can’t have any light in it!'],
      doubt: ['I can’t see you so you can’t see me.', 'Nurse says you’re cheese.'],
      fright: ['I’m not scared. YOU’RE scared.', 'Do the chain again. Don’t do the chain again.'],
      warm: ['Nobody comes when I have a party. It’s a penny to get in.', 'Is there really a boy who’s friends with everyone? What does he charge?'],
      faint: 'I’m just… having a lie… down…',
      thaw: 'I’ve got four hundred and eleven marbles and there’s nobody to play marbles with.',
      after: 'gave every boy in Close Street some marbles, and then lost the rest to them, fairly, by teatime. Best day of his life.',
      out: 'Now you owe me a candle.',
    },
  },
  frine: {
    name: 'Miss Prudence Frine',
    trade: 'Headmistress',
    address: 'Coldwater House, Rule Lane',
    tier: 1,
    frost: 50,
    nerve: 11,
    quirk: 'corrects',
    moves: [
      { name: 'Gives you a lecture', huff: 4, nuisance: { id: 'lecture', n: 1 } },
      { name: 'Snuffs, with the brass snuffer', huff: 9 },
      { name: 'Marks you down', doubt: 5, huff: 4 },
    ],
    gift: 'star',
    lines: {
      hello: 'You’re late. You’re also dead, which is no excuse.',
      huff: ['Lights out means lights out.', 'I shall count to three. Two. Three.', 'Do we float in corridors? We do not.'],
      doubt: ['A ghost is a noun. It’s not a visitor.', 'I don’t see a hand up.'],
      fright: ['I don’t care for your tone. It’s coming from the wardrobe.', 'That’s a very… very untidy face.'],
      warm: ['There was a girl who cried at half-term. I believe it was me.', 'They made me a card. I corrected the spelling.'],
      faint: 'Class… dismissed…',
      thaw: 'They stay here over Christmas because nobody sends for them. And I make them do Latin.',
      after: 'has cancelled Latin until Easter. There’s a slide on the main staircase now, and she went first.',
      out: 'See me in the morning. If you can.',
    },
  },
  suet: {
    name: 'Alderman Suet',
    trade: 'On eleven committees for the poor',
    address: 'Gravy Hall, Upper Crust',
    tier: 2,
    frost: 80,
    nerve: 12,
    quirk: 'feast',
    moves: [
      { name: 'Blows, through a mouthful', huff: 9 },
      { name: 'Offers you a bit of beef', huff: 5, nuisance: { id: 'beef', n: 2 } },
      { name: 'Has another chop', freeze: 6, doubt: 6 },
      { name: 'Belches', huff: 13 },
    ],
    gift: 'pie',
    lines: {
      hello: 'More of gravy than of grave about you, whatever you are. Pass the gravy.',
      huff: ['Hhhhrrrp! Pardon.', 'The poor? I had a meeting about them. There was a buffet.', 'It’s a very small flame. Is there any more of it?'],
      doubt: ['You’re a blot of mustard. A crumb of cheese.', 'I know a digestive complaint when I see one.'],
      fright: ['I’ve gone right off this chop.', 'My stomach’s dropped. That’s a long way for it to go.'],
      warm: ['We had one orange between six. We smelled it first. All of us. In turns.', 'Who’s that at the kitchen door? How long have they been there?'],
      faint: 'Not… on an empty…',
      thaw: 'Eleven committees! Eleven, and never once did anyone bring a SPOON to give away.',
      after: 'now holds all eleven committees in the soup kitchen, with sleeves rolled up. Nobody’s allowed to second a motion until they’ve washed a pot.',
      out: 'Ah well. Pudding.',
    },
  },
  sneep: {
    name: 'Professor Sneep',
    trade: 'Author of “There Is No Such Thing”, vols. I–IX',
    address: 'The Observatory, Reason Hill',
    tier: 2,
    frost: 65,
    nerve: 12,
    quirk: 'explains',
    moves: [
      { name: 'Takes a reading', doubt: 9 },
      { name: 'Blows, as an experiment', huff: 11 },
      { name: 'Repeats the experiment', huff: 5, times: 2, doubt: 4 },
    ],
    gift: 'mind',
    lines: {
      hello: 'How interesting. I appear to be asleep.',
      huff: ['Observe: the flame bends.', 'If it goes out, I was right.', 'I’ll need to repeat that. For the numbers.'],
      doubt: ['Marsh gas.', 'A trick of the light. And the dark.', 'Magnets, probably.'],
      fright: ['My hair’s standing up. Static!', 'I see. I see. I’d rather not see.'],
      warm: ['My brother believed in everything. He was much better company.', 'That’s not in volume four.'],
      faint: 'Further… research is… needed…',
      thaw: 'Nine volumes on what there isn’t! I never once wrote down what there IS.',
      after: 'is working on volume X, “There Might Be”. It has pictures, and his brother’s doing the colouring.',
      out: 'As I expected. Nothing there.',
    },
  },
  twins: {
    name: 'The Brothers Clutch',
    trade: 'Pawnbrokers, sharing one bed to save on sheets',
    address: 'Three Brass Balls, Hock Lane',
    tier: 2,
    frost: 86,
    nerve: 15,
    quirk: 'chatter',
    plural: true,
    moves: [
      { name: 'Blow, one after the other', huff: 6, times: 2 },
      { name: 'Argue about it', doubt: 6, cross: 1 },
      { name: 'Blow, both at once', huff: 12 },
      { name: 'Pawn your cuff-links', huff: 6, nuisance: { id: 'bill', n: 1 } },
    ],
    gift: 'mitten',
    lines: {
      hello: 'It’s for you. / It’s not, it’s for YOU.',
      huff: ['You blow it. / I blew last time.', 'Together! One, two… / You said on three!', 'We’ll give you fourpence for the candle.'],
      doubt: ['It’s Gerald, in a sheet. / WHO’S GERALD?', 'I’m not looking if you’re not looking.'],
      fright: ['Did you hear that? / That was my teeth. / Those are MY teeth.', 'Swap sides. / No.'],
      warm: ['You gave me your mitten once. / I charged you for it. / …You did.', 'Remember the sledge? / We sold the sledge.'],
      faint: 'After you. / No, after y—',
      thaw: 'We’ve still got it. The sledge. / I never sold it. / You never SOLD it?',
      after: 'handed everything back over the counter, no tickets needed. They go down Reason Hill on the sledge on Sundays, arguing about who steers.',
      out: 'That’s that. / Is it? / Go to sleep.',
    },
  },
  rime: {
    name: 'Lady Euphemia Rime',
    trade: 'Has not received visitors since 1809',
    address: 'The East Wing, Rime Park',
    tier: 3,
    frost: 100,
    nerve: 13,
    quirk: 'rime',
    moves: [
      { name: 'Lets in the cold', huff: 12 },
      { name: 'Does not know you', doubt: 9, huff: 5 },
      { name: 'Opens every window', huff: 6, times: 2 },
      { name: 'Turns her back', freeze: 8, cross: 1 },
    ],
    gift: 'violet',
    lines: {
      hello: 'One leaves a card. One waits a week. One is then not received.',
      huff: ['There is a draught. It’s mine.', 'I find sixty rooms quite cosy, with the doors shut.', 'You may go out. Both of you.'],
      doubt: ['I don’t believe we have been introduced.', 'I see nobody. I have seen nobody for years.'],
      fright: ['How dare you be behind me as well.', 'I felt that. I haven’t felt anything since the spring of 1809.'],
      warm: ['He was to come at Christmas. I kept the lamps lit until Easter.', 'There were violets. On the sill. In the snow.'],
      faint: 'How… common…',
      thaw: 'Sixty rooms, and I’ve been cold in every one. Open the doors. No, not to let it IN. To let them in.',
      after: 'has guests in fifty-nine rooms. The sixtieth is full of violets, and she’s learning to skate, badly, on what used to be her manner.',
      out: 'The footman will show you nothing.',
    },
  },
  colonel: {
    name: 'Colonel Blunderbore',
    trade: 'Retired. Still shouting',
    address: 'The Old Battery, Cannon Street',
    tier: 3,
    frost: 92,
    nerve: 14,
    quirk: 'deaf',
    moves: [
      { name: 'Loads', doubt: 7, cross: 1 },
      { name: 'Fires', huff: 14 },
      { name: 'Fires at will', huff: 5, times: 3 },
    ],
    gift: 'trumpet',
    lines: {
      hello: 'WHO GOES THERE? SPEAK UP! NOBODY SPEAKS UP!',
      huff: ['FIRE!', 'THAT’S FOR THE ARTILLERY!', 'NO LIGHTS AFTER TEN! THEY’LL SEE US FROM FRANCE!'],
      doubt: ['GOAT, IS IT? WHAT? COAT?', 'I’VE SEEN BIGGER GHOSTS THAN YOU IN MY SOUP!'],
      fright: ['What was that? No. The quiet thing. Behind the loud thing.', 'STEADY, BLUNDERBORE. STEADY.'],
      warm: ['They stopped, you know. One Christmas. Both sides. Somebody had a ball.', 'I never wrote to his mother. I wrote it. I never sent it.'],
      faint: 'MAN DOWN!',
      thaw: 'I’ve been shouting so I wouldn’t hear how quiet it is. Write this down. No. I’ll write it.',
      after: 'posted forty-one letters on Christmas morning, and had thirty-nine answers. He reads them aloud. The street has asked him to use his indoor voice, and he’s trying.',
      out: 'LIGHTS OUT! GOOD MAN!',
    },
  },
  mould: {
    name: 'Mr Ezra Mould',
    trade: 'Undertaker, by the yard',
    address: 'Mould & Nobody, Damp Court',
    tier: 3,
    frost: 104,
    nerve: 13,
    quirk: 'undertaker',
    moves: [
      { name: 'Measures you', doubt: 6, huff: 8 },
      { name: 'Draws the curtains', huff: 13 },
      { name: 'Reads you the small print', huff: 5, nuisance: { id: 'humbug', n: 2 } },
      { name: 'Shuts the lid', huff: 8, times: 2 },
    ],
    gift: 'plume',
    lines: {
      hello: 'Marley. Seven years dead, and you never paid extra for the handles.',
      huff: ['All flames go out, sir. I’ve a leaflet.', 'Five foot nine, I’d say. Less the glow.', 'Dark wood, dark lining, dark. It’s very popular.'],
      doubt: ['Seen worse. Buried worse.', 'You’d be surprised what sits up. It’s only gas.'],
      fright: ['That’s new. I don’t like new.', 'Whose is the small one? I never sold a small one.'],
      warm: ['There was singing at my father’s. I’d never heard anyone sing at one. I sent them out.', 'Nobody’s ever been pleased to see me. Not one time.'],
      faint: 'Oh good. A lie… down…',
      thaw: 'I’ve tucked in half this town, and I never said goodnight to any of them.',
      after: 'has taken the black off the horses. They have bells on. He does weddings now, and he cries at every one.',
      out: 'Quiet, wasn’t it? They mostly are.',
    },
  },
  dredge: {
    name: 'Mrs Honoria Dredge',
    trade: 'Private librarian. Shush',
    address: 'The Reading Room, Whisper Passage',
    tier: 3,
    frost: 108,
    nerve: 14,
    quirk: 'fines',
    moves: [
      { name: 'Says shush', huff: 12 },
      { name: 'Looks you up', doubt: 10 },
      { name: 'Says SHUSH', huff: 9, cross: 1 },
      { name: 'Stamps you', huff: 7, nuisance: { id: 'lecture', n: 2 } },
    ],
    gift: 'ticket',
    lines: {
      hello: 'You’re eleven years overdue.',
      huff: ['Shush.', 'Naked flames are not permitted. Nor are clothed ones.', 'That’s tuppence for breathing. I see. Then it’s tuppence for not.'],
      doubt: ['Ghosts are upstairs, under Fiction.', 'I’ve read this one. It’s the cheese.'],
      fright: ['Somebody’s turned a page. There’s nobody there to turn a page.', 'You’re not in the catalogue. You’re in the CORNER.'],
      warm: ['My sister did the voices. All of them. Even the dragon’s wife.', 'I locked it up so nobody would crease it. Nobody’s creased it. Nobody’s read it.'],
      faint: 'Closing… time…',
      thaw: 'Eleven thousand books, and the only sound in here is me. Shushing. At nobody.',
      after: 'has thrown the doors open and the fines out. Story hour’s at four. She does all the voices, and the dragon’s wife brings the house down.',
      out: 'Shhhhh.',
    },
  },
  marley: {
    name: 'Jacob Marley',
    trade: 'Of Scrooge and Marley. You',
    address: 'The last name on the list',
    tier: 4,
    frost: 170,
    nerve: 15,
    quirk: 'mirror',
    moves: [
      { name: 'Swings the cash-boxes', huff: 13 },
      { name: 'Adds it all up again', doubt: 8, cross: 1 },
      { name: 'Drags the whole chain', huff: 5, times: 3 },
      { name: 'Says it’s too late', huff: 8, nuisance: { id: 'humbug', n: 1 } },
      { name: 'Locks another lock', freeze: 7, doubt: 7 },
    ],
    lines: {
      hello: 'You’ve saved everybody else on the list. Did you never read to the bottom?',
      huff: ['No rest. No peace. That was the arrangement.', 'I made it link by link. I’m not leaving it here.', 'Seven years, and you think one night will do it?'],
      doubt: ['We both know what we did.', 'You’re only being kind because you’re frightened.'],
      fright: ['Don’t. I know how that one goes. I invented it.', 'Is that what it’s like? From this side?'],
      warm: ['You sat beside him. All those Christmases. You never said a word about it being you who asked.', 'It’s lighter. Why’s it lighter?'],
      faint: 'Oh, to be… really… asleep…',
      thaw: 'Is it allowed? Just putting it down?',
      after: '',
      out: 'Same time next year, then.',
    },
  },
} as const satisfies Record<string, Miser>;

export type MiserId = keyof typeof LIST;
export const MISERS: Readonly<Record<MiserId, Miser>> = LIST;
export const MISER_IDS = Object.keys(LIST) as MiserId[];
export const isMiser = (id: unknown): id is MiserId => typeof id === 'string' && Object.hasOwn(LIST, id);
export const ofTier = (tier: number): MiserId[] => MISER_IDS.filter((id) => MISERS[id].tier === tier);
