/** Everybody who makes snow, and the tricks they can be taught. */

export interface Trick {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly cost: number;
}
export interface Helper {
  readonly id: string;
  readonly name: string;
  /** More than one of them. */
  readonly many: string;
  readonly about: string;
  readonly cost: number;
  /** Flakes a second, each, before anybody has been taught anything. */
  readonly rate: number;
  /** One for having 10 of them, one for 25 and one for 50. Each doubles them. */
  readonly tricks: readonly (readonly [name: string, about: string])[];
}

export const HELPERS: readonly Helper[] = [
  {
    id: 'scissors', name: 'Paper scissors', many: 'pairs of scissors', cost: 12, rate: 0.2,
    about: 'Fold, snip, unfold, drop off the edge.',
    tricks: [['Fold it again', 'Six points. Everybody was doing eight.'], ['Left-handed scissors', 'So that’s what was wrong with Colin.'], ['Shred the old forms', 'Nobody has asked for a forecast since 1974.']],
  },
  {
    id: 'pillow', name: 'Mother Holle’s pillow', many: 'pillows', cost: 130, rate: 1.4,
    about: 'The old German way. Shake it out of the window until it’s winter.',
    tricks: [['Duck instead of goose', 'Lighter. The goose is delighted.'], ['Pillow fight', 'Turnover is up. So is the lampshade.'], ['Bolsters', 'Nobody knows what they’re for. Now they do.']],
  },
  {
    id: 'granny', name: 'Crocheting granny', many: 'grannies', cost: 1500, rate: 9,
    about: 'They’re doilies, strictly speaking. Nobody down there has noticed.',
    tricks: [['A finer hook', 'And a stronger pair of glasses.'], ['Gossip', 'The hands go faster when it’s about Maureen.'], ['A tin of shortbread', 'Empty. It’s got the good cotton in it.']],
  },
  {
    id: 'cloud', name: 'Second-hand cloud', many: 'clouds', cost: 18_000, rate: 60,
    about: 'One careful owner. Slight drip.',
    tricks: [['Turn the heating off', 'It was rain before. Awkward.'], ['Silver lining', 'Real silver. It came with the cloud.'], ['Fluff it up', 'Somebody has to get in with a rake.']],
  },
  {
    id: 'penguin', name: 'Penguin with a bucket', many: 'penguins', cost: 220_000, rate: 420,
    about: 'They bring it from home. Keen, but there’s spillage.',
    tricks: [['Put the bucket the other way up', 'Remarkable what training can do.'], ['A slide', 'They were going to do it anyway.'], ['Pay them in fish', 'They’d been too polite to mention the vouchers.']],
  },
  {
    id: 'jack', name: 'Jack Frost', many: 'Jack Frosts', cost: 2_800_000, rate: 3000,
    about: 'Agency staff. Nips at noses, which is on his timesheet as “other”.',
    tricks: [['Bigger windows', 'He’s an artist. He’ll tell you so.'], ['Toes as well', 'The union has agreed to toes.'], ['His cousin Keith Sleet', 'Mostly does car parks.']],
  },
  {
    id: 'queen', name: 'Snow Queen', many: 'Snow Queens', cost: 36_000_000, rate: 22_000,
    about: 'A consultant. Frighteningly good. Her heart isn’t in it.',
    tricks: [['Her own sleigh', 'She will not get the bus.'], ['A mirror, whole', 'Do not ask about the last one.'], ['Turkish delight', 'That’s a different queen. She took it anyway.']],
  },
  {
    id: 'yeti', name: 'Yeti', many: 'yetis', cost: 480_000_000, rate: 170_000,
    about: 'Doesn’t exist, so there’s no paperwork.',
    tricks: [['Molting season', 'It isn’t all snow. Don’t look closely.'], ['Bigger footprints', 'He’s size 90. They pack it down lovely.'], ['Believe in him', 'It turns out that’s all he wanted.']],
  },
  {
    id: 'glacier', name: 'Glacier', many: 'glaciers', cost: 6_500_000_000, rate: 1_350_000,
    about: 'Going backwards, as a favour.',
    tricks: [['Take the brake off', 'You’ll see the difference by the year 3000.'], ['Ask it nicely', 'It’s been waiting eleven thousand years for manners.'], ['Push', 'Everybody. On three.']],
  },
  {
    id: 'age', name: 'Ice age', many: 'ice ages', cost: 95_000_000_000, rate: 11_000_000,
    about: 'Small, slightly chipped. Mammoth included.',
    tricks: [['Wind the mammoth', 'The key’s round the back. Mind the back.'], ['Leave the freezer open', 'We told you and told you.'], ['A second mammoth', 'He was lonely. So was she.']],
  },
  {
    id: 'comet', name: 'Comet', many: 'comets', cost: 1_500_000_000_000, rate: 95_000_000,
    about: 'Mostly snow. Comes round every seventy-six years and stops for tea.',
    tricks: [['Comb the tail', 'You would not believe what’s in there.'], ['Every seventy-five years', 'It says it can fit you in.'], ['Send it round again', 'It’s left its hat.']],
  },
  {
    id: 'winter', name: 'Another winter', many: 'winters', cost: 26_000_000_000_000, rate: 900_000_000,
    about: 'From a world like this one, where they won’t miss it.',
    tricks: [['Prop the door open', 'With a doorstop from a third world.'], ['1963', 'A classic. They’ve been saving it.'], ['Swap it for a summer', 'They got ours. They got the wet one.']],
  },
];

