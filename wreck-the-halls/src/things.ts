/** Everything there is to knock over: how big it is, how heavy, how easily it breaks and what it costs. Metres and pounds. */
export type Made = 'china' | 'glass' | 'wood' | 'metal' | 'food' | 'paper' | 'soft' | 'stone';

export interface Part {
  /** Width, height, and where its middle is, from the middle of the thing. */
  readonly box?: readonly [number, number, number?, number?];
  /** Radius, and where. */
  readonly ball?: readonly [number, number?, number?];
  readonly poly?: readonly number[];
  /** Legs stand on the floor, and everything else goes past them. */
  readonly legs?: true;
}
export interface Kind {
  /** What the claim form calls one of them, and several. */
  readonly name: readonly [string, string];
  readonly price: number;
  readonly made: Made;
  readonly w: number;
  readonly h: number;
  /** Weight of a square metre. */
  readonly heft: number;
  /** How sudden a knock it survives, in metres a second. Left out if nothing breaks it. */
  readonly tough?: number;
  readonly parts?: readonly Part[];
  /** Counts as damage once it’s on its side. */
  readonly tips?: true;
  /** What’s holding it up, and how hard a knock that takes. */
  readonly hung?: 'nail' | 'chain';
  readonly hold?: number;
  /** Never moves. */
  readonly fixed?: true;
  readonly bounce?: number;
  /** Has a cloth on that a passing cat takes with her. */
  readonly cloth?: true;
  /** Goes up instead of down. */
  readonly floats?: true;
  /** What comes out, and how many. */
  readonly spills?: readonly [string, number];
}

const table = (w: number, h: number, top = 0.14): Part[] => [
  { box: [w, top, 0, -h / 2 + top / 2] },
  { box: [0.12, h - top, -w / 2 + 0.2, top / 2], legs: true },
  { box: [0.12, h - top, w / 2 - 0.2, top / 2], legs: true },
];
const cone = (w: number, h: number): Part[] => [{ poly: [0, -h / 2, w / 2, h * 0.36, -w / 2, h * 0.36] }, { box: [w * 0.34, h * 0.14, 0, h * 0.43] }];

const some = (one: string, many = `${one}s`): readonly [string, string] => [one, many];

