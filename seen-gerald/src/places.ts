import { randomFrom, type Random } from './looks';

/** The market, in units of which a grown-up is about sixty tall. */
export const WIDE = 3000;
export const HIGH = 1950;
/** Where the houses stand and the ground begins. */
export const STREET = 360;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type PropKind =
  | 'house' | 'hall' | 'stall' | 'booth' | 'great-tree' | 'stage' | 'lamp' | 'fir' | 'snowman' | 'grotto' | 'fence' | 'donkey' | 'sheep' | 'llama'
  | 'carousel-floor' | 'carousel-pole' | 'carousel-roof' | 'wall' | 'brazier' | 'bench' | 'parcels';

/** Something that stands still. */
export interface Prop extends Point {
  readonly kind: PropKind;
  /** How far it reaches from its foot: to each side, and up. */
  readonly wide: number;
  readonly high: number;
  /** Which of its kind it is. */
  readonly variant: number;
  /** Order from back to front. Its foot, for most things. */
  readonly z: number;
  /** Half the width and the height of what it hides. Nothing, for a thing that can be seen past. */
  readonly solid: { readonly wide: number; readonly high: number } | null;
}

const prop = (kind: PropKind, x: number, y: number, wide: number, high: number, variant = 0, solid: Prop['solid'] = { wide, high }, z = y): Prop => ({ kind, x, y, wide, high, variant, z, solid });

export const RINK = { x: 600, y: 985, rx: 430, ry: 165 } as const;
export const CAROUSEL = { x: 2400, y: 985, rx: 150, ry: 46, high: 300 } as const;
export const TREE = { x: 1500, y: 880 } as const;
export const STAGE = { x: 1500, y: 1010, rx: 170, ry: 44 } as const;
export const BOOTH = { x: 1500, y: 1330 } as const;
export const GROTTO = { x: 2800, y: 640 } as const;
const PEN = { x: 1900, y: 1760, wide: 170, deep: 130 } as const;

/** Counter tops, and how much of somebody shows above one. */
export const COUNTER = 50;
export const BUST = 24;

export const HOUSE_WIDTHS = [230, 190, 250, 210, 180, 240, 400, 210, 230, 190, 240, 200, 230] as const;

export const STALL_SIGNS = [
  'Socks, mostly', 'Things on sticks', 'Hot chestnuts', 'Left gloves', 'Cheese', 'Baubles', 'Candles', 'Mulled anything',
  'Gingerbread', 'Tiny hats', 'Soup', 'Wooden ducks', 'Wreaths', 'Bells', 'Fudge', 'More socks',
] as const;

function stalls(): Prop[] {
  const spots = [
    [150, 610], [365, 600], [580, 615], [800, 600], [1040, 625], [1950, 610], [2170, 600], [2385, 620],
    [150, 1360], [370, 1375], [590, 1360], [1010, 1370], [2020, 1365], [2240, 1380], [2460, 1365], [2840, 1330],
  ] as const;
  return spots.map(([x, y], i) => prop('stall', x, y, 96, 158, i));
}

