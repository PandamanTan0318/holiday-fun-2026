/** Things nobody needed to say, in the order they turn up in the notebook. */
export const DAFT = {
  'big-goat': 'Described a very large goat to a child',
  'no-snow': 'Told somebody there wasn’t any snow',
  'show-snow': 'Pointed out the snow',
  'big-loaf': 'Ordered the enormous loaf',
  'avalanche': 'Ordered far too many loaves',
  'no-bread': 'Told a baker there was no bread',
  'nothing-stuck': 'Said everything was fine, in front of someone stuck',
  'snow-stuck': 'Said the snow was stuck',
  'very-stuck': 'Said something was very, very stuck',
  'long-note': 'Held a long note in the square',
  'cider': 'Asked for a cider',
  'hush': 'Asked the choir to stop',
  'goats': 'Counted goats in the nursery',
  'draught': 'Opened the window again',
  'lullaby': 'Sang a very long song at bedtime',
  'goat-oven': 'Mentioned a goat and an oven together',
  'oven-goose': 'Said it the wrong way round',
  'both': 'Put the goose back in, with potatoes',
  'sang-down': 'Sang down the chimney',
  'cider-down': 'Sent a cider down the chimney',
  'no-one': 'Told the chimney nobody was stuck',
} as const;
export type Daft = keyof typeof DAFT;
export const DAFTS = Object.keys(DAFT) as Daft[];
