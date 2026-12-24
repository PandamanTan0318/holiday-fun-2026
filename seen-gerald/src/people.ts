import { box, HAIR, INK, PAINT, rod, round, shape, SKIN, SNOW, stroke, type Pen } from './ink';
import { hides, type Costume, type Item, type Look, type Pattern } from './looks';

/** Room around somebody's feet: to each side, above, and below. */
export const REACH = { side: 42, up: 112, down: 8 } as const;

export interface Pose {
  readonly bust?: boolean;
  readonly skates?: boolean;
  /** Nothing below the coat, for whoever is on a horse. */
  readonly seated?: boolean;
  readonly arms?: 'up' | 'down';
}

/** Somebody with their feet at the origin. */
export function drawPerson(pen: Pen, look: Look, pose: Pose = {}): void {
  pen.save();
  if (look.build === 'child') pen.scale(0.78, 0.78);
  if (look.costume) drawCostume(pen, look, look.costume, pose);
  else drawClothed(pen, look, pose);
  pen.restore();
}

function legs(pen: Pen, colour: string, { skates, seated }: Pose): void {
  if (seated) {
    rod(pen, 'M3-10q9 2 8 12', colour, 5);
    return;
  }
  rod(pen, 'M-5-12V-2M5-12V-2', colour, 4.5);
  shape(pen, 'M-9.5 0q-.5-4.5 4-4.5t3.5 4.5zM2 0q-.5-4.5 4-4.5t3.5 4.5z', INK, 0.8);
  if (skates) stroke(pen, 'M-11 3h11M1 3h11', '#7f93ab', 1.8);
}

function coatShape(look: Look): string {
  const half = look.build === 'stout' ? 14.5 : 10.5;
  return `M-7-39C${-half - 1}-37 ${-half - 1.5}-22 ${-half}-10Q0-6.5 ${half}-10C${half + 1.5}-22 ${half + 1}-37 7-39Z`;
}

function patterned(pen: Pen, outline: string, coat: string, pattern: Pattern): void {
  shape(pen, outline, coat, 0);
  if (pattern !== 'plain') {
    pen.save();
    pen.clip(new Path2D(outline));
    const second = coat === PAINT.white ? PAINT.red : coat === PAINT.yellow ? '#fffaf0' : '#fff3dc';
    if (pattern === 'stripes') for (let y = -36; y < -4; y += 7) box(pen, -20, y, 40, 3, second, 0);
    if (pattern === 'checks') {
      pen.globalAlpha = 0.6;
      for (let y = -36; y < -4; y += 8) box(pen, -20, y, 40, 3.4, second, 0);
      for (let x = -17; x < 20; x += 8) box(pen, x, -40, 3.4, 40, second, 0);
      pen.globalAlpha = 1;
    }
    if (pattern === 'dots') for (let row = 0; row < 5; row++) for (let i = -2; i <= 2; i++) round(pen, i * 7.5 + (row % 2) * 3.7, -35 + row * 6.6, 1.9, 1.9, second, 0);
    pen.restore();
  }
  shape(pen, outline, null);
}

function arms(pen: Pen, look: Look, coat: string, mitten: string, { arms: way }: Pose): void {
  const wide = look.build === 'stout' ? 14 : 10.5;
  if (way === 'up') {
    rod(pen, `M${-wide + 2}-33L${-wide - 6}-48M${wide - 2}-33L${wide + 6}-48`, coat, 5);
    for (const side of [-1, 1]) round(pen, side * (wide + 7), -50, 3.2, 3.2, mitten, 1.2);
    return;
  }
  rod(pen, `M${-wide + 1}-33Q${-wide - 4}-27 ${-wide - 2}-19`, coat, 5);
  round(pen, -wide - 2, -17, 3.2, 3.2, mitten, 1.2);
  if (look.holds) {
    rod(pen, `M${wide - 1}-33Q${wide + 2}-26 ${wide + 3}-25`, coat, 5);
  } else {
    rod(pen, `M${wide - 1}-33Q${wide + 4}-27 ${wide + 2}-19`, coat, 5);
    round(pen, wide + 2, -17, 3.2, 3.2, mitten, 1.2);
  }
}