/** Everything that stands in the market, from back to front. */
export const PROPS: readonly Prop[] = (() => {
  const all: Prop[] = [];
  const random = randomFrom(1224);
  let left = 0;
  HOUSE_WIDTHS.forEach((wide, i) => {
    const hall = wide === 400;
    all.push(prop(hall ? 'hall' : 'house', left + wide / 2, STREET, wide / 2, hall ? 372 : 302 + ((i * 53) % 44), i));
    left += wide;
  });
  all.push(...stalls());
  all.push(prop('booth', BOOTH.x, BOOTH.y, 125, 176));
  all.push(prop('great-tree', TREE.x, TREE.y, 190, 560, 0, { wide: 150, high: 330 }));
  all.push(prop('stage', STAGE.x, STAGE.y, STAGE.rx + 8, STAGE.ry * 2 + 20, 0, null, STAGE.y - STAGE.ry - 20));
  all.push(prop('grotto', GROTTO.x, GROTTO.y, 140, 200));
  const { x, y, high } = CAROUSEL;
  all.push(prop('carousel-floor', x, y, 200, 90, 0, null, y - 80));
  all.push(prop('carousel-pole', x, y, 40, high, 0, null));
  all.push(prop('carousel-roof', x, y, 215, high + 90, 0, null, y + 70));
  for (const [lx, ly] of [[260, 700], [900, 720], [1240, 660], [1760, 690], [2090, 760], [2640, 800], [1130, 1130], [1880, 1130], [260, 1210], [790, 1250], [1220, 1480], [1790, 1480], [2650, 1450], [720, 1560], [1560, 1700], [2190, 1690], [2900, 1130], [130, 1450]] as const) {
    all.push(prop('lamp', lx, ly, 14, 142, 0, null));
  }
  // Somebody has to sell all those trees.
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 5; column++) {
      const size = 78 + Math.floor(random() * 42);
      all.push(prop('fir', 105 + column * 105 + (row % 2) * 46 + random() * 20, 1590 + row * 92 + random() * 16, size * 0.4, size, Math.floor(random() * 3), { wide: size * 0.28, high: size * 0.75 }));
    }
  }
  for (const [i, [sx, sy]] of ([[2330, 1590], [2480, 1660], [2620, 1580], [2760, 1670], [2890, 1590], [2560, 1800], [2850, 1820]] as const).entries()) {
    all.push(prop('snowman', sx, sy, 30, 92, i, { wide: 26, high: 80 }));
  }
  all.push(prop('fence', PEN.x, PEN.y - PEN.deep, PEN.wide, 34, 0, null));
  all.push(prop('fence', PEN.x, PEN.y, PEN.wide, 34, 1, null));
  all.push(prop('donkey', PEN.x - 90, PEN.y - 62, 44, 70), prop('llama', PEN.x + 88, PEN.y - 72, 34, 96));
  for (const [i, [sx, sy]] of ([[-20, -88], [22, -34], [-112, -20], [120, -18]] as const).entries()) all.push(prop('sheep', PEN.x + sx, PEN.y + sy, 24, 34, i));
  all.push(prop('wall', 830, 1700, 80, 44, 0), prop('wall', 1200, 1740, 80, 44, 1));
  for (const [bx, by] of [[1290, 720], [2700, 1010], [470, 1500], [1700, 1590], [2130, 1130]] as const) all.push(prop('brazier', bx, by, 18, 50));
  for (const [bx, by] of [[1180, 860], [1830, 900], [2060, 910], [110, 1130], [1350, 1840]] as const) all.push(prop('bench', bx, by, 44, 36));
  all.push(prop('parcels', 1345, 905, 50, 44, 0), prop('parcels', 1665, 910, 50, 44, 1), prop('parcels', 2680, 660, 40, 40, 2));
  return all.sort((a, b) => a.z - b.z);
})();

export type PlaceId = 'west' | 'east' | 'tree' | 'south' | 'snowmen' | 'ice' | 'carousel' | 'carousel-side' | 'grotto' | 'pen' | 'tree-lot' | 'snowballs';

export interface Place {
  /** Follows "Somebody saw them". */
  readonly name: string;
  /** Standing room. */
  readonly areas: readonly { readonly x: number; readonly y: number; readonly wide: number; readonly deep: number }[];
}
const area = (x: number, y: number, wide: number, deep: number) => ({ x, y, wide, deep });

export const PLACES: Record<PlaceId, Place> = {
  west: { name: 'by the stalls in the west, above the ice', areas: [area(40, 640, 1060, 150)] },
  east: { name: 'by the stalls on the carousel side', areas: [area(1860, 640, 300, 130), area(1900, 1390, 1060, 110)] },
  tree: { name: 'near the big tree', areas: [area(1200, 700, 170, 330), area(1650, 700, 170, 330), area(1290, 1060, 420, 100)] },
  south: { name: 'on the south side, past the lost and found', areas: [area(1240, 1500, 480, 400)] },
  snowmen: { name: 'where the snowmen are', areas: [area(2270, 1540, 680, 360)] },
  ice: { name: 'out on the ice', areas: [area(RINK.x - RINK.rx, RINK.y - RINK.ry, RINK.rx * 2, RINK.ry * 2)] },
  carousel: { name: 'going round on the carousel', areas: [area(CAROUSEL.x - 150, CAROUSEL.y - 80, 300, 140)] },
  'carousel-side': { name: 'watching the carousel', areas: [area(2140, 1060, 560, 120), area(2060, 820, 130, 280)] },
  grotto: { name: 'in the queue for the grotto', areas: [area(2560, 680, 400, 90)] },
  pen: { name: 'by the animals', areas: [area(1730, 1600, 340, 40), area(1730, 1780, 340, 80)] },
  'tree-lot': { name: 'where they sell the trees. Look again', areas: [area(80, 1540, 560, 370)] },
  snowballs: { name: 'caught up in the snowball fight', areas: [area(790, 1530, 440, 380)] },
};

