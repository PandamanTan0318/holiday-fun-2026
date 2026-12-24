/** Anything that takes a path: a canvas context or a Path2D. */
export interface Outline {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
  arc(x: number, y: number, radius: number, start: number, end: number): void;
  rect(x: number, y: number, width: number, height: number): void;
  bezierCurveTo(ax: number, ay: number, bx: number, by: number, x: number, y: number): void;
}

/** The cutters the shop opens with. */
export const SHAPES = ['star', 'tree', 'bauble', 'man'] as const;
/** The cutters that turn up on later days. */
export const LATER_SHAPES = ['heart', 'bell', 'mitten', 'house'] as const;
export type ShapeName = (typeof SHAPES)[number] | (typeof LATER_SHAPES)[number];

export const SHAPE_NAMES: Record<ShapeName, string> = {
  star: 'star',
  tree: 'tree',
  bauble: 'bauble',
  man: 'gingerbread man',
  heart: 'heart',
  bell: 'bell',
  mitten: 'mitten',
  house: 'house',
};

/** The board is this many units square. */
export const BOARD = 400;

type Points = readonly (readonly [number, number])[];

function polygon(path: Outline, points: Points): void {
  points.forEach(([x, y], i) => {
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  });
  path.closePath();
}

function disc(path: Outline, x: number, y: number, radius: number): void {
  path.moveTo(x + radius, y);
  path.arc(x, y, radius, 0, Math.PI * 2);
  path.closePath();
}

/** A line with round ends, `radius` to each side. */
function sausage(path: Outline, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], radius: number): void {
  const way = Math.atan2(by - ay, bx - ax);
  const quarter = Math.PI / 2;
  path.moveTo(bx + Math.cos(way - quarter) * radius, by + Math.sin(way - quarter) * radius);
  path.arc(bx, by, radius, way - quarter, way + quarter);
  path.arc(ax, ay, radius, way + quarter, way + quarter * 3);
  path.closePath();
}

const STAR: Points = Array.from({ length: 10 }, (_, i) => {
  const angle = -Math.PI / 2 + (i * Math.PI) / 5;
  const radius = i % 2 === 0 ? 170 : 84;
  return [200 + Math.cos(angle) * radius, 210 + Math.sin(angle) * radius] as const;
});

const TREE: Points = [
  [200, 40], [285, 150], [250, 150], [335, 250], [290, 250], [365, 345], [215, 345],
  [215, 385], [185, 385], [185, 345], [35, 345], [110, 250], [65, 250], [150, 150], [115, 150],
];

const HOUSE: Points = [[200, 45], [352, 185], [318, 185], [318, 355], [82, 355], [82, 185], [48, 185]];

/**
 * Draws the outline of a cookie on the board. Each shape is one or more sub-paths,
 * all running clockwise, so that where they overlap is still cookie.
 */
export function trace(path: Outline, shape: ShapeName): void {
  switch (shape) {
    case 'star':
      polygon(path, STAR);
      return;
    case 'tree':
      polygon(path, TREE);
      return;
    case 'bauble':
      disc(path, 200, 210, 150);
      path.rect(178, 34, 44, 40);
      return;
    case 'man':
      disc(path, 200, 92, 56);
      sausage(path, [200, 175], [200, 250], 58);
      sausage(path, [190, 172], [88, 158], 27);
      sausage(path, [210, 172], [312, 158], 27);
      sausage(path, [178, 270], [148, 352], 32);
      sausage(path, [222, 270], [252, 352], 32);
      return;
    case 'heart':
      path.moveTo(200, 365);
      path.bezierCurveTo(70, 275, 36, 200, 48, 140);
      path.bezierCurveTo(64, 58, 166, 44, 200, 124);
      path.bezierCurveTo(234, 44, 336, 58, 352, 140);
      path.bezierCurveTo(364, 200, 330, 275, 200, 365);
      path.closePath();
      return;
    case 'bell':
      path.moveTo(200, 62);
      path.bezierCurveTo(278, 62, 300, 126, 304, 205);
      path.bezierCurveTo(306, 258, 322, 284, 352, 304);
      path.lineTo(352, 326);
      path.lineTo(48, 326);
      path.lineTo(48, 304);
      path.bezierCurveTo(78, 284, 94, 258, 96, 205);
      path.bezierCurveTo(100, 126, 122, 62, 200, 62);
      path.closePath();
      disc(path, 200, 60, 24);
      disc(path, 200, 336, 32);
      return;
    case 'mitten':
      path.moveTo(118, 300);
      path.lineTo(118, 165);
      path.bezierCurveTo(118, 28, 282, 28, 282, 165);
      path.lineTo(282, 300);
      path.closePath();
      sausage(path, [262, 262], [330, 178], 31);
      path.rect(102, 296, 196, 66);
      return;
    case 'house':
      polygon(path, HOUSE);
      path.rect(256, 62, 40, 70);
  }
}
