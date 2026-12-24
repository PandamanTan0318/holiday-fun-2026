import type { Daft } from './daft';
import { fits, HOW, THINGS, understand, write, type Saying, type Token, type Word } from './tongue';

export type State = Readonly<Record<string, number>>;
/** One thing that happens: somebody says something, or something’s done, or both. */
export interface Line {
  readonly who?: string;
  readonly say?: string;
  readonly act?: string;
  /** How things look while it’s happening, if that isn’t how they end up. */
  readonly look?: State;
}
export interface Answer {
  readonly set?: State;
  readonly lines: readonly Line[];
  readonly daft?: Daft;
  /** Which line things change on. It’s the last one, unless this says so. */
  readonly from?: number;
}
interface Rule {
  readonly when?: (state: State) => boolean;
  readonly say: string | readonly string[];
  readonly then: (state: State, saying: Saying) => Answer;
}
export interface Hint {
  readonly nudge: string;
  readonly answer: string;
}
export interface Place {
  readonly id: string;
  readonly name: string;
  readonly start: State;
  readonly arrive: string;
  /** Who answers, when it could be anybody. */
  readonly host: string;
  /** What there is to talk about, and how many. */
  readonly has: (state: State) => Partial<Record<Word, number>>;
  /** Patterns that are so, beyond how many there are of anything. */
  readonly so: (state: State) => readonly string[];
  /** What you get for pointing at something. */
  readonly taps: (state: State) => Readonly<Record<string, readonly Line[]>>;
  readonly rules: readonly Rule[];
  readonly done: (state: State) => boolean;
  readonly hint: (state: State) => Hint;
  /** The last thing anybody says to you here. */
  readonly leave: readonly Line[];
}

const times = (word: Word, count: number): string => Array<string>(Math.max(0, count)).fill(word).join(' ');
const of = (saying: Saying, word: Word): number => saying.count[word]?.count ?? 0;
const say = (who: string, words: string, act?: string): Line => ({ who, say: words, act });
const act = (words: string): Line => ({ act: words });

const CHIMNEY = say('chimney', 'ho ho ho!', 'It’s coming from a chimney at the top of the village.');

const halt: Place = {
  id: 'halt',
  name: 'The halt',
  start: { found: 0 },
  arrive: 'It’s the wrong stop, and the train’s gone. A child has three pens, and is upset about the third. Tap anything to ask about it.',
  host: 'child',
  has: ({ found }) => ({ nonny: 2 + found!, nowell: 1 }),
  so: () => [],
  taps: ({ found }) => ({
    child: [found ? say('child', 'nonny nonny nonny!', 'The child counts the pens on three fingers.') : say('child', 'nonny. nonny. fa nonny!', 'The child points at the first pen, and the second pen, and wails at the third.')],
    'goat-1': [say('child', 'hey nonny.', 'The child points.')],
    'goat-2': [say('child', 'hey nonny.', 'The child points again.')],
    'goat-3': [say('child', 'nonny!', 'The child hugs it. It eats some of the child’s hat.')],
    pen: [say('child', 'fa nonny!')],
    horns: [say('child', 'nowell.', 'The child’s looked, and can only see a heap. You’re taller, and can see horns.')],
    snowman: [say('child', 'hey nowell!', 'The child points, in case you’d missed it.')],
    swept: [say('child', 'fa nowell.', 'The child’s proud of this. It took all morning.')],
    sky: [say('child', 'nowell nowell nowell nowell!', 'It’s falling faster than anyone can count it.')],
    chimney: [CHIMNEY],
  }),
  rules: [
    {
      when: ({ found }) => !found,
      say: 'hey nonny',
      then: () => ({
        set: { found: 1 },
        lines: [
          say('child', 'nonny…?', 'The child looks where you’re pointing.'),
          say('child', 'hey nonny nonny nonny!', 'Out comes a goat, chewing somebody’s scarf. The child counts all three of them, twice.'),
        ],
      }),
    },
    { say: 'nonny~', then: () => ({ daft: 'big-goat', lines: [say('child', 'nonny~…?', 'You’ve described a goat the size of a station.'), say('child', 'fa nonny~. nonny.', 'The child holds a hand at goat height, kindly.')] }) },
    { say: ['fa nowell', 'fa nowell~'], then: () => ({ daft: 'no-snow', lines: [say('child', 'nowell.', 'The child puts some down your collar, to help.')] }) },
    { say: ['hey nowell', 'hey nowell~'], then: () => ({ daft: 'show-snow', lines: [say('child', 'nowell.', 'The child looks at the snow, and then for a long time at you.')] }) },
  ],
  done: ({ found }) => found === 1,
  hint: () => ({ nudge: 'There’s a pair of horns behind the last pen. The child can’t see them, so tell the child where to look.', answer: 'Say “hey nonny”.' }),
  leave: [say('child', 'hey! ho ho ho.', 'The child tugs your sleeve and points up at the chimney, as if you’d come about it.'), CHIMNEY],
};

