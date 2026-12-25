import type { Pen } from './crayon';
import { cone, glow, K } from './film';
import type { Kind } from './statements';

/** Side of the square a witness is drawn in. */
export const FRAME = 300;

/** Filled dark, with whatever light gets through the blinds across it. */
function shape(pen: Pen, dark: string, light: string, path: () => void, bright = 1): void {
  pen.beginPath();
  path();
  pen.fillStyle = dark;
  pen.fill();
  pen.save();
  pen.clip();
  const from = pen.createLinearGradient(40, 0, 235, 0);
  from.addColorStop(0, light);
  from.addColorStop(0.5, light);
  from.addColorStop(1, 'rgba(0,0,0,0)');
  pen.globalAlpha = bright;
  pen.fillStyle = from;
  for (let y = -60; y < FRAME + 60; y += 34) {
    pen.beginPath();
    pen.moveTo(0, y);
    pen.lineTo(FRAME, y + 40);
    pen.lineTo(FRAME, y + 62);
    pen.lineTo(0, y + 22);
    pen.fill();
  }
  pen.globalAlpha = bright * 0.45;
  pen.fillRect(0, 0, FRAME, FRAME);
  pen.restore();
}
const ball = (pen: Pen, x: number, y: number, rx: number, ry = rx): void => pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
function dot(pen: Pen, colour: string, x: number, y: number, rx: number, ry = rx): void {
  pen.fillStyle = colour;
  pen.beginPath();
  ball(pen, x, y, rx, ry);
  pen.fill();
}
function stroke(pen: Pen, colour: string, width: number, path: () => void): void {
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  path();
  pen.stroke();
}
function shoulders(pen: Pen, wide: number, top: number): void {
  pen.moveTo(150 - wide, 310);
  pen.quadraticCurveTo(150 - wide, top + 20, 150 - wide * 0.4, top);
  pen.lineTo(150 + wide * 0.4, top);
  pen.quadraticCurveTo(150 + wide, top + 20, 150 + wide, 310);
}

