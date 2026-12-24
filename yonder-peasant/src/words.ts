import { ROOMS, THINGS, type RoomId, type Thing, type Way } from './world';

export type Act =
  | 'look' | 'examine' | 'lookout' | 'lookup' | 'lookback' | 'go' | 'goto' | 'in' | 'out' | 'take' | 'drop' | 'put' | 'give' | 'show' | 'throw'
  | 'talk' | 'ask' | 'askfor' | 'tell' | 'say' | 'introduce' | 'thank' | 'kiss' | 'hug' | 'pet' | 'wake' | 'push' | 'open' | 'close' | 'knock' | 'ring'
  | 'read' | 'wear' | 'remove' | 'eat' | 'taste' | 'drink' | 'light' | 'snuff' | 'thaw' | 'fill' | 'pour' | 'hit' | 'scrape' | 'clean' | 'sing' | 'dance' | 'jump'
  | 'pray' | 'sleep' | 'wait' | 'smell' | 'listen' | 'dig' | 'tread' | 'follow' | 'sit' | 'stand' | 'count' | 'buy' | 'wave' | 'bow' | 'climb' | 'use' | 'magic'
  | 'xyzzy' | 'undo' | 'restart' | 'help' | 'hint' | 'inventory' | 'score' | 'map' | 'save' | 'yes' | 'no' | 'hello' | 'swear' | 'who' | 'sorry' | 'goodbye' | 'snowball' | 'hide' | 'play' | 'dunno' | 'snowman';