const WANTED = { pan: 2, pat: 1 } as const;
const bakery: Place = {
  id: 'bakery',
  name: 'The bakery',
  start: { open: 0, pan: 0, pat: 0, done: 0 },
  arrive: 'The child’s given you a slate with some shopping drawn on it. The bakery has other ideas.',
  host: 'baker',
  has: ({ open }): Partial<Record<Word, number>> => (open ? { pan: 3, pat: 3 } : {}),
  so: ({ open }) => (open ? ['ding+', 'fa dong+'] : ['dong+', 'fa ding+']),
  taps: ({ open, done }) => ({
    'window-1': [say('baker', 'ding.', open ? 'The baker leans over and shows you it swinging.' : 'A voice from inside. The cat looks out.')],
    'window-2': [say('baker', 'dong.', open ? 'The baker rattles it. It doesn’t move.' : 'A voice from inside. You push, and nothing moves.')],
    door: [open ? say('baker', 'ding!', 'The baker waves you in with a whole arm.') : say('baker', 'dong!', 'A voice from inside. You push, and nothing moves.')],
    baker: [say('baker', 'hey pan! hey pat!', 'The baker pats the loaves, and then the butter.')],
    loaf: [say('baker', 'pan.')],
    big: [say('baker', 'pan~!', 'The longer the baker says it, the wider the arms go.')],
    butter: [say('baker', 'pat.')],
    customer: [say('customer', 'tra pan pan.', 'The baker hands over two loaves.'), say('customer', 'tra pat.', 'And a butter. Off they go into a basket.')],
    slate: [act(done ? 'Two loaves and a butter. All ticked off.' : 'A drawing of two loaves and one butter.')],
  }),
  rules: [
    { when: ({ open }) => !open, say: ['ding+', 'ding~', 'tra ding+', 'fa dong+'], then: () => ({ set: { open: 1 }, lines: [say('baker', 'ding!', 'The door flies open. It’s warm, and it smells of bread.')] }) },
    { when: ({ open }) => !open, say: ['dong', 'fa ding'], then: () => ({ lines: [say('baker', 'dong.', 'It’s nice to agree on something. It’s still not letting you in.')] }) },
    { when: ({ open }) => !open, say: ['tra pan*', 'tra pat*', 'tra pan* pat*', 'pan*', 'pat*', 'pan* pat*'], then: () => ({ lines: [say('baker', 'dong!', 'A voice from inside. Nobody’s serving through that.')] }) },
    { when: ({ open }) => open === 1, say: 'dong', then: (state) => ({ lines: [{ who: 'baker', say: 'dong?', act: 'The baker shuts the door in your face, to see if that’s what you meant.', look: { ...state, open: 0 } }, say('baker', 'ding!', 'It wasn’t. The door’s open again.')] }) },
    { when: ({ open }) => open === 1, say: ['tra pan~', 'pan~'], then: () => ({ daft: 'big-loaf', lines: [say('baker', 'pan~!', 'It takes both of you to lift it. You can’t get it through the door, so it goes back.')] }) },
    { when: ({ open }) => open === 1, say: 'fa pan*', then: () => ({ daft: 'no-bread', lines: [say('baker', 'fa pan…?', 'The baker turns round, sees the bread, and has to sit down.'), say('baker', 'hey pan pan pan!')] }) },
    {
      when: ({ open }) => open === 1,
      say: ['tra pan+', 'tra pat+', 'tra pan+ pat+'],
      then: (state, saying) => {
        const [pan, pat] = [of(saying, 'pan'), of(saying, 'pat')];
        const words = [times('pan', pan), times('pat', pat)].filter(Boolean).join(' ');
        if (state.done) return { lines: [say('baker', `${words}!`, 'The baker’s happy to go on all day. You’ve nowhere to put it.')], ...(pan > 5 && { daft: 'avalanche' as const }) };
        if (pan > 5) return { daft: 'avalanche', set: { pan: 0, pat: 0 }, lines: [say('baker', `${words}!`, `${pan} loaves come down on you at once. You give them back, one at a time.`)] };
        const basket = { pan: state.pan! + pan, pat: state.pat! + pat };
        if (basket.pan > WANTED.pan || basket.pat > WANTED.pat) return { set: { pan: 0, pat: 0 }, lines: [say('baker', `${words}!`, 'That’s more than there is on the slate. You hand it all back, and the baker starts again.')] };
        if (basket.pan === WANTED.pan && basket.pat === WANTED.pat) return { set: { ...basket, done: 1 }, lines: [say('baker', `${words}!`, 'That’s what’s on the slate. The baker won’t take any money, and looks at yours with interest.')] };
        return { set: basket, lines: [say('baker', `${words}.`, 'It goes in your basket. There’s more on the slate.')] };
      },
    },
    { when: ({ open }) => open === 1, say: ['pan+', 'pat+', 'pan+ pat+'], then: (_, saying) => ({ lines: [say('baker', `hey ${[times('pan', Math.min(3, of(saying, 'pan'))), times('pat', Math.min(3, of(saying, 'pat')))].filter(Boolean).join(' ')}!`, 'The baker’s glad you’ve noticed, and doesn’t give you any.')] }) },
  ],
  done: ({ done }) => done === 1,
  hint: ({ open, pan, pat }) =>
    open
      ? { nudge: pan || pat ? 'Look at the slate, and then in your basket. Ask for what’s missing.' : 'Point at the customer, and listen to how it’s done. Then look at your slate.', answer: `Say “tra ${[times('pan', WANTED.pan - pan!), times('pat', WANTED.pat - pat!)].filter(Boolean).join(' ')}”.` }
      : { nudge: 'One window’s open and one isn’t. Point at both, then tell the door which you’d like it to be.', answer: 'Say “ding”.' },
  leave: [say('baker', 'hey! ho ho ho!', 'The baker takes you to the window and points at the chimney, and then at you, and raises both eyebrows.')],
};

