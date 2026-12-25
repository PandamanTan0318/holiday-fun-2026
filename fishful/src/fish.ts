/** Who's in the lake, what they sing, and how they'd like it sung back. */
export type Part = 'soprano' | 'alto' | 'tenor' | 'bass';
export const PARTS: readonly Part[] = ['soprano', 'alto', 'tenor', 'bass'];
/** How somebody wants their own tune sung back to them. */
export type Fuss = 'same' | 'backwards' | 'twice' | 'higher' | 'unfinished';
/** Do, re, mi, so and la, as 0 to 4. */
export type Note = 0 | 1 | 2 | 3 | 4;

export interface Look {
  /** Longest and tallest, in metres, more or less. */
  readonly long: number;
  readonly tall: number;
  /** Where along the body it's fattest, from the nose. */
  readonly hump: number;
  readonly back: readonly string[];
  readonly belly: readonly string[];
  readonly fin: string;
  readonly tail: 'fork' | 'fan' | 'point';
  readonly dorsal: 'sail' | 'spikes' | 'long' | 'far' | 'none';
  readonly extra?: 'whiskers' | 'lamp' | 'snout' | 'cowl' | 'plates';
}
export interface Fish {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly part: Part;
  readonly depth: number;
  readonly call: readonly Note[];
  readonly fuss: Fuss;
  /** What they say when it's sung back just as they sang it, and that's not how they like it. */
  readonly huff?: string;
  /** What they say once they're up. */
  readonly hello: string;
  /** Seconds of rest and of pulling, over and over. */
  readonly fight: readonly number[];
  readonly look: Look;
}
export const [RED, AMBER, GOLD, GREEN, TEAL, SKY, BLUE, VIOLET, ROSE, CREAM, SILVER, BROWN, INK] = ['#d3322f', '#ef8a24', '#ffc83d', '#3f9d4e', '#2fb3a4', '#7fd0ea', '#2f6fd0', '#7c4fc0', '#ee7a9b', '#fff0c9', '#cfe0e6', '#8a5a34', '#33406b'];

