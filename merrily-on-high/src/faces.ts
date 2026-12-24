export type Pen = CanvasRenderingContext2D;

export const INK = '#35103f';
export const PINK = '#ff8fb0';
export const ROSE = '#ff7aa2';
export const TANGERINE = '#ff5426';
export const LIME = '#d9ea3d';
export const TEAL = '#12a89d';
export const MINT = '#9be8de';
export const GOLD = '#ffc21a';
export const WHITE = '#fffaf4';

/** Printed as they were then: the colour first, and the black line not quite on top of it. */
export function print(pen: Pen, shape: (pen: Pen) => void, colour: string, line = 3, slip = 2): void {
  pen.save();
  pen.translate(slip, slip * 0.7);
  pen.beginPath();
  shape(pen);
  pen.fillStyle = colour;
  pen.fill();
  pen.restore();
  if (line === 0) return;
  pen.beginPath();
  shape(pen);
  pen.strokeStyle = INK;
  pen.lineWidth = line;
  pen.lineJoin = pen.lineCap = 'round';
  pen.stroke();
}
const dot = (pen: Pen, x: number, y: number, r: number, colour: string) => {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fillStyle = colour;
  pen.fill();
};
export function star(pen: Pen, x: number, y: number, r: number, colour: string, points = 8, thin = 0.16): void {
  pen.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const turn = (Math.PI * i) / points - Math.PI / 2;
    const far = i % 2 ? r * thin : i % 4 ? r * 0.62 : r;
    pen.lineTo(x + Math.cos(turn) * far, y + Math.sin(turn) * far);
  }
  pen.closePath();
  pen.fillStyle = colour;
  pen.fill();
}
const bellShape = (pen: Pen, wide: number, tall: number) => {
  pen.moveTo(-wide * 0.2, -tall * 0.5);
  pen.bezierCurveTo(-wide * 0.46, -tall * 0.48, -wide * 0.3, tall * 0.2, -wide * 0.62, tall * 0.4);
  pen.quadraticCurveTo(-wide * 0.68, tall * 0.5, -wide * 0.54, tall * 0.51);
  pen.quadraticCurveTo(0, tall * 0.62, wide * 0.54, tall * 0.51);
  pen.quadraticCurveTo(wide * 0.68, tall * 0.5, wide * 0.62, tall * 0.4);
  pen.bezierCurveTo(wide * 0.3, tall * 0.2, wide * 0.46, -tall * 0.48, wide * 0.2, -tall * 0.5);
  pen.quadraticCurveTo(0, -tall * 0.56, -wide * 0.2, -tall * 0.5);
  pen.closePath();
};
export type Mood = 'worried' | 'singing' | 'happy' | 'cross';