export const KINDS = {
  // ---------------------------------------------------------------- All over the place
  shelf: { name: some('shelf', 'shelves'), price: 25, made: 'wood', w: 2.2, h: 0.14, heft: 3, hung: 'nail', hold: 21 },
  frame: { name: some('picture'), price: 40, made: 'glass', w: 0.7, h: 0.85, heft: 1.2, tough: 7, hung: 'nail', hold: 3 },
  tree: { name: some('Christmas tree'), price: 60, made: 'soft', w: 1.7, h: 3.1, heft: 0.6, tips: true, parts: cone(1.7, 3.1), spills: ['bauble', 5] },
  bauble: { name: some('bauble'), price: 4, made: 'glass', w: 0.2, h: 0.2, heft: 0.6, tough: 5, parts: [{ ball: [0.1] }] },
  present: { name: some('present'), price: 20, made: 'paper', w: 0.6, h: 0.5, heft: 1, tough: 9 },
  chandelier: { name: some('chandelier'), price: 900, made: 'glass', w: 1.9, h: 0.9, heft: 2, tough: 8, hung: 'chain', hold: 9, parts: [{ poly: [-0.95, 0, -0.25, -0.45, 0.25, -0.45, 0.95, 0, 0.35, 0.45, -0.35, 0.45] }] },
  vase: { name: some('vase'), price: 45, made: 'china', w: 0.36, h: 0.62, heft: 1.2, tough: 3 },
  plinth: { name: some('plinth'), price: 80, made: 'stone', w: 0.6, h: 1.3, heft: 2.2, tips: true },
  chair: { name: some('chair'), price: 15, made: 'wood', w: 0.55, h: 1, heft: 1, tips: true, parts: [{ box: [0.55, 0.52, 0, 0.24] }, { box: [0.1, 0.5, -0.22, -0.25] }] },
  clock: { name: some('grandfather clock'), price: 400, made: 'wood', w: 0.62, h: 2.5, heft: 1, tips: true },
  candles: { name: some('candelabra', 'candelabras'), price: 180, made: 'metal', w: 0.6, h: 0.9, heft: 1.2, tips: true, parts: [{ box: [0.6, 0.14, 0, -0.3] }, { box: [0.1, 0.8, 0, 0.02] }, { box: [0.36, 0.1, 0, 0.4] }] },
  globe: { name: some('globe'), price: 70, made: 'paper', w: 0.66, h: 0.66, heft: 1.1, tough: 9, parts: [{ ball: [0.33] }] },
  trampoline: { name: some('trampoline'), price: 0, made: 'soft', w: 1.8, h: 0.4, heft: 1, fixed: true, bounce: 1.05 },
  glass: { name: some('glass', 'glasses'), price: 9, made: 'glass', w: 0.22, h: 0.36, heft: 0.7, tough: 2.6 },

  // ---------------------------------------------------------------- 1. The front hall
  console: { name: some('hall table'), price: 90, made: 'wood', w: 2.2, h: 1.1, heft: 2, parts: table(2.2, 1.1), tips: true },
  lamp: { name: some('lamp'), price: 35, made: 'china', w: 0.5, h: 0.8, heft: 0.8, tough: 3.6 },
  telephone: { name: some('telephone'), price: 30, made: 'metal', w: 0.42, h: 0.3, heft: 1.4, tough: 5 },
  hatstand: { name: some('hatstand'), price: 55, made: 'wood', w: 0.9, h: 2.4, heft: 1.6, tips: true, parts: [{ box: [0.12, 2.2, 0, 0] }, { box: [0.9, 0.3, 0, -0.9] }, { box: [0.8, 0.12, 0, 1.14] }] },
  umbrellas: { name: some('umbrella stand'), price: 20, made: 'china', w: 0.42, h: 0.9, heft: 1, tough: 5, tips: true },
  plate: { name: some('plate'), price: 12, made: 'china', w: 0.44, h: 0.44, heft: 0.9, tough: 3 },

  // ---------------------------------------------------------------- 2. The village hall
  trestle: { name: some('trestle table'), price: 30, made: 'wood', w: 3.6, h: 1.2, heft: 1.6, parts: table(3.6, 1.2), tips: true, cloth: true },
  sponge: { name: some('Victoria sponge'), price: 8, made: 'food', w: 0.6, h: 0.36, heft: 0.9, tough: 3.4 },
  fruitcake: { name: some('fruit cake'), price: 14, made: 'food', w: 0.6, h: 0.4, heft: 4, tough: 14 },
  jam: { name: some('jar of jam', 'jars of jam'), price: 3, made: 'glass', w: 0.26, h: 0.34, heft: 1.2, tough: 3.6 },
  urn: { name: some('tea urn'), price: 85, made: 'metal', w: 0.6, h: 0.85, heft: 2, tough: 8, tips: true },
  teacup: { name: some('cup and saucer', 'cups and saucers'), price: 5, made: 'china', w: 0.32, h: 0.24, heft: 0.8, tough: 3 },
  tombola: { name: some('tombola'), price: 40, made: 'wood', w: 1.1, h: 1.1, heft: 0.9, tough: 11, tips: true, spills: ['bottle', 4] },
  bottle: { name: some('bottle of bath salts', 'bottles of bath salts'), price: 2, made: 'glass', w: 0.18, h: 0.4, heft: 0.9, tough: 4 },
  marrow: { name: some('prize marrow'), price: 1, made: 'food', w: 1.1, h: 0.42, heft: 2, tough: 5, parts: [{ poly: [-0.55, 0, -0.4, -0.2, 0.4, -0.2, 0.55, 0, 0.4, 0.2, -0.4, 0.2] }] },

  // ---------------------------------------------------------------- 3. The school hall
  horse: { name: some('vaulting horse'), price: 120, made: 'wood', w: 1.5, h: 1.3, heft: 1.6, tips: true },
  ball: { name: some('ball'), price: 0, made: 'soft', w: 0.5, h: 0.5, heft: 0.5, bounce: 0.75, parts: [{ ball: [0.25] }] },
  camel: { name: some('cardboard camel'), price: 6, made: 'paper', w: 1.3, h: 1.4, heft: 0.35, tough: 9, tips: true },
  king: { name: some('cardboard king'), price: 4, made: 'paper', w: 0.6, h: 1.4, heft: 0.4, tough: 9, tips: true },
  manger: { name: some('manger'), price: 5, made: 'wood', w: 0.9, h: 0.6, heft: 1, tough: 9, tips: true },
  trophy: { name: some('trophy', 'trophies'), price: 25, made: 'metal', w: 0.36, h: 0.5, heft: 1.4, tough: 5.5 },
  paint: { name: some('pot of paint', 'pots of paint'), price: 3, made: 'glass', w: 0.26, h: 0.3, heft: 1, tough: 4 },
  star: { name: some('tinfoil star'), price: 2, made: 'paper', w: 1.1, h: 1.1, heft: 0.5, hung: 'chain', hold: 5, tough: 6, parts: [{ ball: [0.48] }] },

  // ---------------------------------------------------------------- 4. The town hall
  bust: { name: some('bust of an alderman', 'busts of aldermen'), price: 300, made: 'stone', w: 0.56, h: 0.8, heft: 2, tough: 5 },
  files: { name: some('filing cabinet'), price: 110, made: 'metal', w: 0.8, h: 2, heft: 1.3, tips: true, spills: ['folder', 5] },
  folder: { name: some('folder of minutes', 'folders of minutes'), price: 1, made: 'paper', w: 0.42, h: 0.12, heft: 0.6 },
  mayor: { name: some('portrait of the Mayor', 'portraits of the Mayor'), price: 2500, made: 'glass', w: 1.5, h: 1.9, heft: 1, tough: 8, hung: 'nail', hold: 6 },
  model: { name: some('model of the new bypass', 'models of the new bypass'), price: 1200, made: 'glass', w: 1.8, h: 0.7, heft: 0.8, tough: 4 },
  desk: { name: some('desk'), price: 200, made: 'wood', w: 2.6, h: 1.1, heft: 1.8, parts: table(2.6, 1.1), tips: true },

  // ---------------------------------------------------------------- 5. The great hall
  armour: { name: some('suit of armour', 'suits of armour'), price: 4000, made: 'metal', w: 0.8, h: 2.3, heft: 0.9, tips: true, parts: [{ box: [0.8, 0.9, 0, -0.25] }, { box: [0.4, 0.46, 0, -0.92] }, { box: [0.46, 0.95, 0, 0.675] }] },
  stag: { name: some('stag’s head', 'stags’ heads'), price: 1500, made: 'wood', w: 1.1, h: 1.1, heft: 1, hung: 'nail', hold: 6 },
  ming: { name: some('Ming vase'), price: 6000, made: 'china', w: 0.42, h: 0.8, heft: 1, tough: 3 },
  oak: { name: some('oak table'), price: 3000, made: 'wood', w: 4, h: 1.2, heft: 2.4, parts: table(4, 1.2, 0.2), tips: true },
  decanter: { name: some('decanter'), price: 220, made: 'glass', w: 0.3, h: 0.5, heft: 1, tough: 3.4 },
  cabinet: { name: some('china cabinet'), price: 900, made: 'glass', w: 1.5, h: 2.2, heft: 0.9, tips: true, tough: 8, spills: ['plate', 6] },

  // ---------------------------------------------------------------- 6. The hall of mirrors
  mirror: { name: some('mirror'), price: 150, made: 'glass', w: 0.5, h: 2.7, heft: 0.9, tips: true, tough: 9 },
  handmirror: { name: some('smaller mirror'), price: 60, made: 'glass', w: 1, h: 1.3, heft: 0.9, hung: 'nail', hold: 5, tough: 6 },
  crystal: { name: some('crystal ball'), price: 500, made: 'glass', w: 0.6, h: 0.6, heft: 2, tough: 6, parts: [{ ball: [0.3] }] },
  balloon: { name: some('balloon'), price: 1, made: 'soft', w: 0.5, h: 0.6, heft: 0.12, tough: 5, floats: true, parts: [{ ball: [0.27] }] },
  popcorn: { name: some('popcorn cart'), price: 240, made: 'wood', w: 1.3, h: 2, heft: 0.8, tips: true, tough: 16 },
  duck: { name: some('hooked duck'), price: 2, made: 'soft', w: 0.42, h: 0.36, heft: 0.4, bounce: 0.6, tips: true },

  // ---------------------------------------------------------------- 7. The concert hall
  timpani: { name: some('kettledrum'), price: 1800, made: 'metal', w: 1.3, h: 1.1, heft: 1.4, bounce: 1, tips: true, parts: [{ poly: [-0.65, -0.55, 0.65, -0.55, 0.36, 0.2, 0.3, 0.55, -0.3, 0.55, -0.36, 0.2] }] },
  harp: { name: some('harp'), price: 9000, made: 'wood', w: 1.1, h: 2.2, heft: 0.7, tips: true, tough: 9, parts: [{ poly: [-0.4, 1.1, 0.4, 1.1, 0.55, -0.9, 0.35, -1.1, -0.4, 0.2] }] },
  cello: { name: some('cello'), price: 5000, made: 'wood', w: 0.66, h: 1.8, heft: 0.7, tips: true, parts: [{ box: [0.66, 1, 0, 0.35] }, { box: [0.14, 0.8, 0, -0.5] }, { box: [0.3, 0.06, 0, 0.87] }] },
  grand: { name: some('grand piano'), price: 20000, made: 'wood', w: 2.6, h: 1.2, heft: 1.6, tough: 6, hung: 'chain', hold: 13 },
  pipe: { name: some('organ pipe'), price: 700, made: 'metal', w: 0.32, h: 3, heft: 1, tips: true },
  gong: { name: some('gong'), price: 850, made: 'metal', w: 1.4, h: 1.4, heft: 1.2, hung: 'chain', hold: 14, parts: [{ ball: [0.7] }] },
  stand: { name: some('music stand'), price: 20, made: 'metal', w: 0.5, h: 1.3, heft: 0.9, tips: true, parts: [{ box: [0.5, 0.4, 0, -0.45] }, { box: [0.08, 0.9, 0, 0.15] }, { box: [0.4, 0.08, 0, 0.61] }] },

  // ---------------------------------------------------------------- 8. The banqueting hall
  banquet: { name: some('banqueting table'), price: 800, made: 'wood', w: 4.6, h: 1.2, heft: 2, parts: table(4.6, 1.2), tips: true, cloth: true },
  swan: { name: some('swan made of ice', 'swans made of ice'), price: 650, made: 'glass', w: 1.1, h: 1.1, heft: 1.4, tough: 4.5 },
  profiteroles: { name: some('tower of profiteroles', 'towers of profiteroles'), price: 180, made: 'food', w: 0.8, h: 1.3, heft: 0.6, tough: 4, tips: true, parts: [{ poly: [0, -0.65, 0.4, 0.65, -0.4, 0.65] }], spills: ['profiterole', 6] },
  profiterole: { name: some('loose profiterole'), price: 2, made: 'food', w: 0.24, h: 0.24, heft: 0.5, tough: 6, parts: [{ ball: [0.12] }] },
  jelly: { name: some('jelly', 'jellies'), price: 15, made: 'food', w: 0.66, h: 0.5, heft: 1, tough: 9, bounce: 0.9, parts: [{ poly: [-0.33, 0.25, -0.24, -0.25, 0.24, -0.25, 0.33, 0.25] }] },
  cake: { name: some('five-tier cake'), price: 420, made: 'food', w: 1.1, h: 1.9, heft: 0.9, tough: 7, tips: true, parts: [{ poly: [-0.55, 0.95, -0.2, -0.95, 0.2, -0.95, 0.55, 0.95] }] },
  trolley: { name: some('pudding trolley'), price: 130, made: 'metal', w: 1.5, h: 1, heft: 1.2, tips: true },
  pudding: { name: some('plum pudding'), price: 24, made: 'food', w: 0.6, h: 0.6, heft: 2, tough: 8, parts: [{ ball: [0.3] }] },

  // ---------------------------------------------------------------- 9. The last one
  bench: { name: some('feasting table'), price: 300, made: 'wood', w: 4.4, h: 1.2, heft: 2.4, parts: table(4.4, 1.2, 0.2), tips: true },
  barrel: { name: some('barrel of mead', 'barrels of mead'), price: 90, made: 'wood', w: 0.9, h: 0.9, heft: 1.5, tough: 9, parts: [{ poly: [-0.19, -0.45, 0.19, -0.45, 0.45, -0.19, 0.45, 0.19, 0.19, 0.45, -0.19, 0.45, -0.45, 0.19, -0.45, -0.19] }] },
  shield: { name: some('shield'), price: 70, made: 'wood', w: 0.9, h: 0.9, heft: 1, hung: 'nail', hold: 4, parts: [{ ball: [0.45] }] },
  goblet: { name: some('golden goblet'), price: 400, made: 'metal', w: 0.3, h: 0.42, heft: 1.6, tips: true },
  boar: { name: some('roast boar'), price: 45, made: 'food', w: 1.4, h: 0.7, heft: 1.2, tough: 8, tips: true },
  horn: { name: some('horn of doom', 'horns of doom'), price: 1000, made: 'metal', w: 2.6, h: 0.9, heft: 1, hung: 'chain', hold: 11 },
  throne: { name: some('throne'), price: 1500, made: 'wood', w: 1.3, h: 2.6, heft: 0.9, tips: true, tough: 9, parts: [{ box: [1.3, 1.1, 0, 0.75] }, { box: [0.4, 1.5, 0.45, -0.55] }] },
  raven: { name: some('stone raven'), price: 150, made: 'stone', w: 0.6, h: 0.7, heft: 1.6, tough: 6 },
} as const satisfies Record<string, Kind>;

export type ThingId = keyof typeof KINDS;
export const kind = (id: ThingId): Kind => KINDS[id];
