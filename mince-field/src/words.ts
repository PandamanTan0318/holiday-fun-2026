import { KINDS, type Kind, type Spec } from './field';

export interface Stop {
  readonly name: string;
  readonly words: string;
  /** Somebody new, who counts their own way. */
  readonly meets?: Kind;
  readonly after: string;
  readonly seed: number;
  readonly spec: Spec;
}
export const COUNTS: Readonly<Record<Kind, string>> = {
  robin: 'Robins count the pies in the eight squares round them.',
  mole: 'Moles only count the four squares that touch theirs. They’ve never been any further.',
  hare: 'Hares count the squares they could land in, which are two along and one across, like a knight’s in chess.',
  sheep: 'Sheep look at the eight squares round them. They can count to one, and after that it’s lots.',
  fox: 'Foxes look straight along the row, and straight up and down, as far as the hedge.',
  owl: 'Owls count everything up to two squares away, corners and all.',
};
export const NAMES: Readonly<Record<Kind, string>> = { robin: 'Robin', mole: 'Mole', hare: 'Hare', sheep: 'Sheep', fox: 'Fox', owl: 'Owl' };
/** From the village to the last house, which is Mrs Pargeter’s. */
export const STOPS: readonly Stop[] = [
  { name: 'Gate Field', meets: 'robin', words: 'The animals know where the pies are. They’re the only ones who’ve ever eaten them.', after: 'Everybody’s through, and still has both boots.', seed: 5, spec: { wide: 5, high: 5, pies: 4, kinds: ['robin'] } },
  { name: 'Long Acre', words: 'You sing at Long Acre Farm every year. Every year, they turn off the lights.', after: 'They’ve turned off the lights.', seed: 8, spec: { wide: 6, high: 6, pies: 7, kinds: ['robin'] } },
  { name: 'Lump Piece', meets: 'mole', words: 'It’s very uneven underfoot. None of that’s pies.', after: 'The tenor’s fallen down a hole. He’s sung in worse.', seed: 11, spec: { wide: 6, high: 6, pies: 8, kinds: ['robin', 'mole'] } },
  { name: 'The Warren', meets: 'hare', words: 'Hares never tell you about anything that’s next to them. They think that it’s obvious.', after: 'The Major had a go at the high note, and it’s started to snow.', seed: 4, spec: { wide: 7, high: 7, pies: 10, kinds: ['robin', 'robin', 'hare', 'hare'] } },
  { name: 'Sheep Down', meets: 'sheep', words: 'You can’t sing here. They join in.', after: 'They joined in.', seed: 7, spec: { wide: 7, high: 7, pies: 10, kinds: ['robin', 'mole', 'sheep', 'sheep'] } },
  { name: 'Fox Covert', meets: 'fox', words: 'A fox takes the long view.', after: 'Somebody’s dropped the lantern. You’ve got a torch, but it’s not the same.', seed: 3, spec: { wide: 7, high: 8, pies: 12, kinds: ['robin', 'robin', 'hare', 'fox', 'fox'] } },
  { name: 'Owl Wood', meets: 'owl', words: 'It isn’t much of a wood. The owls say that it was bigger before the pies.', after: 'You can see a light on, up at the top.', seed: 9, spec: { wide: 8, high: 8, pies: 14, kinds: ['robin', 'robin', 'mole', 'owl', 'owl'] } },
  { name: 'Common Land', words: 'Everybody’s here. They’ve heard that somebody’s coming.', after: 'Three of them are following you now.', seed: 6, spec: { wide: 8, high: 9, pies: 16, kinds: KINDS } },
  { name: 'The Bad Corner', words: 'This is where the vicar’s hat went up in 1974. They never found the vicar’s other hat.', after: 'You’ve found a hat.', seed: 12, spec: { wide: 8, high: 9, pies: 19, kinds: ['robin', ...KINDS] } },
  { name: 'Mrs Pargeter’s Garden', words: 'It’s the last house, and the light’s on. The pies are very close together here. They’re almost tidy.', after: '', seed: 2, spec: { wide: 8, high: 9, pies: 17, kinds: ['robin', 'robin', ...KINDS], laid: ['........', '........', '.#..#.#.', '.#..#.#.', '.####.#.', '.#..#.#.', '.#..#.#.', '........', '........'] } },
];
export const LAST = STOPS.length - 1;
export const BLURB = 'Mrs Pargeter’s put mince pies out for the carol singers every Christmas since 1951. Nobody’s been up there since 1952. The pies are still under the snow. Most of them went off years ago, and the rest are still to go off.';
export const RULES = 'Clear every square that hasn’t got a pie under it. Put holly on the ones that have. You never have to guess.';
export const BANGS = [
  'That one went off. There’s mincemeat in the alto.',
  'Bang. The Major says that it was a 1963.',
  'That’s a hat gone. It’s all right, she’s got another hat.',
  'It’s raining currants.',
  'You’ve all gone up an octave.',
  'There’s a hole there now, and it smells of nutmeg.',
  'The tenor’s eyebrows have gone. He says that he’s warmer.',
] as const;
/** The very end. */
export const ENDING = {
  seen: ['From the top of the garden you can see all of them at once.', 'She’s been laying them out like that since 1952, so that somebody would see it from the road. You can’t see it from the road.'],
  door: ['So you sing. You do all the verses, even the ones that nobody knows.', 'The door opens. She’s ninety-six, she’s got her coat on, and she’s holding a tray. She says that you’re late.', 'They’re still warm. She made a fresh batch, in case. She’s made one every year.'],
  pie: ['It’s the best mince pie that you’ve ever had.', 'You stay until one. You’re all coming again next year, and somebody’s going to bring a shovel, and she’s going to put them on a plate.', 'It goes off at about four in the morning.'],
} as const;
export const SIZES = [
  { id: 'small', name: 'A small field', spec: { wide: 6, high: 7, pies: 9, kinds: KINDS } },
  { id: 'big', name: 'A big field', spec: { wide: 8, high: 9, pies: 16, kinds: KINDS } },
  { id: 'bad', name: 'A bad field', spec: { wide: 8, high: 10, pies: 22, kinds: KINDS } },
] as const satisfies readonly { id: string; name: string; spec: Spec }[];
export type Free = (typeof SIZES)[number]['id'];
const the = (kind: Kind): string => `the ${NAMES[kind].toLowerCase()}`;
/** What the shepherd says when you ask. */
export function advice(from: readonly Kind[], safe: boolean, many: number): string {
  const what = `${many === 1 ? 'is' : 'are'} ${safe ? 'clear' : many === 1 ? 'a pie' : 'all pies'}`;
  const marked = `marked ${many === 1 ? 'square' : 'squares'} ${what}`;
  if (!from.length) return `Count how many pies are left, and then count the squares. The ${marked}.`;
  if (from.length === 1) return `Have a word with ${the(from[0]!)}. There’s only one way that it adds up, and the ${marked}.`;
  return `${from[0] === from[1] ? `Those two ${from[0] === 'sheep' ? 'sheep' : from[0] === 'fox' ? 'foxes' : `${NAMES[from[0]!].toLowerCase()}s`}` : `${the(from[0]!).replace(/^t/, 'T')} and ${the(from[1]!)}`} are looking at some of the same squares. Put what they say together, and the ${marked}.`;
}