const WHO: Readonly<Record<Kind, (pen: Pen, blink: boolean) => void>> = {
  face(pen, blink) {
    shape(pen, K.dark, K.pale, () => shoulders(pen, 104, 222));
    stroke(pen, K.black, 5, () => {
      pen.moveTo(112, 226);
      pen.lineTo(150, 292);
      pen.lineTo(190, 226);
    });
    for (let i = 0; i < 7; i++) {
      const turn = Math.PI * (1.02 + (i / 6) * 0.96);
      const [x, y] = [150 + Math.cos(turn) * 74, 140 + Math.sin(turn) * 82];
      shape(pen, K.deep, K.white, () => ball(pen, x, y, 25, 21));
      stroke(pen, K.black, 3, () => {
        pen.moveTo(x - 15, y - 5);
        pen.lineTo(x + 15, y - 5);
        pen.moveTo(x - 15, y + 6);
        pen.lineTo(x + 15, y + 6);
      });
    }
    shape(pen, K.deep, K.white, () => ball(pen, 150, 158, 60, 72));
    for (const side of [-1, 1]) {
      pen.fillStyle = K.black;
      pen.beginPath();
      pen.moveTo(150 + side * 5, 152);
      pen.lineTo(150 + side * 66, 128);
      pen.quadraticCurveTo(150 + side * 58, 178, 150 + side * 26, 176);
      pen.quadraticCurveTo(150 + side * 6, 174, 150 + side * 5, 152);
      pen.fill();
      if (!blink) dot(pen, K.white, 150 + side * 29, 158, 11, 9);
      if (!blink) dot(pen, K.black, 146 + side * 29, 159, 4.5);
    }
    stroke(pen, K.black, 5, () => {
      pen.moveTo(132, 206);
      pen.quadraticCurveTo(152, 197, 172, 207);
    });
  },
  hand(pen, blink) {
    shape(pen, K.dark, K.pale, () => shoulders(pen, 84, 232));
    for (const side of [-1, 1]) {
      shape(pen, K.night, K.mid, () => {
        pen.moveTo(150 + side * 40, 72);
        pen.quadraticCurveTo(150 + side * 126, 60, 150 + side * 104, 196);
        pen.quadraticCurveTo(150 + side * 66, 196, 150 + side * 48, 110);
      });
    }
    shape(pen, K.deep, K.white, () => ball(pen, 150, 140, 70, 80));
    shape(pen, K.mid, K.white, () => ball(pen, 150, 188, 48, 40));
    dot(pen, K.black, 150, 166, 20, 14);
    dot(pen, K.white, 143, 161, 5, 3);
    for (const side of [-1, 1]) {
      dot(pen, K.black, 150 + side * 29, 122, 14, blink ? 2 : 15);
      if (!blink) dot(pen, K.white, 146 + side * 29, 117, 5);
    }
    stroke(pen, K.black, 5, () => {
      pen.moveTo(150, 180);
      pen.lineTo(150, 194);
      pen.moveTo(118, 196);
      pen.quadraticCurveTo(134, 212, 150, 194);
      pen.quadraticCurveTo(166, 212, 182, 196);
    });
    shape(pen, K.pale, K.white, () => {
      pen.moveTo(150, 204);
      pen.lineTo(174, 204);
      pen.quadraticCurveTo(178, 246, 162, 246);
      pen.quadraticCurveTo(148, 244, 150, 204);
    });
    stroke(pen, K.black, 14, () => {
      pen.moveTo(92, 240);
      pen.quadraticCurveTo(150, 278, 208, 240);
    });
    dot(pen, K.white, 150, 272, 13);
  },
  coat(pen, blink) {
    shape(pen, K.pale, K.white, () => ball(pen, 150, 290, 116, 92));
    shape(pen, K.pale, K.white, () => ball(pen, 150, 136, 80, 78));
    stroke(pen, K.black, 24, () => {
      pen.moveTo(86, 196);
      pen.quadraticCurveTo(150, 232, 214, 196);
      pen.moveTo(196, 208);
      pen.lineTo(212, 282);
    });
    stroke(pen, K.mid, 4, () => {
      pen.moveTo(108, 200);
      pen.lineTo(104, 218);
      pen.moveTo(150, 208);
      pen.lineTo(150, 228);
    });
    for (const side of [-1, 1]) dot(pen, K.black, 150 + side * 27, 112, 10, blink ? 2 : 11);
    pen.fillStyle = K.deep;
    pen.beginPath();
    pen.moveTo(146, 128);
    pen.lineTo(238, 154);
    pen.lineTo(146, 152);
    pen.fill();
    for (let i = 0; i < 5; i++) dot(pen, K.black, 114 + i * 17, 176 + Math.sin((i / 4) * Math.PI) * 9, 5);
    stroke(pen, K.black, 6, () => {
      pen.moveTo(66, 262);
      pen.lineTo(14, 214);
      pen.moveTo(32, 230);
      pen.lineTo(14, 238);
    });
  },
  boot(pen, blink) {
    for (const side of [-1, 1]) {
      shape(pen, K.night, K.pale, () => ball(pen, 150 + side * 92, 118, 28, 40));
      dot(pen, K.white, 150 + side * 70, 112, 8, 12);
    }
    shape(pen, K.deep, K.white, () => ball(pen, 150, 168, 74, 86));
    shape(pen, K.night, K.pale, () => {
      pen.moveTo(72, 160);
      pen.quadraticCurveTo(76, 74, 150, 74);
      pen.quadraticCurveTo(224, 74, 228, 160);
      pen.quadraticCurveTo(200, 118, 150, 126);
      pen.quadraticCurveTo(100, 118, 72, 160);
    });
    for (const side of [-1, 1]) {
      dot(pen, K.white, 150 + side * 30, 172, 17, blink ? 2 : 20);
      if (!blink) dot(pen, K.black, 150 + side * 30, 176, 9, 11);
      if (!blink) dot(pen, K.white, 146 + side * 30, 171, 3.5);
    }
    pen.fillStyle = K.black;
    pen.fillRect(0, 218, 300, 90);
    pen.fillStyle = K.mid;
    pen.fillRect(0, 218, 300, 4);
    for (const x of [76, 91, 106, 121, 180, 195, 210, 225]) shape(pen, K.mid, K.white, () => ball(pen, x, 220, 7, 12));
  },
  beast(pen) {
    shape(pen, K.dark, K.pale, () => shoulders(pen, 100, 230));
    shape(pen, K.deep, K.white, () => ball(pen, 150, 158, 56, 74));
    shape(pen, K.mid, K.light, () => {
      pen.moveTo(66, 124);
      pen.quadraticCurveTo(150, 92, 234, 124);
      pen.quadraticCurveTo(222, 108, 200, 104);
      pen.quadraticCurveTo(190, 46, 150, 58);
      pen.quadraticCurveTo(112, 44, 100, 104);
      pen.quadraticCurveTo(78, 108, 66, 124);
    });
    stroke(pen, K.white, 5, () => {
      pen.moveTo(188, 96);
      pen.quadraticCurveTo(214, 64, 210, 34);
    });
    for (const side of [-1, 1]) {
      pen.fillStyle = K.black;
      pen.fillRect(150 + side * 34 - 27, 128, 54, 48);
      dot(pen, K.black, 150 + side * 34, 160, 31);
      dot(pen, K.mid, 150 + side * 34, 160, 24);
      dot(pen, K.white, 143 + side * 34, 151, 9, 7);
      shape(pen, K.deep, K.white, () => ball(pen, 150 + side * 74, 172, 17, 27));
    }
    pen.fillStyle = K.black;
    pen.fillRect(140, 138, 20, 18);
    stroke(pen, K.black, 4, () => {
      pen.moveTo(138, 212);
      pen.lineTo(162, 212);
    });
  },
  ride(pen, blink) {
    shape(pen, K.night, K.mid, () => shoulders(pen, 112, 224));
    for (const y of [252, 280]) dot(pen, K.white, 150, y, 5);
    shape(pen, K.deep, K.white, () => ball(pen, 150, 156, 58, 74));
    pen.fillStyle = K.black;
    pen.beginPath();
    pen.moveTo(74, 98);
    pen.quadraticCurveTo(80, 50, 150, 50);
    pen.quadraticCurveTo(220, 50, 226, 98);
    pen.quadraticCurveTo(208, 128, 150, 124);
    pen.quadraticCurveTo(92, 128, 74, 98);
    pen.fill();
    stroke(pen, K.mid, 7, () => {
      pen.moveTo(94, 108);
      pen.quadraticCurveTo(150, 122, 206, 108);
    });
    dot(pen, K.white, 150, 84, 13, 15);
    for (const side of [-1, 1]) {
      stroke(pen, K.black, 6, () => {
        pen.moveTo(150 + side * 12, 146);
        pen.lineTo(150 + side * 40, 140);
      });
      if (!blink) dot(pen, K.black, 150 + side * 25, 157, 5);
    }
    pen.fillStyle = K.black;
    pen.beginPath();
    pen.moveTo(150, 184);
    pen.quadraticCurveTo(116, 178, 96, 202);
    pen.quadraticCurveTo(124, 210, 150, 200);
    pen.quadraticCurveTo(176, 210, 204, 202);
    pen.quadraticCurveTo(184, 178, 150, 184);
    pen.fill();
  },
  wish(pen) {
    cone(pen, 150, 0, 250, 250, 0.4);
    glow(pen, 150, 250, 130, 0.25);
    stroke(pen, K.black, 12, () => {
      for (const x of [104, 196]) {
        pen.moveTo(x, 90);
        pen.lineTo(x, 268);
      }
      for (const y of [98, 128, 158]) {
        pen.moveTo(104, y);
        pen.lineTo(196, y);
      }
      pen.moveTo(96, 200);
      pen.lineTo(204, 200);
      pen.moveTo(124, 206);
      pen.lineTo(124, 286);
      pen.moveTo(176, 206);
      pen.lineTo(176, 286);
    });
    stroke(pen, K.light, 3, () => {
      pen.moveTo(98, 194);
      pen.lineTo(202, 194);
      pen.moveTo(100, 90);
      pen.lineTo(100, 190);
    });
  },
};

export function portrait(pen: Pen, kind: Kind, blink: boolean): void {
  const wall = pen.createLinearGradient(0, 0, FRAME, FRAME);
  wall.addColorStop(0, '#4b4b55');
  wall.addColorStop(1, '#131318');
  pen.fillStyle = wall;
  pen.fillRect(0, 0, FRAME, FRAME);
  pen.fillStyle = 'rgba(8,8,10,.4)';
  if (kind !== 'wish') for (let y = -40; y < FRAME; y += 34) {
    pen.beginPath();
    pen.moveTo(0, y);
    pen.lineTo(FRAME, y + 40);
    pen.lineTo(FRAME, y + 54);
    pen.lineTo(0, y + 14);
    pen.fill();
  }
  WHO[kind](pen, blink);
}