const hill: Place = {
  id: 'hill',
  name: 'The hill',
  start: { sledge: 0, goat: 0, legs: 0 },
  arrive: 'Everything that can go into the snow has. Two people have brought a rope, and they’d like to be told what to pull.',
  host: 'team',
  has: () => ({ nonny: 2, nowell: 1 }),
  so: ({ sledge, goat, legs }) => ['nonny fa ho', ...(goat ? ['nonny nonny fa ho', 'nonny nonny fa ho ho'] : []), ...(sledge && goat && legs === 2 ? ['fa ho+'] : []), ...(sledge && !goat && !legs ? ['ho ho ho'] : [])],
  taps: ({ sledge, goat, legs }) => ({
    team: [say('team', 'ho…?', sledge && goat && legs === 2 ? 'They’re almost disappointed.' : 'They hold up the rope, and look round for something to pull.')],
    sledge: [sledge ? say('sledge', 'fa ho!', 'It goes back and forth. It’s a joy to watch.') : say('sledge', 'ho!', 'It won’t go back or forth.')],
    'goat-1': [say('team', 'nonny. fa ho.', 'It walks off to show you.')],
    'goat-2': [goat ? say('team', 'nonny. fa ho!', 'It’s looking at the hedge again.') : say('sledge', 'nonny ho.', 'Its head went through the hedge. Its horns won’t go back. The people with the rope can’t see it from there.')],
    slider: [say('slider', 'fa ho~!', 'Nothing could stop this one.')],
    legs: [legs === 2 ? say('legs', 'fa ho! fa ho!', 'They shake your hand. They’re full of snow.') : say('legs', legs ? 'ho!' : 'ho! ho!', legs ? 'Two boots in the air. One voice.' : 'Four boots in the air. Two voices.')],
    snow: [say('team', 'nowell.')],
  }),
  rules: [
    { when: ({ goat }) => !goat, say: ['nonny ho', 'nonny ho~', 'tra nonny ho'], then: () => ({ set: { goat: 1 }, lines: [say('team', 'nonny ho!', 'They run round the hedge and pull.'), say('team', 'nonny fa ho!', 'It comes out backwards with a noise like a cork. The goat isn’t grateful.')] }) },
    {
      when: ({ legs }) => legs! < 2,
      say: ['ho ho', 'lullay lullay ho ho'],
      then: ({ legs }) =>
        legs
          ? { set: { legs: 2 }, lines: [say('team', 'fa ho ho. ho.', 'They hold up one finger. They pull that one out all the same.')] }
          : { set: { legs: 2 }, lines: [say('team', 'ho ho!', 'One on each rope end.'), say('legs', 'fa ho! fa ho!', 'Two people come out of the drift, and thank each other.')] },
    },
    {
      say: 'ho',
      then: (state): Answer => {
        if (!state.sledge) return { set: { sledge: 1 }, lines: [say('team', 'ho!', 'They go for the nearest thing, which is the sledge.'), say('sledge', 'fa ho!', 'Off it goes.')] };
        if (state.legs! < 2) return { from: 0, set: { legs: state.legs! + 1 }, lines: [say('team', 'ho!', 'They pull out one person.'), ...(state.legs ? [] : [say('legs', 'ho!', 'There’s still somebody in there.')])] };
        return state.goat ? { lines: [say('team', 'fa ho!', 'They’ve checked. Everything moves.')] } : { lines: [say('team', 'ho…?', 'They turn round twice. They can’t see anything.')] };
      },
    },
    { when: ({ sledge, legs }) => !sledge && !legs, say: 'ho ho ho', then: () => ({ set: { sledge: 1, legs: 2 }, lines: [say('team', 'ho. ho. ho!', 'A sledge, and two people. They count them out as they go.')] }) },
    { when: ({ legs }) => !legs, say: 'ho ho ho ho', then: () => ({ lines: [say('team', 'fa ho ho ho ho. ho ho.', 'They don’t count boots. They count people.')] }) },
    { when: ({ sledge, goat, legs }) => !sledge || !goat || legs! < 2, say: ['fa ho', 'fa ho ho', 'fa ho ho ho'], then: () => ({ daft: 'nothing-stuck', lines: [say('team', 'fa ho?', 'They start to roll up the rope. Something thumps, somewhere out of sight, and they stop.')] }) },
    { say: ['nowell ho', 'nowell ho~'], then: () => ({ daft: 'snow-stuck', lines: [say('team', 'nowell ho…?', 'They give it a pull. A great deal of it comes down on all three of you.'), say('team', 'nowell fa ho.')] }) },
    { say: 'ho~', then: () => ({ daft: 'very-stuck', lines: [say('team', 'ho~?', 'They send for a longer rope.')] }) },
  ],
  done: ({ sledge, goat, legs }) => sledge === 1 && goat === 1 && legs === 2,
  hint: ({ sledge, goat, legs }) =>
    legs! < 2
      ? legs
        ? { nudge: 'There’s still somebody upside down in the snow.', answer: 'Say “ho”.' }
        : { nudge: 'Four boots are sticking up. How many people is that? Say the word once for each of them.', answer: 'Say “ho ho”.' }
      : goat
        ? sledge
          ? { nudge: 'Nothing’s left to pull.', answer: 'Go on up the hill.' }
          : { nudge: 'That sledge hasn’t moved yet. What did they say it was?', answer: 'Say “ho”.' }
        : { nudge: 'They can’t see through the hedge. Point at the goat with its head in it, and pass it on.', answer: 'Say “nonny ho”.' },
  leave: [say('team', 'hey! ho ho ho!', 'They show you the rope, and point at the chimney. It’s much too far down for a rope.'), CHIMNEY],
};