function drawClothed(pen: Pen, look: Look, pose: Pose): void {
  const coat = PAINT[look.coat];
  const hair = HAIR[look.hairColour];
  const skin = SKIN[look.skin]!;
  const shown = hides(look.hat, look.hair) ? null : look.hair;
  const behind = look.holds && BEHIND.has(look.holds);
  const wide = look.build === 'stout' ? 14 : 10.5;
  if (behind) holding(pen, look.holds, wide + 3, -25);
  if (!pose.bust) legs(pen, PAINT[look.trousers], pose);
  if (shown === 'long') shape(pen, 'M-10-50C-15-40-13-34-12-30Q0-26 12-30C13-34 15-40 10-50Z', hair);
  patterned(pen, coatShape(look), coat, look.pattern);
  if (look.hat === 'santa' && look.coat === 'red' && look.pattern === 'plain') {
    // The full outfit.
    rod(pen, `M${-wide + 0.5}-10.5Q0-7.5 ${wide - 0.5}-10.5`, '#fff', 3);
    box(pen, -wide + 0.5, -23, wide * 2 - 1, 3.5, INK, 0);
    box(pen, -2.5, -24, 5, 5.5, PAINT.yellow, 1);
  } else if (look.pattern === 'plain') {
    for (const y of [-29, -22, -15]) round(pen, 0, y, 1.1, 1.1, INK, 0);
  }
  arms(pen, look, coat, look.scarf ? PAINT[look.scarf] : PAINT[look.trousers], pose);
  if (look.scarf) {
    rod(pen, 'M-6.5-38Q0-34.5 6.5-38', PAINT[look.scarf], 4.2);
    rod(pen, 'M-4-36l-1.5 10', PAINT[look.scarf], 3.6);
  }
  if (shown === 'bun') round(pen, 0, -60, 5, 4.6, hair);
  if (shown === 'plaits') for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) round(pen, side * (10.5 + i * 0.6), -42 + i * 4.6, 2.8, 2.8, hair, 1.1);
    round(pen, side * 12.2, -29.5, 1.8, 1.8, PAINT.red, 0.8);
  }
  if (shown === 'curly') for (const [x, y] of [[-10, -46], [-10.5, -52], [-7, -57], [0, -59], [7, -57], [10.5, -52], [10, -46]] as const) round(pen, x, y, 4.2, 4.2, hair, 1.2);
  if (look.hat !== 'headscarf') for (const side of [-1, 1]) round(pen, side * 9.5, -46.5, 2.2, 2.6, skin, 1.1);
  round(pen, 0, -47.5, 9.7, 9.7, skin);
  if (shown === 'curly') for (const x of [-6, 0, 6]) round(pen, x, -55.5 + Math.abs(x) * 0.2, 3.8, 3.2, hair, 0);
  else if (shown && shown !== 'bald') shape(pen, 'M-9.7-47C-10.5-62 10.5-62 9.7-47Q7-53.5 0-54Q-6-53.5-9.7-47Z', hair, 1.2);
  face(pen, look, hair);
  hat(pen, look);
  if (look.holds && !behind) holding(pen, look.holds, wide + 3, -25);
  if (look.holds && pose.arms !== 'up') round(pen, wide + 4, -24, 3.2, 3.2, look.scarf ? PAINT[look.scarf] : PAINT[look.trousers], 1.2);
}

function face(pen: Pen, look: Look, hair: string): void {
  pen.globalAlpha = 0.5;
  round(pen, -5.8, -43.5, 2.1, 1.5, '#ef7e74', 0);
  round(pen, 5.8, -43.5, 2.1, 1.5, '#ef7e74', 0);
  pen.globalAlpha = 1;
  if (look.face === 'beard') shape(pen, 'M-9.5-46C-10-33-4-31 0-30.5C4-31 10-33 9.5-46Q5-41.5 0-42.5Q-5-41.5-9.5-46Z', hair, 1.2);
  for (const side of [-1, 1]) round(pen, side * 3.5, -48, 1.15, 1.5, INK, 0);
  if (look.glasses) {
    for (const side of [-1, 1]) round(pen, side * 3.7, -48, 3.4, 3.4, 'rgb(255 255 255 / 45%)', 1.3);
    stroke(pen, 'M-.6-48.5h1.2', INK, 1.3);
  }
  if (look.face === 'none') stroke(pen, 'M-2.2-41.5Q0-39.8 2.2-41.5', INK, 1.1);
  else shape(pen, 'M0-43.5C2-45.5 6-44.5 8-41.5C5-41 2-41 0-42.2C-2-41-5-41-8-41.5C-6-44.5-2-45.5 0-43.5Z', hair, 1.1);
  round(pen, 0, -45.3, 1.5, 1.2, '#e98a72', 0);
}

