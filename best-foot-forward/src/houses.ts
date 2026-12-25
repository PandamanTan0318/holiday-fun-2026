/** Haver Brae, from the bottom to the top. */
import { Paving, type Street } from './street';
import type { Gift } from './walk';

export interface House {
  readonly who: string;
  /** On the way. */
  readonly tip: string;
  readonly street: () => Street;
  /** Seconds for the bells. */
  readonly bells: number;
  /** As few as this is light on your feet. */
  readonly steps: number;
  /** At the door. */
  readonly hello: string;
  readonly bye: string;
  readonly tint: string;
}

export const HOUSES: readonly House[] = [
  {
    who: 'Mrs Imrie, number 1',
    tip: 'Press anywhere and drag. That’s your back foot. Put it in front of the other one.',
    street: () => new Paving().snow(520).step(12, 260).door(15),
    bells: 18,
    steps: 10,
    hello: 'Oh, he’s tall! Alec, come and see how tall he is. Mind the lamp.',
    bye: 'You’ll have some dumpling before you go. You will.',
    tint: '#b9654f',
  },
  {
    who: 'The Misses Baird, number 3',
    tip: 'Lift it higher for the bins. The longer you stand on one leg, the less it likes it.',
    street: () => new Paving().snow(260).step(12, 220).over('bin', 44, 40).snow(230).over('sledge', 26, 86).snow(200).door(30),
    bells: 22,
    steps: 13,
    hello: 'A dark stranger! And we’re in our slippers. Both of us. Every year.',
    bye: 'We’ve made a dumpling each. We don’t want to know which one you prefer.',
    tint: '#8d6a86',
  },
  {
    who: 'Mr Purdie, number 5',
    tip: 'That’s ice. Small steps, and keep your feet under you.',
    street: () => new Paving().snow(240).ice(300).snow(130).over('wall', 30, 34).snow(110).ice(260).snow(90).door(26),
    bells: 32,
    steps: 21,
    hello: 'You came over the ice? I’ve been stuck in here since Tuesday. I went out for the milk on my front.',
    bye: 'It’s yesterday’s dumpling. It’s better the second day. It’s the ninth.',
    tint: '#6d8378',
  },
  {
    who: 'Wee Isla, number 7',
    tip: 'Don’t stand on the cats. There’s nothing more to it than that.',
    street: () => new Paving().snow(230).cat().snow(120).cat(80).snow(66).cat().snow(150).over('bin', 44, 40).cat(56).snow(140).door(26),
    bells: 26,
    steps: 14,
    hello: 'MUM. It’s a man with legs. Can he stay? He’s got further up than the last one.',
    bye: 'I helped with the dumpling. I put the button in it.',
    tint: '#c08a4a',
  },
  {
    who: 'The Reverend Tosh, number 9',
    tip: 'Five stones, and a burn that’s colder than it looks.',
    street: () => new Paving().snow(260).burn([64, 70, 78, 84, 60, 66], 58).snow(200).over('gate', 62, 14).snow(150).door(30),
    bells: 32,
    steps: 15,
    hello: 'Over the burn, is it? There’s a bridge. There’s been a bridge since 1840.',
    bye: 'Sit. Eat. There’s a short reading, and a long one.',
    tint: '#66798f',
  },
  {
    who: 'Farmer Geddes, the end house',
    tip: 'The sheep aren’t going to look where they’re going. So one of you had better.',
    street: () => new Paving().snow(230).over('gate', 62, 14).snow(90).sheep(330).snow(60).lamp().snow(80).ice(150, 10).snow(80).sheep(280, 62).snow(60).lamp().snow(70).over('wall', 40, 34).snow(120).door(28),
    bells: 44,
    steps: 19,
    hello: 'Did you shut the gate? You did not shut the gate. Come away in anyway.',
    bye: 'It’s a mutton dumpling. Don’t tell them out there.',
    tint: '#a0705a',
  },
  {
    who: 'Captain Rennie, the lookout',
    tip: 'When the wind gets up, keep both feet down till it’s past.',
    street: () => new Paving().snow(240, 10).gust(900, 7).snow(260, 24).over('wall', 34, 34).snow(200, 20).ice(180).snow(226, 20).lamp().snow(120).over('snowman', 58, 44).snow(150).door(28),
    bells: 60,
    steps: 21,
    hello: 'Force nine! And not a hair out of place. Is that your own hair?',
    bye: 'Ship’s dumpling. You can eat it, or you can tie up to it.',
    tint: '#4f7f8d',
  },
  {
    who: 'Dr McQuarrie, the top of the steps',
    tip: 'Up. One at a time’s fine. Nobody’s timing you. Well, the bells are.',
    street: () =>
      new Paving().snow(230).step(20, 70).step(20, 64).step(22, 64).step(24, 130).cat(50).snow(60).lamp().snow(60).step(26, 64).step(28, 64).step(30, 120).ice(150).step(26, 70).step(34, 150).burn([60, 70, 60], 50, true).snow(130).door(34),
    bells: 40,
    steps: 22,
    hello: 'I’m a doctor. I’ve been watching those knees since the bottom of the hill, and I’ve got questions.',
    bye: 'Strictly speaking, you shouldn’t have any more dumpling. Say when.',
    tint: '#7d5f8f',
  },
  {
    who: 'The last house on the Brae',
    tip: 'There’s one more. There’s no light on.',
    street: () =>
      new Paving().snow(230).gust(620, 6).ice(200, 16).snow(110).cat(54).snow(90).over('gate', 66, 14).snow(80).lamp().snow(80).sheep(300, 54).snow(80).lamp().snow(60).burn([70, 78, 74, 66], 54, true).snow(120).over('snowman', 62, 44).snow(110).ice(150).step(26, 70).step(28, 110).door(36),
    bells: 84,
    steps: 30,
    hello: '',
    bye: '',
    tint: '#59636f',
  },
];

