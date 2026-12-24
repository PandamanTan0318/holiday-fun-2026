import type { News } from './drive';
import type { Stuff } from './places';
import type { LessonId } from './syllabus';

/** Brenda has taught sleigh driving for four hundred years, and has seen it all, mostly from too close. */
export const WELCOME: Record<LessonId, string> = {
  off: 'I’m Brenda. That’s Trevor and that’s Maureen. Follow the wreaths and we’ll all be home for tea.',
  drops: 'The ring on the ground is where it’ll land. When it goes gold, let go. Eight chimneys, please.',
  low: 'Low bridges. Lower than you think. Reins loose, elbows in, no screaming.',
  moving: 'Moving targets. Aim for where it’s going to be. That’s good advice generally.',
  fog: 'I can’t see a thing either. Trevor’s borrowed a nose. Follow the arrow and trust the nose.',
  park: 'Today we stop. Hold them back with whoa, come down gently, and don’t wake the roof.',
  test: 'Good morning. I’m your examiner today. We’ve never met.',
};
export const FREE = 'No lesson today. Every chimney’s open, and there are ten odd things to find. I’ll just sit here.';

export const PRAISE = ['Lovely.', 'In one.', 'Straight down.', 'They’ll be pleased with that.', 'Very tidy.', 'I’ve seen worse. I’ve seen Keith.', 'That’s the way.', 'Didn’t even touch the sides.', 'Maureen liked that one.', 'Textbook.'] as const;

const BUMPS: Record<Stuff, readonly string[]> = {
  house: ['That was a house.', 'People live there. Or they did.', 'Over it. Next time, over it.', 'I’ll write them a note.'],
  chimney: ['Clipped a chimney.', 'That’s the bit we’re supposed to be careful of.'],
  church: ['Sorry, vicar.', 'That’s been there since 1380. Well. Most of it.'],
  clock: ['You’ve made it ten past.', 'That is the largest thing in the town.'],
  shop: ['That’s not customer parking.', 'We’re not even going shopping.'],
  bridge: ['Under. Or over. Pick one.', 'The bridge was there first.', 'That’s what the stripes are for.'],
  barn: ['Straight through, I said.', 'That’s our barn.'],
  lighthouse: ['There’s a light on it and everything.', 'It’s a lighthouse. It’s the one job it has.'],
  pier: ['Mind the pier.', 'That’s for walking on.'],
  arch: ['They’d only just mended that.', 'It’s seventeen paces wide. We’re three.'],
  ground: ['That was the ground.', 'We’re a flying sleigh, love.', 'Check your mirrors for planet.'],
  sea: ['We’re not a boat.', 'Reindeer can swim. They’d rather not.', 'That’s the sea. It’s marked in blue.'],
  tree: ['Tree.', 'Pine needles. In my tea.', 'That was a spruce. Give way to spruces.'],
  train: ['Train!'],
};
const MISSES: Partial<Record<Stuff, readonly string[]>> = {
  house: ['That’s on the roof. It’ll be there till March.', 'Close. It’s a chimney, not a slide.'],
  church: ['The vicar’s got one already.'],
  sea: ['Some cod’s very happy.', 'That’s gone to sea.'],
  ground: ['That’s a flower bed.', 'Wait for the gold ring.', 'Somebody’ll trip over that.', 'We’ll call that littering.'],
  shop: ['They sell those. They don’t want them back.'],
};
const LINES = {
  gate: ['That’s it.', 'Nice line.', 'Keep it there.', 'And the next.'],
  turned: ['Edge of the map, that. The wind’ll bring us round.', 'We’re not insured past here.'],
  fast: ['Too fast to stop. Whoa them right back, then come down.'],
  parked: ['Handbrake on. Lovely. Listen to that. Nothing.', 'Parked. Nobody woke up but me.', 'Perfect. Six inches from the kerb.'],
} as const;

const DONE: Record<LessonId, string> = {
  off: 'You’ve got the hang of that. Trevor’s stopped shaking.',
  drops: 'Eight for eight. The big one used to miss the odd one, you know. He’d blame the elves.',
  low: 'I had my eyes shut, but it sounded marvellous.',
  moving: 'The boats haven’t stopped. I don’t think they know how.',
  fog: 'He’ll want that nose back. Don’t tell him we had it on the roof.',
  park: 'That’s the hardest thing there is. Going’s easy. It’s stopping quietly.',
  test: 'Well. I’m pleased to say you’ve passed. There are 1.9 billion children. You’d better get on.',
};
export const LATE = 'That’s sunrise. We don’t do daylight. Have a mince pie and try again.';
export const MANY = 'More than fifteen minors, so I can’t pass you. I can lend you a pie.';
export const CLEAN = 'Not one mark on the sheet. I’ve never had to write that before.';

const last = new Map<readonly string[], number>();
/** One of them, but never the one before. */
export function one(lines: readonly string[], dice = Math.random): string {
  const before = last.get(lines) ?? -1;
  let n = Math.floor(dice() * lines.length);
  if (n === before) n = (n + 1) % lines.length;
  last.set(lines, n);
  return lines[n]!;
}
export function says(news: News): string | undefined {
  switch (news.kind) {
    case 'bump':
    case 'brush':
      return one(BUMPS[news.stuff]);
    case 'missed':
      return one(MISSES[news.stuff] ?? MISSES.ground!);
    case 'home':
      return one(PRAISE);
    case 'gate':
    case 'turned':
    case 'parked':
    case 'fast':
      return one(LINES[news.kind]);
    default:
      return undefined;
  }
}
/** What goes at the bottom of the form. */
export const verdict = (id: LessonId, minors: number): string => (minors === 0 ? CLEAN : DONE[id]);

/** What a minor is called on the form. */
export const COLUMNS = { houses: 'Buildings', trees: 'Trees', ground: 'The planet', misses: 'Parcels gone astray' } as const;
export type Column = keyof typeof COLUMNS;
export const column = (news: News): Column | undefined => {
  if (news.kind === 'missed') return 'misses';
  if (news.kind === 'brush') return 'trees';
  if (news.kind === 'bump') return news.stuff === 'ground' || news.stuff === 'sea' ? 'ground' : 'houses';
  return undefined;
};
