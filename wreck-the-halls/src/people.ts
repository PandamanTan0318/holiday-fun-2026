import { BLUE, DARK, GOLD, GREEN, INK, PAPER, RED, STEEL, arc, box, cut, disc, flat, line, shape, type Pen } from './ink';

interface Face {
  readonly skin: string;
  readonly coat: string;
  /** Hair and hats. Behind the head, and in front of it. */
  readonly behind?: (pen: Pen) => void;
  readonly front: (pen: Pen) => void;
  readonly glad?: true;
}
const FACES: Record<string, Face> = {
  front: {
    skin: '#f0b08c', coat: BLUE,
    behind: (pen) => { disc(pen, '#8a4b2a', 0, -40, 128, 130); disc(pen, '#8a4b2a', 0, -176, 54); },
    front: (pen) => {
      shape(pen, '#8a4b2a', (pen) => { pen.moveTo(-104, -40); pen.quadraticCurveTo(-90, -140, 0, -136); pen.quadraticCurveTo(90, -140, 104, -40); pen.quadraticCurveTo(40, -96, -104, -40); });
      for (const x of [-42, 42]) arc(pen, RED, 7, x, -18, 34, 0, 1);
      line(pen, RED, 7, -9, -22, 9, -22);
    },
  },
  village: {
    skin: '#f3c3a4', coat: '#8c2f5d',
    behind: (pen) => disc(pen, '#c9c3bb', 0, 0, 118, 112),
    front: (pen) => {
      disc(pen, GREEN, 0, -96, 150, 26);
      shape(pen, GREEN, (pen) => { pen.moveTo(-88, -100); pen.quadraticCurveTo(-80, -196, 0, -190); pen.quadraticCurveTo(80, -196, 88, -100); });
      box(pen, RED, -90, -124, 180, 22);
      cut(pen, GOLD, 58, -116, 118, -232, 96, -110);
    },
  },
  school: {
    skin: '#8d5a3a', coat: INK,
    front: (pen) => {
      box(pen, INK, -88, -138, 176, 50, 10);
      cut(pen, '#33272f', -170, -148, 0, -204, 170, -148, 0, -96);
      line(pen, GOLD, 7, 0, -150, 132, -140, 136, -70);
      cut(pen, GOLD, 126, -74, 146, -74, 150, -34, 122, -34);
      shape(pen, INK, (pen) => { pen.moveTo(0, 26); pen.quadraticCurveTo(50, 10, 78, 44); pen.quadraticCurveTo(30, 52, 0, 38); pen.quadraticCurveTo(-30, 52, -78, 44); pen.quadraticCurveTo(-50, 10, 0, 26); });
    },
  },
  town: {
    skin: '#f0b08c', coat: RED,
    behind: (pen) => { for (const x of [-104, 104]) for (const y of [-30, 10, 50]) disc(pen, PAPER, x, y, 28, 22); },
    front: (pen) => {
      cut(pen, INK, -168, -84, -60, -178, 60, -178, 168, -84, 60, -104, -60, -104);
      line(pen, GOLD, 8, -150, -84, -58, -112, 58, -112, 150, -84);
      disc(pen, GOLD, 0, -136, 18);
    },
  },
  great: {
    skin: '#f3c3a4', coat: '#5b6b3a',
    front: (pen) => {
      shape(pen, '#9a7b4a', (pen) => { pen.moveTo(-112, -62); pen.quadraticCurveTo(-100, -176, 0, -172); pen.quadraticCurveTo(100, -176, 112, -62); pen.quadraticCurveTo(0, -112, -112, -62); });
      cut(pen, '#9a7b4a', -112, -66, -156, -34, -60, -74);
      cut(pen, '#9a7b4a', 112, -66, 156, -34, 60, -74);
      disc(pen, DARK, 0, -174, 12);
      arc(pen, GOLD, 7, 42, -18, 36, 0, 1);
      line(pen, GOLD, 4, 72, 2, 92, 120);
      shape(pen, STEEL, (pen) => { pen.moveTo(0, 28); pen.quadraticCurveTo(60, 8, 118, 22); pen.quadraticCurveTo(60, 58, 0, 42); pen.quadraticCurveTo(-60, 58, -118, 22); pen.quadraticCurveTo(-60, 8, 0, 28); });
    },
  },
  mirrors: {
    skin: '#e6a27c', coat: '#5d4a86',
    front: (pen) => {
      shape(pen, '#6d6a72', (pen) => { pen.moveTo(-108, -70); pen.quadraticCurveTo(-120, -158, 10, -150); pen.quadraticCurveTo(130, -146, 112, -70); });
      cut(pen, '#6d6a72', 10, -84, 118, -84, 166, -54, 40, -58);
      for (let i = 0; i < 18; i++) disc(pen, DARK, -58 + (i % 9) * 15, 92 + Math.floor(i / 9) * 12, 2.5, 2.5, 0);
      line(pen, PAPER, 8, 118, -30, 146, -42);
    },
  },
  concert: {
    skin: '#d99a6c', coat: INK,
    behind: (pen) => {
      for (let i = 0; i < 11; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        cut(pen, PAPER, Math.cos(a - 0.22) * 90, -20 + Math.sin(a - 0.22) * 96, Math.cos(a) * 190, -30 + Math.sin(a) * 186, Math.cos(a + 0.22) * 90, -20 + Math.sin(a + 0.22) * 96);
      }
    },
    front: (pen) => { cut(pen, PAPER, -12, 168, -58, 146, -58, 190); cut(pen, PAPER, 12, 168, 58, 146, 58, 190); },
  },
  banquet: {
    skin: '#f0b08c', coat: PAPER,
    front: (pen) => {
      for (const [x, y] of [[-66, -186], [66, -186], [0, -212]] as const) disc(pen, PAPER, x, y, 62, 54);
      flat(pen, PAPER, -80, -180, 80, -180, 80, -120, -80, -120);
      box(pen, PAPER, -92, -142, 184, 58);
      for (const side of [-1, 1]) shape(pen, INK, (pen) => { pen.moveTo(0, 28); pen.quadraticCurveTo(side * 60, 14, side * 82, 34); pen.quadraticCurveTo(side * 100, 30, side * 92, 10); pen.quadraticCurveTo(side * 122, 40, side * 80, 52); pen.quadraticCurveTo(side * 40, 56, 0, 40); }, 0);
    },
  },
  last: {
    skin: '#f0b08c', coat: DARK, glad: true,
    behind: (pen) => { cut(pen, '#e8842e', -112, -20, 112, -20, 126, 120, 60, 196, 0, 232, -60, 196, -126, 120); },
    front: (pen) => {
      shape(pen, STEEL, (pen) => { pen.moveTo(-114, -58); pen.quadraticCurveTo(-104, -184, 0, -184); pen.quadraticCurveTo(104, -184, 114, -58); pen.closePath(); });
      box(pen, GOLD, -120, -78, 240, 24);
      for (const side of [-1, 1]) shape(pen, PAPER, (pen) => { pen.moveTo(side * 96, -120); pen.quadraticCurveTo(side * 170, -112, side * 172, -208); pen.quadraticCurveTo(side * 206, -96, side * 108, -84); pen.closePath(); });
      shape(pen, '#e8842e', (pen) => { pen.moveTo(0, 26); pen.quadraticCurveTo(70, 4, 104, 60); pen.quadraticCurveTo(40, 60, 0, 40); pen.quadraticCurveTo(-40, 60, -104, 60); pen.quadraticCurveTo(-70, 4, 0, 26); });
    },
  },
};

