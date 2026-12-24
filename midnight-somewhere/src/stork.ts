type Pen = CanvasRenderingContext2D;

const FEATHER = '#ffffff';
const SHADE = '#cfd8f7';
const INK = '#14204f';
const BILL = '#ff7a3c';

/** The stork, facing right, with the baby in a sling. About 90 wide, and the middle of its body at 0, 0. */
export function drawStork(pen: Pen, time: number, flying: boolean): void {
  pen.save();
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  const beat = flying ? Math.sin(time * 13) : 0;
  if (flying) wing(pen, beat, SHADE);
  // Legs: out behind in the air, and one tucked up on the ground.
  pen.strokeStyle = BILL;
  pen.lineWidth = 3;
  pen.beginPath();
  if (flying) {
    pen.moveTo(-14, 4);
    pen.lineTo(-44, 9 - beat * 2);
    pen.moveTo(-14, 6);
    pen.lineTo(-40, 14 - beat * 2);
  } else {
    pen.moveTo(-2, 8);
    pen.lineTo(-3, 27);
    pen.lineTo(4, 27);
    pen.moveTo(2, 8);
    pen.lineTo(10, 16);
    pen.lineTo(1, 18);
  }
  pen.stroke();
  // Neck first, so the body covers its root.
  const [hx, hy] = flying ? [34, -9 + beat * 1.5] : [17, -30];
  pen.strokeStyle = FEATHER;
  pen.lineWidth = 7;
  pen.beginPath();
  pen.moveTo(12, 0);
  if (flying) pen.quadraticCurveTo(24, 2, hx, hy);
  else pen.bezierCurveTo(26, -8, 8, -18, hx, hy);
  pen.stroke();
  pen.fillStyle = FEATHER;
  pen.beginPath();
  pen.ellipse(0, 0, 19, 10, -0.06, 0, Math.PI * 2);
  pen.fill();
  // Black tail feathers.
  pen.fillStyle = INK;
  pen.beginPath();
  pen.moveTo(-12, -5);
  pen.quadraticCurveTo(-24, -4, -28, 2);
  pen.quadraticCurveTo(-20, 6, -11, 5);
  pen.fill();
  if (flying) wing(pen, beat, FEATHER);
  else {
    pen.fillStyle = SHADE;
    pen.beginPath();
    pen.ellipse(-4, -1, 14, 6.5, -0.1, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = INK;
    pen.beginPath();
    pen.moveTo(-8, -3);
    pen.quadraticCurveTo(-24, -2, -27, 5);
    pen.quadraticCurveTo(-14, 7, -6, 3);
    pen.fill();
  }
  // Head, cap and bill.
  pen.fillStyle = FEATHER;
  disc(pen, hx, hy, 6.5);
  pen.fillStyle = INK;
  disc(pen, hx + 2.4, hy - 1.4, 1.5);
  pen.fillStyle = '#e8483f';
  pen.beginPath();
  pen.moveTo(hx - 6, hy - 4);
  pen.quadraticCurveTo(hx - 1, hy - 12, hx + 5, hy - 5);
  pen.fill();
  pen.fillStyle = INK;
  pen.fillRect(hx - 6, hy - 5.5, 13, 2);
  pen.fillStyle = BILL;
  pen.beginPath();
  pen.moveTo(hx + 5, hy - 3);
  pen.lineTo(hx + 25, hy + 3);
  pen.lineTo(hx + 5, hy + 3.5);
  pen.fill();
  baby(pen, hx + 21, hy + 3, flying ? Math.sin(time * 5) * 0.12 : 0);
  pen.restore();
}

function wing(pen: Pen, beat: number, colour: string): void {
  const up = -34 * beat - 6;
  const near = colour === FEATHER;
  pen.save();
  if (!near) pen.translate(7, -1);
  pen.fillStyle = INK;
  pen.beginPath();
  pen.moveTo(10, -4);
  pen.quadraticCurveTo(-2, up * 0.6, -18, up);
  pen.quadraticCurveTo(-24, up * 0.55, -16, 0);
  pen.fill();
  pen.fillStyle = colour;
  pen.beginPath();
  pen.moveTo(12, -3);
  pen.quadraticCurveTo(4, up * 0.55, -11, up * 0.86);
  pen.quadraticCurveTo(-14, up * 0.4, -11, 1);
  pen.fill();
  pen.restore();
}

/** Hanging from the bill at x, y. */
function baby(pen: Pen, x: number, y: number, swing: number): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(swing);
  pen.fillStyle = '#7fe0d8';
  pen.beginPath();
  pen.moveTo(0, -2);
  pen.lineTo(9, 15);
  pen.quadraticCurveTo(9, 25, 0, 25);
  pen.quadraticCurveTo(-9, 25, -9, 15);
  pen.fill();
  pen.fillStyle = '#f8c9a4';
  disc(pen, 0, 13, 5.5);
  pen.fillStyle = INK;
  disc(pen, -1.9, 13, 0.9);
  disc(pen, 2.1, 13, 0.9);
  pen.strokeStyle = INK;
  pen.lineWidth = 0.9;
  pen.beginPath();
  pen.arc(0.1, 14.3, 1.8, 0.3, Math.PI - 0.3);
  pen.stroke();
  // A top hat, for the occasion.
  pen.fillStyle = INK;
  pen.fillRect(-4.5, 7.2, 9, 1.7);
  pen.fillRect(-2.8, 2.2, 5.6, 5.2);
  pen.fillStyle = '#ffd36b';
  pen.fillRect(-2.8, 5.7, 5.6, 1.5);
  pen.restore();
}

function disc(pen: Pen, x: number, y: number, r: number): void {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
}
