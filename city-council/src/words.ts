import { building, BUILDINGS } from './buildings';
import { COWSHED } from './plan';

export const BLURB = 'Everybody’s coming to Bethlehem to be counted, and there’s nowhere to put them. You’re the planning officer. The town’s yours to lay out, apart from the shed, which was here when you got here.';
/** From the Chair, at the start of each plan. */
export const MEMOS: readonly { readonly title: string; readonly words: string }[] = [
  { title: 'Plan one', words: 'Caesar wants everybody counted, so everybody’s coming here. We’ll need a town.' },
  { title: 'Plan two', words: 'That went better than the last one. The last one was Jericho.' },
  { title: 'Plan three', words: 'You can have a census office now. It’s been agreed that it’ll be the ugly one.' },
  { title: 'Plan four', words: 'People have started to arrive. They’ve been told there’s plenty of room, and nobody will say who told them.' },
  { title: 'Plan five', words: 'It’s the 24th, and this is the last of the land. After this it’s sand.' },
];
/** How it works, on the first memo. */
export const RULES = ['Choose an application, then a plot. It’s worth 1, and then whatever it makes of its neighbours, corners included.', 'Point at a plot to see what it would come to. Reach the approval you need before the applications run out.', 'You can send one application back in each plan.', 'Nobody likes living by the shed.'] as const;
/** From Enforcement, about the shed, after each plan but the last. */
export const SHEDS = [
  'There’s a cattle shed in the middle of your plan. It hasn’t got permission, and nobody knows who put it there. Shall we have it down?',
  'The shed’s still up. People have started saying “left at the shed”. We could stop that now, before it catches on.',
  'About the shed. There’s an ox in it.',
  'This is the last time I’ll ask about the shed. I’ve been told to say that it smells.',
] as const;
export const LOST = ['The residents have had a meeting about you.', 'There’s been a petition. It’s got more names on it than there are residents.', 'The Chair’s asked whether you’ve thought about working in Jericho.'] as const;

export const lowly = (id: string): string => (id === COWSHED ? 'cattle shed' : building(id).lowly);
export const an = (words: string): string => `${/^[aeiou]/i.test(words) ? 'an' : 'a'} ${words}`;
/** How the night goes, a line at a time. */
export function night(id: string, inns: number): readonly string[] {
  const doors = inns ? ['There’s no room at the inn.', ...(inns > 1 ? ['There’s no room at the other inn.'] : []), ...(inns > 2 ? ['There’s an inn that’s nothing but rooms, and there’s no room at that.'] : [])] : ['There isn’t an inn. Nobody approved one.'];
  return [
    'It’s midnight. Everybody’s been counted, and every bed in the city’s gone.',
    'Two more people have just come in on the Nazareth road, with a donkey. She’s expecting.',
    ...doors,
    id === COWSHED ? 'And then somebody remembers the shed.' : `The shed would have done, but there isn’t one now. Somebody thinks of the ${lowly(id)}.`,
    id === COWSHED ? 'It was dry, and it was warm, and the ox moved over.' : building(id).spot,
  ];
}
export const CAROL = 'Once in royal David’s city';
export const verse = (id: string): string => (id === COWSHED ? 'stood a lowly cattle shed' : `stood a lowly ${lowly(id)}`);
export const minutes = (id: string): string => (id === COWSHED ? 'The Committee gave the shed permission in the morning. It was unanimous, though the ox abstained.' : `The Committee’s put up a plaque at the ${lowly(id)}. It’s also said sorry about the shed.`);
export const RANKS: readonly (readonly [from: number, name: string])[] = [
  [265, 'New Town of the Year'],
  [245, 'a highly commended new town'],
  [225, 'a very nice new town'],
  [0, 'a perfectly good town'],
];
export const rank = (score: number): string => RANKS.find(([from]) => score >= from)![1];
/** Everywhere it could end up. Never the inn: it’s full. */
export const ENDINGS: readonly string[] = [COWSHED, ...BUILDINGS.map(({ id }) => id).filter((id) => id !== 'inn')];
/** From next door to the shed. */
export const SHED_LETTER = 'I can see a shed from every window. I’ve only got the two windows, but still.';
export const WRITERS = ['Mrs Tamar', 'Mr Boaz', 'Ezra, 9', 'Mrs Abigail', 'A Resident', 'Mr Obadiah', 'Naomi', 'The Shepherds', 'Mr and Mrs Levi', 'Name Withheld', 'Jesse', 'Old Mr Amos'] as const;
