export type Trait = 'merry' | 'wise' | 'wild' | 'kind' | 'proper';
export const TRAITS: readonly Trait[] = ['merry', 'wise', 'wild', 'kind', 'proper'];

export interface Option {
  readonly say: string;
  readonly trait: Trait;
  readonly news: string;
}
export interface Moment {
  readonly ask: string;
  readonly options: readonly [Option, Option, Option];
}
const option = (say: string, trait: Trait, news: string): Option => ({ say, trait, news });
const moment = (ask: string, ...options: [Option, Option, Option]): Moment => ({ ask, options });

/** Two for each month up to November. A year only gets one of them. */
export const MOMENTS: readonly (readonly [Moment, Moment])[] = [
  [
    moment('It’s found its resolutions. It wants to know if they’re food.', option('Read them out to it', 'wise', 'Everybody’s learning the oboe'), option('Let it eat them', 'wild', 'Gyms empty by the ninth'), option('Hide the broccoli one', 'kind', 'Broccoli “let off with a warning”')),
    moment('It’s said its first word. The word was “budget”.', option('Clap', 'merry', 'Budget gets standing ovation'), option('Write it down', 'proper', 'Budget filed. Drawer very pleased'), option('Teach it “biscuit”', 'kind', 'Biscuits now legal tender')),
  ],
  [
    moment('It’s noticed it’s shorter than the other months. It’s upset.', option('Give it a box to stand on', 'kind', 'Everything one inch higher'), option('Explain about the Romans', 'wise', 'Caesar blamed, not available'), option('Tell it to be loud instead', 'wild', 'Shortest month, longest party')),
    moment('It’s made a Valentine’s card. It’s addressed to “the sea”.', option('Post it', 'merry', 'Sea blushes. Sunsets doubled'), option('Correct the spelling', 'proper', 'Tide comes in with correct postage'), option('Keep it for ever', 'kind', 'Fridge doors everywhere full')),
  ],
  [
    moment('It’s learnt to walk. It walked off with an hour.', option('Let it keep the hour', 'kind', 'Clocks go forward, looking shifty'), option('Fill in the form', 'proper', 'Missing hour logged, stamped, still missing'), option('Chase it round the garden', 'merry', 'Everybody late, and out of breath')),
    moment('It wants to know where last year went.', option('“To a farm”', 'kind', 'Farm reports having every year since 1954'), option('Get out the history books', 'wise', 'History turns out to be about people'), option('“It owed money”', 'wild', 'Last year seen in Monaco')),
  ],
  [
    moment('It’s got an April fool for you, a bit late. It’s painted the queue for the bank.', option('Laugh till you cry', 'merry', 'Everybody gets the joke at once. Heard from space'), option('Paint the bank as well', 'wild', 'Bank now a mural. Money “somewhere in there”'), option('Hand it a cloth', 'proper', 'Queue cleaner than it’s ever been')),
    moment('It’s brought home a lamb. There isn’t a farm.', option('Make up a bed for it', 'kind', 'Lambs asleep in airing cupboards nationwide'), option('Find out whose it is', 'proper', 'Lamb returned, with receipt'), option('Count it', 'wise', 'One, says expert. Nation nods off')),
  ],
  [
    moment('It’s joined a football team. It’s the ball.', option('Cheer', 'merry', 'Everybody wins cup. Small cup'), option('Teach it the offside rule', 'wise', 'Offside rule understood by eleven people'), option('Have a word with the referee', 'wild', 'Match ends 4–fish')),
    moment('It’s picked you some flowers. They’re the council’s.', option('Put them in water', 'kind', 'Roundabout loses tulips, gains thank-you note'), option('Take them back', 'proper', 'Tulips replanted in order of height'), option('Go back for the bench', 'wild', 'Has anybody seen the park?')),
  ],
  [
    moment('It’s thirteen or so. It’s shut its door, and won’t say why.', option('Slide a sandwich under', 'kind', 'Sunshine, but only through a gap'), option('Play the drums outside', 'merry', 'Festival breaks out on landing'), option('Respect the sign', 'proper', 'Everybody knocks first')),
    moment('It’s dyed its hair. So has the sky.', option('Dye yours', 'wild', 'Sunset lasts till lunch'), option('Ask how it did it', 'wise', 'Scientists explain blue, sort of'), option('“It’s very you”', 'kind', 'Compliments up forty per cent')),
  ],
  [
    moment('It says it’s too hot, and it’s your fault.', option('Ice cream', 'merry', 'Ice cream vans form convoy, reach coast'), option('Explain the sun', 'wise', 'Sun understood. Still hot'), option('Let it take the roof off', 'wild', 'Roofs “more of a winter thing”')),
    moment('It wants to go on holiday by itself. It’s got a rucksack and a melon.', option('Wave it off', 'kind', 'Postcards arrive for absolutely everybody'), option('Check the bus times', 'proper', 'Every airport empty and tidy'), option('Swap the melon for a trumpet', 'merry', 'Beaches play as one')),
  ],
  [
    moment('It needs something to wear to work.', option('Your good suit', 'proper', 'Whole country tucks its shirt in'), option('A cape', 'wild', 'Capes'), option('Whatever it’s happy in', 'kind', 'Slippers accepted at opera')),
    moment('It’s bought a boat. There’s no water in it, it says, so it’s a good one.', option('Launch it with lemonade', 'merry', 'Regatta held in car park'), option('Teach it to navigate', 'wise', 'New island found. It was behind the old one'), option('Read it the insurance', 'proper', 'Sea asked to sign something')),
  ],
  [
    moment('Work’s given it a stapler of its own.', option('Get it engraved', 'proper', 'Everything finally attached'), option('Throw a party for the stapler', 'merry', 'Office parties now weekly, about stationery'), option('Staple the boss', 'wild', 'Resignations accepted, removed carefully')),
    moment('It’s started saying “back in March”.', option('Ask for the whole story', 'kind', 'Grandparents listened to, on purpose'), option('Help it write a book', 'wise', '“Back in March” wins every prize'), option('“You loved March”', 'merry', 'March to be held again')),
  ],
  [
    moment('It’s bought a motorbike. It’s that age.', option('Get on the back', 'wild', 'Autumn arrives doing ninety'), option('Knit it a scarf', 'kind', 'Leaves come down softly, one at a time'), option('Ask to see its licence', 'proper', 'Leaves fall in marked bays')),
    moment('There’s something in the pumpkin. It says it’s only a candle.', option('Look', 'wise', 'It was a candle. Ghosts “relieved”'), option('Boo at it', 'merry', 'Ghosts jump out of skin, realise'), option('Let it out', 'wild', 'Something seen on roof of town hall. It waved')),
  ],
  [
    moment('It can’t find its glasses. They’re on its head.', option('Tell it', 'kind', 'Lost things turn up everywhere. All of them'), option('Watch for a bit', 'merry', 'Fog. Nation giggles in it'), option('Buy a cord', 'proper', 'Everything on a cord')),
    moment('It’s started telling the weather what it was like in its day.', option('Take notes', 'wise', 'Fog explained. It’s cloud that got tired'), option('Pull up a chair', 'kind', 'First frost comes in for a warm'), option('Argue', 'wild', 'Wind and gate still at it')),
  ],
];
/** The last thing it asks, every time. */
export const LAST: Moment = moment(
  'It’s packed a small bag. It wants to know if it was a good one.',
  option('“You were the best I’ve had”', 'kind', 'Everybody stands on doorstep, waves'),
  option('“You went so fast”', 'wise', 'Where did it all go? Out of the front door, with a small bag'),
  option('“Ask me in ten years”', 'merry', 'Year leaves laughing'),
);
/** What it says back. */
export const REPLIES = ['It says you say that to all of them. It’s gone a bit damp round the edges.', 'It says you did too. It says you should have seen your face in January.', 'It says it’ll be history by then. It thinks that’s the best joke it’s ever made.'] as const;