export const TEACH_AT = [10, 25, 50] as const;

/** Things to do with your own hands. The first two double a tap and the rest add part of a second’s snow to it. */
export const KNACKS: readonly (Trick & { readonly double?: true; readonly share?: number })[] = [
  { id: 'mittens', name: 'Mittens', about: 'You were doing it with bare hands. In this weather.', cost: 60, double: true },
  { id: 'both', name: 'Both hands', about: 'The other one was in your pocket.', cost: 900, double: true },
  { id: 'whistle', name: 'Whistle while you do it', about: 'Not that one. The bleak one.', cost: 25_000, share: 0.02 },
  { id: 'elbows', name: 'Elbows', about: 'Frowned on, but it’s busy.', cost: 4_000_000, share: 0.02 },
  { id: 'feeling', name: 'With feeling', about: 'Each one is the first snowflake of winter to somebody.', cost: 2_000_000_000, share: 0.03 },
  { id: 'finger', name: 'One finger', about: 'You’ve got so good that it only takes one.', cost: 5_000_000_000_000, share: 0.03 },
];

export interface Perk {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly cost: number;
}
/** What carrots buy. They last for every winter after. */
export const PERKS: readonly Perk[] = [
  { id: 'drawer', name: 'The drawer of scissors', about: 'Start every winter with 25 pairs of scissors and 15 pillows.', cost: 3 },
  { id: 'nights', name: 'Night shift', about: 'It snows just as hard while you’re away, for up to a whole day.', cost: 4 },
  { id: 'glasses', name: 'Snowman’s glasses', about: 'Matching snowflakes turn up twice as often.', cost: 6 },
  { id: 'scarf', name: 'A longer scarf', about: 'A gust of wind lasts twice as long.', cost: 8 },
  { id: 'list', name: 'Standing order', about: 'Helpers you can easily afford hire themselves. You can switch it off.', cost: 10 },
  { id: 'notes', name: 'Written on the back of your hand', about: 'The first five kinds of helper remember their tricks.', cost: 14 },
  { id: 'hat', name: 'The good hat', about: 'All helpers cost a tenth less. It’s the hat.', cost: 18 },
  { id: 'compost', name: 'Compost', about: 'Every carrot counts for half as much again.', cost: 24 },
];
