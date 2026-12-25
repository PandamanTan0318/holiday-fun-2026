import { FAMILY, type Who } from './family';

export type Hair = 'side' | 'quiff' | 'bald' | 'bun' | 'perm' | 'bob' | 'long' | 'curls' | 'tail' | 'spikes' | 'bowl' | 'tuft' | 'backcombed' | 'crop' | 'shaggy' | 'topknot' | 'beehive';
export type Top = 'suit' | 'jumper' | 'dress' | 'cardigan' | 'shirt' | 'tee' | 'hoodie';
export type Pattern = 'plain' | 'stripes' | 'checks' | 'dots' | 'flowers' | 'fairisle';

export interface Look {
  readonly age: number;
  readonly skin: string;
  readonly hair: Hair;
  readonly hairColour: string;
  readonly top: Top;
  readonly colour: string;
  /** What’s under it, or the pattern on it. */
  readonly second: string;
  readonly pattern: Pattern;
  readonly legs: string;
  readonly glasses?: string;
  readonly beard?: 'moustache' | 'beard' | 'stubble';
  readonly hat?: 'paper' | 'cap' | 'beanie' | 'cone';
  readonly hatColour?: string;
  readonly dangly?: string;
  readonly dark?: true;
}

type Outfit = Partial<Look>;
const PINK = '#f0c09c';
const PALE = '#f3cdb0';
const BROWN = '#8f5a3c';
const TAN = '#c98f68';
const GREY = '#b9b4ae';
const WHITE = '#ece8e2';