/** The name of the place somewhere is in, or is nearest to. */
export function placeAt({ x, y }: Point): PlaceId {
  let nearest: PlaceId = 'tree';
  let least = Infinity;
  for (const [id, { areas }] of Object.entries(PLACES) as [PlaceId, Place][]) {
    if (id === 'carousel') continue;
    for (const { x: left, y: top, wide, deep } of areas) {
      const far = Math.hypot(Math.max(left - x, 0, x - left - wide), Math.max(top - y, 0, y - top - deep));
      if (far < least) [nearest, least] = [id, far];
    }
  }
  return nearest;
}

export const onIce = ({ x, y }: Point, margin = 0): boolean => ((x - RINK.x) / (RINK.rx + margin)) ** 2 + ((y - RINK.y) / (RINK.ry + margin)) ** 2 < 1;
export const onCarousel = ({ x, y }: Point): boolean => ((x - CAROUSEL.x) / 225) ** 2 + ((y - CAROUSEL.y - 8) / 88) ** 2 < 1;
export const onStage = ({ x, y }: Point): boolean => ((x - STAGE.x) / (STAGE.rx + 22)) ** 2 + ((y - STAGE.y) / (STAGE.ry + 16)) ** 2 < 1;
export const inPen = ({ x, y }: Point): boolean => Math.abs(x - PEN.x) < PEN.wide + 14 && y < PEN.y + 6 && y > PEN.y - PEN.deep - 6;

/** Whether the roof of the carousel hangs in front of somebody here. */
const underRoof = ({ x, y }: Point): boolean => Math.abs(x - CAROUSEL.x) < 232 && y > CAROUSEL.y - 385 && y < CAROUSEL.y - 145;

/** Whether something in front would hide what stands here, `share` being how much of the thing's height counts. */
export function hidden({ x, y }: Point, share = 1, half = 14): boolean {
  return underRoof({ x, y }) || PROPS.some(({ x: px, y: py, solid }) => solid && Math.abs(px - x) < solid.wide + half && y > py - solid.high * share && y < py + 5);
}

/** Room to stand, not on top of anything. */
export const standable = (at: Point, share = 0.8): boolean =>
  at.x > 24 && at.x < WIDE - 24 && at.y > STREET + 24 && at.y < HIGH - 16 && !onIce(at, 16) && !onCarousel(at) && !onStage(at) && !inPen(at) && !hidden(at, share);

/** The clear ways through the market, for walking along. */
export const AISLES = [
  { y: 420, deep: 40, from: 60, to: 2940 },
  { y: 680, deep: 60, from: 60, to: 1220 },
  { y: 790, deep: 40, from: 1830, to: 2600 },
  { y: 1190, deep: 40, from: 60, to: 1900 },
  { y: 1210, deep: 40, from: 1700, to: 2940 },
  { y: 1440, deep: 60, from: 60, to: 2940 },
  { y: 1900, deep: 30, from: 700, to: 2940 },
] as const;

/** Where a pickle can hang: on something that stands still, and in plain sight. */
export const HOOKS: readonly (Point & { readonly z: number })[] = PROPS.flatMap(({ kind, x, y, z, variant }) => {
  const hook = (dx: number, dy: number) => ({ x: x + dx, y: y + dy, z: z + 0.5 });
  switch (kind) {
    case 'stall': return [hook(variant % 2 ? 84 : -84, -86)];
    case 'great-tree': return [hook(-70, -170), hook(60, -260), hook(-20, -350), hook(104, -90)];
    case 'lamp': return variant === 0 ? [hook(13, -98)] : [];
    case 'house': return [hook(variant % 2 ? 30 : -34, -118)];
    case 'grotto': return [hook(-96, -78)];
    case 'snowman': return [hook(14, -26)];
    case 'llama': return [hook(14, -56)];
    case 'fence': return variant ? [hook(92, -14)] : [];
    default: return [];
  }
});

/** Somewhere to stand in a place, with nothing in front, if there is anywhere. */
export function spotIn(place: PlaceId, random: Random, clear: (at: Point) => boolean): Point | null {
  const { areas } = PLACES[place];
  const total = areas.reduce((sum, { wide, deep }) => sum + wide * deep, 0);
  for (let tries = 0; tries < 1500; tries++) {
    let part = random() * total;
    const { x, y, wide, deep } = areas.find((each) => (part -= each.wide * each.deep) <= 0) ?? areas[0]!;
    const at = { x: Math.round(x + random() * wide), y: Math.round(y + random() * deep) };
    if (standable(at, 1) && !hidden(at, 1, 20) && clear(at)) return at;
  }
  return null;
}
