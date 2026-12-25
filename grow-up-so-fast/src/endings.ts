import type { Trait } from './moments';

export type Job = Trait | 'ordinary';
export interface Ending {
  readonly id: string;
  readonly name: string;
  readonly says: string;
  /** How to get one, for the shelf. */
  readonly hint: string;
}
const ending = (id: string, name: string, says: string, hint: string): Ending => ({ id, name, says, hint });

export const ENDINGS: readonly Ending[] = [
  ending('merry-good', 'The Year of the Party', 'It was an entertainer. It’s still finding confetti in things, and so are you.', 'Play with it, and look after it'),
  ending('merry-poor', 'One Long Weekend', 'It never did a Tuesday. There’s a bouncy castle in the fast lane, and nobody’s claimed it.', 'Play with it, and forget its tea'),
  ending('wise-good', 'The Year We Found Out', 'It ran the library. We know what’s at the bottom of the sea now. It’s more sea, but a nicer sort.', 'Stories and proper news, on time'),
  ending('wise-poor', 'The Year of the Long Explanation', 'It meant well. There were diagrams.', 'Stories and proper news, eventually'),
  ending('wild-good', 'The Year It All Kicked Off', 'It was in a band, and the band was in the fountain. Songs will be written about it. Quite loud ones.', 'Gossip and saucepans, with care'),
  ending('wild-poor', 'The Year Nobody Talks About', 'You know what it did. We’ve agreed to say it was the wind.', 'Gossip and saucepans, without it'),
  ending('kind-good', 'The Good Year', 'It kept a garden, and left the gate open. People were nice to each other, and nobody made them.', 'Be kind to it, and be there'),
  ending('kind-poor', 'The Soggy Year', 'It got everything it wanted, and cried all over it. The ducks said it was a classic.', 'Be kind to it, but late'),
  ending('proper-good', 'The Year the Trains Ran on Time', 'It worked in an office and it liked it. Everything was where you’d left it. You could hear the clocks purr.', 'Be firm, and be punctual'),
  ending('proper-poor', 'The Year of Queues', 'It stood in line, and so did you. Nobody ever found out what was at the front.', 'Be firm, but not very punctual'),
  ending('ordinary-good', 'A Perfectly Nice Year', 'Nothing much happened, and it was lovely. You’ll miss it more than the exciting ones.', 'A bit of everything, done well'),
  ending('ordinary-poor', 'Oh, Was That It?', 'It’s hard to say what it was like. You were in the kitchen for most of it.', 'A bit of everything, more or less'),
  ending('leap', 'A Leap Year', 'It jumped so well in February that there was one more day of it. You spent it skipping.', 'Something to do with February, and a rope'),
  ending('flew', 'The Year That Flew By', 'It was January, you turned round, and it was at the door with its coat on. They do that.', 'Take your eye off it. Again. And again'),
  ending('mondays', 'The Year of the Mondays', 'Six at once. They had to open a second Monday to put them in.', 'Never, ever tidy up'),
  ending('vintage', 'A Vintage Year', 'It was never hungry, never poorly and never lonely. People will lay it down in cellars, and open it at weddings.', 'Not one foot wrong from start to finish'),
];
export const endingOf = (id: string): Ending | undefined => ENDINGS.find((each) => each.id === id);

export const JOBS: Readonly<Record<Job, string>> = {
  merry: 'It’s got a job. It’s an entertainer.',
  wise: 'It’s got a job. It runs the library.',
  wild: 'It’s joined a band. It’s the loud one.',
  kind: 'It’s got a job. It’s a gardener.',
  proper: 'It’s got a job, in an office, with a door.',
  ordinary: 'It’s got a job. It’s explained what it does, and you nodded.',
};
