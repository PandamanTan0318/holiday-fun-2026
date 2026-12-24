/** Everything about somebody that can be seen from across a market. */
export const COATS = ['red', 'yellow', 'green', 'blue', 'pink', 'orange', 'purple', 'white', 'black'] as const;
export type Colour = (typeof COATS)[number];
export const PATTERNS = ['plain', 'stripes', 'dots', 'checks'] as const;
export const HATS = ['none', 'bobble', 'top', 'beret', 'earmuffs', 'santa', 'chef', 'headscarf', 'antlers', 'bowler', 'fur'] as const;
export const HAIRS = ['short', 'long', 'bun', 'curly', 'bald', 'plaits'] as const;
export const HAIR_COLOURS = ['brown', 'black', 'blond', 'ginger', 'white'] as const;
export const FACES = ['none', 'moustache', 'beard'] as const;
export const ITEMS = [
  'tree', 'balloon', 'skis', 'trombone', 'pretzel', 'goose', 'teddy', 'umbrella', 'fish', 'sausage', 'ladder', 'yarn',
  'lantern', 'cake', 'scissors', 'sledge', 'cat', 'baguette', 'sack', 'present', 'cane', 'mug',
] as const;
export const COSTUMES = ['snowman', 'gingerbread', 'tree', 'nutcracker', 'penguin', 'pudding', 'angel', 'present', 'star'] as const;

export type Pattern = (typeof PATTERNS)[number];
export type Hat = (typeof HATS)[number];
export type Hair = (typeof HAIRS)[number];
export type HairColour = (typeof HAIR_COLOURS)[number];
export type Face = (typeof FACES)[number];
export type Item = (typeof ITEMS)[number];
export type Costume = (typeof COSTUMES)[number];

export interface Look {
  readonly build: 'slim' | 'stout' | 'child';
  /** Index into the painter's skin tones. */
  readonly skin: number;
  readonly coat: Colour;
  readonly pattern: Pattern;
  readonly trousers: Colour;
  readonly hat: Hat;
  readonly hatColour: Colour;
  readonly hair: Hair;
  readonly hairColour: HairColour;
  readonly face: Face;
  readonly glasses: boolean;
  readonly scarf: Colour | null;
  readonly holds: Item | null;
  readonly costume: Costume | null;
}
/** What somebody was told to look for. */
export type Traits = Partial<Omit<Look, 'skin' | 'trousers'>>;

/** Hair that would not show under each hat. */
const HIDES: Partial<Record<Hat, readonly Hair[]>> = {
  headscarf: HAIRS,
  santa: ['bun', 'bald'],
  chef: ['bun', 'bald'],
  bobble: ['bun', 'bald'],
  top: ['bun', 'bald'],
  bowler: ['bun', 'bald'],
  beret: ['bun', 'bald'],
  fur: ['bun', 'bald'],
};
export const hides = (hat: Hat, hair: Hair): boolean => HIDES[hat]?.includes(hair) ?? false;

/** What a costume leaves in sight. */
const THROUGH_COSTUME: readonly (keyof Traits)[] = ['costume', 'build', 'face', 'glasses', 'holds'];

/** Whether somebody answers to a description, as far as anyone can see. */
export function fits(look: Look, traits: Traits): boolean {
  return (Object.keys(traits) as (keyof Traits)[]).every((trait) => {
    // It comes with one.
    if (trait === 'hat' && look.costume === 'snowman') return traits.hat === 'top';
    if (look.costume && !THROUGH_COSTUME.includes(trait)) return false;
    if (trait === 'hair' && hides(look.hat, look.hair)) return false;
    return look[trait] === traits[trait];
  });
}

/** How many parts of a description somebody answers to. */
export const likeness = (look: Look, traits: Traits): number =>
  (Object.keys(traits) as (keyof Traits)[]).filter((trait) => fits(look, { [trait]: traits[trait] })).length;

export type Random = () => number;

/** Numbers that are the same for everyone with the same seed. */
export function randomFrom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
export const pick = <T>(random: Random, from: readonly T[]): T => from[Math.floor(random() * from.length)]!;

export const SKINS = 5;

