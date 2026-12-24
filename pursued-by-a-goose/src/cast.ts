/** The stage, in its own units. Everything on it stands on `FLOOR`, and `y` goes down. */
export const WIDE = 800;
export const TALL = 470;
export const FLOOR = 420;

export const PUPPETS = {
  granny: { name: 'Granny', tall: 172 },
  snowman: { name: 'Snowman', tall: 190 },
  pudding: { name: 'Pudding', tall: 62, prop: true },
  star: { name: 'Star', tall: 86, flies: true },
  moon: { name: 'Moon', tall: 128, flies: true },
  pip: { name: 'Pip', tall: 132 },
  clara: { name: 'Clara', tall: 156 },
  nutcracker: { name: 'Nutcracker', tall: 190 },
  mouse: { name: 'Mouse King', tall: 172 },
  slipper: { name: 'Slipper', tall: 34, prop: true },
  santa: { name: 'Santa', tall: 170 },
  reindeer: { name: 'Reindeer', tall: 176, flies: true },
  cat: { name: 'Cat', tall: 84 },
  goose: { name: 'Goose', tall: 128 },
} as const satisfies Record<string, { name: string; tall: number; flies?: boolean; prop?: boolean }>;

export type Id = keyof typeof PUPPETS;
export const IDS = Object.keys(PUPPETS) as Id[];

export interface Kind {
  readonly name: string;
  readonly tall: number;
  /** Stays where it is hung. */
  readonly flies?: boolean;
  /** A thing, not somebody. */
  readonly prop?: boolean;
}
export const kindOf = (id: Id): Kind => PUPPETS[id];

export const LIGHTS = ['amber', 'blue', 'rose'] as const;
export type Light = (typeof LIGHTS)[number];
export const NOISES = ['bell', 'thunder', 'drum'] as const;
export type Noise = (typeof NOISES)[number];
export const SETS = ['kitchen', 'street', 'ballroom', 'roof', 'pond'] as const;
export type SetName = (typeof SETS)[number];