/** Longest first, so that "look out of" is not a "look". */
const VERBS: readonly (readonly [string, Act])[] = (
  [
    ['look out of', 'lookout'], ['look outside', 'lookout'], ['look from', 'lookout'], ['look out', 'lookout'], ['look through', 'lookout'], ['gaze out of', 'lookout'], ['look up', 'lookup'], ['look back', 'lookback'], ['look behind me', 'lookback'],
    ['look around', 'look'], ['look round', 'look'], ['look at', 'examine'], ['look in', 'examine'], ['look inside', 'examine'], ['look under', 'examine'], ['look behind', 'examine'], ['look on', 'examine'], ['look for', 'examine'],
    ['look', 'look'], ['l', 'look'], ['examine', 'examine'], ['x', 'examine'], ['inspect', 'examine'], ['study', 'examine'], ['search', 'examine'], ['check', 'examine'], ['watch', 'examine'], ['find', 'examine'], ['describe', 'examine'],
    ['go to', 'goto'], ['go back to', 'goto'], ['walk to', 'goto'], ['run to', 'goto'], ['return to', 'goto'], ['visit', 'goto'],
    ['go in', 'in'], ['go inside', 'in'], ['go into', 'in'], ['walk in', 'in'], ['walk into', 'in'], ['enter', 'in'], ['go through', 'in'], ['go out', 'out'], ['go outside', 'out'], ['exit', 'out'], ['leave', 'out'], ['escape', 'out'], ['get out', 'out'],
    ['out', 'out'], ['outside', 'out'], ['in', 'in'], ['inside', 'in'],
    ['go', 'go'], ['walk', 'go'], ['run', 'go'], ['head', 'go'],
    ['step into', 'tread'], ['step in', 'tread'], ['tread in', 'tread'], ['tread on', 'tread'], ['tread', 'tread'],  ['stand in', 'tread'], ['mark', 'tread'], ['follow', 'follow'], ['track', 'follow'], ['chase', 'follow'],
    ['pick up', 'take'], ['take off', 'remove'], ['take', 'take'], ['get', 'take'], ['grab', 'take'], ['steal', 'take'], ['fetch', 'take'], ['carry', 'take'], ['collect', 'take'], ['gather', 'take'], ['catch', 'take'], ['lift', 'take'], ['hold', 'take'], ['borrow', 'take'],
    ['put on', 'wear'], ['put down', 'drop'], ['drop', 'drop'], ['discard', 'drop'], ['put', 'put'], ['place', 'put'], ['lay', 'put'], ['set', 'put'], ['stick', 'put'], ['prop', 'put'], ['insert', 'put'],
    ['give thanks to', 'thank'], ['give thanks', 'thank'], ['say well done', 'thank'], ['well done', 'thank'], ['give', 'give'], ['offer', 'give'], ['feed', 'give'], ['hand', 'give'], ['pay', 'give'], ['serve', 'give'], ['bring', 'give'], ['swap', 'give'], ['trade', 'give'], ['show', 'show'], ['present', 'show'], ['throw', 'throw'], ['chuck', 'throw'], ['toss', 'throw'], ['hurl', 'throw'],
    ['talk to', 'talk'], ['talk with', 'talk'], ['talk', 'talk'], ['speak to', 'talk'], ['speak with', 'talk'], ['speak', 'talk'], ['chat to', 'talk'], ['chat with', 'talk'], ['chat', 'talk'], ['greet', 'talk'],
    ['ask for', 'askfor'], ['ask', 'ask'], ['question', 'ask'], ['tell', 'tell'], ['inform', 'tell'], ['say', 'say'], ['shout', 'say'], ['whisper', 'say'], ['call', 'say'], ['whats', 'ask'], ['what is', 'ask'], ['answer', 'say'], ['reply', 'say'], ['introduce', 'introduce'],
    ['say thank you to', 'thank'], ['say thanks to', 'thank'], ['say thank you', 'thank'], ['say thanks', 'thank'], ['thank you', 'thank'], ['thank', 'thank'], ['thanks', 'thank'], ['praise', 'thank'], ['compliment', 'thank'], ['congratulate', 'thank'], ['cheer up', 'thank'], ['comfort', 'thank'], ['applaud', 'thank'], ['clap', 'thank'],
    ['kiss', 'kiss'], ['hug', 'hug'], ['cuddle', 'hug'], ['embrace', 'hug'], ['pet', 'pet'], ['pat', 'pet'], ['stroke', 'pet'], ['tickle', 'pet'], ['wake up', 'wake'], ['wake', 'wake'],
    ['push', 'push'], ['pull', 'push'], ['move', 'push'], ['turn on', 'push'], ['turn', 'push'], ['press', 'push'], ['shake', 'push'], ['open', 'open'], ['unlock', 'open'], ['close', 'close'], ['shut', 'close'], ['lock', 'close'],
    ['knock on', 'knock'], ['knock at', 'knock'], ['knock', 'knock'], ['ring', 'ring'], ['read', 'read'], ['wear', 'wear'], ['remove', 'remove'], ['undress', 'remove'],
    ['eat', 'eat'], ['taste', 'taste'], ['lick', 'taste'], ['try', 'taste'], ['drink', 'drink'], ['sip', 'drink'], ['light', 'light'], ['burn', 'light'], ['ignite', 'light'], ['blow out', 'snuff'], ['snuff', 'snuff'], ['extinguish', 'snuff'],
    ['thaw', 'thaw'], ['melt', 'thaw'], ['defrost', 'thaw'], ['warm up', 'thaw'], ['warm', 'thaw'], ['heat', 'thaw'], ['fill', 'fill'], ['refill', 'fill'], ['pour', 'pour'],
    ['hit', 'hit'], ['attack', 'hit'], ['kill', 'hit'], ['fight', 'hit'], ['kick', 'hit'], ['punch', 'hit'], ['break', 'hit'], ['smash', 'hit'], ['cut', 'hit'], ['chop', 'hit'], ['scare', 'hit'], ['stab', 'hit'],
    ['scrape', 'scrape'], ['scratch', 'scrape'], ['wipe', 'scrape'], ['rub', 'scrape'], ['clear', 'scrape'], ['polish', 'scrape'], ['clean', 'clean'], ['wash', 'clean'], ['brush', 'clean'], ['sweep', 'clean'], ['dust', 'clean'],
    ['sing to', 'sing'], ['sing', 'sing'], ['whistle', 'sing'], ['hum', 'sing'], ['dance with', 'dance'], ['dance', 'dance'], ['jump', 'jump'], ['skip', 'jump'], ['pray', 'pray'], ['kneel', 'pray'],
    ['go to bed', 'sleep'], ['go to sleep', 'sleep'], ['sleep', 'sleep'], ['nap', 'sleep'], ['wait', 'wait'], ['z', 'wait'], ['stay', 'wait'], ['smell', 'smell'], ['sniff', 'smell'], ['listen to', 'listen'], ['listen', 'listen'], ['hear', 'listen'],
    ['dig', 'dig'], ['shovel', 'dig'], ['sit on', 'sit'], ['sit', 'sit'], ['lie', 'sit'], ['stand by', 'stand'], ['stand', 'stand'], ['count', 'count'], ['buy', 'buy'], ['wave at', 'wave'], ['wave to', 'wave'], ['wave', 'wave'], ['salute', 'bow'], ['bow', 'bow'], ['curtsy', 'bow'], ['climb up', 'climb'], ['climb', 'climb'], ['use', 'use'],
    ['make', 'light'], ['build', 'light'], ['start fire', 'light'], ['wish', 'sing'], ['i dont know', 'dunno'], ['dont know', 'dunno'], ['dunno', 'dunno'], ['no idea', 'dunno'], ['make snowman', 'snowman'], ['build snowman', 'snowman'], ['remove frost from', 'scrape'], ['scrape frost off', 'scrape'], ['set down', 'drop'], ['meet', 'talk'], ['yell', 'say'], ['make snowball', 'snowball'], ['throw snowball', 'snowball'],  ['snowball', 'snowball'], ['hide', 'hide'], ['play', 'play'],
    ['abracadabra', 'magic'], ['cast', 'magic'], ['xyzzy', 'xyzzy'], ['plugh', 'xyzzy'],
    ['undo', 'undo'], ['oops', 'undo'], ['restart', 'restart'], ['start again', 'restart'], ['help', 'help'], ['instructions', 'help'], ['commands', 'help'], ['verbs', 'help'], ['about', 'help'],
    ['hint', 'hint'], ['hints', 'hint'], ['clue', 'hint'], ['give up', 'hint'], ['inventory', 'inventory'], ['inv', 'inventory'], ['i', 'inventory'], ['pockets', 'inventory'], ['score', 'score'], ['points', 'score'], ['map', 'map'], ['save', 'save'], ['load', 'save'], ['quit', 'save'],
    ['yes', 'yes'], ['y', 'yes'], ['ok', 'yes'], ['no', 'no'], ['hello', 'hello'], ['hi', 'hello'], ['merry christmas', 'hello'], ['happy christmas', 'hello'],  ['damn', 'swear'], ['bother', 'swear'], ['blast', 'swear'], ['swear', 'swear'], ['who am i', 'who'], ['who are you', 'who'], ['who is he', 'who'], ['who is', 'who'], ['sorry', 'sorry'], ['apologise', 'sorry'], ['apologize', 'sorry'], ['goodbye', 'goodbye'], ['bye', 'goodbye'],
  ] as [string, Act][]
).sort((a, b) => b[0].length - a[0].length);

