import type { Goods } from './chart';
import type { Ship } from './harbour';

export const GOODS: Readonly<Record<Goods, string>> = { holly: 'Holly', berry: 'Berries', star: 'Stars', frost: 'Frost' };

/** Who’s who. One more than anybody needs. */
export const SHIPS = [
  'the Gravy Boat', 'the Merry Gentleman', 'the Good King Whatsit', 'the Yule Be Sorry', 'the Noel Coward', 'the Partridge', 'the Knot Now', 'the Mary’s Boy Sails', 'the Tinsel Toes', 'the Figgy Duff',
  'the Wenceslas', 'the Unsinkable Mince Pie', 'the Second Helping', 'the Myrrh Maid', 'the Frankincentive', 'the Ding Dong', 'the Feliz Navy Dad', 'the Sleigh Belle', 'the Long Lie Down', 'the Aunt Beryl',
  'the Batteries Not Included', 'the Bleak Midwinter', 'the Sprout', 'the Other Sprout', 'the Peace on Berth', 'the Silent Knight', 'the Round Yon Virgin', 'the Lords A-Leaking', 'the Eleven Pipers', 'the Paper Hat',
  'the King’s Speech', 'the Glad Tidying', 'the Boxing Day', 'the Brandy Butter', 'the Cold Turkey', 'the Bah Humtug', 'the Fairy on Top', 'the Snow Problem', 'the Little Donkey', 'the Receipt’s in the Bag',
] as const;
export const nameOf = ({ kind, name }: Pick<Ship, 'kind' | 'name'>): string => (kind === 'swan' ? 'a swan' : kind === 'three' ? 'the three ships' : SHIPS[name % SHIPS.length]!);
/** What it’s got on its sails, said out loud. */
export const cargo = ({ flag }: Pick<Ship, 'flag'>): string => (flag === 'home' ? 'going home' : flag === 'none' ? 'no flags' : GOODS[flag].toLowerCase());
export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const IN: Readonly<Partial<Record<Ship['kind'], readonly string[]>>> = {
  ship: ['{a}, in.', '{a}, in, and pleased about it.', '{a}, tied up.', '{a}, in. Wants to know where it is.', '{a}, in. Asked for the sea front.', '{a}, in. Used the horn.', '{a}, in. Somebody clapped.', '{a}, in. Bit wide.'],
  skiff: ['{a}, in. It didn’t slow down.', '{a}, in. Jetty’s now shorter.', '{a}, in before I’d finished waving.', '{a}, in. Signed for.'],
  barge: ['{a}, in. Eventually.', '{a}, in. The jetty’s leaning.', '{a}, in. Smells of brandy.'],
  tug: ['{a}, in, and its logs.', '{a}, in. Logs counted. Two.', '{a}, in. It’s all kindling now.'],
  ferry: ['{a}, in. Won’t stop.', '{a}, in. They’re all on the wrong side.', '{a}, in. Forgot somebody.'],
};
const NEAR = [
  '{a} and {b}. Close enough to pass the salt.', '{a} and {b}. They swapped hats.', '{a} and {b}. A coat of paint in it.', '{a} and {b}. Both say they had right of way.', '{a} and {b}. Somebody said a word, on Christmas Day.',
  '{a} and {b}. They pulled a cracker.', '{a} and {b}. I looked away for that one.', '{a} and {b}. I’ve seen carol singers further apart.', '{a} and {b}. Nobody’s hurt. One’s sulking.', '{a} and {b}. They’re exchanging addresses.', '{a} and {b}. I’ll need the long form.', '{a} and {b}. Kissed, nearly. There wasn’t any mistletoe.',
] as const;
const BUMP = ['{a} into {b}. That’s not a near miss.', '{a} and {b}. I heard it from here. I’m right here, but still.', '{a} and {b}. There’s pudding in the water.', '{a} and {b}. I’ve run out of the form for that.', '{a} and {b}. They’ve both gone off to think about it.'] as const;

const fill = (text: string, a: string, b = ''): string => capital(text.replace('{a}', a).replace('{b}', b));
/** The next one of a list, without the same one twice running. */
const pick = (lines: readonly string[], n: number): string => lines[n % lines.length]!;

export const landed = (ship: Ship, n: number): string => fill(pick(IN[ship.kind] ?? IN.ship!, n), nameOf(ship));
export const missed = (ship: Ship, other: Ship, n: number): string => {
  if (ship === other) return `${capital(nameOf(ship))} got away with that.`;
  const swan = ship.kind === 'swan' ? other : other.kind === 'swan' ? ship : null;
  if (swan) return `${capital(nameOf(swan))} and a swan. The swan’s making a complaint.`;
  return fill(pick(NEAR, n), nameOf(ship), nameOf(other));
};
export const bumped = (ship: Ship, other: Ship, n: number): string => fill(pick(BUMP, n), nameOf(ship), nameOf(other));
/** What to say about them, the first time and after that. */
export const passing = (n: number): string => PASSING[n ? 1 + ((n - 1) % (PASSING.length - 1)) : 0]!;
const PASSING = ['Three ships. No flags. They didn’t stop.', 'Those three again. Asked what was in them. They said, “Mind out.”', 'The three ships. Riding very low, for going out.', 'The three ships. Riding very high, for coming in.', 'Three ships. That can’t be the same three. It’s the same three.'] as const;
/** In minutes past the hour, for the log. If it’s `on`, it goes on into the next one. */
export function clock(hour: number, seconds: number, on = false): string {
  const minutes = Math.floor(seconds / 2.7);
  return `${on ? ((hour - 1 + Math.floor(minutes / 60)) % 12) + 1 : hour}.${String(on ? minutes % 60 : Math.min(59, minutes)).padStart(2, '0')}`;
}

export const ENDING = [
  'Three ships, in. Eleven fifty-nine, so that’s still the morning.',
  'I went down and asked them what was in those ships, all three.',
  'It was the sea. They’d been bringing it since ten to four, a bit at a time. Somebody’d said Bethlehem ought to have one, for Christmas.',
  'They only had it until lunch. By half past twelve it was fields again.',
  'I’ve signed for it.',
] as const;
