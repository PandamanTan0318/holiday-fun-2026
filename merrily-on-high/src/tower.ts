/** What has to be hit for a floor to be put right. */
export type Job = 'bells' | 'panels' | 'laps' | 'key' | 'bats' | 'stairs' | 'gloria';

export interface Floor {
  readonly name: string;
  readonly job: Job;
  /** How many times, the first Christmas. */
  readonly count: number;
  /** What is wrong, and what to do about it. */
  readonly wrong: string;
  readonly todo: string;
  readonly right: string;
}

/** The way up the tower, from the bottom. */
export const FLOORS: readonly Floor[] = [
  { name: 'The porch', job: 'bells', count: 10, wrong: 'The carol singers are arguing about verse three.', todo: 'Drown them out. Hit the three bells.', right: 'They’ve agreed to hum it.' },
  { name: 'The vestry', job: 'panels', count: 6, wrong: 'Mice have eaten the hymn books up to number 40.', todo: 'Bang on the DING DONG panels.', right: 'They’ve moved on to the parish magazine.' },
  { name: 'The ringing chamber', job: 'laps', count: 3, wrong: 'Six ropes, one knot.', todo: 'Undo it by going up the outside lanes.', right: 'It wasn’t a knot. It was a cardigan.' },
  { name: 'The clock', job: 'key', count: 24, wrong: 'It’s been ten to three since 1948.', todo: 'Wind it. The key’s in the left lane.', right: 'It’s going. Backwards, but it’s going.' },
  { name: 'The bats', job: 'bats', count: 4, wrong: 'The bats have never been asked to a service.', todo: 'Tap each one on the shoulder.', right: 'Four bats, back row, very well behaved.' },
  { name: 'The roof', job: 'stairs', count: 3, wrong: 'The weathercock thinks it’s morning.', todo: 'Go up the stairs and have a word.', right: 'He’s taken it badly.' },
  { name: 'The belfry', job: 'gloria', count: 40, wrong: 'Gloria’s ready for her clapper.', todo: 'Hit anything. Every hit sings a note.', right: 'BONG.' },
];
export const BELFRY = FLOORS.length - 1;
/** The first Christmas Eve that she dropped it. */
export const FIRST_YEAR = 1962;

/** How many a floor wants, a little more each year. */
export function wanted(floor: number, year: number): number {
  const { job, count } = FLOORS[floor]!;
  if (job === 'gloria' || job === 'bats') return count;
  return Math.ceil(count * (1 + Math.min(4, year) * 0.25));
}