const square: Place = {
  id: 'square',
  name: 'The square',
  start: { lit: 0, sung: 0 },
  arrive: 'The choir’s out. So are the braziers, or one of them is. Somebody’s watching from a window with a pillow over each ear.',
  host: 'conductor',
  has: ({ lit }) => ({ fum: 2 + lit!, la: 3, wassail: 1, nowell: 1 }),
  so: () => [],
  taps: ({ lit, sung }) => ({
    'fire-1': [say('keeper', 'fum.')],
    'fire-2': [say('keeper', 'fum.')],
    'fire-3': [lit ? say('cold', 'fum!') : say('cold', 'fa fum.', 'There’s nothing in it but snow.')],
    keeper: [say('keeper', lit ? 'fum fum fum!' : 'fum fum.', lit ? 'All three, and pleased with every one of them.' : 'Holding a torch, and waiting to be asked.')],
    cold: [lit ? say('cold', 'fum!', 'Thawing nicely.') : say('cold', 'fa fum…', 'Too cold to ask for anything. Perhaps you could.')],
    singer: [say('singer', 'la.', 'And very well done too.')],
    duet: [say('duet', 'la. la.', 'One each. Neither was listening to the other.')],
    conductor: [sung! >= 2 ? say('conductor', 'la la!', 'The conductor bows to you, twice.') : sung ? say('conductor', 'la! tra la!', 'That’s one down. The conductor holds up one more finger.') : say('conductor', 'tra la la!', 'The conductor points the stick at you, and holds up two fingers.')],
    barrel: [say('keeper', 'wassail.', 'It’s hot, and it’s mostly apples.')],
    window: [say('window', 'fa la!', 'Then the window shuts. Then it opens again, to see if that worked.')],
  }),
  rules: [
    { when: ({ lit }) => !lit, say: ['tra fum+', 'tra fum~'], then: () => ({ set: { lit: 1 }, lines: [say('keeper', 'fum!', 'The torch goes across the square at a run.'), say('cold', 'fum fum fum!', 'Now there are three. Somebody’s nose goes back to the right colour.')] }) },
    { when: ({ lit }) => !lit, say: 'fa fum', then: () => ({ lines: [say('keeper', 'fa fum.', 'A nod at the third brazier. It’s a shame. Nobody’s asked for anything, though.')] }) },
    {
      when: ({ sung }) => sung! < 2,
      say: 'la+',
      then: ({ sung }, saying) => {
        const count = of(saying, 'la');
        const total = sung! + count;
        if (total === 1) return { set: { sung: 1 }, lines: [say('conductor', 'la! tra la.', 'You sing a song. The conductor holds up one more finger.')] };
        const angry = say('window', 'fa la la la la, la la la la!', 'The window bangs open. The pillow hits the conductor.');
        if (total === 2) return { set: { sung: 2 }, lines: [say('conductor', 'la la!', `You sing ${count === 1 ? 'the other one' : 'two songs'}. You’re in the choir.`), angry] };
        return { set: { sung: 2 }, lines: [say('conductor', `fa ${times('la', Math.min(total, 9))}. la la!`, 'Two was plenty, but you’d started. You’re in the choir.'), angry] };
      },
    },
    { say: 'la~', then: ({ sung }) => ({ daft: 'long-note', set: { sung: sung! }, lines: [say('window', 'fa la~!', 'You hold it until a tile comes off a roof. The choir’s impressed. The window isn’t.')] }) },
    { say: ['tra wassail', 'tra wassail~', 'tra wassail wassail'], then: () => ({ daft: 'cider', lines: [say('keeper', 'wassail!', 'You’re given a cup of it. You can feel your ears again.')] }) },
    { say: ['fa la', 'fa la+', 'fa la~'], then: () => ({ daft: 'hush', lines: [say('conductor', 'fa la…?', 'The choir stops. Snow lands on things. It’s beautiful.'), say('window', 'hey! tra wassail!', 'You’re pointed at from the window. That’s a drink for you.')] }) },
  ],
  done: ({ lit, sung }) => lit === 1 && sung! >= 2,
  hint: ({ lit, sung }) =>
    lit
      ? { nudge: 'The conductor’s asking you for something. Count the fingers, and then just do it.', answer: `Say “${sung ? 'la' : 'la la'}”.` }
      : { nudge: 'Somebody has a fire that’s out, and somebody has a torch. Ask, the way the customer asked at the bakery.', answer: 'Say “tra fum”.' },
  leave: [say('keeper', 'fum fum fum. ho ho ho!', 'You’re shown the three fires, and then the chimney that hasn’t got one.')],
};

