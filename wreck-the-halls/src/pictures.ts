import { BLUE, DARK, GOLD, GREEN, ICE, INK, PAPER, PINK, RED, STEEL, STONE, WOOD, arc, box, cut, disc, flat, line, nicks, shape, type Pen } from './ink';
import type { ThingId } from './things';

/** `n` tells one of a kind from the next, and `bare` is a table that’s lost its cloth. */
type Picture = (pen: Pen, n: number, bare: boolean) => void;
const pick = (n: number, ...colours: string[]): string => colours[n % colours.length]!;

function legs(pen: Pen, w: number, h: number, wood: string): void {
  for (const x of [-w / 2 + 20, w / 2 - 20]) box(pen, wood, x - 7, -h / 2 + 8, 14, h - 10);
}
const table = (w: number, h: number, wood: string, cloth?: readonly [string, string]): Picture => (pen, _n, bare) => {
  legs(pen, w, h, wood);
  if (!cloth || bare) {
    box(pen, wood, -w / 2, -h / 2 + 2, w, 13);
    nicks(pen, PAPER, -w / 2 + 14, -h / 2 + 8, Math.floor(w / 46), 46, 0, 26, 0, 3);
    return;
  }
  const drop = h * 0.6;
  shape(pen, cloth[0], (pen) => {
    pen.moveTo(-w / 2 - 4, -h / 2 + 2);
    pen.lineTo(w / 2 + 4, -h / 2 + 2);
    pen.lineTo(w / 2 + 8, -h / 2 + drop);
    const scallops = Math.round(w / 38);
    for (let i = 0; i < scallops; i++) {
      const x = w / 2 + 8 - ((i + 0.5) * (w + 16)) / scallops;
      pen.quadraticCurveTo(x, -h / 2 + drop + 22, w / 2 + 8 - ((i + 1) * (w + 16)) / scallops, -h / 2 + drop);
    }
    pen.closePath();
  });
  for (let x = -w / 2 + 22; x < w / 2 - 10; x += 38) disc(pen, cloth[1], x, -h / 2 + drop - 12, 6, 6, 0);
  nicks(pen, cloth[1], -w / 2 + 20, -h / 2 + 14, Math.floor(w / 38), 38, 0, -3, drop * 0.5, 5);
};
function flame(pen: Pen, x: number, y: number): void {
  shape(pen, GOLD, (pen) => {
    pen.moveTo(x, y - 17);
    pen.quadraticCurveTo(x + 9, y - 3, x, y);
    pen.quadraticCurveTo(x - 9, y - 3, x, y - 17);
  }, 3);
}
/** Things that lean with whoever’s looking: a face with a crown on. */
function crown(pen: Pen, colour: string, x: number, y: number, w: number): void {
  cut(pen, colour, x - w / 2, y, x - w / 2 - 3, y - 26, x - w / 4, y - 12, x, y - 30, x + w / 4, y - 12, x + w / 2 + 3, y - 26, x + w / 2, y);
}
const vase = (w: number, h: number, colour: string, mark: (pen: Pen) => void): Picture => (pen) => {
  shape(pen, colour, (pen) => {
    pen.moveTo(-w * 0.26, -h / 2 + 2);
    pen.lineTo(w * 0.26, -h / 2 + 2);
    pen.quadraticCurveTo(w * 0.12, -h * 0.3, w * 0.3, -h * 0.18);
    pen.bezierCurveTo(w * 0.62, 0, w * 0.45, h * 0.3, w * 0.24, h / 2 - 2);
    pen.lineTo(-w * 0.24, h / 2 - 2);
    pen.bezierCurveTo(-w * 0.45, h * 0.3, -w * 0.62, 0, -w * 0.3, -h * 0.18);
    pen.quadraticCurveTo(-w * 0.12, -h * 0.3, -w * 0.26, -h / 2 + 2);
  });
  mark(pen);
};