export const WAYS: Readonly<Record<string, Way>> = { n: 'north', north: 'north', s: 'south', south: 'south', e: 'east', east: 'east', w: 'west', west: 'west', u: 'up', up: 'up', upstairs: 'up', d: 'down', down: 'down', downstairs: 'down' };

const FILLER = new Set(['the', 'a', 'an', 'some', 'my', 'your', 'his', 'its', 'their', 'that', 'this', 'those', 'these', 'kings', 'please', 'very', 'quite', 'just', 'then', 'now', 'carefully', 'quietly', 'gently', 'politely', 'nicely']);
const BETWEEN = ['onto', 'into', 'inside', 'under', 'about', 'with', 'from', 'using', 'for', 'to', 'on', 'in', 'at', 'next to', 'beside', 'by', 'near', 'off', 'of', 'against', 'over'] as const;

export interface Command {
  readonly act: Act;
  readonly way?: Way;
  /** What was typed after the verb, tidied up. */
  readonly rest: string;
  /** Before and after a word like "to". */
  readonly one: string;
  readonly between: string;
  readonly two: string;
  /** There was no verb in it. */
  readonly bare?: true;
}
export type Parsed = { readonly command: Command; readonly guess?: string } | { readonly unknown: string } | { readonly blank: true };

const plain = (text: string): string =>
  text.toLowerCase().replace(/[’‘']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\bst\b/g, 'saint').replace(/\s+/g, ' ').trim();

const words_ = (phrases: readonly string[]): string[] => phrases.flatMap((phrase) => phrase.split(' ')).map(plain);
/** What a slip of the finger might have been meant for. */
const LIKELY: ReadonlySet<string> = new Set(words_([...VERBS.map(([verb]) => verb), ...THINGS.flatMap(({ names }) => names), ...Object.values(ROOMS).flatMap(({ names }) => names), ...Object.keys(WAYS)]));
/** Every word the game knows. */
const KNOWN: ReadonlySet<string> = new Set([
  ...LIKELY,
  ...words_([
    ...FILLER, ...BETWEEN,
    'it him her them everything all and he she is who where what why name birthday feast night invitation me myself you us yourself bed again so happy he lives a good league hence underneath against by yonder',
    'dont know idea along past dress not if hello swap terrible awful horrible bad happy good answer behind after stairs back floor ground bucket dinner meal parsnips parsnip pear bread beard lamb sleeve bench bishop nose moustache button form trifle spoon spoons cup cups shoe shoes scarf hood toe toes tail knife goose crumb wreath holly step path star dragon lion fetch thing things room soup banner banners stain plate lid pastry king',
  ]),
]);

function apart(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let above = Array.from({ length: b.length + 1 }, (_, i) => i);
  let before = above;
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let best = Math.min(above[j]! + 1, row[j - 1]! + 1, above[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, before[j - 2]! + 1);
      row.push(best);
    }
    before = above;
    above = row;
  }
  return above[b.length]!;
}
/** The word somebody was probably trying to type. */
export function nearest(word: string): string | null {
  if (word.length < 4) return null;
  const slips = word.length > 6 ? 2 : 1;
  let best: string | null = null;
  let least = slips + 1;
  for (const known of LIKELY) {
    if (known.length < 4) continue;
    const far = apart(word, known);
    if (far < least) [best, least] = [known, far];
  }
  return best;
}

/** Cut what was typed into one command each. "take the pie and thank the cook" is two. */
export function split(text: string): string[] {
  const starts = (part: string): boolean => {
    const words = plain(part).split(' ').filter((word) => !FILLER.has(word)).join(' ');
    return VERBS.some(([verb]) => verb.length > 1 && (verb !== 'light' || words !== verb) && (words === verb || words.startsWith(`${verb} `))) || Object.hasOwn(WAYS, words);
  };
  const out: string[] = [];
  for (const sentence of text.replace(/\bst\./gi, 'st').split(/[.;!?\n]+|\bthen\b/i)) {
    let so = '';
    for (const part of sentence.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i)) {
      if (!part.trim()) continue;
      if (so && !starts(part)) so += ` and ${part}`;
      else {
        out.push(so);
        so = part;
      }
    }
    out.push(so);
  }
  return out.map((one) => one.trim()).filter(Boolean).slice(0, 20);
}