/** Gloria, the biggest bell in the tower, about 200 across and 230 tall round the origin. */
export function drawGloria(pen: Pen, mood: Mood, swing = 0, blink = false, clapper = false): void {
  pen.save();
  pen.translate(0, -110);
  pen.rotate(swing);
  pen.translate(0, 110);
  // A beehive, which is also the crown she hangs by.
  print(pen, (p) => {
    p.moveTo(-52, -78);
    p.bezierCurveTo(-78, -120, -44, -170, 0, -170);
    p.bezierCurveTo(44, -170, 78, -120, 52, -78);
    p.closePath();
  }, TANGERINE, 5, 4);
  pen.strokeStyle = INK;
  pen.lineWidth = 3;
  pen.beginPath();
  for (const y of [-148, -126, -104]) {
    pen.moveTo(-50 + Math.abs(y + 110) * 0.4, y);
    pen.quadraticCurveTo(0, y + 16, 50 - Math.abs(y + 110) * 0.4, y);
  }
  pen.stroke();
  if (clapper) {
    print(pen, (p) => p.arc(-swing * 260, 124, 20, 0, Math.PI * 2), '#d7dbe8', 5, 3);
  }
  print(pen, (p) => bellShape(p, 224, 214), GOLD, 5, 5);
  // Bands round the skirt.
  pen.lineWidth = 3;
  pen.strokeStyle = INK;
  pen.beginPath();
  pen.moveTo(-107, 66);
  pen.quadraticCurveTo(0, 92, 107, 66);
  pen.moveTo(-122, 78);
  pen.quadraticCurveTo(0, 107, 122, 78);
  pen.stroke();
  dot(pen, -44, 18, 13, ROSE);
  dot(pen, 44, 18, 13, ROSE);
  for (const side of [-1, 1]) {
    pen.lineWidth = 4;
    pen.beginPath();
    if (blink || mood === 'happy') pen.arc(side * 27, -14, 14, mood === 'happy' && !blink ? Math.PI : 0, mood === 'happy' && !blink ? 0 : Math.PI);
    else {
      print(pen, (p) => p.ellipse(side * 27, -16, 15, 19, 0, 0, Math.PI * 2), WHITE, 3.5, 0);
      dot(pen, side * 27 + (mood === 'worried' ? 0 : 3), mood === 'worried' ? -9 : -15, 8, INK);
      dot(pen, side * 27 + 3, mood === 'worried' ? -12 : -18, 2.6, WHITE);
      pen.beginPath();
      pen.arc(side * 27, -18, 17, Math.PI * 1.05, Math.PI * 1.95);
    }
    pen.stroke();
    // Lashes, all three of them.
    pen.lineWidth = 3;
    pen.beginPath();
    for (const lash of [0, 1, 2]) {
      const turn = side > 0 ? -0.15 - lash * 0.42 : Math.PI + 0.15 + lash * 0.42;
      pen.moveTo(side * 27 + Math.cos(turn) * 16, -18 + Math.sin(turn) * 19);
      pen.lineTo(side * 27 + Math.cos(turn) * 25, -18 + Math.sin(turn) * 28);
    }
    pen.stroke();
    pen.beginPath();
    const [inner, outer] = mood === 'worried' ? [-56, -44] : mood === 'cross' ? [-42, -52] : [-52, -52];
    pen.moveTo(side * 14, inner);
    pen.quadraticCurveTo(side * 28, Math.min(inner, outer) - 6, side * 42, outer);
    pen.lineWidth = 5;
    pen.stroke();
  }
  if (mood === 'singing' || mood === 'worried') {
    print(pen, (p) => p.ellipse(0, 42, mood === 'singing' ? 19 : 12, mood === 'singing' ? 22 : 13, 0, 0, Math.PI * 2), '#8d1238', 6, 0);
    pen.lineWidth = 7;
    pen.strokeStyle = TANGERINE;
    pen.beginPath();
    pen.ellipse(0, 42, mood === 'singing' ? 19 : 12, mood === 'singing' ? 22 : 13, 0, 0, Math.PI * 2);
    pen.stroke();
  } else {
    pen.strokeStyle = '#d5300b';
    pen.lineWidth = 8;
    pen.beginPath();
    if (mood === 'happy') pen.arc(0, 28, 24, 0.25, Math.PI - 0.25);
    else pen.arc(0, 62, 22, Math.PI + 0.4, -0.4);
    pen.stroke();
  }
  pen.restore();
}

/** One of the three small bells, seen from above but with a face anyway. `knock` runs from 1 to 0. */
export function drawBell(pen: Pen, which: number, knock: number, lit: boolean): void {
  const colour = [TEAL, TANGERINE, '#7a3fd0'][which]!;
  pen.save();
  dot(pen, 3, 6, 25, 'rgb(53 16 63 / 35%)');
  dot(pen, 0, 0, 25, INK);
  dot(pen, 0, 0, 22.5, lit ? LIME : WHITE);
  const big = 1 - knock * 0.14;
  pen.scale(big, big);
  print(pen, (p) => bellShape(p, 30, 30), colour, 2.2, 1);
  pen.fillStyle = WHITE;
  for (const side of [-1, 1]) {
    dot(pen, side * 4.6, -3, knock > 0 ? 3.6 : 2.9, WHITE);
    dot(pen, side * 4.6, -3, knock > 0 ? 1.2 : 1.6, INK);
  }
  pen.beginPath();
  if (knock > 0) pen.ellipse(0, 6, 3, 3.6, 0, 0, Math.PI * 2);
  else pen.arc(0, 3, 4, 0.2, Math.PI - 0.2);
  pen.strokeStyle = WHITE;
  pen.lineWidth = 1.8;
  pen.stroke();
  pen.restore();
}