/** Round the face, with a hole for it. */
const SCARF = 'M0-61C-15-61-13-44-7-36.5Q0-33 7-36.5C13-44 15-61 0-61ZM0-55.5C8-55.5 9-45 5-39.5Q0-37.5-5-39.5C-9-45-8-55.5 0-55.5Z';

function hat(pen: Pen, look: Look): void {
  const colour = PAINT[look.hatColour];
  switch (look.hat) {
    case 'bobble':
      shape(pen, 'M-10-52C-10-66 10-66 10-52Z', colour);
      shape(pen, 'M-11-54.5Q0-57 11-54.5V-50.5Q0-53 -11-50.5Z', '#fff7e6', 1.3);
      round(pen, 0, -64.5, 3.6, 3.6, '#fff7e6', 1.3);
      return;
    case 'top':
      shape(pen, 'M-8-54L-9-74Q0-76.5 9-74L8-54Z', INK);
      shape(pen, 'M-14-54Q0-50.5 14-54Q0-58-14-54Z', INK);
      shape(pen, 'M-8.2-57L-8.5-61Q0-59 8.5-61L8.2-57Q0-55-8.2-57Z', colour === PAINT.black ? PAINT.red : colour, 0);
      return;
    case 'bowler':
      shape(pen, 'M-9-54C-10-69 10-69 9-54Z', '#6b4a35');
      shape(pen, 'M-14-55Q0-50 14-55Q9-52.5 0-52.5T-14-55Z', '#6b4a35');
      box(pen, -9, -58, 18, 2.6, INK, 0);
      return;
    case 'beret':
      shape(pen, 'M-9.5-53C-17-57-9-64 2-63C15-62 15-54 9.5-53Q0-56-9.5-53Z', colour);
      stroke(pen, 'M1-63l1-3', INK, 1.8);
      return;
    case 'earmuffs':
      stroke(pen, 'M-10-48C-10-62 10-62 10-48', INK, 2.6);
      for (const side of [-1, 1]) round(pen, side * 10.5, -47, 3.8, 4.6, colour);
      return;
    case 'santa':
      shape(pen, 'M-10-53C-9-68 4-73 14-62Q15-59 13-58Q9-61 7-60Q9-56 10-53Z', PAINT.red);
      rod(pen, 'M-9.5-53.5Q0-56 9.5-53.5', '#fff', 3.6);
      round(pen, 13.5, -57, 3.2, 3.2, '#fff', 1.2);
      return;
    case 'chef':
      shape(pen, 'M-8-53L-8.5-61C-16-62-13-74-5-71C-3-77 5-77 6-71C14-73 15-62 8.5-61L8-53Q0-55-8-53Z', '#fff');
      stroke(pen, 'M-4-61v4M0-61.5v4M4-61v4', '#b9c6d6', 1.1);
      return;
    case 'headscarf':
      pen.fillStyle = colour;
      pen.fill(new Path2D(SCARF), 'evenodd');
      stroke(pen, SCARF, INK, 1.3);
      for (const [x, y] of [[-9, -52], [9, -52], [-6, -58], [6, -58]] as const) round(pen, x, y, 1, 1, '#fff7e6', 0);
      shape(pen, 'M0-36l-6 5M0-36l6 5', null, 2.4);
      return;
    case 'antlers':
      rod(pen, 'M-5-56Q-9-62-8-70M-8.5-64l-6-3M5-56Q9-62 8-70M8.5-64l6-3', '#a8713f', 2.4);
      stroke(pen, 'M-9.5-51C-9-61 9-61 9.5-51', PAINT.red, 2.6);
      return;
    case 'fur':
      shape(pen, 'M-12-51C-15-66-6-68 0-67C6-68 15-66 12-51Q0-56-12-51Z', '#8d6a4d');
      for (const side of [-1, 1]) shape(pen, `M${side * 9}-52q${side * 6} 1 ${side * 4} 11q${side * -5} 1 ${side * -4.5}-9z`, '#8d6a4d');
      stroke(pen, 'M-8-63l2 3M-1-64l1 3M7-63l-2 3M-10-57l3 1M10-57l-3 1', '#5e432f', 1.2);
  }
}

