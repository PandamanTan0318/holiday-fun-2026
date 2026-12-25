/** Everybody who's come to the door. */
export interface Singer {
  readonly id: string;
  readonly name: string;
  /** How much of the shaking's down to them. */
  readonly loud: number;
  /** What else they do while they're there, or once they've gone. */
  readonly does?: 'slides' | 'fickle' | 'stir';
  readonly hello: string;
  readonly thanks: string;
  readonly look: Look;
}
export interface Look {
  readonly coat: string;
  readonly skin: string;
  readonly hair: string;
  readonly hat: 'bobble' | 'top' | 'scarf' | 'flat' | 'crown' | 'none' | 'bowler' | 'hood';
  readonly hatted: string;
  /** Tall ones stand at the back of their own accord. */
  readonly tall: number;
  readonly wide: number;
  readonly has?: 'trombone' | 'drum' | 'glasses' | 'beard' | 'lantern' | 'bun' | 'moustache' | 'triangle' | 'collar' | 'dog';
}
export const SINGERS: readonly Singer[] = [
  { id: 'joan', name: 'Joan', loud: 1, hello: 'We’re only doing the one carol.', thanks: 'Ooh. That’s me sorted.', look: { coat: '#d8483e', skin: '#f2bd94', hair: '#7a4526', hat: 'bobble', hatted: '#f4d35e', tall: 0.9, wide: 1, has: 'lantern' } },
  { id: 'clive', name: 'Clive', loud: 1, hello: 'I don’t sing. I just come round for the food.', thanks: 'And that’s why I come.', look: { coat: '#3f7d5a', skin: '#e9a97f', hair: '#c9c2b4', hat: 'flat', hatted: '#8a7250', tall: 1.05, wide: 1.1, has: 'moustache' } },
  { id: 'pip', name: 'Little Pip', loud: 0.6, does: 'fickle', hello: 'I want that. No, I want THAT.', thanks: 'I wanted the other one.', look: { coat: '#f29f3d', skin: '#8d5a3b', hair: '#2b1d18', hat: 'bobble', hatted: '#4aa3c7', tall: 0.55, wide: 0.75 } },
  { id: 'nan', name: 'Nan', loud: 0.8, does: 'stir', hello: 'Is that your bowl? Hm. Mine’s bigger.', thanks: 'Have a lend of my spoon, love.', look: { coat: '#8d6bb0', skin: '#f5cdb0', hair: '#efeae2', hat: 'none', hatted: '#ffffff', tall: 0.75, wide: 1.05, has: 'bun' } },
  { id: 'gareth', name: 'Gareth', loud: 1.1, does: 'slides', hello: 'Mind your crockery. I’ve brought the trombone.', thanks: 'I’ll eat it in the van. It’s where they make me play.', look: { coat: '#3d5a98', skin: '#e8b08a', hair: '#b5482a', hat: 'none', hatted: '#3d5a98', tall: 1.1, wide: 1, has: 'trombone' } },
  { id: 'ottoline', name: 'Miss Ottoline', loud: 1.2, hello: 'I shall take the descant, and then something to eat.', thanks: 'One is obliged.', look: { coat: '#c2487e', skin: '#c98d66', hair: '#3a2420', hat: 'top', hatted: '#51355a', tall: 1.2, wide: 0.8, has: 'glasses' } },
  { id: 'big-ron', name: 'Big Ron', loud: 2, hello: 'I’ll try and keep it down.', thanks: 'Lovely. I’LL TELL THE OTHERS.', look: { coat: '#6b4a3a', skin: '#eab391', hair: '#4a2f22', hat: 'bowler', hatted: '#2f2a33', tall: 1.2, wide: 1.45, has: 'beard' } },
  { id: 'vicar', name: 'The vicar', loud: 0.9, does: 'stir', hello: 'I should say we’re collecting for the roof. We’re collecting puddings.', thanks: 'Bless you. And bless your bowl.', look: { coat: '#2f2f3d', skin: '#7a4a30', hair: '#201612', hat: 'none', hatted: '#2f2f3d', tall: 1, wide: 0.95, has: 'collar' } },
  { id: 'twins', name: 'Fern', loud: 0.7, does: 'fickle', hello: 'I’ve changed my mind and I’ve only just got here.', thanks: 'Can I swap it?', look: { coat: '#58b09c', skin: '#f3c9a5', hair: '#e0913a', hat: 'hood', hatted: '#58b09c', tall: 0.6, wide: 0.75, has: 'triangle' } },
  { id: 'drummer', name: 'Moira', loud: 2, hello: 'It hasn’t got a drum part. It has now.', thanks: 'I’ll put it in the drum.', look: { coat: '#e25a3b', skin: '#d79a72', hair: '#2f2a33', hat: 'crown', hatted: '#f4c542', tall: 0.95, wide: 1.1, has: 'drum' } },
  { id: 'major', name: 'The Major', loud: 1.3, hello: 'Seven years running I’ve been told there’s pudding.', thanks: 'Stand down, everyone. It exists.', look: { coat: '#8b2f3a', skin: '#efb99a', hair: '#f1eee6', hat: 'top', hatted: '#2f2a33', tall: 1.1, wide: 1.15, has: 'moustache' } },
  { id: 'dog-man', name: 'Malcolm and Biscuit', loud: 0.9, hello: 'He’s the tenor.', thanks: 'Say thank you, Biscuit. He says it’s dry.', look: { coat: '#5a86ad', skin: '#a56b48', hair: '#40302a', hat: 'bobble', hatted: '#e25a3b', tall: 0.95, wide: 1, has: 'dog' } },
];
export const singerOf = (id: string): Singer => SINGERS.find((each) => each.id === id)!;

