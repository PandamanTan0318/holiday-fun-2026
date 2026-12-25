import { covers, inside, packings, squares, type Boot, type Packed } from './boot';
import type { Look } from './car';
import { IDS, THINGS, type ThingId } from './things';

export interface Job {
  readonly door: string;
  readonly who: string;
  readonly boot: Boot;
  readonly look: Look;
  readonly things: readonly ThingId[];
  /** One way to do it with nobody upset, in an order that stays up. */
  readonly answer: readonly Packed[];
  readonly to: string;
  readonly miles: number;
  readonly ask: string;
  /** The letter, if it all went well. */
  readonly thanks: string;
}

/** A packed boot, written as `thing x y turn`. */
export const unwrap = (text: string): Packed[] =>
  text.split(', ').map((each) => {
    const [id, x, y, turn] = each.split(' ');
    return { id: id as ThingId, x: Number(x), y: Number(y), turn: Number(turn) };
  });
const job = ({ answer, ...rest }: Omit<Job, 'answer' | 'things'> & { answer: string }): Job => {
  const packed = unwrap(answer);
  return { ...rest, answer: packed, things: [...packed].map(({ id }) => id).sort((a, b) => squares(b, 0).length - squares(a, 0).length || (a < b ? -1 : 1)) };
};

export const JOBS: readonly Job[] = [
  job({
    door: 'No. 1', who: 'Mrs Okafor', to: 'Slough', miles: 9,
    boot: ['.oo.', '....', '....'], look: { style: 'car', paint: '#c4161c', plate: 'M1N 1' },
    answer: 'suitcase 0 1 0, hockey 2 0 2, holdall 0 0 0',
    ask: 'You did a lovely job with the recycling bins. Could you have a look at my boot?',
    thanks: 'It all went in, and it all came out again. I’ve told the whole street about you.',
  }),
  job({
    door: 'No. 2', who: 'The Pattersons', to: 'Swindon', miles: 71,
    boot: ['.ooo.', '.....', '.....'], look: { style: 'car', paint: '#0a56a4', plate: 'TR1 FLE' },
    answer: 'holdall 0 2 0, crackers 2 2 0, ladder 0 1 1, scooter 2 0 2, trifle 0 0 0',
    ask: 'We hear you’re the one who’s good at this. We’ve got a trifle, and nothing must go on top of it. Last year it was a stepladder.',
    thanks: 'The trifle was still a trifle. Nobody knew what to say. Dad had to go and stand in the garden.',
  }),
  job({
    door: 'No. 3', who: 'Mr Lindqvist', to: 'Barnsley', miles: 168,
    boot: ['#ooo#', '.....', '.....', '.....'], look: { style: 'car', paint: '#f07d00', plate: 'H3 AVY' },
    answer: 'cake 0 3 0, clock 3 0 0, crackers 4 1 1, suitcase 0 1 0, trifle 1 0 0',
    ask: 'My sister’s fruit cake must go on the floor of the car. In 1998 it was on the parcel shelf, and we lost the car.',
    thanks: 'The cake didn’t move, and nor did the car until second gear. It’s our tenth year with this cake.',
  }),
  job({
    door: 'No. 4', who: 'Bev and Sandra', to: 'Leicester', miles: 98,
    boot: ['.oooo.', '.oooo.', '......', '......'], look: { style: 'estate', paint: '#7a3b12', plate: 'W1E NER' },
    answer: 'cake 0 3 0, boots 2 2 3, wine 4 2 0, log 0 0 1, parcels 1 1 0, dog 2 0 0, crackers 3 0 0',
    ask: 'Colin likes to look out of the window. Don’t put him next to anything he could eat. He once ate a road atlas, and we’ve never found out where he was going.',
    thanks: 'Colin saw eleven other dogs, a horse and a windsock. The yule log arrived with both its ends.',
  }),
  job({
    door: 'No. 5', who: 'Farid', to: 'Grimsby', miles: 180,
    boot: ['.oooo.', '......', '......', '......'], look: { style: 'taxi', paint: '#1c1e21', plate: 'TAX1' },
    answer: 'bike 0 2 0, highchair 3 1 0, weights 5 1 1, boots 1 1 1, secret 0 0 1, plant 3 0 0, trifle 1 0 0',
    ask: 'There’s a bike in there that nobody’s to know about, and Mum’s surprise. Keep both out of the window. I don’t mind what they see of the dumbbell.',
    thanks: 'They didn’t suspect a thing. I had to charge them for the waiting time, though. It’s automatic.',
  }),
  job({
    door: 'No. 6', who: 'Mr Whippington', to: 'Whitby', miles: 251,
    boot: ['oooooo', '......', '......', '......'], look: { style: 'ices', paint: '#f7c9d4', plate: 'ICE 99' },
    answer: 'icecream 0 3 0, cat 3 2 0, bottle 5 2 0, snowman 0 1 0, lamp 0 0 0, boots 2 1 1, pudding 4 0 0, goldfish 3 0 0',
    ask: 'The freezer’s packed up. So anything cold has to stay away from anything hot, and the cat’s to stay away from the goldfish. They’ve got history.',
    thanks: 'The snowman got out, stretched his arms, and went for a look at the sea. We had to queue for an ice cream like everybody else.',
  }),
  job({
    door: 'No. 7', who: 'Graves and Daughter', to: 'Bury', miles: 199,
    boot: ['ooooooo', '.......', '.......'], look: { style: 'hearse', paint: '#101113', plate: 'RIP 1' },
    answer: 'swan 0 1 0, secret 3 2 0, cactus 4 0 0, sprout 6 2 0, balloon 1 0 0, parcels 3 0 1, bauble 0 0 0',
    ask: 'It’s our one day off. We’d ask that the cactus doesn’t touch the swan or the balloons. A bang in one of these gives people quite the wrong idea.',
    thanks: 'Everyone took their hats off to the swan as we went by. It was very moving. Then it was the balloons’ turn.',
  }),
  job({
    door: 'No. 8', who: 'All eleven of the Hallorans', to: 'Holyhead', miles: 276,
    boot: ['#ooooo#', '.ooooo.', '.......', '.......', '#.....#'], look: { style: 'camper', paint: '#2d8f86', plate: 'NO 5EATS' },
    answer: 'bagpipes 1 3 0, stilton 3 3 2, teeth 5 4 0, drum 0 2 0, grandad 5 2 0, crackers 2 2 0, shepherd 0 1 1, baby 3 0 0, sheep 1 0 0',
    ask: 'She’s only just gone off, so nothing noisy by the baby, and nothing that smells. Grandad’s teeth stay with Grandad’s case. The sheep stays with its shepherd, or it frets.',
    thanks: 'She slept the whole way, and so did the driver’s side. Grandad had an apple in Llangollen, just because he could.',
  }),
  job({
    door: 'No. 24', who: 'Nicholas', to: 'Everywhere', miles: 74_000_000,
    boot: ['oooooo..', 'oooooo..', '........', '........'], look: { style: 'sleigh', paint: '#c4161c', plate: 'HO HO 0' },
    answer: 'sack 0 1 0, list 3 3 0, reindeer 3 0 0, sprout 4 2 0, carrots 6 0 0, crackers 7 0 1, pie 0 0 1, snowman 2 0 0, goldfish 1 0 0, trifle 4 0 0',
    ask: 'I don’t like to bother anyone tonight, but I’ve heard you’re very good. The top half sticks out, so keep the naughty list down below. You’re not on it. You were, but there’s been a recount.',
    thanks: 'Done by four, with my feet up. I’ve been doing this since the year 343, and I’ve never once been able to find the carrots. Look in your own boot.',
  }),
];