const nursery: Place = {
  id: 'nursery',
  name: 'The nursery',
  start: { shut: 0, up: 1 },
  arrive: 'It’s long past bedtime for one of these two. There’s a choir under the window, and you’ve got a fair idea who joined it.',
  host: 'parent',
  has: ({ shut }): Partial<Record<Word, number>> => ({ lullay: 2, ...(shut ? {} : { la: 3 }) }),
  so: ({ shut, up }) => [shut ? 'dong+' : 'ding+', shut ? 'fa ding+' : 'fa dong+', 'lully', ...(up ? ['fa lully', 'lullay fa lully'] : ['lullay lullay lully', 'lullay lullay lully lully', 'lully lully']), ...(up! < 2 ? ['lullay lully'] : ['lullay lullay fa lully', 'lullay lullay fa lully lully', 'fa lully lully'])],
  taps: ({ shut, up }) => ({
    window: [shut ? say('parent', 'dong.', 'You can still see their mouths going.') : say('parent', 'ding…', 'It’s been open since the hinge froze. In comes the choir.'), ...(shut ? [] : [say('window', 'la! la! la!')])],
    child: [up ? say('child', 'tra la!', shut ? 'The child sits up straight, and waits.' : 'The child’s asking you. You couldn’t be heard over that lot.') : say('parent', 'lullay lully.', 'Out like a candle.')],
    cradle: [up! > 1 ? say('parent', 'lullay fa lully!', 'Everyone in the cradle is wide awake.') : say('parent', 'lullay lully.', 'The parent says it in a whisper.')],
    cat: [say('parent', 'lully.', 'Nobody’s ever seen it do anything else.')],
    parent: [up ? say('parent', up > 1 ? 'lullay lullay fa lully.' : 'lullay lully. lullay fa lully.', up > 1 ? 'Both of them. The parent slides down the wall.' : 'A nod at the cradle, and a long look at the bed.') : say('parent', 'lullay lullay lully.')],
  }),
  rules: [
    { when: ({ shut }) => !shut, say: ['dong+', 'tra dong+', 'fa ding+', 'dong~'], then: () => ({ from: 0, set: { shut: 1 }, lines: [say('parent', 'dong!', 'You both lean on it, and it shuts. It’s suddenly very quiet.'), say('child', 'tra la!')] }) },
    { when: ({ shut }) => !shut, say: ['la*'], then: () => ({ lines: [say('child', 'la…?', 'The child cups an ear. You can’t be heard over the choir.')] }) },
    { when: ({ shut }) => !shut, say: 'fa la*', then: () => ({ lines: [say('parent', 'fa la!', 'You shout it out of the window together. They think it’s a request.'), say('window', 'la! la! la!')] }) },
    {
      when: ({ up }) => up! > 0,
      say: 'la+',
      then: ({ up }, saying) => {
        const count = of(saying, 'la');
        if (count === up) return { set: { up: 0 }, lines: [say('parent', 'lullay lullay lully.', up === 1 ? 'You sing one song, very softly. By the last verse nobody’s listening.' : 'One each. That does it.')] };
        if (count < up!) return { set: { up: 1 }, lines: [say('parent', 'lullay lully. lullay fa lully.', 'One song, and one of them’s gone. The other’s still waiting.')] };
        return { set: { up: 2 }, lines: [say('parent', 'fa lully! lullay lullay fa lully!', 'The first song did it. The next one woke them both up.')] };
      },
    },
    { when: ({ up }) => !up, say: 'la+', then: () => ({ lines: [say('parent', 'fa la!', 'It’s said without any sound at all, from very close to your face.')] }) },
    { when: ({ shut }) => shut === 1, say: ['ding', 'ding~'], then: (state) => ({ daft: 'draught', lines: [{ who: 'window', say: 'la la la la la la la!', act: 'They’ve been waiting out there with their mouths open.', look: { ...state, shut: 0 } }, say('parent', 'dong! dong!')] }) },
    { when: ({ shut }) => shut === 1, say: 'la~', then: () => ({ daft: 'lullaby', lines: [say('parent', 'fa la~…', 'You sing all nineteen verses. The parent’s asleep standing up. The cat hasn’t moved. The child knows all the words now.')] }) },
    { say: ['nonny+', 'nonny+ lully+', 'nonny+ fa lully+', 'fa nonny+ lully+'], then: ({ up }, saying) => ({ daft: 'goats', lines: [up ? say('child', `${times('nonny', Math.min(8, of(saying, 'nonny') + 1))}!`, 'A goat goes past the window, and then another. The child was nearly asleep, and is now counting.') : say('parent', 'fa nonny. lully!', 'A goat goes past the window. The parent draws the curtain on it, very slowly, in case it’s catching.')] }) },
    { when: ({ up }) => up! > 0, say: ['lully', 'tra lully', 'lullay lully'], then: () => ({ lines: [say('child', 'fa lully.', 'It was worth asking.')] }) },
  ],
  done: ({ shut, up }) => shut === 1 && up === 0,
  hint: ({ shut, up }) =>
    shut
      ? { nudge: up! > 1 ? 'Now there are two of them awake, and they’d like one each.' : 'The child’s asking for one of something. One, mind.', answer: up! > 1 ? 'Say “la la”.' : 'Say “la”.' }
      : { nudge: 'Nobody can sleep through that choir. You’ve met a window like this at the bakery, and one that wasn’t.', answer: 'Say “dong”.' },
  leave: [say('parent', 'ho ho ho…', 'The parent whispers it, and points at the wall. If you listen, you can hear it in here too.')],
};

