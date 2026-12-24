import { drawBat, drawBell, drawCat, drawMouse, drawSinger, drawVerger, GOLD, INK, LIME, MINT, PINK, print, ROSE, star, TANGERINE, TEAL, WHITE, type Pen } from './faces';
import type { Game } from './rules';
import { ARCH, BALL, BELLS, FLAP, FLIPPER, GATE, GUIDE, KEY, LEFT, LETTERS, LIP, MIDDLE, mirror, PANEL, PANEL_LEFT, PANEL_RIGHT, PANEL_TOP, PINS, PIN_END, PIN_TOP, RIGHT, SIDE, SLING, START, TALL, VESTRY, WIDE, WIRE, type Spot } from './table';
import { FLOORS } from './tower';

export const FONT = 'Boogaloo, "Arial Narrow", sans-serif';
const TAU = Math.PI * 2;

const trace = (pen: Pen, spots: readonly Spot[]) => spots.forEach((spot, i) => (i ? pen.lineTo(spot.x, spot.y) : pen.moveTo(spot.x, spot.y)));
function text(pen: Pen, words: string, x: number, y: number, size: number, colour: string, turn = 0): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.font = `${size}px ${FONT}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = colour;
  pen.fillText(words, 0, 0);
  pen.restore();
}

/** Each lit window of the tower, from the porch up to the belfry. */
const WINDOWS: readonly Spot[] = FLOORS.map((_, i) => ({ x: MIDDLE, y: 690 - i * 38 }));
const SHORT = ['PORCH', 'VESTRY', 'ROPES', 'CLOCK', 'BATS', 'ROOF', 'GLORIA'] as const;

/** The edge of the playfield, for the wood and for clipping. */
function outline(pen: Pen, out = 0): void {
  pen.moveTo(LEFT - out, TALL + 10);
  pen.lineTo(LEFT - out, ARCH.y);
  pen.arc(ARCH.x, ARCH.y, ARCH.r + out, Math.PI, TAU);
  pen.lineTo(SIDE + out, TALL + 10);
  pen.closePath();
}

/** Everything printed on the wood, which never changes. */
export function drawPlayfield(pen: Pen): void {
  pen.save();
  pen.beginPath();
  outline(pen, 14);
  pen.fillStyle = INK;
  pen.fill();
  pen.beginPath();
  outline(pen, 10);
  pen.fillStyle = TEAL;
  pen.fill();
  pen.beginPath();
  outline(pen, 3);
  pen.fillStyle = INK;
  pen.fill();
  pen.beginPath();
  outline(pen);
  pen.clip();
  pen.fillStyle = PINK;
  pen.fillRect(0, 0, WIDE, TALL);
  // Rays from behind the bells.
  pen.fillStyle = ROSE;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + 0.09;
    pen.beginPath();
    pen.moveTo(260, 272);
    pen.lineTo(260 + Math.cos(a) * 900, 272 + Math.sin(a) * 900);
    pen.lineTo(260 + Math.cos(a + TAU / 36) * 900, 272 + Math.sin(a + TAU / 36) * 900);
    pen.fill();
  }
  // A boomerang of colour under the bells, and another under the flippers.
  print(pen, (p) => {
    p.moveTo(166, 236);
    p.quadraticCurveTo(262, 168, 356, 236);
    p.quadraticCurveTo(350, 372, 262, 392);
    p.quadraticCurveTo(170, 372, 166, 236);
  }, GOLD, 3, 4);
  for (const [x, y, r, colour] of [[96, 60, 0, WHITE], [120, 105, 17, WHITE], [398, 118, 20, WHITE], [88, 470, 13, WHITE], [378, 476, 13, WHITE], [330, 448, 9, GOLD], [136, 640, 11, GOLD], [330, 636, 11, WHITE], [232, 40, 13, GOLD], [336, 70, 11, GOLD], [172, 78, 9, GOLD], [150, 455, 0, GOLD]] as const) if (r) star(pen, x, y, r, colour);
  // Snowy hill that the tower stands on.
  print(pen, (p) => {
    p.moveTo(-20, 960);
    p.lineTo(-20, 772);
    p.quadraticCurveTo(110, 690, 232, 700);
    p.quadraticCurveTo(360, 690, 480, 772);
    p.lineTo(480, 960);
    p.closePath();
  }, WHITE, 3, 3);
  // The tower.
  print(pen, (p) => {
    p.moveTo(186, 712);
    p.lineTo(194, 446);
    p.lineTo(270, 446);
    p.lineTo(278, 712);
    p.closePath();
  }, TEAL, 3.5, 4);
  print(pen, (p) => {
    p.moveTo(182, 447);
    p.lineTo(232, 398);
    p.lineTo(282, 447);
    p.closePath();
  }, TANGERINE, 3.5, 3);
  pen.strokeStyle = 'rgb(53 16 63 / 38%)';
  pen.lineWidth = 2;
  pen.beginPath();
  for (let y = 465; y < 710; y += 19) {
    const odd = Math.round((y - 465) / 19) % 2;
    for (const x of odd ? [197, 262] : [202, 256]) {
      pen.moveTo(x, y);
      pen.lineTo(x + 9, y);
    }
  }
  pen.stroke();
  // The plunger's lane.
  pen.fillStyle = INK;
  pen.fillRect(RIGHT + 3, 250, SIDE - RIGHT, 700);
  pen.fillStyle = '#4d1f59';
  pen.fillRect(RIGHT + 8, 250, SIDE - RIGHT - 13, 700);
  for (let y = 330; y < 780; y += 58) star(pen, START.x, y, 7, y % 116 ? LIME : ROSE);
  pen.restore();
}

/** Rails, islands and plastics that stand up from the wood. */
export function drawFurniture(pen: Pen): void {
  const rail = (spots: readonly Spot[], colour = WHITE, wide = 6) => {
    pen.lineJoin = pen.lineCap = 'round';
    pen.beginPath();
    trace(pen, spots);
    pen.strokeStyle = INK;
    pen.lineWidth = wide + 4;
    pen.stroke();
    pen.strokeStyle = colour;
    pen.lineWidth = wide;
    pen.stroke();
  };
  const block = (spots: readonly Spot[], colour: string) => {
    pen.save();
    pen.translate(4, 6);
    pen.beginPath();
    trace(pen, spots);
    pen.closePath();
    pen.fillStyle = 'rgb(53 16 63 / 30%)';
    pen.fill();
    pen.restore();
    print(pen, (p) => {
      trace(p, spots);
      p.closePath();
    }, colour, 0, 0);
  };
  // The stairs.
  block([{ x: 54, y: 425 }, { x: 54, y: 232 }, { x: 107, y: 186 }, { x: 160, y: 232 }, { x: 160, y: 425 }, { x: 110, y: 425 }, { x: 82, y: 440 }], '#0a6f70');
  for (let i = 0; i < 12; i++) {
    pen.fillStyle = i % 2 ? LIME : WHITE;
    pen.fillRect(112, 409 - i * 15, 46, 15);
    pen.fillStyle = 'rgb(53 16 63 / 28%)';
    pen.fillRect(112, 409 - i * 15, 46, 3);
  }
  pen.fillStyle = INK;
  pen.fillRect(108.5, 238, 3.5, 186);
  text(pen, 'THE STAIRS', 86, 330, 23, WHITE, -Math.PI / 2);
  rail([{ x: 110, y: 426 }, { x: 82, y: 440 }, { x: 54, y: 425 }, { x: 54, y: 232 }, { x: 107, y: 186 }, { x: 160, y: 232 }, { x: 160, y: 425 }], TANGERINE, 5);
  // The vestry, with a black doorway.
  block([...VESTRY], '#7a3fd0');
  pen.fillStyle = INK;
  pen.beginPath();
  pen.moveTo(363, 427);
  pen.lineTo(363, 392);
  pen.arc(385, 392, 22, Math.PI, 0);
  pen.lineTo(407, 427);
  pen.fill();
  rail(VESTRY, TANGERINE, 5);
  text(pen, 'VESTRY', 385, 352, 14, WHITE);
  // Pins between the top lanes.
  for (const x of PINS) rail([{ x, y: PIN_TOP }, { x, y: PIN_END }], WHITE, 6);
  rail([{ x: GATE.ax, y: GATE.ay }, { x: GATE.bx, y: GATE.by }], MINT, 2);
  rail([{ x: FLAP.ax, y: FLAP.ay }, { x: FLAP.bx, y: FLAP.by }], MINT, 2);
  for (const side of [0, 1]) {
    const at = (spot: Spot): Spot => (side ? { x: mirror(spot.x), y: spot.y } : spot);
    const edge = side ? RIGHT : LEFT;
    const wall = side ? PANEL_RIGHT : PANEL_LEFT;
    // Where the wall comes in for the panels and leans in underneath them.
    const lip = side ? mirror(LIP[0]!.x) - 3 : LIP[0]!.x;
    print(pen, (p) => {
      p.moveTo(edge, 440);
      p.lineTo(wall, 468);
      p.lineTo(wall, PANEL_TOP + PANEL * 4);
      p.lineTo(lip + (side ? -2 : 2), LIP[0]!.y);
      p.lineTo(edge, 652);
      p.closePath();
    }, TANGERINE, 2.5, 0);
    rail(GUIDE.map(at), WHITE, 5);
    const sling = SLING.map(at);
    block([...sling], LIME);
    rail([...sling, sling[0]!], TANGERINE, 5);
    // A sprig of holly.
    const x = side ? mirror(100) : 100;
    for (const way of [-1, 1]) print(pen, (p) => p.ellipse(x + way * 5, 694, 8, 4, way * 0.5, 0, TAU), TEAL, 1.6, 0.6);
    pen.fillStyle = TANGERINE;
    pen.beginPath();
    pen.arc(x, 699, 3.6, 0, TAU);
    pen.fill();
  }
  rail([{ x: RIGHT + 1, y: 252 }, { x: RIGHT + 1, y: 930 }], WHITE, 5);
}

/** The board across the bottom, over the ball's way out. */
export function drawApron(pen: Pen): void {
  print(pen, (p) => {
    p.moveTo(-4, 846);
    p.lineTo(130, 866);
    p.quadraticCurveTo(232, 880, 334, 866);
    p.lineTo(RIGHT - 2, 846);
    p.lineTo(RIGHT - 2, 960);
    p.lineTo(-4, 960);
    p.closePath();
  }, '#0a6f70', 3, 0);
  star(pen, 60, 880, 11, LIME);
  star(pen, 404, 880, 11, LIME);
}

function drawWire(pen: Pen): void {
  pen.lineCap = pen.lineJoin = 'round';
  const from = WIRE.slice(16);
  for (const [off, shade] of [[0, 'rgb(53 16 63 / 22%)'], [-7, INK], [7, INK], [-7, '#e9ecf5'], [7, '#e9ecf5']] as const) {
    pen.beginPath();
    from.forEach((spot, i) => {
      const a = from[Math.max(0, i - 1)]!;
      const b = from[Math.min(from.length - 1, i + 1)]!;
      const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const [nx, ny] = [-(b.y - a.y) / long, (b.x - a.x) / long];
      const drop = off === 0 ? 7 : 0;
      const [x, y] = [spot.x + nx * off + drop, spot.y + ny * off + drop];
      if (i) pen.lineTo(x, y);
      else pen.moveTo(x, y);
    });
    pen.strokeStyle = shade;
    pen.lineWidth = off === 0 ? 16 : shade === INK ? 5 : 2.4;
    pen.stroke();
  }
}

export interface Pop {
  words: string;
  x: number;
  y: number;
  age: number;
  long: number;
  size: number;
  colour: string;
}

/** Draws the table, keeping what never changes as pictures. */
export class Painter {
  private under: HTMLCanvasElement | null = null;
  private wire: HTMLCanvasElement | null = null;
  private apron: HTMLCanvasElement | null = null;
  private glow: HTMLCanvasElement | null = null;
  private size = 0;
  readonly knocks = [0, 0, 0];
  readonly slings = [0, 0];
  readonly punches = [0, 0];
  readonly bangs = Array<number>(8).fill(0);
  keySpin = 0;
  keyAngle = 0;
  verger = 0;
  pops: Pop[] = [];
  shake = 0;
  calm = false;
  time = 0;

  private keep(scale: number, draw: (pen: Pen) => void): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(WIDE * scale);
    canvas.height = Math.ceil(TALL * scale);
    const pen = canvas.getContext('2d')!;
    pen.scale(scale, scale);
    draw(pen);
    return canvas;
  }
  /** Forget the pictures, for when the lettering has arrived. */
  forget(): void {
    this.size = 0;
  }
  private get lamp(): HTMLCanvasElement {
    if (this.glow) return this.glow;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const pen = canvas.getContext('2d')!;
    const shade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    shade.addColorStop(0, 'rgb(255 246 190 / 90%)');
    shade.addColorStop(0.4, 'rgb(255 226 90 / 45%)');
    shade.addColorStop(1, 'rgb(255 210 60 / 0%)');
    pen.fillStyle = shade;
    pen.fillRect(0, 0, 128, 128);
    return (this.glow = canvas);
  }
  private shine(pen: Pen, x: number, y: number, r: number, strong = 1): void {
    pen.globalAlpha = strong;
    pen.drawImage(this.lamp, x - r, y - r, r * 2, r * 2);
    pen.globalAlpha = 1;
  }

  pop(words: string, x: number, y: number, size = 26, colour = WHITE, long = 1.3): void {
    this.pops.push({ words, x, y, age: 0, long, size, colour });
    if (this.pops.length > 14) this.pops.shift();
  }
  advance(seconds: number): void {
    this.time += seconds;
    for (const list of [this.knocks, this.slings, this.punches, this.bangs]) for (let i = 0; i < list.length; i++) list[i] = Math.max(0, list[i]! - seconds * 5);
    this.keySpin *= Math.exp(-seconds * 1.4);
    this.keyAngle += this.keySpin * seconds;
    this.verger = Math.max(0, this.verger - seconds);
    this.shake = Math.max(0, this.shake - seconds * 3);
    for (const pop of this.pops) pop.age += seconds;
    this.pops = this.pops.filter((pop) => pop.age < pop.long);
  }

  /** `scale` is canvas pixels to a millimetre. The pen is already moved and scaled to the table. */
  draw(pen: Pen, game: Game, scale: number, pull: number): void {
    if (this.size !== scale) {
      this.size = scale;
      this.under = this.keep(scale, (p) => {
        drawPlayfield(p);
        drawFurniture(p);
      });
      this.wire = this.keep(scale, drawWire);
      this.apron = this.keep(scale, drawApron);
    }
    const { world, job } = game;
    const blink = this.calm || Math.floor(this.time * 3.2) % 2 === 0;
    pen.drawImage(this.under!, 0, 0, WIDE, TALL);
    this.lamps(pen, game, blink);

    // The key.
    pen.save();
    pen.translate(KEY.x, KEY.y);
    pen.scale(1, Math.max(0.12, Math.abs(Math.cos(this.keyAngle))));
    print(pen, (p) => {
      p.arc(-9, 0, 9, 0, TAU);
      p.rect(0, -2.5, 19, 5);
      p.rect(12, 2, 6, 7);
    }, Math.cos(this.keyAngle) > 0 ? GOLD : LIME, 2.4, 0.8);
    pen.restore();

    // Bats fly under the ball, so that it can always be seen.
    game.bats.forEach((bat, i) => {
      pen.save();
      pen.translate(bat.x, bat.y);
      drawBat(pen, this.time * 13 + i, bat.sorted);
      pen.restore();
    });
    for (const side of [0, 1] as const) {
      const x = side ? mirror(31) : 31;
      pen.save();
      pen.globalAlpha = game.helpers[side] || this.punches[side]! > 0 ? 1 : 0.22;
      pen.translate(x, 806 - this.punches[side]! * 14);
      (side ? drawCat : drawMouse)(pen, this.punches[side]!);
      pen.restore();
    }
    // The verger looks out of his window.
    pen.save();
    pen.beginPath();
    pen.arc(385, 296, 21, 0, TAU);
    pen.fillStyle = GOLD;
    pen.fill();
    pen.lineWidth = 3;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.clip();
    pen.translate(385, 302 - Math.min(1, this.verger * 3) * 3);
    pen.scale(0.8, 0.8);
    drawVerger(pen, this.verger > 0 ? Math.abs(Math.sin(this.time * 14)) : 0);
    pen.restore();

    BELLS.forEach((bell, i) => {
      pen.save();
      pen.translate(bell.x, bell.y);
      drawBell(pen, i, this.knocks[i]!, this.knocks[i]! > 0 || (job === 'bells' && blink));
      pen.restore();
    });
    for (const side of [0, 1]) {
      if (this.slings[side]! <= 0) continue;
      const at = (spot: Spot): Spot => (side ? { x: mirror(spot.x), y: spot.y } : spot);
      const [top, tip] = SLING.map(at) as [Spot, Spot];
      const push = this.slings[side]! * (side ? -9 : 9);
      pen.beginPath();
      pen.moveTo(top.x, top.y);
      pen.quadraticCurveTo((top.x + tip.x) / 2 + push * 2, (top.y + tip.y) / 2 - Math.abs(push), tip.x, tip.y);
      pen.strokeStyle = WHITE;
      pen.lineWidth = 5;
      pen.stroke();
    }
    this.panels(pen, game, blink);
    this.plunger(pen, pull);
    for (const ball of world.balls) if (ball.wire === null && ball.held <= 0) this.ball(pen, ball.x, ball.y, 5);
    for (const flipper of world.flippers) {
      pen.save();
      pen.translate(flipper.x, flipper.y);
      if (flipper.side) pen.scale(-1, 1);
      pen.rotate(flipper.angle);
      const shape = (p: Pen) => {
        p.arc(0, 0, FLIPPER.thick, Math.PI / 2 - 0.04, -Math.PI / 2 + 0.04);
        p.arc(FLIPPER.long, 0, FLIPPER.thin, -Math.PI / 2 + 0.04, Math.PI / 2 - 0.04);
        p.closePath();
      };
      pen.save();
      pen.translate(3, 6);
      pen.beginPath();
      shape(pen);
      pen.fillStyle = 'rgb(53 16 63 / 30%)';
      pen.fill();
      pen.restore();
      print(pen, shape, WHITE, 3, 0);
      pen.beginPath();
      pen.moveTo(8, 0);
      pen.lineTo(FLIPPER.long - 6, 0);
      pen.strokeStyle = TANGERINE;
      pen.lineWidth = 5;
      pen.stroke();
      pen.beginPath();
      pen.arc(0, 0, 4, 0, TAU);
      pen.fillStyle = INK;
      pen.fill();
      pen.restore();
    }
    pen.drawImage(this.wire!, 0, 0, WIDE, TALL);
    for (const ball of world.balls) if (ball.wire !== null) this.ball(pen, ball.x, ball.y, 11);
    pen.drawImage(this.apron!, 0, 0, WIDE, TALL);
    text(pen, game.again ? 'ONE MORE GO' : game.safe > 0 && game.stage === 'playing' ? 'BALL SAVED' : `BALL ${game.ball}`, 232, 888, 17, game.again || (game.safe > 0 && blink && game.stage === 'playing') ? LIME : WHITE);
    for (const pop of this.pops) {
      const t = pop.age / pop.long;
      pen.save();
      pen.globalAlpha = Math.min(1, (1 - t) * 3);
      pen.translate(pop.x, pop.y - (this.calm ? 0 : t * 26));
      const big = this.calm ? 1 : Math.min(1, 0.5 + pop.age * 6);
      pen.scale(big, big);
      pen.font = `${pop.size}px ${FONT}`;
      const wide = pen.measureText(pop.words).width;
      if (wide > 400) pen.scale(400 / wide, 400 / wide);
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.lineJoin = 'round';
      pen.lineWidth = pop.size * 0.3;
      pen.strokeStyle = INK;
      pen.strokeText(pop.words, 0, 0);
      pen.fillStyle = pop.colour;
      pen.fillText(pop.words, 0, 0);
      pen.restore();
    }
  }

  private arrow(pen: Pen, x: number, y: number, lit: boolean, colour: string): void {
    if (lit) this.shine(pen, x, y, 34);
    print(pen, (p) => {
      p.moveTo(x, y - 13);
      p.lineTo(x + 12, y + 8);
      p.lineTo(x, y + 3);
      p.lineTo(x - 12, y + 8);
      p.closePath();
    }, lit ? WHITE : colour, 2.6, lit ? 0 : 1);
  }
  private round(pen: Pen, words: string, x: number, y: number, r: number, lit: boolean, size: number): void {
    if (lit) this.shine(pen, x, y, r * 2.4);
    print(pen, (p) => p.arc(x, y, r, 0, TAU), lit ? '#fff6a8' : '#a02d6c', 2.4, 0);
    text(pen, words, x, y + 1, size, lit ? INK : '#ffd9e5');
  }
  private lamps(pen: Pen, game: Game, blink: boolean): void {
    const { job } = game;
    // The tower: gold where it has been put right, blinking where it has not.
    WINDOWS.forEach(({ x, y }, i) => {
      const now = i === game.floor && game.stage !== 'over';
      const lit = i < game.floor || (now && blink);
      if (lit) this.shine(pen, x, y, 34, 0.8);
      print(pen, (p) => {
        p.moveTo(x - 32, y + 14);
        p.lineTo(x - 32, y - 4);
        p.quadraticCurveTo(x, y - 24, x + 32, y - 4);
        p.lineTo(x + 32, y + 14);
        p.closePath();
      }, lit ? (now ? WHITE : GOLD) : '#0a6f70', 2.4, 0);
      text(pen, SHORT[i]!, x, y + 3, i === 6 ? 19 : 17, lit ? INK : MINT);
    });
    const door = !game.asked && game.stage !== 'over';
    this.arrow(pen, 135, 462, blink && (job === 'stairs' || game.last || game.merrily || door), LIME);
    this.arrow(pen, 33, 458, blink && (job === 'laps' || job === 'key'), LIME);
    this.arrow(pen, 431, 458, blink && job === 'laps', LIME);
    this.arrow(pen, 385, 462, blink && door, LIME);
    game.high.forEach((lit, i) => this.round(pen, 'HIGH'[i]!, 203 + i * 38, 184, 12, lit, 17));
    LETTERS.forEach((letter, i) => this.round(pen, letter, i < 4 ? 86 : mirror(86), PANEL_TOP + PANEL * ((i % 4) + 0.5), 11, game.panels[i]! || (job === 'panels' && blink), 16));
    [2, 3, 4, 5].forEach((times, i) => this.round(pen, `×${times}`, 178 + i * 36, 742 + (i === 1 || i === 2 ? 8 : 0), 13, game.times === times, 15));
  }
  private panels(pen: Pen, game: Game, blink: boolean): void {
    for (let i = 0; i < 8; i++) {
      const down = game.panels[i];
      const y = PANEL_TOP + (i % 4) * PANEL;
      const x = i < 4 ? PANEL_LEFT - 9 : PANEL_RIGHT;
      const shift = this.bangs[i]! * (i < 4 ? -3 : 3);
      print(pen, (p) => p.rect(x + shift, y + 2, 9, PANEL - 4), down ? '#8d1238' : game.job === 'panels' && blink ? LIME : WHITE, 2, 0);
    }
  }
  private plunger(pen: Pen, pull: number): void {
    const top = START.y + BALL + 2 + pull * 34;
    pen.fillStyle = '#e9ecf5';
    pen.fillRect(START.x - 3, top, 6, 80);
    pen.strokeStyle = '#e9ecf5';
    pen.lineWidth = 2.6;
    pen.beginPath();
    const coils = 7;
    for (let i = 0; i <= coils; i++) pen.lineTo(START.x + (i % 2 ? 11 : -11), top + 9 + ((TALL - top - 9) / coils) * i);
    pen.stroke();
    print(pen, (p) => p.rect(START.x - 12, top, 24, 8), TANGERINE, 2.4, 0);
  }
  private ball(pen: Pen, x: number, y: number, high: number): void {
    pen.beginPath();
    pen.ellipse(x + high * 0.8, y + high, BALL, BALL * 0.95, 0, 0, TAU);
    pen.fillStyle = 'rgb(53 16 63 / 35%)';
    pen.fill();
    const shade = pen.createRadialGradient(x - 4, y - 5, 1, x, y, BALL);
    shade.addColorStop(0, '#ffffff');
    shade.addColorStop(0.35, '#dfe4f2');
    shade.addColorStop(0.72, '#8c93b4');
    shade.addColorStop(0.9, '#4a4370');
    shade.addColorStop(1, '#c78fb9');
    pen.beginPath();
    pen.arc(x, y, BALL, 0, TAU);
    pen.fillStyle = shade;
    pen.fill();
    pen.lineWidth = 1.6;
    pen.strokeStyle = INK;
    pen.stroke();
  }
}

/** The picture behind the glass: Gloria, her ropes and the choir. Drawn 560 by 520. */
export function drawBackdrop(pen: Pen, open: number): void {
  pen.fillStyle = TANGERINE;
  pen.fillRect(0, 0, 560, 520);
  pen.fillStyle = '#ff6d3a';
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    pen.beginPath();
    pen.moveTo(280, 250);
    pen.lineTo(280 + Math.cos(a) * 700, 250 + Math.sin(a) * 700);
    pen.lineTo(280 + Math.cos(a + TAU / 40) * 700, 250 + Math.sin(a + TAU / 40) * 700);
    pen.fill();
  }
  for (const [x, y, r, colour] of [[70, 90, 26, WHITE], [494, 130, 30, WHITE], [120, 220, 14, GOLD], [452, 262, 16, GOLD], [40, 300, 12, WHITE], [520, 330, 12, WHITE]] as const) star(pen, x, y, r, colour);
  print(pen, (p) => {
    p.moveTo(-20, 540);
    p.lineTo(-20, 452);
    p.quadraticCurveTo(280, 376, 580, 452);
    p.lineTo(580, 540);
    p.closePath();
  }, WHITE, 4, 3);
  for (let i = 0; i < 6; i++) {
    const x = [58, 122, 186, 374, 438, 502][i]!;
    pen.save();
    pen.translate(x, 424 - Math.sin(((x - 280) / 300) * Math.PI * 0.5 + Math.PI / 2) * 16);
    pen.scale(1.36, 1.36);
    drawSinger(pen, i, Math.abs(Math.sin(open + i * 0.9)));
    pen.restore();
  }
}
