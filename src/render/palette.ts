/** One palette for the whole game. The matching CSS variables are in ui/style.css. */
export const PALETTE = {
  farHills: '#8d86b0',
  nearHills: '#b7b3d3',
  pine: '#3d4f7a',
  pineDark: '#2f3d66',
  snow: '#f7fbff',
  snowShade: '#cfdcf0',
  snowDeep: '#a9bbdd',
  ice: '#7f9bd0',
  bamboo: '#5f9e54',
  bambooDark: '#3f7440',
  bambooLight: '#a5d66b',
  pandaWhite: '#ffffff',
  pandaBlack: '#23212b',
  cheek: '#f59fa8',
  tongue: '#e8697a',
  scarf: '#e5484d',
  scarfDark: '#b8303a',
  rock: '#6b6a86',
  rockDark: '#4a4965',
  rockLight: '#8f8eab',
  abyss: '#1c2547',
  gold: '#ffd166',
  goldDark: '#d99a2b',
  goldLight: '#fff0b8',
} as const;

type Rgb = readonly [number, number, number];

export interface SkyColours {
  readonly top: string;
  readonly bottom: string;
  /** 0 by day, 1 at night. Fades the stars and the aurora in. */
  readonly night: number;
}

const SKIES: readonly { top: Rgb; bottom: Rgb; night: number }[] = [
  { top: [43, 58, 103], bottom: [244, 183, 163], night: 0.25 }, // Dusk.
  { top: [16, 22, 58], bottom: [84, 92, 158], night: 1 }, // Night.
  { top: [74, 84, 150], bottom: [255, 205, 160], night: 0.15 }, // Dawn.
  { top: [72, 142, 206], bottom: [206, 234, 248], night: 0 }, // Day.
];

/** Distance the panda rolls through each sky. */
export const SKY_LENGTH = 5000;

/** The sky after rolling this far. It loops, so long runs keep changing. */
export function skyAt(distance: number): SkyColours {
  const position = Math.max(0, distance) / SKY_LENGTH;
  const index = Math.floor(position);
  // Hold each sky for a while, then blend into the next one.
  const blend = Math.min(1, Math.max(0, (position - index - 0.6) / 0.4));
  const from = SKIES[index % SKIES.length]!;
  const to = SKIES[(index + 1) % SKIES.length]!;
  const mix = (a: number, b: number) => a + (b - a) * blend;
  const colour = (a: Rgb, b: Rgb) =>
    `rgb(${Math.round(mix(a[0], b[0]))} ${Math.round(mix(a[1], b[1]))} ${Math.round(mix(a[2], b[2]))})`;
  return {
    top: colour(from.top, to.top),
    bottom: colour(from.bottom, to.bottom),
    night: mix(from.night, to.night),
  };
}
