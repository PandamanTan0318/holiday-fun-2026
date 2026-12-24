import type { ShapeName } from './shapes';

/** The omens for the months. The last horseshoe has two of its own. */
export type OmenName = Exclude<ShapeName, 'suitcase' | 'chair'>;
/** What sort of thing an omen promises, which is what the year gets its name from. */
export type Kind = 'away' | 'home' | 'company' | 'luck' | 'trouble';

export interface Omen {
  /** With its article. */
  readonly name: string;
  readonly kind: Kind;
  /** A riddle, for somebody who's stuck. */
  readonly riddle: string;
  /** What Mummo says when it turns up. */
  readonly says: string;
  /** What goes in the almanac. */
  readonly book: string;
}

export const OMENS: Record<OmenName, Omen> = {
  key: { name: 'a key', kind: 'luck', riddle: 'It’s in your other coat.', says: 'New work, or a new door. If it’s the sauna key, I’ve been looking for that since 1987.', book: 'A new door opens. You push it first, and it says pull.' },
  duck: { name: 'a duck', kind: 'trouble', riddle: 'Calm on top. Busy underneath.', says: 'That’s a guest who doesn’t leave. Feed it or don’t. It’s all the same to the duck.', book: 'A duck follows you home and stays.' },
  heart: { name: 'a heart', kind: 'company', riddle: 'You’ve got one. You keep it to yourself, like everybody here.', says: 'Somebody likes you. This is Finland, so they’ll tell you in about nine years.', book: 'Somebody likes you. They’ll mention it in nine years.' },
  coffee: { name: 'a coffee pot', kind: 'home', riddle: 'It’s on the stove. It’s always on the stove.', says: 'That’s not an omen. That’s a Tuesday.', book: 'Coffee. Eleven cups, on the quiet days.' },
  boot: { name: 'a boot', kind: 'away', riddle: 'There ought to be two.', says: 'A long walk. The other one’s not in there, so a slow long walk.', book: 'A long walk, in one boot.' },
  snail: { name: 'a snail', kind: 'home', riddle: 'He’s brought his house.', says: 'Whatever you’re waiting for is on its way. Don’t stand up yet.', book: 'The thing you’re waiting for sets off.' },
  fish: { name: 'a fish', kind: 'luck', riddle: 'It’s in the lake, and it’s supper.', says: 'That means money. Or it means a fish. You can’t lose.', book: 'Money comes, or a fish does.' },
  umbrella: { name: 'an umbrella', kind: 'trouble', riddle: 'You only take it with you when it’s dry.', says: 'You’ll lose an umbrella. Everybody loses them and nobody finds any. Somebody has a very full hall.', book: 'You lose an umbrella, and it rains about it.' },
  bell: { name: 'a bell', kind: 'company', riddle: 'It’s got one thing to say and it says it.', says: 'A wedding. Not yours. You’re on the table with the cousins.', book: 'A wedding. They put you with the cousins.' },
  swan: { name: 'a swan', kind: 'away', riddle: 'It’s on the euro. Ours, anyway.', says: 'You’ll go away and you’ll come back, the same as they do. And hiss at people.', book: 'You go away and come back, and complain about the weather in both places.' },
  boat: { name: 'a boat', kind: 'away', riddle: 'There’s one behind the sauna. It’s mostly a planter now.', says: 'A journey over water. It’s got a hole in it, but that’s the tin. I expect that’s the tin.', book: 'A journey over water. Bring a bucket.' },
  bear: { name: 'a bear', kind: 'trouble', riddle: 'We don’t say his name. We say Honeypaw.', says: 'Don’t run, and don’t climb anything. Offer him the good chair.', book: 'A bear comes to midsummer. He doesn’t bring anything.' },
  guitar: { name: 'a guitar', kind: 'company', riddle: 'Somebody always brings one to the lake.', says: 'Somebody at the lake knows four chords and has all night. And it doesn’t get dark, so that’s a lot of night.', book: 'Somebody at the lake knows four chords. It doesn’t get dark.' },
  whale: { name: 'a whale', kind: 'away', riddle: 'It’s not a fish, and it’s tired of telling you.', says: 'Far away, something enormous is thinking of you. Or of krill. It’s mostly krill.', book: 'Far away, something enormous wonders how you are.' },
  crown: { name: 'a crown', kind: 'luck', riddle: 'Heavy, they say. I’ve never been asked.', says: 'You’ll be put in charge of something. It’s the residents’ association. I’m sorry.', book: 'You’re put in charge. It’s only the residents’ association.' },
  mushroom: { name: 'a mushroom', kind: 'home', riddle: 'I know where they grow, and I’m not saying.', says: 'You’ll find the good place in the forest. Tell nobody. I’m your grandmother, and don’t tell me.', book: 'You find the good mushroom place, and you tell nobody.' },
  moose: { name: 'a moose', kind: 'trouble', riddle: 'He’s in the road. He’s been in the road a while.', says: 'It isn’t bad luck, it’s just in the road. It’s got all day. Have you?', book: 'A moose stands in the road. You both wait.' },
  anchor: { name: 'an anchor', kind: 'home', riddle: 'The one part of the boat that wants to stop.', says: 'Stay where you are, and be pleased about it. I’ve managed it for eighty-one years.', book: 'You stay where you are, and it’s nice there.' },
  teapot: { name: 'a teapot', kind: 'company', riddle: 'Like the other one, but for the English.', says: 'A visitor from abroad. We’ll have to find the tea. Somebody gave me some in 1974.', book: 'A visitor from abroad, who asks if there’s tea.' },
  rabbit: { name: 'a rabbit', kind: 'luck', riddle: 'All ears, and it still doesn’t listen.', says: 'Lucky, on account of the foot. He’s still using it, so it’s mostly lucky for him.', book: 'Luck comes. It’s in the cabbages.' },
  house: { name: 'a house', kind: 'home', riddle: 'You’re in one.', says: 'You’ll stay in. It’s November. That’s not a prophecy, that’s good sense.', book: 'You stay in. So does everybody.' },
  plane: { name: 'an aeroplane', kind: 'away', riddle: 'It’s cramped, and they bring you a small sandwich.', says: 'You’re off somewhere warm in November. Good. Somebody ought to.', book: 'You’re somewhere warm while it’s dark here.' },
  spruce: { name: 'a spruce', kind: 'home', riddle: 'It only comes indoors once a year.', says: 'It’ll come inside again and drop needles until May. We know it will. We do it anyway.', book: 'A tree comes indoors. The needles stay until May.' },
  cat: { name: 'a cat', kind: 'company', riddle: 'She’s behind you. She’s been watching the whole time.', says: 'Company, but only when she likes. That’s the best sort.', book: 'Somebody warm sleeps on your feet, and won’t say why.' },
};