export function drawBat(pen: Pen, flap: number, sorted: boolean): void {
  const lift = Math.sin(flap) * 9;
  if (!sorted)
    print(pen, (p) => {
      p.moveTo(0, -5);
      p.quadraticCurveTo(-13, -16 - lift, -31, -6 - lift);
      p.quadraticCurveTo(-24, 0 - lift * 0.4, -24, 7 - lift * 0.4);
      p.quadraticCurveTo(-16, 1, -11, 9);
      p.lineTo(11, 9);
      p.quadraticCurveTo(16, 1, 24, 7 - lift * 0.4);
      p.quadraticCurveTo(24, 0 - lift * 0.4, 31, -6 - lift);
      p.quadraticCurveTo(13, -16 - lift, 0, -5);
    }, '#7a3fd0', 2.4, 1);
  print(pen, (p) => {
    p.moveTo(-10, -9);
    p.lineTo(-8, -19);
    p.lineTo(-2, -12);
    p.lineTo(2, -12);
    p.lineTo(8, -19);
    p.lineTo(10, -9);
    p.ellipse(0, 1, 12, 13, 0, -0.9, Math.PI + 0.9);
  }, '#a06bf0', 2.4, 1);
  for (const side of [-1, 1]) {
    dot(pen, side * 4.6, -3, 3.8, WHITE);
    dot(pen, side * 4.6, -2.4, 1.8, INK);
  }
  pen.fillStyle = WHITE;
  pen.beginPath();
  pen.moveTo(-3, 4);
  pen.lineTo(-1, 8);
  pen.lineTo(1, 4);
  pen.fill();
  if (!sorted) return;
  // Bow tie, for the service.
  pen.beginPath();
  pen.moveTo(0, 13);
  pen.lineTo(-8, 9);
  pen.lineTo(-8, 18);
  pen.lineTo(8, 9);
  pen.lineTo(8, 18);
  pen.closePath();
  pen.fillStyle = LIME;
  pen.fill();
}