export const FISH: readonly Fish[] = [
  { id: 'minnie', name: 'Minnie', kind: 'a minnow', part: 'soprano', depth: 4, call: [2, 3], fuss: 'same', hello: 'I’m only small, but I’m told I carry.', fight: [2.2, 0.6], look: { long: 1.1, tall: 0.36, hump: 0.35, back: [GREEN, TEAL], belly: [CREAM, SILVER], fin: AMBER, tail: 'fork', dorsal: 'sail' } },
  { id: 'prickett', name: 'Mrs Prickett', kind: 'a stickleback', part: 'soprano', depth: 7, call: [4, 2, 4], fuss: 'same', hello: 'I was in the last choir. I’m not saying anything about the last choir.', fight: [1.8, 0.8], look: { long: 1.2, tall: 0.44, hump: 0.4, back: [BLUE, TEAL], belly: [RED, ROSE], fin: GOLD, tail: 'fan', dorsal: 'spikes' } },
  { id: 'fairground', name: 'Kevin', kind: 'a goldfish, from the fair', part: 'soprano', depth: 9.5, call: [0, 2], fuss: 'twice', huff: 'Lovely! Sorry, what was it again?', hello: 'I know the first line. I know the first line.', fight: [1.6, 0.6, 1, 0.6], look: { long: 1.4, tall: 0.75, hump: 0.4, back: [AMBER, RED], belly: [GOLD, AMBER], fin: ROSE, tail: 'fan', dorsal: 'sail' } },
  { id: 'iris', name: 'Iris', kind: 'a rainbow trout', part: 'soprano', depth: 12, call: [3, 2, 0], fuss: 'same', hello: 'I do all the high bits. I’ve got the outfit for it.', fight: [2, 1], look: { long: 2, tall: 0.62, hump: 0.4, back: [VIOLET, BLUE, TEAL, GREEN], belly: [ROSE, AMBER, GOLD, CREAM], fin: VIOLET, tail: 'fork', dorsal: 'sail' } },

  { id: 'perch', name: 'Miss Pugh', kind: 'a perch', part: 'alto', depth: 16, call: [1, 2, 1], fuss: 'same', hello: 'I sit at the end of the row. I’ve always sat at the end of the row.', fight: [1.8, 1], look: { long: 1.7, tall: 0.75, hump: 0.35, back: [GREEN, INK, GREEN, INK], belly: [GOLD, CREAM], fin: RED, tail: 'fork', dorsal: 'spikes' } },
  { id: 'tench', name: 'Doreen', kind: 'a tench', part: 'alto', depth: 19, call: [2, 1, 0], fuss: 'backwards', huff: 'No, dear, you’ve got it the wrong way round. Or I have. Turn it round.', hello: 'I read the music from the other side, you see. I’m always opposite somebody.', fight: [2.2, 1.1], look: { long: 1.8, tall: 0.85, hump: 0.45, back: [GREEN, BROWN], belly: [GOLD, GREEN], fin: BROWN, tail: 'fan', dorsal: 'sail' } },
  { id: 'bream', name: 'Pam and Pam', kind: 'two bream', part: 'alto', depth: 22, call: [0, 3], fuss: 'twice', huff: 'That’s one of us done.', hello: 'We’re both called Pam. It’s never been a problem.', fight: [1.4, 0.7, 1.4, 0.7], look: { long: 1.6, tall: 1.05, hump: 0.42, back: [SILVER, SKY], belly: [ROSE, CREAM], fin: INK, tail: 'fork', dorsal: 'long' } },
  { id: 'roach', name: 'Auntie Roach', kind: 'a roach', part: 'alto', depth: 25.5, call: [2, 0, 2], fuss: 'higher', huff: 'Bit low for me, that. Up a step, all of it.', hello: 'I’d have come sooner, but nobody’s ever asked for a roach.', fight: [1.7, 1.1], look: { long: 1.6, tall: 0.7, hump: 0.4, back: [SKY, SILVER], belly: [CREAM, SILVER], fin: RED, tail: 'fork', dorsal: 'sail' } },

  { id: 'pike', name: 'Sir Spencer', kind: 'a pike', part: 'tenor', depth: 29.5, call: [2, 3, 2], fuss: 'higher', huff: 'I’m a tenor. Sing it like one. Higher!', hello: 'I take it there’s a solo. No? There’s a solo now.', fight: [1.5, 1.3], look: { long: 2.8, tall: 0.6, hump: 0.5, back: [GREEN, GOLD, GREEN], belly: [CREAM, GOLD], fin: AMBER, tail: 'fork', dorsal: 'far', extra: 'snout' } },
  { id: 'eel', name: 'Long Colin', kind: 'an eel', part: 'tenor', depth: 33, call: [0, 0, 1], fuss: 'same', hello: 'I can hold a note for as long as I am. That’s quite long.', fight: [1, 0.7, 1, 0.7], look: { long: 3.2, tall: 0.32, hump: 0.3, back: [INK, VIOLET], belly: [GOLD, AMBER], fin: VIOLET, tail: 'point', dorsal: 'long' } },
  { id: 'carp', name: 'Mr Carp', kind: 'a carp', part: 'tenor', depth: 36.5, call: [0, 1, 4], fuss: 'backwards', huff: 'That’s how I sang it. I didn’t say I was happy with it. It’s backwards.', hello: 'It’s too fast, it’s too loud, and it’s cold in here. When do we start?', fight: [1.9, 1.3], look: { long: 2.2, tall: 0.95, hump: 0.38, back: [AMBER, BROWN], belly: [GOLD, CREAM], fin: RED, tail: 'fork', dorsal: 'long', extra: 'whiskers' } },
  { id: 'zander', name: 'Zander', kind: 'a zander', part: 'tenor', depth: 40, call: [1, 3, 2], fuss: 'unfinished', huff: 'You sang the end! The end’s MY bit. Leave me the last note.', hello: 'I’m last in every register. Mum wanted an Aaron.', fight: [1.3, 0.9, 1.7, 1.2], look: { long: 2.2, tall: 0.6, hump: 0.4, back: [TEAL, INK], belly: [SILVER, CREAM], fin: GREEN, tail: 'fork', dorsal: 'spikes' } },

  { id: 'bass', name: 'Barry', kind: 'a bass', part: 'bass', depth: 44.5, call: [1, 0, 1], fuss: 'same', hello: 'Yes. I know. Everybody says it.', fight: [1.8, 1.5], look: { long: 2.4, tall: 0.95, hump: 0.4, back: [INK, BLUE], belly: [SILVER, SKY], fin: BLUE, tail: 'fork', dorsal: 'spikes' } },
  { id: 'monk', name: 'Brother Anselm', kind: 'a monkfish', part: 'bass', depth: 49, call: [2, 2, 1, 0], fuss: 'unfinished', huff: 'Leave the last note, my child. One should always leave a little.', hello: 'I have kept a vow of silence for nineteen years. Did I just… oh, bother.', fight: [1.5, 1.6], look: { long: 2.1, tall: 1, hump: 0.25, back: [BROWN, AMBER], belly: [CREAM, BROWN], fin: BROWN, tail: 'fan', dorsal: 'none', extra: 'cowl' } },
  { id: 'lantern', name: 'Wick', kind: 'an anglerfish', part: 'bass', depth: 53.5, call: [4, 0], fuss: 'twice', huff: 'Half a carol gets you half a fish.', hello: 'I bring my own candle. You’d be amazed how often it’s come up.', fight: [1.2, 1, 1.2, 1], look: { long: 1.9, tall: 1.2, hump: 0.3, back: [VIOLET, INK], belly: [RED, VIOLET], fin: ROSE, tail: 'fan', dorsal: 'none', extra: 'lamp' } },
  { id: 'sturgeon', name: 'Old Mortimer', kind: 'a sturgeon, about 140', part: 'bass', depth: 58, call: [3, 2, 1, 0], fuss: 'backwards', huff: 'In my day it went the other way. Everything did.', hello: 'I sang here before there was any water. I couldn’t tell you how.', fight: [1.6, 1.8], look: { long: 3.6, tall: 0.75, hump: 0.4, back: [SILVER, INK, SILVER], belly: [CREAM, SKY], fin: INK, tail: 'point', dorsal: 'far', extra: 'plates' } },
];
export type FishId = string;
export const fishOf = (id: FishId): Fish => FISH.find((each) => each.id === id)!;