export interface Month {
  readonly name: string;
  readonly finnish: string;
  /** What the Finnish name means. */
  readonly means: string;
  readonly front: OmenName;
  readonly side: OmenName;
}

export const MONTHS: readonly Month[] = [
  { name: 'January', finnish: 'Tammikuu', means: 'the middle of the winter', front: 'duck', side: 'key' },
  { name: 'February', finnish: 'Helmikuu', means: 'the month of pearls, when the ice beads on the twigs', front: 'heart', side: 'coffee' },
  { name: 'March', finnish: 'Maaliskuu', means: 'the month you see the ground again', front: 'boot', side: 'snail' },
  { name: 'April', finnish: 'Huhtikuu', means: 'the month for clearing trees', front: 'umbrella', side: 'fish' },
  { name: 'May', finnish: 'Toukokuu', means: 'the month for sowing', front: 'swan', side: 'bell' },
  { name: 'June', finnish: 'Kesäkuu', means: 'the month of summer. There’s one', front: 'boat', side: 'bear' },
  { name: 'July', finnish: 'Heinäkuu', means: 'the month for hay', front: 'whale', side: 'guitar' },
  { name: 'August', finnish: 'Elokuu', means: 'the month for bringing it all in', front: 'crown', side: 'mushroom' },
  { name: 'September', finnish: 'Syyskuu', means: 'the month of autumn', front: 'moose', side: 'anchor' },
  { name: 'October', finnish: 'Lokakuu', means: 'the month of mud', front: 'teapot', side: 'rabbit' },
  { name: 'November', finnish: 'Marraskuu', means: 'the month of the dead. It’s better with a lamp on', front: 'house', side: 'plane' },
  { name: 'December', finnish: 'Joulukuu', means: 'the month of Christmas', front: 'spruce', side: 'cat' },
];

/** What Mummo says before each pour. */
export const SPIEL: readonly string[] = [
  'One horseshoe for each month. Tip it in slowly, because it spits.',
  'Keep your sleeve out of it. My brother didn’t, and he’s Brother One-Sleeve to this day.',
  'It’s only tin. It used to be lead, and look at us.',
  'April. Everybody wants to know about April, and April won’t tell them.',
  'Same again. Don’t blow on it.',
  'This one’s midsummer, so it’ll be about the lake. Or a fire, or a man falling in the lake.',
  'July. The whole country’s shut. The tin still works.',
  'August. Get a jersey.',
  'Pour it from higher up if you want a big one. I’m not saying you do.',
  'You’ve got a drip on you. That’s October all over.',
  'There’s not much to say for November. Let’s see if the tin can manage it.',
  'December, and then it’s now again. That goes round quicker than it used to.',
];

/** The horseshoe at the bottom of the box. */
export const LAST = { front: 'suitcase', side: 'chair' } as const;
export type LastName = (typeof LAST)['front' | 'side'];