export const PICTURES: Record<ThingId, Picture> = {
  shelf: (pen) => {
    cut(pen, DARK, -80, 5, -62, 5, -80, 26);
    cut(pen, DARK, 80, 5, 62, 5, 80, 26);
    box(pen, WOOD, -110, -6, 220, 13);
    nicks(pen, PAPER, -98, 0, 5, 42, 0, 24, 0, 3);
  },
  frame: (pen, n) => {
    box(pen, GOLD, -34, -41, 68, 82);
    box(pen, pick(n, BLUE, GREEN, PINK), -23, -30, 46, 60, 0);
    if (n % 3 === 0) {
      cut(pen, GREEN, -23, 30, -4, 0, 8, 16, 14, 8, 23, 24, 23, 30);
      disc(pen, PAPER, 10, -14, 7, 7, 0);
    } else if (n % 3 === 1) {
      disc(pen, PINK, 0, 0, 14, 17, 4);
      line(pen, INK, 5, -14, -12, 14, -12);
      box(pen, INK, -9, -28, 18, 15, 0);
      flat(pen, RED, -20, 30, -8, 17, 8, 17, 20, 30);
    } else {
      line(pen, INK, 4, 0, 26, 0, 0);
      for (let i = 0; i < 5; i++) disc(pen, RED, Math.cos(i * 1.257) * 10, -8 + Math.sin(i * 1.257) * 10, 7, 7, 3);
      disc(pen, GOLD, 0, -8, 5, 5, 0);
    }
  },
  tree: (pen) => {
    cut(pen, RED, -27, 112, 27, 112, 21, 153, -21, 153);
    for (const [top, wide, low] of [[-10, 83, 112], [-75, 62, 44], [-140, 40, -28]] as const) {
      cut(pen, GREEN, 0, top - 30, wide * 0.55, low - 30, wide, low, wide * 0.4, low - 8, 0, low + 4, -wide * 0.4, low - 8, -wide, low, -wide * 0.55, low - 30);
      nicks(pen, '#8ec9a4', -wide * 0.42, low - 32, 5, wide * 0.21, 0, 3, 20, 5);
    }
    for (const [x, y, colour] of [[-34, 78, RED], [26, 88, GOLD], [2, 40, PINK], [-20, 8, GOLD], [28, 20, RED], [4, -48, RED], [-14, -70, PINK], [14, -96, GOLD]] as const) disc(pen, colour, x, y, 9, 9, 4);
    pen.save();
    pen.translate(0, -146);
    star(pen, GOLD, 18);
    pen.restore();
  },
  bauble: (pen, n) => {
    disc(pen, pick(n, RED, GOLD, PINK, BLUE), 0, 0, 9, 9, 4);
    arc(pen, PAPER, 2.5, 0, 0, 5, 0.55, 0.75);
  },
  present: (pen, n) => {
    box(pen, pick(n, RED, BLUE, GREEN), -29, -24, 58, 48);
    flat(pen, GOLD, -6, -22, 6, -22, 6, 22, -6, 22);
    flat(pen, GOLD, -27, -5, 27, -5, 27, 5, -27, 5);
    nicks(pen, PAPER, -21, -16, 2, 0, 25, 9, 6, 3);
    nicks(pen, PAPER, 14, -16, 2, 0, 25, 9, 6, 3);
  },
  chandelier: (pen) => {
    line(pen, INK, 9, 0, -44, 0, 20);
    line(pen, GOLD, 4, 0, -44, 0, 20);
    shape(pen, GOLD, (pen) => {
      pen.moveTo(-88, -8);
      pen.quadraticCurveTo(-50, 34, 0, 26);
      pen.quadraticCurveTo(50, 34, 88, -8);
      pen.lineTo(74, -8);
      pen.quadraticCurveTo(45, 12, 0, 8);
      pen.quadraticCurveTo(-45, 12, -74, -8);
      pen.closePath();
    });
    for (const x of [-81, -40, 0, 40, 81]) {
      const y = x === 0 ? -8 : Math.abs(x) < 50 ? -2 : -10;
      box(pen, PAPER, x - 5, y - 18, 10, 20, 1);
      flame(pen, x, y - 19);
    }
    for (const [x, y] of [[-60, 24], [-30, 34], [0, 38], [30, 34], [60, 24]] as const) cut(pen, ICE, x, y - 10, x + 6, y, x, y + 10, x - 6, y);
  },
  vase: vase(36, 62, '#c9708f', (pen) => {
    disc(pen, GOLD, 0, 2, 8, 8, 3);
    for (let i = 0; i < 6; i++) disc(pen, GREEN, Math.cos(i * 1.05) * 10, 2 + Math.sin(i * 1.05) * 13, 3, 3, 0);
    line(pen, PAPER, 3, -8, 20, 8, 20);
  }),
  plinth: (pen) => {
    box(pen, STONE, -21, -50, 42, 104);
    box(pen, PAPER, -29, -63, 58, 16);
    box(pen, PAPER, -29, 48, 58, 15);
    nicks(pen, '#8d8576', -11, -40, 3, 11, 0, 0, 78, 4);
  },
  chair: (pen, n) => {
    line(pen, INK, 11, -21, -46, -21, 46);
    line(pen, INK, 11, 21, 4, 21, 46);
    line(pen, WOOD, 5, -21, -46, -21, 46);
    line(pen, WOOD, 5, 21, 4, 21, 46);
    box(pen, pick(n, RED, BLUE), -26, -3, 52, 11);
    box(pen, WOOD, -26, -47, 10, 30);
  },
  clock: (pen) => {
    box(pen, DARK, -22, -70, 44, 168);
    box(pen, DARK, -30, 92, 60, 32);
    cut(pen, WOOD, -30, -68, -30, -112, 0, -124, 30, -112, 30, -68);
    disc(pen, PAPER, 0, -90, 19);
    line(pen, INK, 4, 0, -90, 0, -102);
    line(pen, INK, 4, 0, -90, 8, -85);
    box(pen, '#3a2019', -13, -48, 26, 118);
    line(pen, GOLD, 4, 0, -46, 0, 30);
    disc(pen, GOLD, 0, 38, 10, 10, 4);
    nicks(pen, PAPER, -20, 104, 4, 11, 0, 7, 0, 3);
  },
  candles: (pen) => {
    line(pen, INK, 10, 0, -26, 0, 36);
    shape(pen, GOLD, (pen) => {
      pen.moveTo(-28, -36);
      pen.quadraticCurveTo(-24, -10, 0, -10);
      pen.quadraticCurveTo(24, -10, 28, -36);
      pen.lineTo(20, -36);
      pen.quadraticCurveTo(16, -20, 0, -20);
      pen.quadraticCurveTo(-16, -20, -20, -36);
      pen.closePath();
    });
    line(pen, GOLD, 5, 0, -20, 0, 34);
    for (const x of [-24, 0, 24]) {
      box(pen, PAPER, x - 4, -42 - (x === 0 ? 4 : 0), 8, 14, 1);
      flame(pen, x, -41 - (x === 0 ? 4 : 0));
    }
    cut(pen, GOLD, -18, 44, -10, 34, 10, 34, 18, 44);
  },
  globe: (pen) => {
    disc(pen, '#5ba0c4', 0, 0, 31);
    flat(pen, GREEN, -24, -10, -8, -22, 4, -14, -4, -2, -8, 12, -18, 4);
    flat(pen, GREEN, 8, -4, 22, -10, 25, 6, 14, 20, 6, 10);
    arc(pen, PAPER, 4, 0, 0, 22, 0.55, 0.7);
  },
  trampoline: (pen) => {
    for (const x of [-72, 72]) line(pen, INK, 9, x, -8, x * 1.08, 19);
    for (let x = -60; x <= 60; x += 20) line(pen, INK, 3, x, -10, x + 6, 2);
    shape(pen, BLUE, (pen) => pen.roundRect(-90, -20, 180, 13, 6));
    nicks(pen, PAPER, -78, -14, 6, 28, 0, 16, 0, 3);
  },
  glass: (pen) => {
    cut(pen, ICE, -9, -16, 9, -16, 5, 2, -5, 2);
    flat(pen, GOLD, -7, -9, 7, -9, 4, 0, -4, 0);
    line(pen, INK, 3, 0, 2, 0, 15);
    line(pen, INK, 4, -7, 16, 7, 16);
  },

  console: table(220, 110, DARK),
  lamp: (pen) => {
    cut(pen, RED, -14, -38, 14, -38, 24, -4, -24, -4);
    nicks(pen, PAPER, -9, -32, 4, 6, 0, -2, 22, 4);
    shape(pen, GOLD, (pen) => pen.ellipse(0, 18, 14, 16, 0, 0, Math.PI * 2));
    line(pen, INK, 5, 0, -3, 0, 2);
    box(pen, DARK, -13, 31, 26, 8);
  },
  telephone: (pen) => {
    cut(pen, INK, -10, -4, 10, -4, 19, 13, -19, 13);
    disc(pen, PAPER, 0, 5, 6, 6, 0);
    line(pen, INK, 9, -16, -8, 16, -8);
    line(pen, INK, 11, -17, -7, -17, -4);
    line(pen, INK, 11, 17, -7, 17, -4);
    line(pen, STEEL, 2.5, -12, -10, 10, -10);
  },
  hatstand: (pen) => {
    line(pen, INK, 13, 0, -116, 0, 108);
    line(pen, WOOD, 6, 0, -116, 0, 108);
    for (const side of [-1, 1]) {
      line(pen, INK, 11, 0, -78, side * 36, -104);
      line(pen, WOOD, 4, 0, -78, side * 36, -104);
      line(pen, INK, 11, 0, 98, side * 34, 116);
    }
    shape(pen, BLUE, (pen) => {
      pen.moveTo(-40, -98);
      pen.quadraticCurveTo(-58, -40, -46, 20);
      pen.lineTo(-14, 20);
      pen.quadraticCurveTo(-14, -60, -26, -98);
      pen.closePath();
    });
    line(pen, PAPER, 3, -34, -70, -33, 10);
    cut(pen, INK, 20, -103, 24, -120, 46, -120, 50, -103);
    line(pen, INK, 6, 12, -102, 58, -102);
    line(pen, RED, 4, 24, -107, 46, -107);
  },
  umbrellas: (pen) => {
    line(pen, INK, 8, -8, 0, -14, -36);
    arc(pen, INK, 7, -8, -36, 6, 0.5, 1);
    line(pen, INK, 8, 8, 0, 12, -30);
    cut(pen, RED, 2, 0, 9, -28, 16, 0);
    cut(pen, '#4f8fb3', -20, -8, 20, -8, 16, 43, -16, 43);
    nicks(pen, PAPER, -10, 0, 4, 7, 0, 0, 34, 4);
  },
  plate: (pen, n) => {
    disc(pen, PAPER, 0, 0, 20);
    arc(pen, pick(n, BLUE, RED), 3, 0, 0, 14, 0, 1);
    disc(pen, pick(n, BLUE, RED), 0, 0, 5, 5, 0);
  },

  trestle: table(360, 120, WOOD, [RED, PAPER]),
  sponge: (pen) => {
    box(pen, STONE, -29, 12, 58, 6, 2);
    box(pen, GOLD, -23, -14, 46, 25, 5);
    flat(pen, RED, -21, -4, 21, -4, 21, 2, -21, 2);
    line(pen, PAPER, 6, -18, -14, 18, -14);
    disc(pen, RED, 0, -15, 4, 4, 3);
  },
  fruitcake: (pen) => {
    box(pen, STONE, -29, 13, 58, 7, 2);
    box(pen, DARK, -24, -16, 48, 29, 3);
    shape(pen, PAPER, (pen) => {
      pen.moveTo(-25, -17);
      pen.lineTo(25, -17);
      pen.lineTo(25, -8);
      for (let x = 25; x > -25; x -= 10) pen.quadraticCurveTo(x - 5, 2 + (x % 20 ? 5 : 0), x - 10, -8);
      pen.closePath();
    });
    for (const [x, y] of [[-14, 6], [-2, 8], [10, 5], [18, 9]] as const) disc(pen, RED, x, y, 2.5, 2.5, 0);
    cut(pen, GREEN, -12, -20, 0, -15, 12, -20, 0, -24);
  },
  jam: (pen, n) => {
    box(pen, pick(n, RED, '#8c2f5d', GOLD), -11, -9, 22, 24, 4);
    box(pen, pick(n, PAPER, PINK), -12, -15, 24, 7, 2);
    flat(pen, PAPER, -7, 0, 7, 0, 7, 8, -7, 8);
  },
  urn: (pen) => {
    line(pen, INK, 8, 24, 12, 34, 12);
    box(pen, STEEL, -22, -26, 44, 56, 7);
    shape(pen, STEEL, (pen) => pen.arc(0, -26, 20, Math.PI, 0));
    disc(pen, INK, 0, -40, 4, 4, 0);
    box(pen, INK, -24, 30, 48, 11, 2);
    line(pen, PAPER, 5, -13, -18, -13, 18);
    line(pen, RED, 5, 32, 6, 32, 18);
  },
  teacup: (pen, n) => {
    arc(pen, INK, 5, 9, -3, 5, 0.7, 1.3);
    cut(pen, PAPER, -11, -10, 11, -10, 6, 7, -6, 7);
    line(pen, pick(n, BLUE, RED, GREEN), 3, -8, -4, 8, -4);
    line(pen, INK, 5, -14, 9, 14, 9);
  },
  tombola: (pen) => {
    line(pen, INK, 9, -44, 52, -26, 0, 26, 0, 44, 52);
    disc(pen, PINK, 0, -6, 46);
    for (let i = 0; i < 6; i++) {
      pen.save();
      pen.translate(0, -6);
      pen.rotate(i * 1.0472);
      flat(pen, i % 2 ? RED : GOLD, 0, 0, -20, -39, 20, -39);
      pen.restore();
    }
    disc(pen, PAPER, 0, -6, 9);
  },
  bottle: (pen, n) => {
    cut(pen, pick(n, '#7cc4b4', PINK, '#b99ad0'), -7, 18, -7, -6, -3, -11, -3, -17, 3, -17, 3, -11, 7, -6, 7, 18);
    flat(pen, PAPER, -5, 2, 5, 2, 5, 11, -5, 11);
  },
  marrow: (pen) => {
    shape(pen, '#4f9a4f', (pen) => {
      pen.moveTo(-52, 2);
      pen.bezierCurveTo(-50, -26, 40, -24, 50, -4);
      pen.bezierCurveTo(54, 24, -44, 26, -52, 2);
    });
    nicks(pen, '#d9e8a0', -36, -8, 3, 26, 0, 24, -2, 6);
    nicks(pen, '#d9e8a0', -34, 7, 3, 25, 0, 24, 2, 6);
    line(pen, DARK, 7, 48, -4, 55, -10);
    disc(pen, RED, 4, 0, 11, 11, 4);
    cut(pen, RED, -2, 9, 10, 9, 13, 23, 4, 18, -5, 23);
    disc(pen, GOLD, 4, 0, 5, 5, 0);
  },

  horse: (pen) => {
    cut(pen, WOOD, -60, -34, 60, -34, 73, 63, -73, 63);
    for (const y of [-10, 14, 38]) line(pen, INK, 4, -62 - (y + 10) * 0.13, y, 62 + (y + 10) * 0.13, y);
    box(pen, '#c89a6a', -72, -63, 144, 30, 12);
    nicks(pen, PAPER, -56, -50, 4, 32, 0, 20, 0, 5);
    for (const x of [-28, 28]) disc(pen, INK, x, 26, 9, 5, 0);
  },
  ball: (pen, n) => {
    disc(pen, pick(n, '#e8762d', RED), 0, 0, 23);
    line(pen, INK, 3, -22, 0, 22, 0);
    line(pen, INK, 3, 0, -22, 0, 22);
    arc(pen, INK, 3, -26, 0, 17, 0.89, 1.11);
    arc(pen, INK, 3, 26, 0, 17, 0.39, 0.61);
  },
  camel: (pen) => {
    for (const x of [-36, -22, 20, 34]) box(pen, '#d9a45c', x - 6, 10, 12, 58, 1);
    shape(pen, '#d9a45c', (pen) => {
      pen.moveTo(-44, 26);
      pen.lineTo(-44, 0);
      pen.quadraticCurveTo(-28, -52, -10, -6);
      pen.quadraticCurveTo(8, -52, 24, -6);
      pen.quadraticCurveTo(38, 0, 38, -44);
      pen.quadraticCurveTo(40, -66, 62, -60);
      pen.lineTo(63, -48);
      pen.lineTo(51, -44);
      pen.quadraticCurveTo(56, 20, 36, 26);
      pen.closePath();
    });
    disc(pen, INK, 50, -55, 3, 3, 0);
    line(pen, INK, 3, 54, -48, 61, -50);
    line(pen, RED, 7, -30, 12, 20, 12);
    line(pen, INK, 4, -44, 2, -54, 24);
    nicks(pen, PAPER, -30, -8, 2, 34, 0, 6, -14, 4);
  },
  king: (pen, n) => {
    const robe = pick(n, RED, BLUE, GREEN);
    cut(pen, robe, -14, -28, 14, -28, 28, 68, -28, 68);
    flat(pen, PAPER, -5, -24, 5, -24, 8, 64, -8, 64);
    disc(pen, pick(n, PINK, '#8a5636', '#d99a6c'), 0, -38, 15, 16);
    disc(pen, INK, -5, -40, 2, 2, 0);
    disc(pen, INK, 5, -40, 2, 2, 0);
    arc(pen, INK, 3, 0, -36, 6, 0.08, 0.42);
    crown(pen, GOLD, 0, -48, 24);
    box(pen, GOLD, -9, -2, 18, 14, 1);
  },
  manger: (pen) => {
    line(pen, INK, 10, -34, 28, 24, -8);
    line(pen, INK, 10, 34, 28, -24, -8);
    cut(pen, WOOD, -43, -18, 43, -18, 30, 12, -30, 12);
    for (let x = -36; x < 38; x += 9) line(pen, GOLD, 4, x, -14, x + ((x * 7) % 5), -28);
    line(pen, INK, 3, -38, -3, 38, -3);
  },
  trophy: (pen) => {
    arc(pen, INK, 6, -13, -10, 6, 0.2, 0.8);
    arc(pen, INK, 6, 13, -10, 6, 0.7, 1.3);
    shape(pen, GOLD, (pen) => {
      pen.moveTo(-13, -22);
      pen.lineTo(13, -22);
      pen.quadraticCurveTo(13, 5, 3, 6);
      pen.lineTo(3, 13);
      pen.lineTo(-3, 13);
      pen.lineTo(-3, 6);
      pen.quadraticCurveTo(-13, 5, -13, -22);
    });
    box(pen, DARK, -12, 13, 24, 11, 1);
    line(pen, PAPER, 3, -7, -16, -6, -5);
  },
  paint: (pen, n) => {
    const colour = pick(n, RED, BLUE, GOLD, GREEN, PINK);
    box(pen, PAPER, -11, -11, 22, 24, 2);
    box(pen, colour, -12, -14, 24, 7, 2);
    flat(pen, colour, 0, -8, 7, -8, 6, 6, 3, 8, 1, 2);
  },
  star: (pen) => star(pen, '#dfe6ea', 52),

  bust: (pen, n) => {
    cut(pen, STONE, -18, 26, 18, 26, 14, 39, -14, 39);
    shape(pen, STONE, (pen) => {
      pen.moveTo(-26, 26);
      pen.quadraticCurveTo(-26, 4, -8, 0);
      pen.lineTo(8, 0);
      pen.quadraticCurveTo(26, 4, 26, 26);
      pen.closePath();
    });
    disc(pen, STONE, 0, -16, 16, 20);
    line(pen, INK, 3, -8, -20, -3, -20);
    line(pen, INK, 3, 4, -20, 9, -20);
    cut(pen, STONE, 0, -18, 5, -9, -1, -9);
    if (n % 3 === 0) shape(pen, PAPER, (pen) => pen.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2));
    else if (n % 3 === 1) shape(pen, PAPER, (pen) => {
      pen.moveTo(0, -6);
      pen.quadraticCurveTo(12, -10, 16, -2);
      pen.quadraticCurveTo(6, 2, 0, -3);
      pen.quadraticCurveTo(-6, 2, -16, -2);
      pen.quadraticCurveTo(-12, -10, 0, -6);
    });
    else for (const x of [-16, 16]) disc(pen, PAPER, x, -14, 5, 10, 4);
    line(pen, INK, 4, -12, 14, 0, 22, 12, 14);
  },
  files: (pen) => {
    box(pen, '#6d8b74', -39, -99, 78, 198);
    for (const y of [-92, -44, 4, 52]) {
      box(pen, '#83a189', -32, y, 64, 42, 2);
      line(pen, INK, 6, -10, y + 26, 10, y + 26);
      flat(pen, PAPER, -9, y + 8, 9, y + 8, 9, y + 17, -9, y + 17);
    }
  },
  folder: (pen, n) => {
    box(pen, pick(n, GOLD, PINK, PAPER), -20, -5, 40, 10, 1);
    line(pen, INK, 2, -15, 1, 10, 1);
  },
  mayor: (pen) => {
    box(pen, GOLD, -74, -94, 148, 188);
    box(pen, '#7c2438', -58, -78, 116, 156, 0);
    cut(pen, RED, -56, 76, -50, 20, -20, 2, 20, 2, 50, 20, 56, 76);
    flat(pen, PAPER, -26, 2, 26, 2, 14, 16, -14, 16);
    disc(pen, PINK, 0, -28, 27, 31);
    shape(pen, STONE, (pen) => {
      pen.moveTo(-3, -18);
      pen.quadraticCurveTo(26, -28, 36, -12);
      pen.quadraticCurveTo(16, -4, 0, -13);
      pen.quadraticCurveTo(-16, -4, -36, -12);
      pen.quadraticCurveTo(-26, -28, 3, -18);
    });
    for (const x of [-10, 10]) {
      disc(pen, PAPER, x, -34, 6, 6, 3);
      disc(pen, INK, x + 1, -33, 2.5, 2.5, 0);
    }
    disc(pen, '#e07b66', 0, -23, 6, 5, 3);
    cut(pen, INK, -46, -52, -20, -66, 20, -66, 46, -52, 20, -48, -20, -48);
    arc(pen, GOLD, 8, 0, 6, 32, 0.08, 0.42);
    disc(pen, GOLD, 0, 42, 12);
    nicks(pen, PAPER, -68, -84, 6, 26, 0, 9, 4, 4);
    nicks(pen, PAPER, -68, 82, 6, 26, 0, 9, 4, 4);
  },
  model: (pen) => {
    box(pen, '#e3f1f3', -88, -33, 176, 56, 2);
    flat(pen, '#6aa76a', -84, 6, 84, 6, 84, 20, -84, 20);
    for (const [x, h, colour] of [[-66, 22, RED], [-46, 14, PAPER], [40, 18, PAPER], [60, 26, RED]] as const) cut(pen, colour, x - 8, 8, x - 8, 8 - h, x, 0 - h, x + 8, 8 - h, x + 8, 8);
    shape(pen, STEEL, (pen) => {
      pen.moveTo(-32, 20);
      pen.quadraticCurveTo(0, -28, 24, 20);
      pen.lineTo(10, 20);
      pen.quadraticCurveTo(0, -4, -16, 20);
      pen.closePath();
    }, 4);
    box(pen, DARK, -89, 20, 178, 14, 2);
    line(pen, '#ffffff', 5, -76, -24, -54, -24);
  },
  desk: table(260, 110, DARK),

  armour: (pen) => {
    for (const x of [-13, 13]) {
      box(pen, STEEL, x - 9, 22, 18, 74, 4);
      cut(pen, STEEL, x - 10, 94, x + 10, 94, x + (x > 0 ? 16 : 10), 113, x - (x < 0 ? 16 : 10), 113);
    }
    for (const x of [-34, 34]) box(pen, STEEL, x - 7, -56, 14, 70, 6);
    cut(pen, STEEL, -30, -70, 30, -70, 24, 4, 30, 28, -30, 28, -24, 4);
    line(pen, INK, 4, 0, -66, 0, 2);
    for (const x of [-33, 33]) disc(pen, STEEL, x, -62, 11);
    shape(pen, STEEL, (pen) => {
      pen.moveTo(-20, -72);
      pen.lineTo(-20, -98);
      pen.quadraticCurveTo(0, -122, 20, -98);
      pen.lineTo(20, -72);
      pen.closePath();
    });
    line(pen, INK, 6, -14, -94, 14, -94);
    nicks(pen, INK, -9, -86, 4, 6, 0, 0, 9, 3);
    cut(pen, RED, 0, -112, -4, -130, -26, -128, -22, -112);
    nicks(pen, PAPER, -20, -58, 2, 8, 0, 2, 44, 5);
  },
  stag: (pen) => {
    cut(pen, WOOD, 0, 52, -30, 24, -30, -10, 30, -10, 30, 24);
    for (const side of [-1, 1]) {
      line(pen, INK, 10, side * 8, -16, side * 24, -34, side * 44, -36, side * 48, -52);
      line(pen, INK, 9, side * 24, -34, side * 22, -52);
      line(pen, GOLD, 4, side * 8, -16, side * 24, -34, side * 44, -36, side * 48, -52);
      line(pen, GOLD, 4, side * 24, -34, side * 22, -52);
      cut(pen, '#a86a3f', side * 10, -10, side * 32, -16, side * 14, 0);
    }
    cut(pen, '#a86a3f', -14, -18, 14, -18, 10, 18, 7, 34, -7, 34, -10, 18);
    disc(pen, INK, 0, 31, 6, 5, 0);
    for (const x of [-7, 7]) disc(pen, PAPER, x, 0, 4.5, 4.5, 3);
    for (const x of [-7, 7]) disc(pen, INK, x + 1, 1, 1.8, 1.8, 0);
  },
  ming: vase(42, 80, PAPER, (pen) => {
    line(pen, BLUE, 4, -10, -31, 10, -31);
    line(pen, BLUE, 4, -12, 28, 12, 28);
    line(pen, BLUE, 3, -12, 8, -4, -4, 2, 6, 9, -8, 13, 0);
    disc(pen, BLUE, -6, 14, 4, 4, 0);
    disc(pen, BLUE, 7, 13, 5, 5, 0);
  }),
  oak: table(400, 120, DARK),
  decanter: (pen) => {
    disc(pen, ICE, 0, -21, 5);
    cut(pen, ICE, -4, -15, 4, -15, 5, -5, 13, 6, 13, 23, -13, 23, -13, 6, -5, -5);
    flat(pen, '#a8324a', -10, 8, 10, 8, 10, 20, -10, 20);
  },
  cabinet: (pen) => {
    box(pen, DARK, -74, -100, 148, 204);
    cut(pen, WOOD, -76, -96, -50, -109, 50, -109, 76, -96);
    for (const x of [-66, 4]) {
      box(pen, ICE, x, -86, 62, 122, 1);
      for (const y of [-46, -4]) line(pen, INK, 4, x + 2, y, x + 60, y);
      for (const [dx, dy] of [[16, -58], [44, -58], [16, -16], [44, -16], [30, 24]] as const) disc(pen, PAPER, x + dx, dy, 10, 10, 3);
      box(pen, WOOD, x, 46, 62, 48, 1);
      line(pen, '#fff', 4, x + 8, -78, x + 20, -78);
    }
    disc(pen, GOLD, -10, 68, 3, 3, 0);
    disc(pen, GOLD, 10, 68, 3, 3, 0);
  },

  mirror: (pen, n) => {
    box(pen, GOLD, -23, -133, 46, 266, 20);
    shape(pen, ICE, (pen) => pen.roundRect(-14, -122, 28, 238, 13));
    nicks(pen, '#fff', -8, -94, 3, 4, 70 + (n % 3) * 6, 14, -14, 7);
    // Everybody looks long in this one.
    disc(pen, INK, 0, -20, 7, 26, 0);
    for (const side of [-1, 1]) flat(pen, INK, side * 7, -36, side * 6, -58, 0, -42);
    disc(pen, '#b7e06a', -3, -30, 2, 6, 0);
    disc(pen, '#b7e06a', 3, -30, 2, 6, 0);
  },
  handmirror: (pen) => {
    shape(pen, RED, (pen) => pen.ellipse(0, 0, 48, 63, 0, 0, Math.PI * 2));
    shape(pen, ICE, (pen) => pen.ellipse(0, 0, 36, 50, 0, 0, Math.PI * 2));
    nicks(pen, '#fff', -20, -14, 3, 9, 14, 14, -14, 7);
    disc(pen, INK, 0, 14, 24, 9, 0);
    for (const side of [-1, 1]) flat(pen, INK, side * 20, 10, side * 18, -4, side * 6, 6);
    disc(pen, '#b7e06a', -9, 12, 5, 2.5, 0);
    disc(pen, '#b7e06a', 9, 12, 5, 2.5, 0);
    for (let i = 0; i < 10; i++) disc(pen, GOLD, Math.cos(i * 0.628) * 42, Math.sin(i * 0.628) * 56, 3.5, 3.5, 0);
  },
  crystal: (pen) => {
    disc(pen, '#9fd6e4', 0, 0, 28);
    arc(pen, '#fff', 5, 0, 0, 19, 0.55, 0.75);
    pen.save();
    pen.translate(4, 6);
    star(pen, PAPER, 11, 3);
    pen.restore();
  },
  balloon: (pen, n) => {
    line(pen, INK, 2.5, 0, 28, 5, 44, -3, 58);
    disc(pen, pick(n, RED, GOLD, BLUE, GREEN), 0, -1, 24, 27);
    cut(pen, INK, 0, 25, 4, 31, -4, 31);
    arc(pen, PAPER, 4, 0, -2, 15, 0.55, 0.7);
  },
  popcorn: (pen) => {
    box(pen, RED, -60, 20, 120, 58);
    nicks(pen, PAPER, -44, 26, 6, 18, 0, 0, 44, 9);
    box(pen, ICE, -52, -62, 104, 82, 1);
    for (let i = 0; i < 26; i++) disc(pen, i % 3 ? PAPER : GOLD, -44 + (i % 9) * 11, 12 - Math.floor(i / 9) * 11 + (i % 2) * 4, 7, 7, 2.5);
    cut(pen, RED, -64, -62, -46, -98, 46, -98, 64, -62);
    nicks(pen, PAPER, -38, -92, 5, 19, 0, 0, 24, 9);
    for (const x of [-38, 38]) disc(pen, DARK, x, 82, 16);
    for (const x of [-38, 38]) disc(pen, GOLD, x, 82, 5, 5, 0);
  },
  duck: (pen) => {
    shape(pen, GOLD, (pen) => {
      pen.moveTo(-20, 0);
      pen.quadraticCurveTo(-8, 2, 0, -2);
      pen.arc(9, -8, 9, Math.PI * 0.9, Math.PI * 2.2);
      pen.quadraticCurveTo(22, 16, 2, 16);
      pen.quadraticCurveTo(-20, 17, -20, 0);
    }, 4);
    cut(pen, RED, 17, -9, 25, -6, 17, -3);
    disc(pen, INK, 11, -10, 2, 2, 0);
    arc(pen, INK, 3, 9, -20, 4, 0, 1);
  },

  timpani: (pen) => {
    for (const x of [-30, 0, 30]) line(pen, INK, 7, x * 0.6, 20, x, 52);
    shape(pen, '#cf7a35', (pen) => {
      pen.moveTo(-60, -40);
      pen.bezierCurveTo(-58, 44, 58, 44, 60, -40);
      pen.closePath();
    });
    nicks(pen, PAPER, -40, -28, 4, 12, 4, 6, 30, 6);
    box(pen, PAPER, -65, -54, 130, 14, 6);
    for (let x = -50; x <= 50; x += 25) line(pen, INK, 5, x, -42, x, -28);
  },
  harp: (pen) => {
    for (let i = 0; i < 9; i++) line(pen, INK, 2.5, -28 + i * 8, 80 - i * 3, -26 + i * 8, -20 - i * 9);
    shape(pen, GOLD, (pen) => {
      pen.moveTo(-40, 90);
      pen.lineTo(38, -84);
      pen.lineTo(52, -78);
      pen.lineTo(-18, 92);
      pen.closePath();
    });
    shape(pen, GOLD, (pen) => {
      pen.moveTo(50, -84);
      pen.quadraticCurveTo(30, -116, 10, -76);
      pen.quadraticCurveTo(-10, -32, -34, -34);
      pen.lineTo(-34, -18);
      pen.quadraticCurveTo(2, -16, 18, -60);
      pen.quadraticCurveTo(30, -92, 50, -84);
    });
    line(pen, INK, 13, -34, -24, -34, 90);
    line(pen, GOLD, 6, -34, -24, -34, 90);
    box(pen, DARK, -42, 90, 80, 18);
  },
  cello: (pen) => {
    line(pen, INK, 6, 0, 70, 0, 88);
    line(pen, INK, 12, 0, -88, 0, 0);
    shape(pen, '#b5532a', (pen) => {
      pen.moveTo(0, -20);
      pen.bezierCurveTo(30, -24, 28, 6, 18, 18);
      pen.bezierCurveTo(16, 28, 34, 28, 32, 52);
      pen.bezierCurveTo(28, 88, -28, 88, -32, 52);
      pen.bezierCurveTo(-34, 28, -16, 28, -18, 18);
      pen.bezierCurveTo(-28, 6, -30, -24, 0, -20);
    });
    line(pen, INK, 7, 0, -86, 0, 26);
    line(pen, PAPER, 2, 0, -72, 0, 52);
    for (const side of [-1, 1]) arc(pen, INK, 3.5, side * 17, 30, 9, side > 0 ? 0.38 : 0.88, side > 0 ? 0.62 : 1.12);
    line(pen, INK, 5, -8, 46, 8, 46);
    disc(pen, DARK, 0, -86, 6, 6, 4);
  },
  grand: (pen) => {
    cut(pen, INK, -126, -10, -118, -56, 40, -58, 126, -14, 126, 14, -126, 14);
    shape(pen, '#33272f', (pen) => {
      pen.moveTo(-108, -46);
      pen.lineTo(38, -48);
      pen.lineTo(100, -14);
      pen.lineTo(-108, -14);
      pen.closePath();
    }, 0);
    nicks(pen, STEEL, -92, -40, 7, 19, 0, 0, 22, 3);
    box(pen, PAPER, -126, -6, 60, 13, 0);
    nicks(pen, INK, -119, -5, 7, 8, 0, 0, 9, 4);
    for (const x of [-104, 6, 104]) {
      line(pen, INK, 13, x, 12, x, 52);
      disc(pen, GOLD, x, 55, 5, 5, 3);
    }
    line(pen, INK, 4, -60, -57, 0, -76, 60, -48);
    line(pen, GOLD, 5, -60, 6, 118, 6);
  },
  pipe: (pen, n) => {
    cut(pen, pick(n, STEEL, GOLD), -14, -148, 14, -148, 14, 100, 6, 146, -6, 146, -14, 100);
    cut(pen, INK, -7, 74, 7, 74, 4, 88, -4, 88);
    line(pen, PAPER, 4, -6, -136, -6, 58);
  },
  gong: (pen) => {
    disc(pen, GOLD, 0, 0, 67);
    arc(pen, INK, 4, 0, 0, 50, 0, 1);
    disc(pen, '#d98f28', 0, 0, 22, 22, 4);
    arc(pen, PAPER, 6, 0, 0, 58, 0.55, 0.7);
  },
  stand: (pen) => {
    line(pen, INK, 7, 0, -30, 0, 50);
    line(pen, INK, 7, -20, 62, 0, 46, 20, 62);
    cut(pen, INK, -25, -64, 25, -64, 23, -28, -23, -28);
    flat(pen, PAPER, -19, -60, -1, -58, -1, -33, -18, -34);
    flat(pen, PAPER, 19, -60, 1, -58, 1, -33, 18, -34);
    nicks(pen, INK, -15, -53, 3, 0, 7, 11, 0, 2.5);
    nicks(pen, INK, 4, -53, 3, 0, 7, 11, 0, 2.5);
  },

  banquet: table(460, 120, DARK, [PAPER, GOLD]),
  swan: (pen) => {
    shape(pen, ICE, (pen) => {
      pen.moveTo(-50, 34);
      pen.quadraticCurveTo(-54, -6, -30, -12);
      pen.quadraticCurveTo(0, -20, 14, 8);
      pen.bezierCurveTo(44, 0, 8, -30, 22, -46);
      pen.quadraticCurveTo(36, -58, 46, -42);
      pen.lineTo(54, -32);
      pen.lineTo(40, -34);
      pen.quadraticCurveTo(30, -36, 34, -20);
      pen.bezierCurveTo(48, 10, 40, 34, 26, 40);
      pen.lineTo(-40, 40);
      pen.closePath();
    });
    nicks(pen, '#fff', -36, 2, 4, 11, 2, 12, 22, 7);
    disc(pen, INK, 38, -43, 2.5, 2.5, 0);
    line(pen, BLUE, 3, -20, 8, 4, 22, 22, 18);
    box(pen, STEEL, -52, 41, 104, 13, 4);
  },
  profiteroles: (pen) => {
    for (let r = 4; r >= 0; r--) for (let i = 0; i <= r; i++) disc(pen, i % 2 ? '#d79a4e' : '#e0a95d', (i - r / 2) * 15, -52 + r * 24, 11, 11, 4);
    for (const [x, y] of [[-6, -20], [14, 6], [-16, 26], [4, -44]] as const) line(pen, DARK, 5, x - 4, y, x + 4, y + 2);
    line(pen, INK, 6, -38, 61, 38, 61);
  },
  profiterole: (pen) => {
    disc(pen, '#e0a95d', 0, 0, 10, 10, 4);
    line(pen, DARK, 5, -4, -5, 4, -5);
  },
  jelly: (pen, n) => {
    const colour = pick(n, RED, '#5fae5a');
    shape(pen, colour, (pen) => {
      pen.moveTo(-31, 18);
      pen.lineTo(-22, -20);
      for (let x = -22; x < 22; x += 11) pen.quadraticCurveTo(x + 5.5, -29, x + 11, -20);
      pen.lineTo(31, 18);
      pen.closePath();
    });
    nicks(pen, PAPER, -14, -12, 3, 13, 0, -2, 22, 5);
    line(pen, INK, 6, -33, 21, 33, 21);
  },
  cake: (pen) => {
    let y = 92;
    for (const [w, h, colour] of [[52, 44, PAPER], [44, 40, PINK], [35, 36, PAPER], [27, 32, PINK], [19, 28, PAPER]] as const) {
      y -= h;
      box(pen, colour, -w, y, w * 2, h, 3);
      for (let x = -w + 7; x < w; x += 12) disc(pen, colour === PAPER ? RED : PAPER, x, y + h - 7, 4, 4, 0);
    }
    disc(pen, RED, 0, y - 1, 7, 7, 4);
  },
  trolley: (pen) => {
    for (const x of [-64, 64]) line(pen, INK, 9, x, -40, x, 36);
    for (const x of [-64, 64]) line(pen, GOLD, 4, x, -40, x, 36);
    box(pen, STEEL, -74, -49, 148, 12);
    box(pen, STEEL, -70, 8, 140, 11);
    for (const x of [-64, 64]) disc(pen, INK, x, 41, 9, 9, 0);
    for (const x of [-40, 0, 40]) box(pen, x ? PINK : RED, x - 14, -10, 28, 18, 5);
    nicks(pen, PAPER, -64, -43, 4, 34, 0, 20, 0, 3);
  },
  pudding: (pen) => {
    disc(pen, DARK, 0, 0, 28);
    shape(pen, PAPER, (pen) => {
      pen.arc(0, 0, 28, Math.PI * 1.03, Math.PI * 1.97);
      for (const [x, y] of [[14, 6], [4, -6], [-8, 8], [-18, -2], [-28, -4]] as const) pen.quadraticCurveTo(x + 6, y + 10, x, y);
      pen.closePath();
    }, 4);
    for (const [x, y] of [[-8, 16], [8, 14], [18, 6]] as const) disc(pen, INK, x, y, 2.5, 2.5, 0);
    cut(pen, GREEN, 0, -24, -16, -30, -9, -20);
    cut(pen, GREEN, 0, -24, 16, -30, 9, -20);
    disc(pen, RED, 0, -25, 4, 4, 3);
  },

  bench: table(440, 120, DARK),
  barrel: (pen) => {
    disc(pen, WOOD, 0, 0, 43);
    disc(pen, '#c98247', 0, 0, 33, 33, 4);
    for (const x of [-16, 0, 16]) line(pen, INK, 3, x, -Math.sqrt(1050 - x * x), x, Math.sqrt(1050 - x * x));
    disc(pen, INK, 0, 10, 6, 6, 0);
    arc(pen, PAPER, 3.5, 0, 0, 38, 0.55, 0.7);
  },
  shield: (pen, n) => {
    disc(pen, pick(n, RED, BLUE), 0, 0, 43);
    for (let i = 0; i < 4; i++) {
      pen.save();
      pen.rotate((i * Math.PI) / 2);
      if (i % 2) shape(pen, GOLD, (pen) => {
        pen.moveTo(0, 0);
        pen.arc(0, 0, 39, 0, Math.PI / 2);
        pen.closePath();
      }, 3);
      pen.restore();
    }
    disc(pen, STEEL, 0, 0, 13);
    for (let i = 0; i < 8; i++) disc(pen, INK, Math.cos(i * 0.785 + 0.39) * 34, Math.sin(i * 0.785 + 0.39) * 34, 2.5, 2.5, 0);
  },
  goblet: (pen) => {
    cut(pen, GOLD, -13, -19, 13, -19, 8, 3, 2, 5, 2, 13, 11, 19, -11, 19, -2, 13, -2, 5, -8, 3);
    disc(pen, RED, 0, -8, 3.5, 3.5, 0);
    line(pen, PAPER, 3, -8, -15, -6, -4);
  },
  boar: (pen) => {
    line(pen, INK, 7, -68, 31, 68, 31);
    shape(pen, '#a85b32', (pen) => {
      pen.moveTo(-58, 28);
      pen.bezierCurveTo(-66, -30, 10, -46, 34, -18);
      pen.lineTo(40, -28);
      pen.lineTo(46, -12);
      pen.quadraticCurveTo(66, -4, 66, 14);
      pen.quadraticCurveTo(50, 28, 30, 28);
      pen.closePath();
    });
    nicks(pen, PAPER, -40, -6, 4, 16, -3, 7, 22, 6);
    disc(pen, RED, 63, 10, 9);
    line(pen, INK, 3.5, 40, -4, 47, -2);
    line(pen, PAPER, 4, 54, 16, 50, 6);
    arc(pen, INK, 5, -60, 0, 7, 0.2, 1);
  },
  horn: (pen) => {
    line(pen, INK, 4, -74, 0, 0, -38, 66, -20);
    shape(pen, PAPER, (pen) => {
      pen.moveTo(-126, -18);
      pen.bezierCurveTo(-60, 40, 40, 36, 88, -40);
      pen.lineTo(126, 8);
      pen.bezierCurveTo(60, 66, -80, 56, -126, -18);
    });
    for (const [x, y, turn] of [[-74, 22, 0.5], [6, 30, -0.1], [66, 4, -0.7]] as const) {
      pen.save();
      pen.translate(x, y);
      pen.rotate(turn);
      box(pen, GOLD, -7, -26, 14, 48, 3);
      pen.restore();
    }
    pen.save();
    pen.translate(107, -16);
    pen.rotate(0.9);
    disc(pen, INK, 0, 0, 31, 11, 0);
    pen.restore();
  },
  throne: (pen) => {
    box(pen, WOOD, 26, -126, 38, 250);
    cut(pen, GOLD, 22, -126, 45, -150, 68, -126);
    box(pen, WOOD, -64, 30, 128, 94);
    box(pen, RED, -66, 20, 94, 18, 7);
    box(pen, WOOD, -64, -12, 13, 36);
    for (let i = 0; i < 4; i++) cut(pen, GOLD, -46 + i * 26, 62, -36 + i * 26, 78, -46 + i * 26, 94, -56 + i * 26, 78);
    nicks(pen, PAPER, 45, -106, 4, 0, 28, 0, 18, 6);
  },
  raven: (pen, n) => {
    pen.save();
    if (n % 2) pen.scale(-1, 1);
    shape(pen, STONE, (pen) => {
      pen.moveTo(-28, 14);
      pen.quadraticCurveTo(-20, -14, 0, -16);
      pen.quadraticCurveTo(2, -34, 16, -32);
      pen.lineTo(30, -20);
      pen.lineTo(16, -18);
      pen.quadraticCurveTo(22, 16, -4, 20);
      pen.closePath();
    });
    disc(pen, INK, 13, -25, 2.5, 2.5, 0);
    nicks(pen, '#8d8576', -14, -2, 3, 9, -1, -3, 16, 5);
    box(pen, STONE, -20, 21, 40, 13, 2);
    pen.restore();
  },
};

/** A five-pointed star round the middle. */
export function star(pen: Pen, colour: string, r: number, wide = 5): void {
  shape(pen, colour, (pen) => {
    for (let i = 0; i < 10; i++) {
      const long = i % 2 ? r * 0.46 : r;
      pen.lineTo(Math.sin((i * Math.PI) / 5) * long, -Math.cos((i * Math.PI) / 5) * long);
    }
    pen.closePath();
  }, wide);
}
