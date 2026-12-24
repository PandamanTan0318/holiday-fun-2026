/** Honours, taken literally. Every one is a real office of state. */
export type TitleId = 'seal' | 'rolls' | 'rod' | 'tin' | 'robes' | 'bath' | 'stool' | 'sack';

export interface Title {
  readonly id: TitleId;
  readonly name: string;
  readonly short: string;
  readonly does: string;
}

export const TITLES: readonly Title[] = [
  { id: 'rolls', name: 'Master of the Rolls', short: 'Rolls', does: 'Lays a staircase of thirteen bread rolls. A baker’s dozen.' },
  { id: 'seal', name: 'Lord Privy Seal', short: 'Seal', does: 'Sits down with a seal. Everybody turns back. Tap the seal to send it home.' },
  { id: 'rod', name: 'Black Rod', short: 'Rod', does: 'Knocks at the next wall until there isn’t one.' },
  { id: 'tin', name: 'Lord Warden of the Stannaries', short: 'Tin mines', does: 'That’s tin mines. Digs a way down that others can walk.' },
  { id: 'robes', name: 'Master of the Robes', short: 'Robes', does: 'Very big robes. Floats down from any height, and a long way along.' },
  { id: 'stool', name: 'Groom of the Stool', short: 'Stool', does: 'Puts down a stool. Everybody who reaches it leaps twice as far.' },
  { id: 'bath', name: 'Knight of the Bath', short: 'Bath', does: 'Brings a bath. Floats on water, and puts out candles.' },
  { id: 'sack', name: 'Lord Chancellor', short: 'Woolsack', does: 'Puts down a sack of wool. Anybody can fall on it from any height.' },
];
export const titled = (id: TitleId): Title => TITLES.find((one) => one.id === id)!;