export const LAST_OMENS: Record<LastName, { readonly name: string; readonly riddle: string; readonly tell: string; readonly says: readonly string[]; readonly book: string }> = {
  suitcase: {
    name: 'a suitcase',
    riddle: 'Something with a handle, is it? I can only see the candle.',
    tell: 'Tell her it’s a suitcase',
    says: ['A suitcase.', 'My sister’s been asking me to Thunder Bay since 1968. I’ve always said the plants need me.', 'You’d have to water the plants.'],
    book: 'Mummo goes to Thunder Bay. You water the plants.',
  },
  chair: {
    name: 'a chair',
    riddle: 'Has it got legs? I can feel legs.',
    tell: 'Tell her it’s a chair',
    says: ['A chair. That’s somebody who comes and sits.', 'Not for the coffee. Not because there’s something to mend. Just to sit.', 'Well. You know where the chair is.'],
    book: 'Somebody comes and sits with Mummo. It’s you.',
  },
};

/** What a month's omen has to say about an earlier one, when you kept them both. */
export const ECHOES: readonly (readonly [OmenName, OmenName, string])[] = [
  ['duck', 'coffee', 'The duck takes it black.'],
  ['key', 'snail', 'You’ve left the door open for it since January.'],
  ['heart', 'umbrella', 'Somebody finds it, and says nothing, and blushes.'],
  ['heart', 'bell', 'Somebody from February is on the cousins’ table too.'],
  ['fish', 'swan', 'The swan has asked about the fish.'],
  ['duck', 'boat', 'The duck steers.'],
  ['boot', 'bear', 'He’s wearing your other boot.'],
  ['fish', 'bear', 'He’s heard about the fish.'],
  ['heart', 'guitar', 'All four are about you.'],
  ['bell', 'guitar', 'He says he does weddings. He did one in May.'],
  ['boat', 'whale', 'It saw the bucket. It had questions.'],
  ['duck', 'crown', 'The duck voted against.'],
  ['bear', 'mushroom', 'The bear knows, but he won’t say either.'],
  ['key', 'mushroom', 'It’s where the sauna key was.'],
  ['umbrella', 'moose', 'It has your umbrella.'],
  ['guitar', 'moose', 'It liked the guitar.'],
  ['boat', 'anchor', 'So that’s what the boat was missing.'],
  ['whale', 'teapot', 'It’s not the whale. We did ask.'],
  ['coffee', 'teapot', 'There isn’t. There’s coffee.'],
  ['mushroom', 'rabbit', 'It knows about the mushrooms.'],
  ['crown', 'rabbit', 'The residents’ association wants a word with it.'],
  ['key', 'house', 'The key fits.'],
  ['anchor', 'house', 'You haven’t moved since September. It suits you.'],
  ['bear', 'house', 'So does the bear. He’s asleep in the good chair.'],
  ['swan', 'plane', 'The swans wave as you go by.'],
  ['snail', 'plane', 'The thing you were waiting for comes that week.'],
  ['anchor', 'plane', 'The anchor went in the hold. It cost extra.'],
  ['snail', 'spruce', 'And the thing from March arrives. It’s the wrong size.'],
  ['moose', 'spruce', 'The moose has had the top off it.'],
  ['plane', 'spruce', 'It’s been leaning on your door since you left.'],
  ['heart', 'cat', 'It was the cat, in February.'],
  ['fish', 'cat', 'So that’s where the fish went.'],
  ['house', 'cat', 'It turns out it’s her house.'],
  ['rabbit', 'cat', 'She and the rabbit have come to an arrangement.'],
];

/** The latest things said about earlier months, and no more than two of them. */
export function echoes(kept: readonly (OmenName | null)[], month: number): readonly string[] {
  const omen = kept[month];
  if (!omen) return [];
  return ECHOES.filter(([before, after]) => after === omen && kept.indexOf(before) >= 0 && kept.indexOf(before) < month)
    .sort(([a], [b]) => kept.indexOf(b) - kept.indexOf(a))
    .slice(0, 2)
    .map(([, , line]) => line);
}

export interface Verdict {
  readonly title: string;
  readonly line: string;
}

const VERDICTS: Record<Kind | 'mixed', Verdict> = {
  away: { title: 'A year of going away', line: 'Take a sandwich. And write. A card’s enough. A card with a picture on.' },
  home: { title: 'A year of staying in', line: 'People will tell you it’s dull. Those people have cold feet.' },
  company: { title: 'A year of company', line: 'They’ll come in without knocking and stay too long. That’s how you know.' },
  luck: { title: 'A year of luck', line: 'Don’t tell anybody. If you’re lucky, hide it. There’s a poem about that.' },
  trouble: { title: 'A year of animals', line: 'None of them mean any harm. None of them will move, either.' },
  mixed: { title: 'A year of a bit of everything', line: 'Those are the good ones. You don’t notice until afterwards.' },
};

export function verdict(kept: readonly (OmenName | null)[]): Verdict {
  const counts = new Map<Kind, number>();
  for (const name of kept) if (name) counts.set(OMENS[name].kind, (counts.get(OMENS[name].kind) ?? 0) + 1);
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  return VERDICTS[!first || (second && second[1] === first[1]) ? 'mixed' : first[0]];
}