/** Big things go behind whoever has them. */
const BEHIND: ReadonlySet<Item> = new Set(['tree', 'skis', 'ladder', 'sack', 'balloon', 'umbrella', 'sledge']);

/** Something held in a hand at (x, y). */
function holding(pen: Pen, item: Item, x: number, y: number): void {
  pen.save();
  pen.translate(x, y);
  switch (item) {
    case 'tree':
      pen.rotate(0.12);
      rod(pen, 'M0 24V-6', '#8a5a34', 3.5);
      for (const [top, half, foot] of [[-22, 17, 12], [-40, 14, -8], [-56, 10, -28]] as const) shape(pen, `M0 ${top}L${half} ${foot}Q0 ${foot + 4} ${-half} ${foot}Z`, '#2c7d55');
      break;
    case 'balloon':
      stroke(pen, 'M0 0Q6-20 1-36', INK, 1);
      shape(pen, 'M1-36C-14-46-11-66 2-66S17-46 1-36Z', PAINT.red);
      stroke(pen, 'M-5-55q1-6 6-7', '#ffd9d0', 2.2);
      break;
    case 'skis':
      pen.rotate(0.1);
      rod(pen, 'M-3 24V-52Q-3-57-7-58M4 24V-52Q4-57 0-58', PAINT.yellow, 3.2);
      break;
    case 'trombone':
      rod(pen, 'M-13-13H14Q19-13 19-9.5T14-6H-8', '#f2b632', 1.8);
      shape(pen, 'M14-19Q24-20 27-25V-1Q24-6 14-7Z', '#f2b632', 1.3);
      break;
    case 'pretzel':
      rod(pen, 'M-4-1C-12-16 8-16 4-6C1 1-6-2-4-8C-2-14 12-14 6-1', '#b8692c', 2.8);
      break;
    case 'goose':
      shape(pen, 'M-9 0C-8 10 10 11 16-1Q8-3 5-6L4-20Q5-28-1-27Q-5-26-4-20L-3-8Q-9-6-9 0Z', '#fff');
      shape(pen, 'M-4-24l-8 2 8 2z', PAINT.orange, 1);
      round(pen, -1, -24, 1, 1, INK, 0);
      stroke(pen, 'M2 1q6 3 10-1', INK, 1);
      break;
    case 'teddy':
      for (const side of [-1, 1]) round(pen, side * 4.5, -14, 2.6, 2.6, '#b5793f', 1.1);
      round(pen, 0, 1, 6, 7, '#b5793f', 1.2);
      round(pen, 0, -9.5, 6, 5.5, '#b5793f', 1.2);
      round(pen, 0, -8, 2.4, 1.9, '#ecc794', 0.8);
      for (const side of [-1, 1]) round(pen, side * 2.4, -11, 0.8, 0.8, INK, 0);
      break;
    case 'umbrella':
      stroke(pen, 'M0 6V-46', INK, 2);
      shape(pen, 'M-25-42C-22-68 22-68 25-42Q19-47 13-42Q6-47 0-42Q-6-47-13-42Q-19-47-25-42Z', PAINT.purple);
      stroke(pen, 'M-13-42Q-10-56 0-61Q10-56 13-42', INK, 1.1);
      break;
    case 'fish':
      shape(pen, 'M-2 4Q-9-8 0-20Q9-8 2 4L8 11Q0 8-8 11Z', '#7fb8d4');
      round(pen, 2, -14, 1.2, 1.2, INK, 0);
      stroke(pen, 'M-4-8q4 3 8 0M-3-3q3 3 6 0', INK, 0.9);
      break;
    case 'sausage':
      shape(pen, 'M-8-4Q0 3 9-4V-9H-8Z', '#f3cf90', 1.2);
      rod(pen, 'M-12-9Q0-3 13-10', '#a8452c', 4);
      stroke(pen, 'M-8-9q2-3 4 0t4 0 4-1', PAINT.yellow, 1.3);
      break;
    case 'ladder':
      pen.rotate(0.16);
      rod(pen, 'M-5 26V-62M7 26V-62M-5-54H7M-5-42H7M-5-30H7M-5-18H7M-5-6H7M-5 6H7M-5 18H7', '#d8a15a', 2.2);
      break;
    case 'yarn':
      shape(pen, 'M-10-6h13v13q-6 3-13 0z', PAINT.green, 1.2);
      stroke(pen, 'M-8-3h9M-8 0h9M-8 3h9', '#bfe3c8', 1.1);
      stroke(pen, 'M-14-14L4-5M8-15L-8-5', '#8c97ad', 1.7);
      stroke(pen, 'M3 5q6 8 10 5', PAINT.green, 1.3);
      round(pen, 15, 8, 5.5, 5.5, PAINT.green, 1.2);
      stroke(pen, 'M11 6q5-3 8 3M12 11q3-5 7-4', INK, 0.8);
      break;
    case 'lantern':
      stroke(pen, 'M0-3v6', INK, 1.6);
      box(pen, -5.5, 3, 11, 13, '#ffe58a', 1.4);
      shape(pen, 'M-7 4L0-2 7 4Z', INK, 1);
      box(pen, -6.5, 15, 13, 2.5, INK, 0);
      shape(pen, 'M0 14q-3.5-3 0-8q3.5 5 0 8z', PAINT.orange, 0);
      break;
    case 'cake':
      box(pen, -11, -7, 23, 9, PAINT.pink, 1.3);
      shape(pen, 'M-11-7h23v3q-3 4-5 0t-6 0-6 0-6 0z', '#fff', 1);
      stroke(pen, 'M-14 3h29', INK, 2.4);
      for (const at of [-7, -2, 3, 8]) {
        stroke(pen, `M${at}-7v-6`, PAINT.blue, 1.6);
        round(pen, at, -15, 1.3, 2, PAINT.yellow, 0.6);
      }
      break;
    case 'scissors':
      pen.rotate(0.35);
      shape(pen, 'M-1-4L-8-42Q-3-44 2-8ZM1-4L10-42Q5-45-2-8Z', '#c9d4e2', 1.3);
      for (const side of [-1, 1]) {
        round(pen, side * 5, 3, 4.2, 5, null, 3.8);
        pen.strokeStyle = PAINT.red;
        pen.lineWidth = 1.8;
        pen.stroke();
      }
      break;
    case 'sledge':
      pen.rotate(-0.12);
      rod(pen, 'M10 24V-24Q10-31 4-31M0 24V-24Q0-31-6-31', '#8a5a34', 2.2);
      for (const at of [-18, -7, 4, 15]) box(pen, -3, at, 16, 6, PAINT.red, 1.2);
      break;
    case 'cat':
      shape(pen, 'M-7 5Q-9-8-5-12L-6-20L-1-16H4L9-20L8-12Q12-6 9 5Q1 9-7 5Z', '#59607a');
      stroke(pen, 'M9 4q9 0 7-9', INK, 4);
      stroke(pen, 'M9 4q9 0 7-9', '#59607a', 2);
      for (const at of [-2, 5]) round(pen, at, -11, 1.2, 1.5, '#ffe58a', 0);
      stroke(pen, 'M.5-7.5h2', PAINT.pink, 1.4);
      break;
    case 'baguette':
      rod(pen, 'M-7 9L9-27', '#d99a4e', 5.5);
      stroke(pen, 'M-3-3l4 2M1-11l4 2M5-19l4 2', '#f7d9a4', 1.4);
      break;
    case 'sack':
      shape(pen, 'M-4-6C-14-10-20 6-12 22Q4 29 18 22C27 6 18-10 6-8Q8-14 4-15Q-3-15-4-6Z', '#b0773f');
      stroke(pen, 'M-5-6q6 3 11-1', PAINT.yellow, 2.4);
      break;
    case 'present':
      box(pen, -9, -12, 19, 16, PAINT.blue);
      box(pen, -1.5, -12, 4, 16, PAINT.yellow, 0);
      box(pen, -9, -6, 19, 3.5, PAINT.yellow, 0);
      shape(pen, 'M.5-12Q-8-20-8-14T.5-12Q9-20 9-14T.5-12Z', PAINT.yellow, 1.1);
      break;
    case 'cane':
      rod(pen, 'M0 8V-14Q0-21 6-21T12-14', '#fff', 3.4);
      stroke(pen, 'M-1.5 4l3-2M-1.5-3l3-2M-1.5-10l3-2M2-19l2 2M9-19l1 2', PAINT.red, 1.8);
      break;
    case 'mug':
      stroke(pen, 'M6-5q6-1 5 4t-6 3', INK, 2.2);
      shape(pen, 'M-6-9H7L6 4Q0 6-5 4Z', PAINT.red, 1.3);
      stroke(pen, 'M-2-13q-3-3 0-6M3-13q-3-3 0-6', '#93a4bb', 1.3);
  }
  pen.restore();
}