/** What comes of what you brought, or didn't. */
export const LUCK: Readonly<Record<Gift, { readonly name: string; readonly yes: string; readonly no: string }>> = {
  coal: { name: 'the coal', yes: 'warm', no: 'It’ll be cold.' },
  shortbread: { name: 'the shortbread', yes: 'fed', no: 'There’ll be a lot of toast.' },
  salt: { name: 'the salt', yes: 'tasty', no: 'It’ll all want salt.' },
  ginger: { name: 'the ginger wine', yes: 'merry', no: 'Nobody’ll sing.' },
};
export function fortune(brought: readonly Gift[]): string {
  const all: Gift[] = ['coal', 'shortbread', 'salt', 'ginger'];
  const good = all.filter((gift) => brought.includes(gift)).map((gift) => LUCK[gift].yes);
  const bad = all.filter((gift) => !brought.includes(gift)).map((gift) => LUCK[gift].no);
  if (!good.length) return 'You’ve brought nothing but yourself. It’ll be a quiet year, and they’ll have to make their own fun.';
  const list = good.length === 1 ? good[0]! : `${good.slice(0, -1).join(', ')} and ${good.at(-1)!}`;
  return bad.length ? `They’ll be ${list} this year. ${bad.join(' ')}` : `They’ll be ${list} the whole year.`;
}

/** Everybody gets the same long way home on the same day. It goes on for as long as you do. */
export function longWay(seed: number, long = 60): Street {
  let state = (seed * 2654435761) >>> 0 || 1;
  const chance = (): number => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) >>> 0;
    state = Math.imul(state ^ (state >>> 13), 3266489917) >>> 0;
    state = (state ^ (state >>> 16)) >>> 0;
    return state / 4294967296;
  };
  const between = (low: number, high: number): number => Math.round(low + (high - low) * chance());
  const road = new Paving().snow(260);
  let last = -1;
  for (let i = 0; i < long; i++) {
    const hard = Math.min(1, i / 26);
    let kind = Math.floor(chance() * Math.min(9, 3 + i * 0.6));
    if (kind === last) kind = (kind + 1) % 3;
    last = kind;
    if (kind === 0) road.over(chance() < 0.5 ? 'bin' : 'wall', between(26, 34 + hard * 20), 38);
    else if (kind === 1) road.ice(between(110, 160 + hard * 150));
    else if (kind === 2) road.cat(between(44, 54 + hard * 26));
    else if (kind === 3) for (let n = between(2, 4); n > 0; n--) road.step(between(14, 22 + hard * 10), 66);
    else if (kind === 4) road.over('gate', between(50, 58 + hard * 10), 14);
    else if (kind === 5) road.burn(Array.from({ length: between(2, 3 + hard * 2) }, () => between(54, 64 + hard * 18)), 56, hard > 0.5 && chance() < 0.5);
    else if (kind === 6) road.sheep(between(240, 340), between(40, 48 + hard * 18));
    else if (kind === 7) road.gust(520, 5 + hard * 2.5).snow(between(150, 210));
    else road.over('sledge', 26, 86);
    road.snow(between(120, 190 - hard * 40));
    if (i % 3 === 2) road.lamp().snow(80);
  }
  return road.door();
}
