/** What a present can be. Everybody in the room likes some of these and not others. */
export const TAGS = ['tasty', 'noisy', 'alive', 'useful', 'shiny', 'big', 'old', 'cosy'] as const;
export type Tag = (typeof TAGS)[number];

export interface Gift {
  readonly id: string;
  /** With its article, to go in the middle of a sentence. */
  readonly name: string;
  readonly about: string;
  readonly tags: readonly Tag[];
  /** A bit better than it needed to be. */
  readonly nice?: boolean;
}

/** Everything that might be in a parcel, except her. */
export const GIFTS: readonly Gift[] = [
  { id: 'fruitcake', name: 'a fruitcake', about: 'It has been round the family three times. Nobody has ever cut it.', tags: ['tasty', 'old'] },
  { id: 'trifle', name: 'a trifle', about: 'Serves thirty. Whoever wrapped it is still washing their hands.', tags: ['tasty', 'big'], nice: true },
  { id: 'cheese', name: 'a whole cheese', about: 'It arrived before the person carrying it did.', tags: ['tasty', 'big', 'old'] },
  { id: 'fondue', name: 'a fondue set', about: 'Some of the last fondue is still in it.', tags: ['tasty', 'useful'] },
  { id: 'chocolates', name: 'a box of chocolates', about: 'Only the coffee creams are left. They have very smart wrappers.', tags: ['tasty', 'shiny'] },
  { id: 'gingerbread', name: 'a singing gingerbread man', about: 'He knows one song. He knows how it ends.', tags: ['tasty', 'noisy'] },
  { id: 'keith', name: 'Keith, a sourdough starter', about: 'Needs feeding twice a day. Bubbles when he hears his name.', tags: ['tasty', 'alive'] },
  { id: 'soup', name: 'a hot-water bottle of soup', about: 'Tomato. Do not roll over.', tags: ['tasty', 'cosy'], nice: true },
  { id: 'pie', name: 'a blackbird pie', about: 'Four and twenty of them, and they want a word.', tags: ['tasty', 'noisy', 'alive'] },
  { id: 'bagpipes', name: 'a set of bagpipes', about: 'From the people downstairs, who have just moved out.', tags: ['noisy', 'old'] },
  { id: 'drums', name: 'a drum kit', about: 'Given to parents, by people who aren’t.', tags: ['noisy', 'big', 'shiny'] },
  { id: 'fish', name: 'a singing fish on a plaque', about: 'Nobody has found the switch.', tags: ['noisy', 'shiny'] },
  { id: 'cuckoo', name: 'a cuckoo clock', about: 'Eleven minutes fast, and rude about it.', tags: ['noisy', 'old', 'useful'] },
  { id: 'slippers', name: 'a pair of squeaky slippers', about: 'One squeaks. The other one answers.', tags: ['noisy', 'cosy'] },
  { id: 'parrot', name: 'a parrot', about: 'It has lived with three different families and it remembers everything.', tags: ['noisy', 'alive'], nice: true },
  { id: 'torch', name: 'a torch you have to shout at', about: 'ON. No, ON.', tags: ['noisy', 'useful'] },
  { id: 'tortoise', name: 'a tortoise', about: 'A hundred and four years old. Will be needing your spare room after you’ve gone.', tags: ['alive', 'old'], nice: true },
  { id: 'cactus', name: 'a cactus in a jumper', about: 'It’s so you can hug it. Don’t hug it.', tags: ['alive', 'cosy'] },
  { id: 'ants', name: 'an ant farm', about: 'They’ve seen your kitchen and they have some ideas.', tags: ['alive', 'useful'] },
  { id: 'goldfish', name: 'a goldfish in a crystal bowl', about: 'The fish is called Crystal. It’s a perfectly ordinary bowl.', tags: ['alive', 'shiny'] },
  { id: 'tree', name: 'another Christmas tree', about: 'You have one. This one is bigger, and knows it.', tags: ['alive', 'big'] },
  { id: 'cat', name: 'a cardboard box with a cat in it', about: 'The box was the present. The cat has made its own arrangements.', tags: ['alive', 'cosy'], nice: true },
  { id: 'egg', name: 'a dinosaur egg', about: 'Sold as a paperweight. It’s getting warmer.', tags: ['alive', 'old', 'big'] },
  { id: 'ladder', name: 'a ladder', about: 'Wrapped beautifully. Fooled nobody.', tags: ['useful', 'big'], nice: true },
  { id: 'socks', name: 'forty pairs of socks', about: 'You’ll laugh, and then you’ll wear every one.', tags: ['useful', 'cosy'], nice: true },
  { id: 'map', name: 'a road map of Belgium', about: 'From 1958. Somebody has crossed out a town.', tags: ['useful', 'old'] },
  { id: 'iron', name: 'an iron', about: 'Brand new. It isn’t a hint. It’s a bit of a hint.', tags: ['useful', 'shiny'] },
  { id: 'disco', name: 'a mirror ball', about: 'Does the whole street. The street has asked you to stop.', tags: ['shiny', 'big'], nice: true },
  { id: 'tiara', name: 'a tiara with a bell on', about: 'So that they can always find you.', tags: ['shiny', 'noisy'] },
  { id: 'trophy', name: 'somebody else’s bowling trophy', about: 'Second place, 1966. Holds four pints.', tags: ['shiny', 'useful', 'old'] },
  { id: 'gown', name: 'a tinsel dressing gown', about: 'Warm, and visible from the air.', tags: ['shiny', 'cosy'], nice: true },
  { id: 'lava', name: 'a lava lamp', about: 'It’s the same lava they had in the old days.', tags: ['shiny', 'old'], nice: true },
  { id: 'spoon', name: 'one enormous spoon', about: 'There must be an enormous drawer somewhere.', tags: ['shiny', 'big', 'useful'] },
  { id: 'beanbag', name: 'a beanbag', about: 'Easy to get into. That’s all anybody can tell you about it.', tags: ['big', 'cosy'], nice: true },
  { id: 'canoe', name: 'half a canoe', about: 'Your cousin got the other half. You’ll have to talk to each other now.', tags: ['big', 'useful'] },
  { id: 'clock', name: 'a grandfather clock', about: 'It stopped when the old man died. He wasn’t yours. It’s just an odd thing to be told.', tags: ['big', 'old', 'noisy'] },
  { id: 'portrait', name: 'an oil painting of the host', about: 'Larger than life. The eyes follow you, and so does the host.', tags: ['big', 'old'] },
  { id: 'scarf', name: 'a very long scarf', about: 'Somebody is still knitting the other end.', tags: ['big', 'cosy'] },
  { id: 'sandal', name: 'a Roman sandal', about: 'Just the left. The Romans still have the right.', tags: ['old', 'useful'] },
  { id: 'typewriter', name: 'a typewriter', about: 'The E is missing. Mrry Christmas.', tags: ['old', 'noisy', 'useful'] },
  { id: 'quilt', name: 'a patchwork quilt', about: 'Every square was once somebody’s favourite shirt. Some of them want it back.', tags: ['old', 'cosy'], nice: true },
];

export const ELEPHANT: Gift = {
  id: 'elephant',
  name: 'a white elephant',
  about: 'An actual one. She’s very sorry about the box.',
  tags: ['alive', 'big'],
};

/** Everything that can be brought home. */
export const SHELF: readonly Gift[] = [...GIFTS, ELEPHANT];

export const isFood = (gift: Gift): boolean => gift.tags.includes('tasty');
export const isElephant = (gift: Gift): boolean => gift === ELEPHANT;

/** "a trifle" as "the trifle", for once it has been met. */
export const the = (gift: Gift): string => gift.name.replace(/^(a set of|a pair of|an?|one|another) /, 'the ').replace(/, .*/, '');
export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
