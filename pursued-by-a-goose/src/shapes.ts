/** Outlines as SVG path data, for paper that is mostly cut out of circles. */
const n = (value: number): string => String(Math.round(value * 100) / 100);

export const circle = (x: number, y: number, r: number): string => oval(x, y, r, r);

export const oval = (x: number, y: number, rx: number, ry: number): string =>
  `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0z`;

export const star = (x: number, y: number, r: number, points = 5, waist = 0.45, turn = -90): string => {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const angle = ((turn + (i * 180) / points) * Math.PI) / 180;
    const reach = i % 2 ? r * waist : r;
    return `${n(x + Math.cos(angle) * reach)} ${n(y + Math.sin(angle) * reach)}`;
  });
  return `M${corners.join('L')}z`;
};

export const diamond = (x: number, y: number, rx: number, ry: number): string => `M${n(x)} ${n(y - ry)}L${n(x + rx)} ${n(y)}L${n(x)} ${n(y + ry)}L${n(x - rx)} ${n(y)}z`;

/** Copies of a shape from one place to another. */
export const row = (count: number, from: readonly [number, number], to: readonly [number, number], shape: (x: number, y: number) => string): string =>
  Array.from({ length: count }, (_, i) => {
    const part = count > 1 ? i / (count - 1) : 0;
    return shape(from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part);
  }).join('');

/** Six arms with barbs, to be cut out of something. */
export const flake = (x: number, y: number, r: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI) / 3;
    const at = (along: number, across: number): string => `${n(x + Math.cos(angle) * along * r - Math.sin(angle) * across * r)} ${n(y + Math.sin(angle) * along * r + Math.cos(angle) * across * r)}`;
    return `M${at(0.16, 0)}L${at(0.42, -0.07)}L${at(0.62, -0.32)}L${at(0.72, -0.26)}L${at(0.6, -0.07)}L${at(1, 0)}L${at(0.6, 0.07)}L${at(0.72, 0.26)}L${at(0.62, 0.32)}L${at(0.42, 0.07)}z`;
  }).join('');

/** A line with some width to it, tapering to `end`. */
export function limb(points: readonly (readonly [number, number])[], start: number, end = start): string {
  const sides = [1, -1].map((side) =>
    points.map(([x, y], i) => {
      const [ax, ay] = points[Math.max(0, i - 1)]!;
      const [bx, by] = points[Math.min(points.length - 1, i + 1)]!;
      const long = Math.hypot(bx - ax, by - ay) || 1;
      const half = (start + ((end - start) * i) / (points.length - 1)) / 2;
      return `${n(x + (-(by - ay) / long) * half * side)} ${n(y + ((bx - ax) / long) * half * side)}`;
    }),
  );
  return `M${sides[0]!.join('L')}L${sides[1]!.reverse().join('L')}z`;
}