const kitchen: Place = {
  id: 'kitchen',
  name: 'The kitchen',
  start: { out: 0, dinner: 0 },
  arrive: 'Dinner’s late. The oven isn’t lit yet, but it’s the warmest place in the village, and somebody’s got into it first.',
  host: 'cook',
  has: ({ dinner }) => ({ gloria: 2, excelsis: 2, pan: 1, ...(dinner ? {} : { hosanna: 1 }) }),
  so: ({ out, dinner }) => ['gloria~', 'pan+ in excelsis', 'fa gloria in excelsis', ...(out ? ['fa gloria~ in excelsis', 'fa gloria gloria in excelsis'] : ['gloria~ in excelsis']), ...(dinner ? ['hosanna* in excelsis', 'hosanna*'] : ['fa hosanna* in excelsis'])],
  taps: ({ out, dinner }) => ({
    goose: [out ? say('cook', 'gloria~.', 'It’s sulking. It takes up most of a wall.') : say('cook', 'gloria~ in excelsis!', 'The cook’s tried pushing. The goose has tried pushing back.')],
    gosling: [say('cook', 'gloria.', 'It hasn’t done anything.')],
    potatoes: [dinner ? act('Only the peelings. The goose has first refusal.') : say('cook', 'hosanna.', 'Peeled, and ready to go.')],
    oven: [out ? (dinner ? say('cook', 'hosanna in excelsis!', 'You’re not to open it.') : say('cook', 'excelsis.', 'It’s empty now, apart from feathers.')) : say('cook', 'excelsis! gloria~ in excelsis!')],
    stove: [say('cook', 'pan in excelsis.', 'The little one’s spoken for.')],
    recipe: [act('A drawing of the big oven, with potatoes in it. There’s no goose in the drawing. The goose has seen the drawing.')],
    cook: [dinner ? say('cook', 'hosanna in excelsis!') : out ? say('cook', 'hosanna…?', 'The cook looks at the potatoes, and the oven, and you. Somebody needs to say it.') : say('cook', 'fa gloria~ in excelsis!', 'It’s been said a few times already. The goose only listens to strangers.')],
  }),
  rules: [
    { when: ({ out }) => !out, say: ['fa gloria~ in excelsis', 'gloria~ fa in excelsis'], then: () => ({ from: 0, set: { out: 1 }, lines: [say('goose', 'fa gloria~ in excelsis…', 'The goose looks at you. It gets out one foot at a time, and it takes its time over each of them.'), say('cook', 'hosanna! hosanna!', 'The cook’s already got the tray.')] }) },
    { when: ({ out }) => !out, say: 'fa gloria in excelsis', then: () => ({ lines: [say('gosling', 'fa gloria in excelsis!', 'The little one’s hurt. It’s been on this stool all day.'), say('cook', 'gloria~!', 'The cook points at the other one, with both arms.')] }) },
    { when: ({ out }) => !out, say: ['gloria~ in excelsis'], then: () => ({ lines: [say('cook', 'gloria~ in excelsis!', 'The cook knows. The whole village knows. They can be heard shouting it from the road.')] }) },
    { when: ({ out }) => !out, say: 'gloria in excelsis', then: () => ({ lines: [say('cook', 'fa gloria. gloria~!', 'Not a goose. That goose.')] }) },
    { when: ({ out }) => !out, say: ['hosanna* in excelsis', 'tra hosanna* in excelsis'], then: () => ({ lines: [say('cook', 'gloria~ in excelsis!', 'They won’t go in. There’s a goose in the way.')] }) },
    { when: ({ out, dinner }) => out === 1 && !dinner, say: ['hosanna* in excelsis', 'tra hosanna* in excelsis'], then: () => ({ set: { dinner: 1 }, lines: [say('cook', 'hosanna in excelsis!', 'In they go. The cook sings it out of the window, and a cheer comes back from all over the village.')] }) },
    { when: ({ out, dinner }) => out === 1 && !dinner, say: 'fa hosanna* in excelsis', then: () => ({ lines: [say('cook', 'fa hosanna in excelsis!', 'The cook agrees. That’s the trouble.')] }) },
    { when: ({ out }) => out === 1, say: ['gloria* hosanna* in excelsis', 'gloria* in excelsis'], then: (state) => ({ daft: 'both', lines: [{ who: 'goose', say: 'gloria~ in excelsis!', act: state.dinner ? 'It’s back in before you’ve finished. It sits on the potatoes.' : 'It’s back in before you’ve finished. It’s kept its place warm.', look: { ...state, out: 0 } }, say('cook', 'fa gloria~!', 'It takes the cook ten minutes and a broom.')] }) },
    { say: ['nonny* in excelsis', 'fa nonny* in excelsis', 'tra nonny* in excelsis'], then: () => ({ daft: 'goat-oven', lines: [say('cook', 'fa nonny in excelsis.', 'The cook writes it down, and puts it on the wall with the other rules.')] }) },
    { say: ['excelsis* in gloria*', 'fa excelsis* in gloria*'], then: () => ({ daft: 'oven-goose', lines: [say('cook', 'excelsis in gloria…?', 'The cook looks at the goose. You’ve got to admit there’d be room.')] }) },
    { say: 'pan* in excelsis', then: () => ({ lines: [say('cook', 'pan in excelsis.', 'It’s in the little one, and it’s coming on nicely.')] }) },
  ],
  done: ({ dinner }) => dinner === 1,
  hint: ({ out }) =>
    out
      ? { nudge: 'Look at the drawing on the wall. Say what’s in it.', answer: 'Say “hosanna in excelsis”.' }
      : { nudge: 'Tell the goose it’s not to be in there, the way the child told you about the empty pen. There are two geese, though. This is the one that takes longer to say.', answer: 'Say “fa gloria in excelsis”, and tap “gloria” in what you’re saying to drag it out.' },
  leave: [say('cook', 'ho ho ho! dong!', 'The cook’s laid three extra places, and is pointing at the chimney with a ladle. It’s time you went up there.')],
};

