/** What a distraction offers. Every aunt has opinions about all three. */
export type Flavour = 'food' | 'talk' | 'comfy';

export type Hat = 'pudding' | 'feather' | 'flowers' | 'bobble' | 'beret' | 'scarf' | 'whistle' | 'crown' | 'curlers' | 'veil' | 'none';

export interface Aunt {
  readonly name: string;
  /** How much fuss has to be made of her before she is content. */
  readonly fuss: number;
  /** Tiles a second. */
  readonly speed: number;
  /** What she presses into your hand, in pence. */
  readonly pays: number;
  /** Kisses, if she gets to you. */
  readonly kisses: number;
  readonly loves?: Flavour;
  readonly bored?: Flavour;
  /** Taken off everything that is done for her. Cardigans, mostly. */
  readonly cardigans?: number;
  /** Will not be slowed down, sat down or danced with. */
  readonly brisk?: boolean;
  /** Hurries everybody near her along. */
  readonly bossy?: boolean;
  /** Perks up everybody near her. */
  readonly sings?: boolean;
  /** Who carries on without her. */
  readonly brings?: AuntId;
  readonly about: string;
  readonly look: Look;
}
export interface Look {
  readonly coat: string;
  readonly hair: string;
  readonly skin: string;
  readonly hat: Hat;
  readonly trim: string;
  readonly wide: number;
  readonly tall: number;
  readonly glasses?: boolean;
}

export type AuntId = 'mabel' | 'dot' | 'prudence' | 'edna' | 'gertrude' | 'winifred' | 'jean' | 'bunty' | 'bitsy' | 'marjorie' | 'carol' | 'hortensia' | 'nana';

export const AUNTS: Readonly<Record<AuntId, Aunt>> = {
  mabel: {
    name: 'Auntie Mabel', fuss: 40, speed: 0.75, pays: 7, kisses: 1,
    about: 'Lipstick, extra strong mints and no brakes. Will take anything she’s offered.',
    look: { coat: '#e2453b', hair: '#8d8fa3', skin: '#f6c9a4', hat: 'pudding', trim: '#2f9e58', wide: 1, tall: 1 },
  },
  dot: {
    name: 'Auntie Dot', fuss: 24, speed: 1.35, pays: 5, kisses: 1,
    about: 'Tiny, and does the hundred metres. Did it for the county.',
    look: { coat: '#f7b51d', hair: '#7a4a2b', skin: '#b9794c', hat: 'bobble', trim: '#e2453b', wide: 0.78, tall: 0.78 },
  },
  prudence: {
    name: 'Aunt Prudence', fuss: 62, speed: 0.72, pays: 10, kisses: 1, bored: 'food', loves: 'talk',
    about: 'Couldn’t possibly, she’s on a diet. Has all the time in the world for a chat.',
    look: { coat: '#3d8f7f', hair: '#4a3328', skin: '#f3d0b5', hat: 'beret', trim: '#fff3d9', wide: 0.72, tall: 1.16 },
  },
  edna: {
    name: 'Aunt Edna', fuss: 68, speed: 0.68, pays: 10, kisses: 1, bored: 'talk', loves: 'food',
    about: 'Hasn’t got her hearing aid in. Never knowingly turned down a mince pie.',
    look: { coat: '#8b5bc4', hair: '#f2f0ea', skin: '#8a5638', hat: 'flowers', trim: '#ff9ec4', wide: 1.18, tall: 0.95, glasses: true },
  },
  gertrude: {
    name: 'Great-Aunt Gertrude', fuss: 330, speed: 0.45, pays: 30, kisses: 2,
    about: 'Built like a wardrobe and smells like one. Takes a great deal of fussing over.',
    look: { coat: '#6b4a34', hair: '#c9c4bb', skin: '#f6c9a4', hat: 'feather', trim: '#f7b51d', wide: 1.6, tall: 1.18 },
  },
  winifred: {
    name: 'Aunt Winifred', fuss: 85, speed: 0.95, pays: 13, kisses: 1, bored: 'comfy', brisk: true,
    about: 'Isn’t stopping. Won’t sit, won’t slow down, has left the car running.',
    look: { coat: '#2f6fd0', hair: '#c96a2b', skin: '#f9d9c0', hat: 'scarf', trim: '#ffffff', wide: 0.86, tall: 1.08 },
  },
  jean: {
    name: 'Aunt Jean', fuss: 75, speed: 0.62, pays: 14, kisses: 1, cardigans: 5,
    about: 'Wearing nine cardigans. Little things don’t get through. Think big.',
    look: { coat: '#ef7fae', hair: '#e9d9a8', skin: '#f3d0b5', hat: 'curlers', trim: '#8b5bc4', wide: 1.42, tall: 0.88, glasses: true },
  },
  bunty: {
    name: 'Aunt Bunty', fuss: 80, speed: 0.75, pays: 11, kisses: 1, brings: 'bitsy',
    about: 'Has brought Bitsy. When Bunty stops for a natter, Bitsy doesn’t.',
    look: { coat: '#c9a227', hair: '#2d2a33', skin: '#c98d5e', hat: 'veil', trim: '#1f7a4d', wide: 1.05, tall: 1.02 },
  },
  bitsy: {
    name: 'Bitsy', fuss: 26, speed: 1.7, pays: 3, kisses: 1, loves: 'food', bored: 'talk',
    about: 'A dog, technically. It’s a lick, not a kiss, but it all counts.',
    look: { coat: '#f2f0ea', hair: '#f2f0ea', skin: '#f2f0ea', hat: 'none', trim: '#e2453b', wide: 1, tall: 1 },
  },
  marjorie: {
    name: 'Aunt Marjorie', fuss: 110, speed: 0.8, pays: 16, kisses: 1, bossy: true,
    about: 'Used to teach games. Everybody near her walks faster. “Come along, girls!”',
    look: { coat: '#1f7a4d', hair: '#a0522d', skin: '#f6c9a4', hat: 'whistle', trim: '#f7b51d', wide: 1.12, tall: 1.12 },
  },
  carol: {
    name: 'Aunt Carol', fuss: 120, speed: 0.66, pays: 16, kisses: 1, sings: true, loves: 'comfy',
    about: 'Starts a carol, and everybody near her perks up again. See to Carol first.',
    look: { coat: '#c2255c', hair: '#3b2a20', skin: '#7a4a30', hat: 'crown', trim: '#f7b51d', wide: 1.2, tall: 1 },
  },
  hortensia: {
    name: 'Great-Great-Aunt Hortensia', fuss: 1500, speed: 0.36, pays: 100, kisses: 5, cardigans: 2,
    about: 'A hundred and four. Remembers when all this was fields, and will tell you which.',
    look: { coat: '#2d2a33', hair: '#ffffff', skin: '#f3d0b5', hat: 'veil', trim: '#8b5bc4', wide: 1.75, tall: 1.2, glasses: true },
  },
  nana: {
    name: 'Nana', fuss: 1, speed: 0.8, pays: 0, kisses: 0, brisk: true,
    about: 'You don’t hide from Nana.',
    look: { coat: '#7fb8e6', hair: '#ffffff', skin: '#f6c9a4', hat: 'none', trim: '#fff3d9', wide: 1.05, tall: 0.86, glasses: true },
  },
};
export const AUNT_IDS = Object.keys(AUNTS) as AuntId[];