/** What has to be sung for them to come. */
export function answerTo({ call, fuss }: Pick<Fish, 'call' | 'fuss'>): Note[] {
  switch (fuss) {
    case 'same':
      return [...call];
    case 'backwards':
      return [...call].reverse();
    case 'twice':
      return [...call, ...call];
    case 'higher':
      return call.map((note) => Math.min(4, note + 1) as Note);
    case 'unfinished':
      return call.slice(0, -1);
  }
}
/** How far down the line goes, for how many have been found. It's longer for each part that's full. */
export const LINES = [13.5, 27.5, 42, 60] as const;
export const lineFor = (found: number): number => LINES[Math.min(LINES.length - 1, Math.floor(found / 4))]!;

/** Bits of the old church, on their way down for ninety years. */
export interface Relic {
  readonly id: string;
  readonly name: string;
  readonly depth: number;
  readonly says: string;
}
export const RELICS: readonly Relic[] = [
  { id: 'board', name: 'The hymn board', depth: 11, says: 'It says 47, 212 and 9. Somebody’s been getting those ready for ninety years.' },
  { id: 'plate', name: 'The collection plate', depth: 23.8, says: 'There’s fourpence in it, and a button. The button’s from the vicar.' },
  { id: 'candles', name: 'The altar candles', depth: 31.2, says: 'A bit damp.' },
  { id: 'cock', name: 'The weathercock', depth: 42.3, says: 'It’s pointing at “wet”.' },
  { id: 'pipe', name: 'An organ pipe', depth: 51.3, says: 'You blow it. Something at the bottom of the lake blows back.' },
  { id: 'bell', name: 'The bell', depth: 59.7, says: 'They say you can hear it on a still night. You could until now, anyway. It was the only one.' },
];