const chimney: Place = {
  id: 'chimney',
  name: 'The chimney',
  start: { safe: 0, open: 0, out: 0 },
  arrive: 'So this is where it’s coming from. Down at the bottom, somebody’s about to light the fire.',
  host: 'torch',
  has: ({ safe, out }) => ({ nowell: 1, pat: 3 - out!, fum: safe ? 0 : 1 }),
  so: ({ open }) => (open ? ['ding+', 'fa dong+'] : ['dong+', 'fa ding+']),
  taps: ({ safe, open, out }) => ({
    chimney: [out! > 2 ? act('Nothing in it now but a boot.') : say('chimney', `${times('ho', 3 - out!)}!`, out ? 'There’s less of it than there was.' : 'It doesn’t sound all that jolly from here.')],
    torch: [safe ? say('torch', 'fa fum.', 'The torch is in a bucket. Nobody wants to talk about it.') : say('torch', 'fum…?', 'The torch is lit, and it’s on its way to the grate.')],
    hearth: [say('torch', 'fa fum.', safe ? 'And that’s how it’s staying.' : 'Not yet, anyway.')],
    damper: [open ? say('torch', 'ding.', 'It’s as wide as it goes.') : say('torch', 'dong.', 'It’s an iron flap across the bottom of the chimney. Nothing’s getting past that.')],
    baker: [say('baker', out! > 2 ? 'fa pat.' : `hey ${times('pat', 3 - out!)}!`, out! > 2 ? 'All gone. It was a good cause.' : 'The baker’s brought butter. It’s hard to say why, unless you think about it.')],
    child: [say('child', out! > 2 ? 'fa ho! fa ho! fa ho!' : `${times('ho', 3 - out!)}.`, out! > 2 ? undefined : 'The child holds up a finger for each, and looks at you as if you’re not very quick.')],
    ...(out! > 0 && { first: [say('first', 'fa ho!', 'He’s got your name on a list. He’s putting a tick by it.')] }),
    ...(out! > 1 && { second: [act('It’s a reindeer. It went in after him. It’d rather not go into it.')] }),
    ...(out! > 2 && { third: [act('“Pettigrew,” says Dr Pettigrew. “Society for the Preservation of Refrains. I went up to ask what the joke was.”')] }),
  }),
  rules: [
    {
      when: ({ safe }) => !safe,
      say: ['fa fum', 'fa fum~', 'fa fum+', 'ho ho ho', 'ho ho ho fa fum', 'fa fum ho ho ho', 'fa'],
      then: () => ({ set: { safe: 1 }, lines: [say('torch', 'fa fum?', 'The torch stops an inch from the grate.'), say('chimney', 'ho! ho! ho!', 'That’s one voice, and another, and another. They aren’t laughing. They never were.')] }),
    },
    { when: ({ safe }) => !safe, say: ['fum*', 'tra fum*'], then: () => ({ lines: [say('torch', 'fum!', 'The torch goes a bit nearer. You may want to think again.'), say('chimney', 'fa fum! fa fum!')] }) },
    { when: ({ safe }) => !safe, say: ['ding', 'tra pat*', 'ho', 'ho ho'], then: () => ({ lines: [say('torch', 'fum…?', 'First things first. There’s about to be a fire under them.')] }) },
    { when: ({ open }) => !open, say: ['ding+', 'ding~', 'tra ding+', 'fa dong+'], then: () => ({ from: 0, set: { open: 1 }, lines: [say('torch', 'ding!', 'Somebody finds the handle. The flap drops, and so does a great deal of soot.'), say('chimney', 'ho ho ho!', 'Six feet and a hoof or two. They’re still not moving.')] }) },
    { when: ({ open }) => !open, say: 'tra pat*', then: () => ({ lines: [say('baker', 'dong.', 'The baker’s willing, and taps the iron flap. There’s no way up past that.')] }) },
    {
      when: ({ open, out }) => open === 1 && out! < 3,
      say: ['tra pat*', 'pat*', 'pat* ho+', 'tra pat* ho+'],
      then: (state, saying) => {
        const pats = of(saying, 'pat');
        const now = Math.min(3, state.out! + pats);
        const lines: Line[] = [say('baker', `${times('pat', Math.min(9, pats))}!`, pats === 1 ? 'Up goes the butter.' : `Up goes the butter, ${pats} lots of it.`)];
        const ends: Line[] = [
          say('first', 'fa ho!', 'Out comes a large man in red, with a sack. He’s been in there since the first night of snow, and he’d like a word with whoever said he was laughing.'),
          { who: 'second', act: 'Out comes a reindeer, backwards. It’d gone in after him.' },
          { who: 'third', act: '“Ah,” says Dr Pettigrew, sliding out with a notebook. “I may have made one or two mistakes.”' },
        ];
        for (let i = state.out!; i < now; i++) lines.push({ ...ends[i]!, look: { ...state, out: i + 1 } });
        if (now < 3) lines.push(say('chimney', `${times('ho', 3 - now)}!`, 'There’s still somebody in there.'));
        return { set: { out: now }, lines };
      },
    },
    { say: 'fa fum', then: () => ({ lines: [say('torch', 'fa fum.', 'It’s in the bucket. You’ve made your point.')] }) },
    { when: ({ out }) => out! < 3, say: ['la+', 'la~'], then: () => ({ daft: 'sang-down', lines: [say('chimney', 'fa la!', 'It’s a very good accent. It’s a very Oxford accent.')] }) },
    { when: ({ out }) => out! < 3, say: ['tra wassail*', 'wassail*'], then: () => ({ daft: 'cider-down', lines: [act('A cup goes down on a string. There’s a short silence, and it comes back empty.'), say('chimney', 'tra wassail wassail!')] }) },
    { when: ({ out }) => out! < 3, say: ['fa ho', 'fa ho+', 'fa ho~'], then: ({ out }) => ({ daft: 'no-one', lines: [say('chimney', `${times('ho', 3 - out!)}!`, 'You’re told otherwise, by everybody concerned.')] }) },
    { when: ({ out }) => out! < 3, say: 'ho+', then: ({ out }) => ({ lines: [say('child', `${times('ho', 3 - out!)}!`, 'Yes. Everybody’s been trying to tell you that. What do you want done about it?')] }) },
    { when: ({ out }) => out! > 2, say: ['fa ho', 'fa ho+'], then: () => ({ lines: [say('child', 'fa ho! fa ho! fa ho!')] }) },
  ],
  done: ({ out }) => out === 3,
  hint: ({ safe, open }) =>
    !safe
      ? { nudge: 'You really don’t want that fire lit. There was a word for when somebody had none.', answer: 'Say “fa fum”.' }
      : !open
        ? { nudge: 'There’s an iron flap across the chimney, and it’s the wrong one of two words.', answer: 'Say “ding”.' }
        : { nudge: 'They’re in there tight. What’s the slipperiest thing in the village? Ask for one each.', answer: 'Say “tra pat pat pat”.' },
  leave: [act('Dinner’s ready, and there are three extra places. You’re not a chimney sweep, but it’s much too late to say so.')],
};