/** The mouse, with her sleeves rolled up. */
export function drawMouse(pen: Pen, punch: number): void {
  for (const side of [-1, 1]) print(pen, (p) => p.arc(side * 9, -15, 6.5, 0, Math.PI * 2), ROSE, 2.2, 1);
  print(pen, (p) => p.ellipse(0, 12, 10, 13, 0, 0, Math.PI * 2), LIME, 2.2, 1);
  print(pen, (p) => p.ellipse(0, -5, 11, 10, 0, 0, Math.PI * 2), '#cfd3e6', 2.2, 1);
  dot(pen, -4, -7, 1.8, INK);
  dot(pen, 4, -7, 1.8, INK);
  dot(pen, 0, -1, 2.2, TANGERINE);
  pen.strokeStyle = INK;
  pen.lineWidth = 2.6;
  pen.beginPath();
  for (const side of [-1, 1]) {
    pen.moveTo(side * 8, 8);
    pen.lineTo(side * 11, 2 - punch * 18);
  }
  pen.stroke();
  for (const side of [-1, 1]) dot(pen, side * 11, 1 - punch * 19, 4.2, TANGERINE);
}
export function drawCat(pen: Pen, punch: number): void {
  print(pen, (p) => p.ellipse(0, 13, 12, 13, 0, 0, Math.PI * 2), TANGERINE, 2.2, 1);
  print(pen, (p) => {
    p.moveTo(-12, -4);
    p.lineTo(-12, -20);
    p.lineTo(-4, -13);
    p.lineTo(4, -13);
    p.lineTo(12, -20);
    p.lineTo(12, -4);
    p.ellipse(0, -4, 12, 10, 0, 0, Math.PI);
  }, TANGERINE, 2.2, 1);
  pen.strokeStyle = INK;
  pen.lineWidth = 2;
  pen.beginPath();
  if (punch > 0) for (const side of [-1, 1]) pen.arc(side * 5, -5, 2, 0, Math.PI * 2);
  else for (const side of [-1, 1]) {
    pen.moveTo(side * 5 - 3, -5);
    pen.lineTo(side * 5 + 3, -5);
  }
  pen.moveTo(-3, 1);
  pen.lineTo(0, 3);
  pen.lineTo(3, 1);
  pen.stroke();
  for (const side of [-1, 1]) print(pen, (p) => p.ellipse(side * 10, 12 - punch * 22, 4.5, 5.5, 0, 0, Math.PI * 2), WHITE, 2, 0);
}
/** Mr Pym, the verger, who has a door and opinions. */
export function drawVerger(pen: Pen, open: number): void {
  print(pen, (p) => {
    p.moveTo(-20, 34);
    p.quadraticCurveTo(-20, 10, 0, 10);
    p.quadraticCurveTo(20, 10, 20, 34);
    p.closePath();
  }, '#7a3fd0', 2.4, 1);
  print(pen, (p) => p.ellipse(0, -4, 13, 16, 0, 0, Math.PI * 2), '#f7c39a', 2.4, 1);
  print(pen, (p) => p.ellipse(0, 1, 4, 6, 0, 0, Math.PI * 2), '#ef8f73', 2, 0);
  for (const side of [-1, 1]) {
    print(pen, (p) => p.ellipse(side * 13, -8, 4, 7, 0, 0, Math.PI * 2), WHITE, 2, 0);
    pen.beginPath();
    pen.arc(side * 5.5, -7, 4.6, 0, Math.PI * 2);
    pen.fillStyle = WHITE;
    pen.fill();
    pen.lineWidth = 1.8;
    pen.stroke();
    dot(pen, side * 5.5, -6, 1.7, INK);
  }
  pen.beginPath();
  if (open > 0) pen.ellipse(0, 9, 4, 3 + open * 2, 0, 0, Math.PI * 2);
  else {
    pen.moveTo(-5, 9);
    pen.lineTo(5, 9);
  }
  pen.strokeStyle = INK;
  pen.lineWidth = 2;
  pen.stroke();
}
/** A row of singers, each with an open mouth when there is something to sing. */
export function drawSinger(pen: Pen, which: number, open: number): void {
  const coat = [TEAL, TANGERINE, '#7a3fd0', LIME][which % 4]!;
  const skin = ['#f7c39a', '#8a4b2d', '#e2a071', '#c98255'][which % 4]!;
  const hat = [LIME, TEAL, WHITE, TANGERINE][which % 4]!;
  print(pen, (p) => {
    p.moveTo(-17, 46);
    p.lineTo(-13, 12);
    p.quadraticCurveTo(0, 4, 13, 12);
    p.lineTo(17, 46);
    p.closePath();
  }, coat, 2.6, 1.5);
  print(pen, (p) => p.ellipse(0, -3, 13, 14, 0, 0, Math.PI * 2), skin, 2.6, 1);
  print(pen, (p) => {
    p.moveTo(-14, -8);
    p.quadraticCurveTo(0, -36, 14, -8);
    p.closePath();
  }, hat, 2.6, 1);
  dot(pen, 0, -24, 4.5, WHITE);
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.arc(side * 5, -2, 2.4, Math.PI, 0);
    pen.stroke();
  }
  pen.beginPath();
  pen.ellipse(0, 6, 3.4, 1 + open * 4, 0, 0, Math.PI * 2);
  pen.fillStyle = INK;
  pen.fill();
  print(pen, (p) => p.rect(-11, 22, 22, 13), WHITE, 2.2, 0);
}