/** The same numbers for everybody on the same day. */
function dice(seed: number): () => number {
  let a = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let b = Math.imul(a ^ (a >>> 15), 1 | a);
    b = (b + Math.imul(b ^ (b >>> 7), 61 | b)) ^ b;
    return ((b ^ (b >>> 14)) >>> 0) / 4294967296;
  };
}
const FRIENDS = ['Somebody’s cousin', 'A man from Penge', 'Two nuns', 'A brass band', 'The other Pattersons', 'A driving instructor', 'Somebody from the council', 'A vet', 'The bride', 'A retired spy', 'Half a pantomime horse', 'The people who bought your old sofa'];
const TOWNS: readonly (readonly [string, number])[] = [['Penzance', 281], ['Hull', 195], ['Little Snoring', 118], ['Wigan', 198], ['Great Yarmouth', 137], ['Ullapool', 595], ['Nether Wallop', 73], ['Milton Keynes', 54], ['Cardiff', 151], ['Barrow-in-Furness', 280], ['Ware', 23], ['Loose', 41]];
const ASKS = ['We’ve driven a very long way so that you could do this.', 'You don’t know us, but Mrs Okafor said to come.', 'Is this the right house? The one with the packing?', 'We’ve tried everything except leaving things behind.', 'We did it ourselves last year. We’d rather not say more than that.', 'It all went in on the way here. We can’t explain it.'];
const WELLS = ['It was so good that we didn’t want to unpack. We’ve had Christmas in the car.', 'We went over a level crossing at speed, and nothing so much as clinked.', 'We’ve taken a photograph of it, and had it framed.', 'We’ll be back next year. We’ve already bought more things.', 'The police stopped us, but only to have a look.', 'Not one thing in the wrong place. We’ve started to wonder about you.'];
const PAINTS = ['#c4161c', '#0a56a4', '#f07d00', '#7a3b12', '#2d8f86', '#5b2a83', '#1c1e21'];
const ROOM: readonly (readonly [Look['style'], Boot])[] = [
  ['car', ['.ooo.', '.....', '.....', '.....']],
  ['car', ['#oooo#', '......', '......', '......']],
  ['estate', ['.oooo.', '.oooo.', '......', '......']],
  ['camper', ['#ooooo#', '.ooooo.', '.......', '.......']],
  ['hearse', ['ooooooo', 'ooooooo', '.......']],
];
/** Which day it is where the visitor is, counted from New Year's Day 1970. */
export const today = (now = new Date()): number => Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);

