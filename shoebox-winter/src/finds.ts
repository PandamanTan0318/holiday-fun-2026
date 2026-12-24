/** Everything there is to find out, in the order of the packing slip. */
export const FINDS = [
  { id: 'thaw', name: 'Thaw', hint: 'Warm some snow.', tells: 'Snow turns to water near anything warm.' },
  { id: 'freeze', name: 'Cold snap', hint: 'Water doesn’t like the company of ice.', tells: 'Water touching ice freezes, a little at a time.' },
  { id: 'cloud', name: 'Weather, homemade', hint: 'What goes up as steam?', tells: 'Steam that reaches the lid comes down as snow.' },
  { id: 'toast', name: 'Golden brown', hint: 'Mallows like to be near a fire. Near.', tells: 'A mallow toasted without burning.' },
  { id: 'char', name: 'Too long', hint: 'Now leave it there.', tells: 'A toasted mallow caught fire. Some people prefer them that way.' },
  { id: 'float', name: 'The usual', hint: 'What does cocoa want on top?', tells: 'Mallows float on cocoa.' },
  { id: 'soggy', name: 'Dunked', hint: 'Gingerbread is not waterproof.', tells: 'Wet gingerbread falls to crumbs.' },
  { id: 'pop', name: 'Pop', hint: 'Corn, then heat, then stand back.', tells: 'Corn pops when it’s warm.' },
  { id: 'tree', name: 'Overnight success', hint: 'Seeds need something soft to land in.', tells: 'A pine seed on snow or felt grows a whole tree.' },
  { id: 'lights', name: 'Every bulb works', hint: 'Lights need to touch a star.', tells: 'A star sends pulses along any lights that touch it.' },
  { id: 'fuse', name: 'Remote control', hint: 'What else could a string of lights set off?', tells: 'Lights will pop corn and launch rockets from right across the box.' },
  { id: 'rocket', name: 'Happy new year', hint: 'Rockets come without a match.', tells: 'A rocket went up.' },
  { id: 'skate', name: 'Figure of one', hint: 'Give somebody a frozen pond.', tells: 'Folk on ice take up skating.' },
  { id: 'ski', name: 'Downhill all the way', hint: 'Somebody small, something steep.', tells: 'Folk on a snowy slope find their skis.' },
  { id: 'snowman', name: 'New neighbour', hint: 'Leave folk alone with deep, level snow.', tells: 'Somebody built a snowman.' },
  { id: 'puddle', name: 'He had to hurry away', hint: 'A snowman’s one weakness.', tells: 'A snowman melted. You monster.' },
  { id: 'drink', name: 'Elevenses', hint: 'Folk never walk past cocoa.', tells: 'Somebody stopped for a cup.' },
  { id: 'icecube', name: 'On the rocks', hint: 'Pour ice where somebody is standing.', tells: 'Folk keep perfectly well in ice. Warm it to let them out.' },
  { id: 'swim', name: 'Bath night', hint: 'Who here likes cold water?', tells: 'Penguins swim.' },
  { id: 'slide', name: 'Belly first', hint: 'Why would a penguin walk on ice?', tells: 'Penguins slide.' },
  { id: 'fly', name: 'So that’s how', hint: 'It isn’t magic. It’s something they ate.', tells: 'Reindeer fly on popcorn.' },
  { id: 'sing', name: 'In three parts', hint: 'Three folk and one star.', tells: 'Three or more folk by a star sing carols.' },
  { id: 'snowball', name: 'Diplomatic incident', hint: 'Two folk, plenty of snow, a clear view.', tells: 'Somebody threw a snowball, and somebody else had it coming.' },
  { id: 'dark', name: 'Lid on, lights on', hint: 'Light a good long string, then put the lid on.', tells: 'This is what the box is for.' },
] as const;

export type FindId = (typeof FINDS)[number]['id'];
export const FOUND_AS = 'shoebox-winter:found';

/** The finds in saved text, in the order of the slip. Anything else in there is ignored. */
export function readFinds(text: string | null): FindId[] {
  const words = new Set((text ?? '').split(' '));
  return FINDS.map(({ id }) => id).filter((id) => words.has(id));
}