export const PLACES: readonly Place[] = [halt, bakery, hill, square, nursery, kitchen, chimney];

/** What happens when you say something somewhere. There’s always an answer. */
export function answer(place: Place, state: State, tokens: readonly Pick<Token, 'word' | 'long'>[]): Answer {
  const saying = understand(tokens);
  for (const rule of place.rules) {
    if (rule.when && !rule.when(state)) continue;
    const patterns = typeof rule.say === 'string' ? [rule.say] : rule.say;
    if (patterns.some((pattern) => fits(saying, pattern))) return rule.then(state, saying);
  }
  if (place.so(state).some((pattern) => fits(saying, pattern))) return { lines: [say(place.host, `${write(tokens)}.`, 'You get a nod. You’re quite right.')] };
  return { lines: [shrug(place, state, saying, tokens)] };
}
const things = (saying: Saying): Word[] => (Object.keys(saying.count) as Word[]).filter((word) => THINGS[word]);
function shrug(place: Place, state: State, saying: Saying, tokens: readonly Pick<Token, 'word' | 'long'>[]): Line {
  const { host } = place;
  const nouns = things(saying);
  const states = (Object.keys(saying.count) as Word[]).filter((word) => HOW[word]);
  const noun = nouns[0];
  const has = place.has(state);
  if (nouns.length > 1 || (noun && (states.length || saying.inside))) return say(host, `${write(tokens).slice(0, 80).split(' ').slice(0, 4).join(' ')}…?`, 'That’s said back to you slowly, and looked for. It isn’t so.');
  if (noun) {
    const here = has[noun] ?? 0;
    const { count, long } = saying.count[noun]!;
    if (long && place.so(state).includes(`${noun}~`)) return say(host, `${noun}~!`, saying.count.tra ? 'You can look, but you can’t have it.' : 'You’re taken by the shoulders and pointed at it. It’s hard to miss.');
    if (long) return say(host, `fa ${noun}~.`, 'There’s nothing that size.');
    if (saying.count.tra) return say(host, here ? `fa. ${times(noun, here)}.` : `fa ${noun}.`, here ? 'You can look, but you can’t have it.' : 'Pockets are turned out to show you.');
    if (saying.count.fa) return here ? say(host, `hey ${times(noun, here)}!`, 'You’re taken by the shoulders and pointed at it.') : say(host, `fa ${noun}.`, 'Everybody agrees that there isn’t.');
    if (!here) return say(host, `fa ${noun}.`, 'Everybody has a look round. There isn’t.');
    if (THINGS[noun]!.mass) return say(host, `${times(noun, Math.min(count, 4))}!`, 'There’s no arguing with that.');
    if (count > here) return say(host, `fa ${times(noun, Math.min(count, 9))}. ${times(noun, here)}.`, 'You’ve counted too many.');
    if (count < here) return say(host, `${times(noun, here)}.`, 'It’s counted out for you on fingers.');
    return say(host, `hey ${times(noun, here)}.`, 'You get a nod. You’re both right.');
  }
  if (states.length) return say(host, `${states.map((state) => (saying.count.fa ? `fa ${state}` : state)).join(' ')}…?`, 'They look about for whatever you mean, and don’t find it.');
  return say(host, `${write(tokens).split(' ').slice(0, 4).join(' ')}…?`, 'They wait for the rest of it.');
}
