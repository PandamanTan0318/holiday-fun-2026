import { begin, INK, PAINT, rod, round, shape, stroke, type Pen } from './ink';
import { SUNDAYS } from './lost';
import { drawGerald } from './props';
import type { Loot } from './lost';

/** An Advent wreath with some of its candles lit, and Gerald, who has been told to sit. 260 by 130. */
export function drawWreath(pen: Pen, lit: number, loot: Loot): void {
  begin(pen);
  const at = (i: number): number => 62 + i * 45;
  SUNDAYS.forEach((_, i) => {
    const x = at(i);
    const top = 52 + i * 3;
    if (i < lit) {
      pen.globalAlpha = 0.45;
      round(pen, x, top - 14, 20, 20, PAINT.yellow, 0);
      pen.globalAlpha = 1;
    }
    stroke(pen, `M${x} ${top}v-6`, INK, 1.6);
    shape(pen, `M${x - 8} ${top}h16v46h-16z`, PAINT.red);
    if (i < lit) shape(pen, `M${x} ${top - 5}q-9-6 0-20 9 14 0 20z`, PAINT.orange, 1.3);
  });
  for (let i = 0; i < 26; i++) {
    const x = 28 + i * 8;
    for (const lean of [-6, 5]) rod(pen, `M${x} 102l${lean} ${-9 - (i % 3) * 3}M${x} 102l${-lean} ${9 + (i % 2) * 3}`, '#2c7d55', 3);
  }
  for (const [i, x] of [40, 84, 129, 174, 222].entries()) round(pen, x, 104 + (i % 2) * 4, 5.5, 5.5, i % 2 ? PAINT.yellow : PAINT.red, 1.3);
  pen.save();
  pen.translate(214, 126);
  pen.scale(1.05, 1.05);
  pen.scale(-1, 1);
  drawGerald(pen, 0, loot);
  pen.restore();
}