/** Whoever it was, coming in. The pen is at the middle of their face, and they’re about 400 high. */
export function drawPerson(pen: Pen, id: string, way: number, time: number): void {
  const { skin, coat, behind, front, glad } = FACES[id]!;
  const shout = 0.7 + Math.abs(Math.sin(time * 9)) * 0.3;
  pen.save();
  pen.scale(way, 1);
  cut(pen, coat, -190, 330, -160, 190, -50, 130, 50, 130, 160, 190, 190, 330);
  behind?.(pen);
  for (const x of [-104, 104]) disc(pen, skin, x, 0, 20, 28);
  disc(pen, skin, 0, 0, 104, 122);
  for (const x of [-42, 42]) {
    disc(pen, PAPER, x, -18, 26, glad ? 24 : 29);
    disc(pen, INK, x + 8, -14, 8, 8, 0);
  }
  if (glad) for (const x of [-42, 42]) arc(pen, INK, 9, x, -40, 30, 0.62, 0.88);
  else for (const side of [-1, 1]) line(pen, INK, 13, side * 74, -66, side * 18, -46);
  disc(pen, '#d9705c', 6, 14, 20, 17);
  if (glad) {
    shape(pen, INK, (pen) => { pen.moveTo(-56, 56); pen.quadraticCurveTo(0, 74, 56, 56); pen.quadraticCurveTo(40, 56 + 70 * shout, 0, 56 + 72 * shout); pen.quadraticCurveTo(-40, 56 + 70 * shout, -56, 56); });
    flat(pen, PAPER, -40, 62, 40, 62, 32, 74, -32, 74);
  } else {
    disc(pen, INK, 0, 76, 38, 34 * shout);
    disc(pen, RED, 0, 76 + 18 * shout, 22, 12 * shout, 0);
  }
  front(pen);
  pen.restore();
}
