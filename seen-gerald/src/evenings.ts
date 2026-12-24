import { randomFrom } from './looks';
import { EVERYBODY, SUNDAYS, type Evening, type Lost, type Twist } from './lost';

const TWISTS: readonly { readonly twist: Twist; readonly name: string; readonly about: string }[] = [
  { twist: 'plain', name: 'An ordinary evening', about: 'As ordinary as it gets round here.' },
  { twist: 'costumes', name: 'Another costume competition', about: 'There was a recount.' },
  { twist: 'dark', name: 'Another power cut', about: 'It was the green switch again.' },
  { twist: 'santas', name: 'The Santas are back', about: 'They missed the last coach.' },
];
/** How many different evenings there can be. More than anybody will manage. */
export const LAST = 9999;

/** Whether one description could be taken for the other. */
const muddles = (a: Lost, b: Lost): boolean => {
  // Each stands in for anyone who has all that was asked for, and whatever else.
  const both = { ...a.traits, ...b.traits };
  const costume = a.traits.costume ?? null;
  return costume === (b.traits.costume ?? null) && (Object.keys(both) as (keyof typeof both)[]).every((trait) => !(trait in a.traits) || !(trait in b.traits) || a.traits[trait] === b.traits[trait]);
};

/** The evening with a number. The first four are the Sundays before Christmas, and then they go on. */
export function eveningOf(number: number): Evening {
  const sunday = SUNDAYS[number - 1];
  if (sunday) return sunday;
  const random = randomFrom(number * 7919);
  const { twist, name, about } = TWISTS[(number * 3 + Math.floor(number / 4)) % TWISTS.length]!;
  const lost: Lost[] = [];
  const pool = EVERYBODY.filter(({ only }) => !only || only === twist);
  while (lost.length < 8 && pool.length) {
    const [next] = pool.splice(Math.floor(random() * pool.length), 1);
    if (next && !lost.some((other) => muddles(other, next))) lost.push(next);
  }
  return { name, about, twist, lost };
}

