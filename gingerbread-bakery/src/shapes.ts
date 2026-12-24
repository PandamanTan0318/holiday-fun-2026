/** Anything that takes a path: a canvas context or a Path2D. */
export interface Outline {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
  arc(x: number, y: number, radius: number, start: number, end: number): void;
  rect(x: number, y: number, width: number, height: number): void;
}

export const SHAPES = ['star', 'tree', 'bauble', 'man'] as const;
export type ShapeName = (typeof SHAPES)[number];

export const SHAPE_NAMES: Record<ShapeName, string> = {
  star: 'star',
  tree: 'tree',
  bauble: 'bauble',
  man: 'gingerbread man',
};

/** The board is this many units square. */
export const BOARD = 400;

function polygon(path: Outline, points: readonly (readonly [number, number])[]): void {
  points.forEach(([x, y], i) => {
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  });
  path.closePath();
}

const STAR: (readonly [number, number])[] = Array.from({ length: 10 }, (_, i) => {
  const angle = -Math.PI / 2 + (i * Math.PI) / 5;
  const radius = i % 2 === 0 ? 170 : 72;
  return [200 + Math.cos(angle) * radius, 210 + Math.sin(angle) * radius] as const;
});

const TREE: readonly (readonly [number, number])[] = [
  [200, 40], [285, 150], [250, 150], [335, 250], [290, 250], [365, 345], [215, 345],
  [215, 385], [185, 385], [185, 345], [35, 345], [110, 250], [65, 250], [150, 150], [115, 150],
];

/** Draws the outline of a cookie on the board. Each shape is one or more sub-paths. */
export function trace(path: Outline, shape: ShapeName): void {
  switch (shape) {
    case 'star':
      polygon(path, STAR);
      return;
    case 'tree':
      polygon(path, TREE);
      return;
    case 'bauble':
      path.moveTo(350, 210);
      path.arc(200, 210, 150, 0, Math.PI * 2);
      path.rect(180, 40, 40, 28);
      return;
    case 'man':
      path.moveTo(252, 90);
      path.arc(200, 90, 52, 0, Math.PI * 2);
      path.rect(140, 140, 120, 130);
      path.rect(95, 150, 50, 28);
      path.rect(255, 150, 50, 28);
      path.rect(150, 265, 42, 115);
      path.rect(208, 265, 42, 115);
      return;
  }
}