const divide = (rest: string, words: readonly string[]): [string, string, string] | null => {
  let best: [string, string, string] | null = null;
  let first = Infinity;
  for (const word of words) {
    const at = ` ${rest} `.indexOf(` ${word} `);
    if (at >= 0 && at < first) {
      first = at;
      best = [rest.slice(0, Math.max(0, at - 1)).trim(), word, rest.slice(at + word.length).trim()];
    }
  }
  return best;
};

export function parse(text: string): Parsed {
  let words = plain(text).split(' ').filter((word) => word && !FILLER.has(word));
  if (words[0] === 'and') words = words.slice(1);
  if (words.length === 0) return { blank: true };
  if (words.length > 1 && ['king', 'sire', 'cook', 'minstrel', 'porter', 'wolf', 'page'].includes(words[0]!) && !['steps'].includes(words[1]!)) words = words.slice(1);

  // "I look at the window."
  if (words[0] === 'i' && words.length > 1 && words[1] !== 'dont') words = words.slice(1);

  const read = (list: readonly string[]): Command | null => {
    const line = list.join(' ');
    if (Object.hasOwn(WAYS, line)) return { act: 'go', way: WAYS[line]!, rest: line, one: line, between: '', two: '' };
    // "South to the gate" and "go down the stairs".
    const towards = /^(?:(?:go|walk|run|head|climb) )?(\w+)(?: (?:(?:to|into|through|towards|in) )?(.*))?$/.exec(line);
    const [, way, along] = towards ?? [];
    // "Go up to the cook" isn't a way to go up.
    if (way && Object.hasOwn(WAYS, way) && along && !room(along) && match(along, THINGS) && !/^(stairs|steps)$/.test(along)) return { act: 'goto', rest: along, one: along, between: '', two: '' };
    if (way && Object.hasOwn(WAYS, way)) return { act: 'go', way: WAYS[way]!, rest: way, one: way, between: '', two: '' };
    // A birthday can be wished in all sorts of ways.
    if (/^(say |wish |tell |sing )?.*\bhappy birthday\b/.test(line)) return { act: 'sing', rest: 'happy birthday', one: 'happy birthday', between: '', two: '' };
    const found = VERBS.find(([verb]) => line === verb || line.startsWith(`${verb} `));
    if (!found) return null;
    const [verb, act] = found;
    let rest = line.slice(verb.length).trim();
    if (act === 'go' && Object.hasOwn(WAYS, rest)) return { act, way: WAYS[rest]!, rest, one: rest, between: '', two: '' };
    if (act === 'climb' && Object.hasOwn(WAYS, rest)) return { act: 'go', way: WAYS[rest]!, rest, one: rest, between: '', two: '' };
    if (act === 'take' && rest.startsWith('up ')) rest = rest.slice(3);
    // "Pick the cat up", "put the slippers on" and "blow the candle out".
    if (verb === 'put' && / on$/.test(rest)) return { act: 'wear', rest: rest.slice(0, -3), one: rest.slice(0, -3), between: '', two: '' };
    if (['put', 'set', 'lay'].includes(verb) && / down$/.test(rest)) return { act: 'drop', rest: rest.slice(0, -5), one: rest.slice(0, -5), between: '', two: '' };
    const [one, between, two] = divide(rest, act === 'ask' || act === 'tell' ? ['about', 'for', 'that', 'to', 'of', 'is'] : BETWEEN) ?? [rest, '', ''];
    return one || !two ? { act, rest, one, between, two } : { act, rest: two, one: two, between: '', two: '' };
  };

  const pick = ['pick', 'blow', 'wake', 'cheer'].includes(words[0]!) && ['up', 'out'].includes(words.at(-1)!) && words.length > 2 ? [words[0]!, words.at(-1)!, ...words.slice(1, -1)] : words;
  const sure = read(pick);
  // What is said out loud can be anything at all.
  if (sure && ['say', 'ask', 'tell', 'thank', 'introduce', 'sing', 'magic'].includes(sure.act)) return { command: sure };
  const strange = pick.filter((word) => !KNOWN.has(word));
  if (sure && strange.length === 0) return { command: sure };
  let guess: string | undefined;
  const mended = pick.map((word) => {
    if (KNOWN.has(word)) return word;
    const near = nearest(word);
    if (near) guess = near;
    return near ?? word;
  });
  const again = read(mended);
  const still = mended.find((word) => !KNOWN.has(word));
  if (still) return { unknown: still };
  if (again) return guess ? { command: again, guess } : { command: again };
  // Just the name of a thing is a look at it.
  return { command: { act: 'examine', rest: mended.join(' '), one: mended.join(' '), between: '', two: '', bare: true }, ...(guess ? { guess } : {}) };
}

/** Which of these things a phrase means. The best fit first; ties go to the first in the list. */
export function match(phrase: string, things: readonly Thing[]): Thing | null {
  const words = plain(phrase).split(' ').filter((word) => word && !FILLER.has(word));
  if (words.length === 0) return null;
  const line = words.join(' ');
  let best: Thing | null = null;
  let most = 0;
  for (const one of things) {
    const names = one.names.map(plain);
    const all = new Set(names.flatMap((name) => name.split(' ')));
    const whole = names.indexOf(line);
    const fit = whole === 0 ? 4 : whole > 0 ? 3 : words.every((word) => all.has(word)) ? 2 : 0;
    if (fit > most) [best, most] = [one, fit];
  }
  return best;
}
export const room = (phrase: string): RoomId | null => {
  const line = plain(phrase).split(' ').filter((word) => !FILLER.has(word)).join(' ');
  return (Object.keys(ROOMS) as RoomId[]).find((id) => ROOMS[id].names.includes(line)) ?? null;
};