/** Somebody off the street. */
export function anybody(random: Random): Look {
  const build = pick(random, ['slim', 'slim', 'stout', 'stout', 'child'] as const);
  const grown = build !== 'child';
  const hat = random() < 0.3 ? 'none' : pick(random, ['bobble', 'bobble', 'bobble', 'top', 'beret', 'earmuffs', 'headscarf', 'bowler', 'fur', 'antlers', 'santa'] as const);
  const hair = pick(random, grown ? HAIRS : (['short', 'long', 'curly', 'plaits', 'plaits'] as const));
  return {
    build,
    skin: Math.floor(random() * SKINS),
    coat: pick(random, COATS),
    pattern: random() < 0.55 ? 'plain' : pick(random, PATTERNS),
    trousers: pick(random, ['black', 'blue', 'green', 'purple', 'red'] as const),
    hat,
    hatColour: pick(random, COATS),
    hair,
    hairColour: pick(random, HAIR_COLOURS.slice(0, grown ? 5 : 4)),
    face: grown && hair !== 'plaits' && hair !== 'bun' && hair !== 'long' && hat !== 'headscarf' ? pick(random, ['none', 'moustache', 'beard'] as const) : 'none',
    glasses: random() < 0.22,
    scarf: random() < 0.45 ? pick(random, COATS) : null,
    holds: random() < 0.5 ? pick(random, ITEMS.filter((item) => item !== 'sack')) : null,
    costume: null,
  };
}

const HAT_WORDS: Record<Exclude<Hat, 'none'>, string> = {
  bobble: 'bobble hat', top: 'top hat', beret: 'beret', earmuffs: 'earmuffs', santa: 'Santa hat', chef: 'chef’s hat',
  headscarf: 'headscarf', antlers: 'antlers', bowler: 'bowler hat', fur: 'fur hat',
};
const HAIR_WORDS: Record<Hair, string> = { short: 'short hair', long: 'long hair', bun: 'a bun', curly: 'curls', bald: 'no hair', plaits: 'plaits' };
export const ITEM_WORDS: Record<Item, string> = {
  tree: 'a tree', balloon: 'a balloon', skis: 'skis', trombone: 'a trombone', pretzel: 'a pretzel', goose: 'a goose', teddy: 'a teddy bear',
  umbrella: 'an umbrella', fish: 'a fish', sausage: 'a sausage', ladder: 'a ladder', yarn: 'knitting', lantern: 'a lantern', cake: 'a cake',
  scissors: 'enormous scissors', sledge: 'a sledge', cat: 'a cat', baguette: 'a baguette', sack: 'a sack', present: 'a present', cane: 'a candy cane', mug: 'a mug',
};
const COSTUME_WORDS: Record<Costume, string> = {
  snowman: 'a snowman', gingerbread: 'a gingerbread man', tree: 'a Christmas tree', nutcracker: 'a nutcracker', penguin: 'a penguin',
  pudding: 'a pudding', angel: 'an angel', present: 'a present', star: 'a star',
};

/** Somebody in words, for whoever cannot see them. */
export function describe(look: Look): string {
  const parts: string[] = [];
  if (look.costume) parts.push(`dressed as ${COSTUME_WORDS[look.costume]}`);
  else {
    parts.push(`${look.coat} ${{ plain: '', stripes: 'striped ', dots: 'spotted ', checks: 'checked ' }[look.pattern]}coat`);
    if (look.hat !== 'none') parts.push(look.hat === 'antlers' || look.hat === 'chef' || look.hat === 'santa' || look.hat === 'fur' ? HAT_WORDS[look.hat] : `${look.hatColour} ${HAT_WORDS[look.hat]}`);
    if (!hides(look.hat, look.hair)) parts.push(look.hair === 'bald' ? HAIR_WORDS.bald : `${look.hairColour} ${HAIR_WORDS[look.hair].replace(/^a /, '')}`);
    if (look.scarf) parts.push(`${look.scarf} scarf`);
  }
  if (look.face !== 'none') parts.push(look.costume ? look.face : `${look.hairColour} ${look.face}`);
  if (look.glasses) parts.push('glasses');
  if (look.holds) parts.push(`holding ${ITEM_WORDS[look.holds]}`);
  return `${look.build === 'child' ? 'Child' : 'Grown-up'}: ${parts.join(', ')}`;
}
