import type { Item, Look } from './looks';
import type { Twist } from './lost';
import type { Role } from './market';
import type { PropKind } from './places';

const ANYONE = [
  'Not me. I know exactly where I am.', 'Do I look lost? Don’t answer that.', 'I’ve been in this queue for an hour. It isn’t a queue.', 'Have you tried the soup? Don’t.',
  'I only came for a candle.', 'Six euros for a potato!', 'It’s a very nice potato.', 'I’m saving this spot for my sister.', 'My feet went home without me.',
  'Is it me you’re looking for? No? Fine.', 'Third mug. Why?', 'We said seven o’clock. We didn’t say where.', 'I’ve bought everyone socks.', 'Sorry, I thought you were my cousin.',
  'I can feel my toes. All four of them.', 'You’re letting the cold in.', 'I like your hat.', 'I’m just here for the smell.', 'Somebody’s dog has had my sausage.',
  'Warm? I’m wearing nine jumpers.', 'I told them I’d stand somewhere obvious.', 'If anybody asks, I left at six.', 'Shh. I’m a surprise.', 'It isn’t snowing, it’s just high up.',
  'This is my best coat.', 'I’ve lost my gloves. Only the left ones.', 'Mulled what, exactly?', 'You’ll never find anybody in this crowd.',
] as const;
const CHILDREN = [
  'I’m not tired.', 'I’ve had four gingerbreads and I can see sounds.', 'Are you lost? You can hold my hand.', 'I licked the lamp post. It was fine.', 'Santa’s real. I’ve got his number.',
  'My mitten is on a string, so it can’t escape.', 'I need the toilet. I’m wearing everything.', 'That snowman winked.', 'Can we go again? Can we go again?',
] as const;
const BY_ROLE: Partial<Record<Role, readonly string[]>> = {
  keeper: ['No, that’s not the price. That’s the price each.', 'Last one! I’ve four hundred in the back.', 'Try one. That’ll be six euros.', 'Everything’s handmade. Not by me.', 'You break it, you’ve bought it. You look at it, same.'],
  skater: ['I can’t stop!', 'Which way is off?', 'I’m not falling. I’m greeting the ice.', 'Mind out!', 'I’ve done this lap before.', 'Let go of the side? Why?'],
  rider: ['Faster!', 'I’ve overtaken nobody.', 'I’m winning.', 'I should have had lunch after.', 'This one’s called Kevin.'],
  band: ['Oom.', 'Pah.', 'That was a wrong note, but it was mine.', 'We take requests. We play “Jingle Bells”.', 'I’m only holding this.'],
  queue: ['There’s a queue, you know.', 'I’ve been good. Mostly. Is it a sliding scale?', 'I’m forty-six and I’ve got a list.', 'He’s on his break. The sign’s wrong.'],
  snowballer: ['Truce! …Not really.', 'You’re on my side now.', 'I’m a pacifist, but look at that hat.', 'Duck!'],
  neighbour: ['Every year. Every single year.', 'Do you know what time it is?', 'Keep the trombones down!', 'I pay extra for the view.', 'Nice, isn’t it? It goes on till January.'],
  judge: ['The nose is a carrot. Bold.', 'I can’t be bribed. What have you got?', 'Number three has no hat. Number three has a bucket.'],
  flyer: ['It’s all right! I can see my house!', 'I only asked for one.', 'Has anybody got a pin? No! Wait!'],
};
const BY_ITEM: Partial<Record<Item, string>> = {
  goose: 'It followed me. We’re very happy.', cat: 'She doesn’t like you. She doesn’t like anyone. It’s lovely.', fish: 'It’s a present. It’s for the cat.', trombone: 'One more song?', ladder: 'I came with a ladder, and I’ll leave with a ladder.',
  skis: 'Just in case.', scissors: 'I’m a very serious wrapper.', cake: 'Don’t bump me. Do not bump me.', yarn: 'It’s a jumper. It might be a tent.', tree: 'It’ll fit. We’ll take the ceiling off.', sledge: 'Pull? I thought you were pulling.',
  baguette: 'It was longer when I bought it.', teddy: 'He’s the one who wanted to come.', balloon: 'If I let go of this I’ll be forgiven, but not soon.', umbrella: 'It’s for the snowballs.', pretzel: 'It’s a knot you can eat.', lantern: 'It’s cosy, this. I can’t see a thing.',
};
const BY_TWIST: Partial<Record<Twist, readonly string[]>> = {
  costumes: ['Guess what I am. No. Guess again.', 'It’s hired. I can’t sit down.', 'I thought everyone was dressing up. Oh, they are.', 'It’s very warm in here.'],
  dark: ['Who’s there?', 'Is that your elbow?', 'I’ve been talking to a lamp post.', 'It’s romantic. Whose hand is this?', 'Shine that somewhere else!'],
  santas: ['Ho ho ho!', 'Ho. Just the one, I’m on a break.', 'No, I’m the real one.', 'I’m the real one’s cousin.', 'Have you been good? Quickly, please.', 'It’s mostly beard.'],
};

/** What somebody says when they turn out not to be lost. `turn` counts up, so that nobody repeats themselves. */
export function quip(person: { readonly id: number; readonly look: Look; readonly role: Role }, twist: Twist, turn: number): string {
  const { look, role, id } = person;
  const lines: string[] = [...(BY_ROLE[role] ?? [])];
  if (!lines.length) {
    const own = look.holds && BY_ITEM[look.holds];
    if (own) lines.push(own);
    const festive = twist === 'santas' ? look.hat === 'santa' : twist === 'costumes' ? !!look.costume : twist === 'dark';
    const special = festive ? (BY_TWIST[twist] ?? []) : [];
    const general = look.build === 'child' ? CHILDREN : ANYONE;
    if (special.length) lines.push(special[id % special.length]!);
    lines.push(general[(id * 7) % general.length]!, general[(id * 7 + 3) % general.length]!);
  }
  return lines[(id + turn) % lines.length]!;
}

export const THINGS: Partial<Record<PropKind, readonly string[]>> = {
  donkey: ['Hee.', 'Haw.'],
  llama: ['It’s a llama. They asked for a camel.', 'The llama looks past you, at something better.'],
  sheep: ['Baa humbug.', 'Baa.'],
  snowman: ['He’s been told he’s through to the final.', 'Cold hands. Cold everything.'],
  'great-tree': ['Forty metres, if you ask the mayor. Eleven, if you don’t.'],
  brazier: ['Oh, that’s better.'],
  grotto: ['Santa is IN. Out of what, it doesn’t say.'],
  bench: ['Wet.'],
  parcels: ['They’re empty. Don’t tell the children.'],
};
/** For somebody who will be asked after, but has not been yet. */
export const TOO_SOON = 'Am I lost? Nobody’s said so yet.';