/** What everybody wore, from that year until the next one down. */
const WARDROBE: Record<Exclude<Who, 'dog'>, { readonly skin: string; readonly years: Readonly<Record<number, Outfit>> }> = {
  nan: { skin: PALE, years: {
    1956: { hair: 'bun', hairColour: GREY, top: 'cardigan', colour: '#5d4a66', second: '#e8dcc8', legs: '#3d3344', glasses: '#4b3b30' },
    1966: { hair: 'bun', hairColour: WHITE, top: 'cardigan', colour: '#7a5a72', second: '#efe1cd', legs: '#4a3a4a', hat: 'paper', hatColour: '#e9b93a' },
  } },
  mum: { skin: PINK, years: {
    1956: { hair: 'perm', hairColour: '#6b4128', top: 'dress', colour: '#2f7f78', second: '#f4e6c8', pattern: 'dots', legs: '#2f7f78' },
    1966: { hair: 'perm', hairColour: '#7a5236', top: 'dress', colour: '#d1603d', second: '#f7d9a5', pattern: 'flowers', legs: '#d1603d', dangly: '#f4e6c8' },
    1976: { hair: 'perm', hairColour: '#9a8573', top: 'dress', colour: '#7a5aa0', second: '#f0b84a', pattern: 'flowers', legs: '#7a5aa0', glasses: '#8a4b2a' },
    1986: { hair: 'perm', hairColour: GREY, top: 'cardigan', colour: '#d98aa0', second: '#fff4e4', legs: '#76607c', glasses: '#c06a86' },
    1996: { hair: 'perm', hairColour: WHITE, top: 'cardigan', colour: '#6f9a8b', second: '#fff4e4', legs: '#5a6b72', glasses: '#8a7a6a' },
    2006: { hair: 'perm', hairColour: '#f7f4ef', top: 'cardigan', colour: '#a65b8c', second: '#fff4e4', legs: '#5d5470', glasses: '#8a7a6a', hat: 'paper', hatColour: '#e9b93a' },
  } },
  dad: { skin: PINK, years: {
    1956: { hair: 'side', hairColour: '#3a2a20', top: 'suit', colour: '#4b4f5c', second: '#b4423a', legs: '#4b4f5c', beard: 'moustache' },
    1966: { hair: 'side', hairColour: '#6b6058', top: 'suit', colour: '#5a5648', second: '#3f7a6a', legs: '#5a5648', beard: 'moustache' },
    1976: { hair: 'bald', hairColour: GREY, top: 'cardigan', colour: '#a0692f', second: '#f2e2c0', legs: '#5a4638', beard: 'moustache', glasses: '#3b2c22' },
    1986: { hair: 'bald', hairColour: WHITE, top: 'cardigan', colour: '#4f6f8a', second: '#f2e8d8', legs: '#4b4f5c', beard: 'moustache', glasses: '#3b2c22', hat: 'paper', hatColour: '#d9493e' },
  } },
  ron: { skin: PINK, years: {
    1956: { hair: 'quiff', hairColour: '#5a3420', top: 'jumper', colour: '#b63f34', second: '#f4e6c8', legs: '#33384a' },
    1966: { hair: 'side', hairColour: '#5a3420', top: 'suit', colour: '#2f3b55', second: '#e0a63a', legs: '#2f3b55' },
    1976: { hair: 'shaggy', hairColour: '#5a3420', top: 'shirt', colour: '#d9772f', second: '#f7e2b0', pattern: 'flowers', legs: '#6b4a34', beard: 'moustache' },
    1986: { hair: 'bald', hairColour: '#6b4a34', top: 'jumper', colour: '#e8dcc0', second: '#c8443a', pattern: 'checks', legs: '#4a4f66', beard: 'moustache' },
    1996: { hair: 'bald', hairColour: '#a09488', top: 'shirt', colour: '#4f7f6a', second: '#dfe8d0', pattern: 'checks', legs: '#4a4f5c', beard: 'moustache' },
    2006: { hair: 'bald', hairColour: WHITE, top: 'jumper', colour: '#a8392f', second: '#f4e6c8', pattern: 'fairisle', legs: '#4a4f5c', glasses: '#5a5a62' },
    2016: { hair: 'bald', hairColour: WHITE, top: 'cardigan', colour: '#5c6b4a', second: '#e8e2d2', legs: '#4a4f5c', glasses: '#5a5a62', hat: 'cap', hatColour: '#8a6a4a' },
  } },
  vic: { skin: PALE, years: {
    1956: { hair: 'crop', hairColour: '#c98a45', top: 'jumper', colour: '#4a7a9a', second: '#f4e6c8', pattern: 'fairisle', legs: '#5a4a3c' },
    1966: { hair: 'quiff', hairColour: '#c98a45', top: 'shirt', colour: '#26272d', second: '#e8e2d2', legs: '#2c3a55' },
    1976: { hair: 'long', hairColour: '#c98a45', top: 'shirt', colour: '#3a8a86', second: '#f0d9a0', pattern: 'stripes', legs: '#7a5535', beard: 'beard' },
    1986: { hair: 'crop', hairColour: '#c09a68', top: 'shirt', colour: '#e4d9c4', second: '#4a6fa0', pattern: 'stripes', legs: '#4a5a78', beard: 'beard' },
    1996: { hair: 'crop', hairColour: '#c8b8a0', top: 'jumper', colour: '#3a4a72', second: '#e0a63a', legs: '#5a5348', beard: 'beard' },
    2006: { hair: 'crop', hairColour: WHITE, top: 'shirt', colour: '#7a9ab0', second: '#f0ece2', pattern: 'checks', legs: '#5a5348', beard: 'beard' },
    2016: { hair: 'crop', hairColour: WHITE, top: 'shirt', colour: '#4f6a8a', second: '#2b3340', legs: '#4f6a8a', beard: 'beard' },
    2026: { hair: 'crop', hairColour: WHITE, top: 'cardigan', colour: '#4b5a6a', second: '#f0ece2', legs: '#5a5348', beard: 'beard', glasses: '#5a5a62', hat: 'cap', hatColour: '#8a6a4a' },
  } },
  doreen: { skin: PINK, years: {
    1966: { hair: 'beehive', hairColour: '#e2b45a', top: 'dress', colour: '#e88aa8', second: '#fff4e4', legs: '#e88aa8', dangly: '#fff4e4' },
    1976: { hair: 'curls', hairColour: '#e2a94a', top: 'dress', colour: '#b8482e', second: '#f2c063', pattern: 'stripes', legs: '#b8482e', dangly: '#f2c063' },
    1986: { hair: 'curls', hairColour: '#f0cf7a', top: 'tee', colour: '#e0458a', second: '#4ac0c0', pattern: 'stripes', legs: '#4ac0c0', dangly: '#4ac0c0' },
    1996: { hair: 'bob', hairColour: '#e6c98a', top: 'jumper', colour: '#b0407a', second: '#f0d070', legs: '#3a3a52', dangly: '#f0d070' },
    2006: { hair: 'bob', hairColour: '#e9dcc0', top: 'cardigan', colour: '#d9653f', second: '#fff4e4', legs: '#4a4660', dangly: '#d9653f' },
    2016: { hair: 'perm', hairColour: WHITE, top: 'cardigan', colour: '#c4447a', second: '#fff4e4', legs: '#4a4660', dangly: '#e9b93a', glasses: '#c4447a' },
    2026: { hair: 'perm', hairColour: '#f7f4ef', top: 'cardigan', colour: '#c4447a', second: '#fbe3ee', legs: '#4a4660', dangly: '#e9b93a', glasses: '#c4447a', hat: 'paper', hatColour: '#5aa878' },
  } },
  gary: { skin: PINK, years: {
    1966: { hair: 'tuft', hairColour: '#d9a04a', top: 'jumper', colour: '#8ec0d0', second: '#fff4e4', legs: '#fff4e4' },
    1976: { hair: 'bowl', hairColour: '#b8803a', top: 'jumper', colour: '#4f8a4a', second: '#f0d070', pattern: 'stripes', legs: '#7a4a30' },
    1986: { hair: 'spikes', hairColour: '#b8803a', top: 'suit', colour: '#c9d3dc', second: '#3fb0b8', legs: '#c9d3dc' },
    1996: { hair: 'crop', hairColour: '#a8763a', top: 'shirt', colour: '#5a6fa8', second: '#d9e0f0', pattern: 'checks', legs: '#4a4a55', beard: 'stubble' },
    2006: { hair: 'crop', hairColour: '#9a7a50', top: 'jumper', colour: '#7a4a5a', second: '#e8dcc8', legs: '#4a4a55' },
    2016: { hair: 'bald', hairColour: '#a09070', top: 'shirt', colour: '#e4e0d4', second: '#c0504a', pattern: 'checks', legs: '#44506a', beard: 'beard' },
    2026: { hair: 'bald', hairColour: GREY, top: 'jumper', colour: '#3f6a5a', second: '#f0e2c4', pattern: 'fairisle', legs: '#44506a', beard: 'beard', glasses: '#33363f', hat: 'paper', hatColour: '#d9493e' },
  } },
  len: { skin: '#e2ab80', years: {
    1976: { hair: 'shaggy', hairColour: '#2c211c', top: 'jumper', colour: '#e0a63a', second: '#8a4a2a', legs: '#5a6a4a', beard: 'moustache' },
    1986: { hair: 'side', hairColour: '#3c302a', top: 'jumper', colour: '#4a8aa8', second: '#f0e2c4', pattern: 'checks', legs: '#5a5348' },
    1996: { hair: 'side', hairColour: '#7a726a', top: 'jumper', colour: '#8a5a3a', second: '#e8d8b0', legs: '#4a4a55', glasses: '#4b3b30' },
    2006: { hair: 'side', hairColour: GREY, top: 'shirt', colour: '#4f8a7a', second: '#e4efe0', pattern: 'checks', legs: '#5a5348', glasses: '#4b3b30' },
    2016: { hair: 'side', hairColour: WHITE, top: 'jumper', colour: '#c8443a', second: '#fff4e4', pattern: 'fairisle', legs: '#5a5348', glasses: '#4b3b30', hat: 'paper', hatColour: '#5aa878' },
    2026: { hair: 'side', hairColour: '#f7f4ef', top: 'cardigan', colour: '#4a6f9a', second: '#f0e2c4', legs: '#5a5348', glasses: '#4b3b30' },
  } },
  susan: { skin: '#ecb58e', years: {
    1976: { hair: 'tail', hairColour: '#3c2a20', top: 'dress', colour: '#d9493e', second: '#fff4e4', pattern: 'checks', legs: '#d9493e' },
    1986: { hair: 'backcombed', hairColour: '#16141a', top: 'jumper', colour: '#1f1d26', second: '#3a3546', legs: '#1f1d26', dangly: '#d0d4dc', dark: true },
    1996: { hair: 'bob', hairColour: '#5a3426', top: 'shirt', colour: '#7a8a5a', second: '#e8e2d2', legs: '#4a5a80' },
    2006: { hair: 'long', hairColour: '#5a3426', top: 'jumper', colour: '#3f7f94', second: '#f0ece2', pattern: 'stripes', legs: '#3f4a68' },
    2016: { hair: 'bob', hairColour: '#7a5a4a', top: 'jumper', colour: '#d9a23a', second: '#fff4e4', legs: '#3f4a68', glasses: '#33363f' },
    2026: { hair: 'crop', hairColour: '#c8beb2', top: 'jumper', colour: '#23222b', second: '#e8e2d2', legs: '#3f4a68', glasses: '#c8443a', dangly: '#d0d4dc' },
  } },
  anita: { skin: BROWN, years: {
    1996: { hair: 'curls', hairColour: '#1f1815', top: 'jumper', colour: '#e8c25a', second: '#fff4e4', legs: '#54432f', dangly: '#e8c25a' },
    2006: { hair: 'curls', hairColour: '#1f1815', top: 'shirt', colour: '#c84a5a', second: '#ffe3d0', legs: '#3f4a68', dangly: '#e8c25a' },
    2016: { hair: 'topknot', hairColour: '#2c2422', top: 'dress', colour: '#2f8f7a', second: '#f2d27a', pattern: 'flowers', legs: '#2f8f7a', dangly: '#e8c25a' },
    2026: { hair: 'curls', hairColour: '#a39a94', top: 'dress', colour: '#d9653f', second: '#f7e0a0', pattern: 'dots', legs: '#d9653f', dangly: '#e8c25a' },
  } },
  josh: { skin: PALE, years: {
    1996: { hair: 'tuft', hairColour: '#c07a35', top: 'jumper', colour: '#d9493e', second: '#4a8ac0', pattern: 'stripes', legs: '#4a6a9a' },
    2006: { hair: 'shaggy', hairColour: '#a8652c', top: 'hoodie', colour: '#5a6a48', second: '#2f3628', legs: '#3f4a68' },
    2016: { hair: 'topknot', hairColour: '#a8652c', top: 'shirt', colour: '#b8483a', second: '#2f3340', pattern: 'checks', legs: '#2f3340', beard: 'beard' },
    2026: { hair: 'crop', hairColour: '#a8652c', top: 'jumper', colour: '#4a7f9f', second: '#f0ece2', legs: '#3a4050', beard: 'stubble' },
  } },
  maya: { skin: TAN, years: {
    2006: { hair: 'curls', hairColour: '#3a261c', top: 'dress', colour: '#a86ac0', second: '#ffe08a', pattern: 'dots', legs: '#a86ac0', hat: 'cone', hatColour: '#4ac0c0' },
    2016: { hair: 'long', hairColour: '#3a261c', top: 'hoodie', colour: '#3a3a45', second: '#23232b', legs: '#23232b' },
    2026: { hair: 'curls', hairColour: '#3a261c', top: 'tee', colour: '#f0e8d8', second: '#d9493e', pattern: 'stripes', legs: '#4a6aa0', dangly: '#d9493e' },
  } },
  edie: { skin: PALE, years: { 2026: { hair: 'tuft', hairColour: '#d98a45', top: 'jumper', colour: '#f0c04a', second: '#ffffff', legs: '#fff4e4', hat: 'paper', hatColour: '#d9493e' } } },
  // Always the same mustard, from her school coat to her cardigan.
  jean: { skin: PINK, years: {
    1956: { hair: 'bob', hairColour: '#5a3420', top: 'jumper', colour: '#d9a520', second: '#fff4e4', legs: '#4a5a4a' },
    1966: { hair: 'beehive', hairColour: '#5a3420', top: 'dress', colour: '#d9a520', second: '#fff4e4', legs: '#d9a520' },
    1976: { hair: 'long', hairColour: '#5a3420', top: 'shirt', colour: '#d9a520', second: '#fff4e4', legs: '#5a4030' },
    1986: { hair: 'perm', hairColour: '#6a4430', top: 'jumper', colour: '#d9a520', second: '#fff4e4', legs: '#4a5a78' },
    1996: { hair: 'bob', hairColour: '#8a7060', top: 'shirt', colour: '#d9a520', second: '#fff4e4', legs: '#4a4a55' },
    2006: { hair: 'bob', hairColour: GREY, top: 'jumper', colour: '#d9a520', second: '#fff4e4', legs: '#4a4a55', glasses: '#7a4a2a' },
    2016: { hair: 'bob', hairColour: WHITE, top: 'cardigan', colour: '#d9a520', second: '#fff4e4', legs: '#4a4a55', glasses: '#7a4a2a' },
    2026: { hair: 'bob', hairColour: '#f7f4ef', top: 'cardigan', colour: '#d9a520', second: '#fff4e4', legs: '#5a4a5a', glasses: '#7a4a2a' },
  } },
};

export function lookOf(who: Exclude<Who, 'dog'>, year: number): Look {
  const { skin, years } = WARDROBE[who];
  const worn = Object.keys(years).map(Number).filter((from) => from <= year).pop() ?? Number(Object.keys(years)[0]);
  return { age: year - FAMILY[who].born, skin, hair: 'side', hairColour: '#5a3420', top: 'jumper', colour: '#888888', second: '#ffffff', pattern: 'plain', legs: '#444444', ...years[worn] };
}
