export type Kind = 'fox' | 'bear' | 'rabbit' | 'penguin' | 'owl' | 'reindeer' | 'cat' | 'mouse' | 'hedgehog' | 'badger' | 'walrus' | 'snowman';

interface Character {
  readonly feathers?: true;
  /** How high they mumble, in hertz. */
  readonly voice: number;
  /** What they say when accused of something they did not do. */
  readonly huff: string;
  /** And when they did. */
  readonly confession: string;
}

export const KINDS: Record<Kind, Character> = {
  fox: { voice: 330, huff: 'Everyone always blames the fox. I was asleep by nine.', confession: 'Fine. But I’d like it noted that I used a napkin.' },
  bear: { voice: 110, huff: 'I’m meant to be hibernating. I haven’t eaten since October.', confession: 'I woke up in November and it was right there.' },
  rabbit: { voice: 520, huff: 'I brought my own carrots, thank you.', confession: 'It was nearly a vegetable. If you squint.' },
  penguin: { feathers: true, voice: 290, huff: 'In this suit? I’d have crumbs all down my front.', confession: 'I dressed for dinner. Then I had dinner.' },
  owl: { feathers: true, voice: 210, huff: 'Who? Me? Who?', confession: 'I’m up all night. What did you think I was doing?' },
  reindeer: { voice: 170, huff: 'My antlers don’t fit through the kitchen door. Do check.', confession: 'It’s my one week of work a year. I need the energy.' },
  cat: { voice: 440, huff: 'I knocked it off the table. I didn’t eat it.', confession: 'I regret nothing, and I’d like my chin scratched.' },
  mouse: { voice: 660, huff: 'It was four times my size!', confession: 'It was four times my size. It took all night.' },
  hedgehog: { voice: 390, huff: 'I’m prickly, not hungry.', confession: 'Some of it got stuck to my back. I had to finish the job.' },
  badger: { voice: 140, huff: 'I’ll be mentioning this in my review.', confession: 'Four stars. A little dry in the middle.' },
  walrus: { voice: 90, huff: 'This is moustache, not icing.', confession: 'All right, it’s icing. It isn’t all moustache.' },
  snowman: { voice: 250, huff: 'The kitchen is warm. Think about it.', confession: 'I lost half a hip in that kitchen, and it was worth it.' },
};