/** Somebody new at the end of the road each day, with a boot that's known to go. */
export function stranger(day: number): Job {
  const roll = dice(day);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(roll() * list.length)]!;
  const shuffle = <T>(list: readonly T[]): T[] => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  };
  for (;;) {
    const [style, boot] = pick(ROOM);
    let room = boot.reduce((sum, row, y) => sum + [...row].filter((_, x) => inside(boot, x, y)).length, 0);
    const things: ThingId[] = [];
    for (const id of shuffle(IDS)) {
      const { beside } = THINGS[id];
      const both = beside && !things.includes(beside) ? [id, beside] : [id];
      const takes = both.reduce((sum, each) => sum + squares(each, 0).length, 0);
      if (things.includes(id) || takes > room || things.length + both.length > 9) continue;
      things.push(...both);
      room -= takes;
    }
    const fussy = things.filter((id) => {
      const { up, bare, floor, window, apart, beside } = THINGS[id];
      return bare || floor || window || apart || beside || (up && squares(id, 0).length > 4);
    }).length;
    if (room > 2 || fussy < 3) continue;
    const packed = packings(boot, things, 4000, shuffle).next().value as Packed[] | undefined;
    const answer = packed && steady(boot, packed);
    if (!answer) continue;
    const [to, miles] = pick(TOWNS);
    return { door: 'The end of the road', who: pick(FRIENDS), boot, look: { style, paint: pick(PAINTS), plate: `XM4 S${day % 100}` }, things, answer, to, miles, ask: pick(ASKS), thanks: pick(WELLS) };
  }
}
/** The same boot, in an order where each thing stays where it's put. */
export function steady(boot: Boot, packed: readonly Packed[]): Packed[] | null {
  const out: Packed[] = [];
  const left = [...packed];
  while (left.length) {
    const next = left.findIndex((each) => covers(each).some(([x, y]) => !inside(boot, x, y + 1) || out.some((under) => covers(under).some(([ux, uy]) => ux === x && uy === y + 1))));
    if (next < 0) return null;
    out.push(...left.splice(next, 1));
  }
  return out;
}