export interface Night {
  readonly name: string;
  /** How soon it can be done with, if you’re quick about it. */
  readonly verses: number;
  /** Who comes, in order, and what for. */
  readonly who: readonly (readonly [id: string, want: number])[];
  /** How many are there when you open the door. */
  readonly first: number;
  readonly note: string;
  /** What's in the bowl already. */
  readonly start?: readonly number[];
}
const night = (name: string, verses: number, first: number, who: string, note: string): Night => ({ name, verses, first, note, who: who.split(' ').map((each) => [each.split(':')[0]!, Number(each.split(':')[1])] as const) });
export const NIGHTS: readonly Night[] = [
  night('19 December', 2, 2, 'joan:2 clive:3 nan:3 ottoline:2', 'Two alike make the next thing up. When what somebody wants is in the bowl, tap them to hand it over.'),
  night('20 December', 4, 2, 'joan:3 pip:2 clive:4 nan:3 ottoline:4', 'Pip changes his mind at the end of every verse.'),
  night('21 December', 6, 2, 'gareth:3 clive:4 vicar:4 twins:3 ottoline:5 nan:4', 'Gareth’s trombone shoves everything over to one side.'),
  night('22 December', 8, 3, 'big-ron:4 joan:3 dog-man:6 pip:3 vicar:4 gareth:5 clive:4', 'Big Ron’s twice as loud as anybody. You might want to feed him first.'),
  night('23 December', 15, 3, 'drummer:5 nan:3 ottoline:5 twins:4 big-ron:6 joan:4 vicar:5 dog-man:7', 'They’ve brought a drum.'),
  { ...night('Christmas Eve', 8, 3, 'major:8 nan:3 clive:3 pip:3 vicar:3 gareth:4', 'The Major won’t go until he gets some figgy pudding. You’ve been at it since lunchtime, so you’re halfway there.'), start: [7] },
];

/** We Wish You a Merry Christmas, a bar to each thing that’s dropped. */
export const VERSES: readonly (readonly string[])[] = [
  ['We wish you a merry', 'Christmas, we', 'wish you a merry', 'Christmas, we', 'wish you a merry', 'Christmas, and a', 'happy new', 'year!'],
  ['Good tidings we', 'bring to', 'you and your', 'kin, good', 'tidings for', 'Christmas, and a', 'happy new', 'year!'],
  ['Oh, bring us some figgy', 'pudding, oh,', 'bring us some figgy', 'pudding, oh,', 'bring us some figgy', 'pudding, and', 'bring it right', 'here!'],
  ['We won’t go until we', 'get some, we', 'won’t go until we', 'get some, we', 'won’t go until we', 'get some, so', 'bring some out', 'here!'],
];
/** Notes and how many beats, for each bar. The first has the word that comes before it. */
const bars = (sung: string): (readonly [note: number, beats: number])[][] => sung.split('|').map((bar) => bar.trim().split(' ').map((each) => each.split('/').map(Number) as unknown as [number, number]));
const WISH = '62/1 67/1 67/.5 69/.5 67/.5 66/.5 | 64/1 64/1 64/1 | 69/1 69/.5 71/.5 69/.5 67/.5 | 66/1 62/1 62/1 | 71/1 71/.5 72/.5 71/.5 69/.5 | ';
export const TUNES = [
  bars(`${WISH}67/1 64/1 62/.5 62/.5 | 64/1 69/1 66/1 | 67/3`),
  bars('62/1 67/1 67/1 67/1 | 66/2 66/1 | 67/1 66/1 64/1 | 62/2 69/1 | 71/1 69/1 67/1 | 74/1 62/1 62/.5 62/.5 | 64/1 69/1 66/1 | 67/3'),
  bars(`${WISH}67/1 64/1 62/1 | 64/1 69/1 66/1 | 67/3`),
  bars(`${WISH}67/1 64/1 62/1 | 64/1 69/1 66/1 | 67/3`),
] as const;
/** What's under each bar, for whoever's got the low part. */
export const UNDER = [
  [[43, 47], [48, 48], [45, 49], [50, 50], [47, 51], [52, 48], [48, 50], [43, 43]],
  [[43, 43], [50, 50], [45, 49], [50, 50], [43, 43], [47, 50], [48, 50], [43, 43]],
] as const;