function drawCostume(pen: Pen, look: Look, costume: Costume, pose: Pose): void {
  const skin = SKIN[look.skin]!;
  const hair = HAIR[look.hairColour];
  const wide = 15;
  const behind = look.holds && BEHIND.has(look.holds);
  if (behind) holding(pen, look.holds, wide + 3, -25);
  const trousers = ({ gingerbread: '#b9743a', penguin: PAINT.orange, nutcracker: PAINT.white, angel: PAINT.white, star: PAINT.yellow, tree: '#7a4a2c', snowman: '#fff', pudding: '#6f4327', present: PAINT.green } as const)[costume];
  const visage = (r = 9): void => {
    round(pen, 0, -47, r, r, skin, 1.3);
    face(pen, look, hair);
  };
  const limbs = (colour: string, mitten: string): void => arms(pen, { ...look, build: 'stout' }, colour, mitten, pose);
  switch (costume) {
    case 'snowman':
      legs(pen, trousers, pose);
      round(pen, 0, -21, 18, 17, '#fff');
      limbs('#fff', PAINT.red);
      round(pen, 0, -47, 14, 13.5, '#fff');
      visage(9.5);
      shape(pen, 'M-1-46.5L11-43.5L0-43Z', PAINT.orange, 1);
      shape(pen, 'M-8-58L-7-72H7L8-58Z', INK);
      stroke(pen, 'M-13-58.5H13', INK, 3);
      rod(pen, 'M-9-35Q0-31 9-35M-5-33l-2 10', PAINT.red, 4);
      for (const y of [-22, -14]) round(pen, 0, y, 1.8, 1.8, INK, 0);
      break;
    case 'gingerbread':
      legs(pen, trousers, pose);
      shape(pen, 'M-9-38C-18-30-15-12-14-9Q0-4 14-9C15-12 18-30 9-38Z', '#b9743a');
      limbs('#b9743a', '#b9743a');
      round(pen, 0, -47.5, 14, 13.5, '#b9743a');
      visage();
      stroke(pen, 'M-13-13q3-4 6.5 0t6.5 0 6.5 0 6.5 0M-10-57q3-4 5 0t5 0 5 0 5 0', '#fff', 1.8);
      for (const y of [-29, -21]) round(pen, 0, y, 2.4, 2.4, PAINT.red, 1);
      break;
    case 'tree':
      legs(pen, trousers, pose);
      shape(pen, 'M0-44L24-9Q0-1-24-9Z', '#2c7d55');
      shape(pen, 'M0-62L20-28Q0-20-20-28Z', '#2c7d55');
      limbs('#2c7d55', PAINT.yellow);
      shape(pen, 'M0-88L17-46Q0-34-17-46Z', '#2c7d55');
      visage(8.5);
      for (const [x, y, colour] of [[-13, -14, 'red'], [-3, -10, 'yellow'], [9, -14, 'pink'], [-10, -29, 'yellow'], [10, -30, 'blue'], [0, -25, 'red'], [-4, -67, 'pink'], [4, -63, 'yellow']] as const) round(pen, x, y, 2.2, 2.2, PAINT[colour], 0.8);
      star(pen, 0, -88, 7);
      break;
    case 'nutcracker':
      legs(pen, trousers, pose);
      shape(pen, 'M-9-39C-15-34-13-18-13-11H13C13-18 15-34 9-39Z', PAINT.red);
      stroke(pen, 'M-8-34H8M-9-28H9M-10-22H10', PAINT.yellow, 2);
      limbs(PAINT.red, '#fff');
      for (const side of [-1, 1]) round(pen, side * 12.5, -36, 5, 3, PAINT.yellow, 1.1);
      round(pen, 0, -47, 10, 10, hair);
      visage();
      if (look.face === 'none') shape(pen, 'M-4-41.5h8v4h-8z', '#fff', 1);
      shape(pen, 'M-9.5-53L-11-76Q0-80 11-76L9.5-53Q0-56-9.5-53Z', INK);
      stroke(pen, 'M-9-57Q0-60 9-57', PAINT.yellow, 2.4);
      round(pen, 0, -67, 3.2, 3.8, PAINT.yellow, 0);
      break;
    case 'penguin':
      legs(pen, trousers, pose);
      shape(pen, 'M-12-52C-22-34-20-10-14-8Q0-3 14-8C20-10 22-34 12-52Z', INK);
      round(pen, 0, -20, 11, 13, '#fff', 0);
      limbs(INK, INK);
      round(pen, 0, -48, 14, 13.5, INK);
      visage(9.5);
      shape(pen, 'M-6-60Q0-65 6-60L0-54.5Z', PAINT.orange, 1);
      for (const side of [-1, 1]) round(pen, side * 6.5, -61.5, 2, 2, '#fff', 0.8);
      break;
    case 'pudding':
      legs(pen, trousers, pose);
      round(pen, 0, -30, 23, 22, '#6f4327');
      for (const [x, y] of [[-14, -20], [-6, -13], [7, -15], [15, -23], [-18, -30], [18, -32]] as const) round(pen, x, y, 1.6, 1.6, INK, 0);
      limbs('#6f4327', PAINT.red);
      shape(pen, 'M-20-42C-19-66 19-66 20-42Q17-34 14-40Q12-30 8-36Q2-28-3-35Q-8-29-11-38Q-17-34-20-42Z', '#fff');
      visage(8.5);
      shape(pen, 'M-1-62q-10-8-13 0q7 5 13 0q10-8 13 0q-7 5-13 0z', PAINT.green, 1.1);
      round(pen, -1, -63, 2.8, 2.8, PAINT.red, 1);
      break;
    case 'angel':
      for (const side of [-1, 1]) shape(pen, `M${side * 5}-34C${side * 16}-58 ${side * 33}-52 ${side * 30}-36Q${side * 31}-26 ${side * 22}-24Q${side * 14}-20 ${side * 5}-26Z`, '#dff0fb');
      legs(pen, trousers, pose);
      shape(pen, 'M-7-39C-12-34-17-12-17-7Q0-2 17-7C17-12 12-34 7-39Z', '#fff');
      stroke(pen, 'M-15.5-11.5Q0-7 15.5-11.5', PAINT.yellow, 2.4);
      limbs('#fff', skin);
      round(pen, 0, -48.5, 11, 10.5, hair);
      visage();
      pen.beginPath();
      pen.ellipse(0, -65, 10, 3.4, 0, 0, Math.PI * 2);
      pen.strokeStyle = INK;
      pen.lineWidth = 4;
      pen.stroke();
      pen.strokeStyle = PAINT.yellow;
      pen.lineWidth = 2;
      pen.stroke();
      break;
    case 'present':
      legs(pen, trousers, pose);
      box(pen, -18, -40, 36, 32, PAINT.green);
      box(pen, -3.5, -40, 7, 32, PAINT.red, 0);
      box(pen, -18, -27, 36, 6, PAINT.red, 0);
      box(pen, -18, -40, 36, 32, null);
      limbs(PAINT.green, PAINT.red);
      round(pen, 0, -48, 10.5, 10.5, hair);
      visage();
      shape(pen, 'M0-57Q-15-70-15-59T0-57Q15-70 15-59T0-57Z', PAINT.red, 1.3);
      break;
    case 'star':
      legs(pen, trousers, pose);
      limbs(PAINT.yellow, PAINT.orange);
      star(pen, 0, -41, 32);
      visage(9.5);
  }
  if (look.holds) {
    if (!behind) holding(pen, look.holds, wide + 3, -25);
    if (pose.arms !== 'up') round(pen, wide + 3, -24, 3.2, 3.2, SNOW, 1.2);
  }
}

export function star(pen: Pen, x: number, y: number, size: number, fill: string = PAINT.yellow): void {
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const reach = i % 2 ? size * 0.5 : size;
    const turn = (i / 10) * Math.PI * 2 - Math.PI / 2;
    pen.lineTo(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
  }
  pen.closePath();
  pen.fillStyle = fill;
  pen.fill();
  pen.strokeStyle = INK;
  pen.lineWidth = 1.5;
  pen.stroke();
}
