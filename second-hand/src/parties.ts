/** The New Year's Eves that the clock has seen, from the night it was put up. */
export interface Party {
  /** The year that's coming in. */
  readonly year: number;
  readonly about: string;
  /** How many of the ten have to go right. */
  readonly need: number;
  readonly pace: number;
  /** Night sky from top to bottom, the tower, and two colours for its trimmings. */
  readonly sky: readonly [string, string];
  readonly tower: string;
  readonly trim: string;
  readonly glow: string;
}

export const PARTIES: readonly Party[] = [
  { year: 1926, about: 'The clock’s first New Year. There’s a band, and it’s only had one lesson.', need: 5, pace: 0.86, sky: ['#14213d', '#30507a'], tower: '#c98f5a', trim: '#7a3b2e', glow: '#ffd166' },
  { year: 1953, about: 'Somebody’s got a television. Forty people have come to look at the back of each other’s heads.', need: 6, pace: 0.96, sky: ['#1d3a3a', '#4f8a78'], tower: '#e08e79', trim: '#8b2f3c', glow: '#ffe08a' },
  { year: 1967, about: 'Everybody brought a fondue set. Nobody brought cheese.', need: 6, pace: 1.06, sky: ['#3b1c5a', '#a8487f'], tower: '#f2b134', trim: '#c8452b', glow: '#c5f277' },
  { year: 1979, about: 'There’s a mirror ball, and it’s held up by a dressing-gown cord.', need: 7, pace: 1.17, sky: ['#2a120c', '#a3512a'], tower: '#b78a4a', trim: '#5e3420', glow: '#ff9f43' },
  { year: 2000, about: 'At midnight every computer in the world may stop. This is a clock, so it’s feeling smug.', need: 7, pace: 1.28, sky: ['#04121f', '#0d4a5e'], tower: '#9fb4c7', trim: '#3a5068', glow: '#7dffcf' },
  { year: 2027, about: 'This one. Everybody’s going to watch it through their phones.', need: 8, pace: 1.4, sky: ['#150f38', '#5b3fa0'], tower: '#8d86c9', trim: '#443a86', glow: '#ff8fb8' },
];

/** After hours, when the party is over and the clock can't sleep. */
export const LATE: Party = { year: 2027, about: 'The party’s over and the clock can’t sleep. It gets faster, and you’re allowed three slips.', need: 0, pace: 0.95, sky: ['#0b0b16', '#2e2e4d'], tower: '#6f7391', trim: '#34374f', glow: '#ffe9a8' };
