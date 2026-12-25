/** The street, through the year. It’s all drawn properly, and then shown as clearly as the year’s going. */
const [WIDE, HIGH] = [1280, 720];
type Brush = CanvasRenderingContext2D;

const SKIES: readonly (readonly [top: string, bottom: string])[] = [['#8fb4d9', '#eaf1fa'], ['#7d94c4', '#f6dcd8'], ['#5fa9e0', '#d8f0ee'], ['#6cb8ee', '#fbe9d0'], ['#4fb0f0', '#d2f3ec'], ['#2f9df0', '#c8efff'], ['#1f8fe8', '#ffeeb8'], ['#ff9a5c', '#ffe3a0'], ['#5c9fd6', '#ffd9a8'], ['#7f86c0', '#ffb98a'], ['#9aa7b4', '#d6d9da'], ['#141b4d', '#54408c']];
const GRASS = ['#f3f8ff', '#eef4fc', '#8fc46a', '#78c05a', '#5fbb4c', '#55b544', '#7cb944', '#b9b84a', '#a5ad48', '#a08a42', '#7f8a5a', '#e6eeff'];
const LEAVES = ['', '', '#c8dc7a', '#ffc3dc', '#79c850', '#4aa83c', '#3f9c38', '#549b34', '#c4a02c', '#e0702a', '#b5522c', ''];
const HOUSES: readonly (readonly [x: number, wide: number, high: number, wall: string, roof: string, door: string])[] = [[-20, 190, 190, '#f2b84b', '#a8493a', '#2f6f8f'], [170, 150, 240, '#e87a5d', '#5a4a6a', '#ffe08a'], [320, 200, 180, '#7cc4b8', '#8a4a3a', '#d8433c'], [820, 170, 210, '#f0d9b0', '#4f6a8a', '#4a8f5a'], [990, 150, 260, '#b58ad0', '#7a3f3a', '#ffd23e'], [1140, 180, 190, '#e5eef2', '#b85a3a', '#3a4a8a']];

function disc(brush: Brush, x: number, y: number, r: number, fill: string): void {
  brush.fillStyle = fill;
  brush.beginPath();
  brush.arc(x, y, r, 0, Math.PI * 2);
  brush.fill();
}
/** Numbers that look like luck, and are the same every time. */
const luck = (i: number, salt: number): number => {
  const part = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return part - Math.floor(part);
};

function street(brush: Brush, month: number, time: number): void {
  const night = month === 11;
  const snowy = month < 2 || night;
  const sky = brush.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, SKIES[month]![0]);
  sky.addColorStop(1, SKIES[month]![1]);
  brush.fillStyle = sky;
  brush.fillRect(0, 0, WIDE, HIGH);
  if (night) {
    for (let i = 0; i < 90; i++) disc(brush, luck(i, 1) * WIDE, luck(i, 2) * 380, 1 + luck(i, 3) * 1.6, '#fff8e0');
    disc(brush, 1040, 120, 44, '#fff2c0');
  } else if (month !== 10) disc(brush, 200 + month * 62, 250 - Math.sin(((month + 0.5) / 11) * Math.PI) * 170, 46, month === 7 ? '#fff0b0' : '#fff6cf');
  if (!night)
    for (let i = 0; i < 5; i++) {
      const x = ((luck(i, 4) * 1700 + time * (6 + i * 2)) % 1700) - 200;
      const y = 60 + luck(i, 5) * 170;
      for (const [dx, dy, r] of [[0, 0, 34], [40, -16, 42], [84, 0, 32], [42, 12, 38]] as const) disc(brush, x + dx, y + dy, r, month === 10 ? '#c2c8cc' : 'rgb(255 255 255 / .82)');
    }
  brush.fillStyle = snowy ? '#cfdcf2' : month === 10 ? '#aab4b4' : '#9cc78a';
  brush.beginPath();
  brush.moveTo(0, 470);
  brush.bezierCurveTo(250, 330, 420, 420, 640, 400);
  brush.bezierCurveTo(860, 380, 1000, 330, 1280, 440);
  brush.lineTo(1280, 560);
  brush.lineTo(0, 560);
  brush.fill();
  if (night) {
    brush.fillStyle = 'rgb(40 34 100 / .55)';
    brush.fill();
  }
  for (const [n, [x, wide, high, wall, roof, door]] of HOUSES.entries()) {
    const top = 540 - high;
    brush.fillStyle = wall;
    brush.fillRect(x, top, wide, high + 10);
    brush.fillStyle = roof;
    brush.fillRect(x + wide * 0.68, top - 84, 26, 70);
    brush.beginPath();
    brush.moveTo(x - 14, top + 4);
    brush.lineTo(x + wide / 2, top - 82);
    brush.lineTo(x + wide + 14, top + 4);
    brush.fill();
    if (snowy) {
      brush.strokeStyle = '#ffffff';
      brush.lineWidth = 16;
      brush.lineJoin = 'round';
      brush.beginPath();
      brush.moveTo(x - 10, top);
      brush.lineTo(x + wide / 2, top - 80);
      brush.lineTo(x + wide + 10, top);
      brush.stroke();
    }
    // Everybody’s got their curtains open, and one of them’s got a cat.
    for (let i = 0; i < (high > 200 ? 4 : 2); i++) {
      const [wx, wy] = [x + 22 + (i % 2) * (wide - 86), top + 26 + (i >> 1) * 76];
      brush.fillStyle = '#fffaf0';
      brush.fillRect(wx - 5, wy - 5, 52, 60);
      brush.fillStyle = night || (month === 10 && i % 2) ? '#ffd873' : '#5d84a8';
      brush.fillRect(wx, wy, 42, 50);
      brush.fillStyle = '#fffaf0';
      brush.fillRect(wx + 19, wy, 4, 50);
      brush.fillRect(wx, wy + 22, 42, 4);
      if (n === 4 && i === 1) {
        disc(brush, wx + 21, wy + 36, 9, '#1c1a24');
        brush.fillRect(wx + 12, wy + 40, 18, 10);
        brush.beginPath();
        brush.moveTo(wx + 13, wy + 34);
        brush.lineTo(wx + 14, wy + 21);
        brush.lineTo(wx + 21, wy + 28);
        brush.lineTo(wx + 28, wy + 21);
        brush.lineTo(wx + 29, wy + 34);
        brush.fill();
        disc(brush, wx + 18, wy + 35, 1.6, '#a8f060');
        disc(brush, wx + 24, wy + 35, 1.6, '#a8f060');
      }
    }
    brush.fillStyle = door;
    brush.fillRect(x + wide / 2 - 19, 470, 38, 78);
    disc(brush, x + wide / 2 + 11, 512, 3, '#fff3c0');
    brush.fillStyle = '#fffdf4';
    brush.font = '700 15px "Instrument Sans", sans-serif';
    brush.textAlign = 'center';
    brush.fillText(String([3, 4, 9, 11, 14, 14][n]! + (n === 5 ? 1 : 0)), x + wide / 2, 490);
    if (month === 11 || month === 0) {
      brush.strokeStyle = '#3f8f4a';
      brush.lineWidth = 6;
      brush.beginPath();
      brush.arc(x + wide / 2, 506, 8, 0, Math.PI * 2);
      brush.stroke();
    }
  }
  brush.fillStyle = GRASS[month]!;
  brush.fillRect(0, 542, WIDE, 178);
  brush.fillStyle = snowy ? '#c9d5ea' : '#8d8f98';
  brush.fillRect(0, 596, WIDE, 58);
  brush.fillStyle = '#f5f1df';
  for (let x = 20; x < WIDE; x += 120) brush.fillRect(x, 622, 60, 5);
  tree(brush, month, time);
  notice(brush, month, snowy);
  weather(brush, month, time);
}
function tree(brush: Brush, month: number, time: number): void {
  brush.strokeStyle = '#5c3b2a';
  brush.lineCap = 'round';
  const sway = Math.sin(time * 0.9) * 0.012;
  const crowns: [number, number, number][] = [];
  const limb = (x: number, y: number, angle: number, long: number, left: number): void => {
    const [tx, ty] = [x + Math.sin(angle) * long, y - Math.cos(angle) * long];
    brush.lineWidth = 3 + left * left * 1.5;
    brush.beginPath();
    brush.moveTo(x, y);
    brush.lineTo(tx, ty);
    brush.stroke();
    if (left < 3) crowns.push([tx, ty, left]);
    if (!left) return;
    limb(tx, ty, angle - 0.42 + sway * (5 - left), long * 0.76, left - 1);
    limb(tx, ty, angle + 0.38 + sway * (5 - left), long * 0.8, left - 1);
  };
  limb(655, 582, 0, 118, 4);
  const leaf = LEAVES[month]!;
  if (!leaf) return;
  const few = month === 2 || month === 10 ? 3 : 1;
  crowns.forEach(([x, y], i) => {
    if (i % few === 0) disc(brush, x, y, month === 2 ? 14 : month === 10 ? 12 : 34 + luck(i, 6) * 12, leaf);
  });
  brush.globalAlpha = 0.35;
  crowns.forEach(([x, y], i) => {
    if (i % few === 0) disc(brush, x - 8, y - 9, month === 2 ? 6 : 15, month === 9 ? '#ffd35c' : '#ffffff');
  });
  brush.globalAlpha = 1;
}
/** Only worth reading once you can. */
const NOTICES = ['LOST: ONE UMBRELLA', 'FOUND: ONE UMBRELLA', 'IT WASN’T MINE', 'MIND THE BLOSSOM', 'SHOES IN TREE. ANY SIZE', 'KITE IN TREE', 'SHOE IN KITE', 'CLOSED FOR THE BEACH', 'WHO’S BEEN DOING CORNERS?', 'LEAVES: PLEASE TAKE ONE', 'YOU CAN’T SEE THIS', 'SAME AGAIN NEXT YEAR?'];
function notice(brush: Brush, month: number, snowy: boolean): void {
  brush.fillStyle = '#6b4630';
  brush.fillRect(480, 530, 9, 62);
  brush.fillRect(565, 530, 9, 62);
  brush.fillStyle = '#fffdf2';
  brush.fillRect(462, 496, 130, 44);
  brush.strokeStyle = '#6b4630';
  brush.lineWidth = 4;
  brush.strokeRect(462, 496, 130, 44);
  if (snowy) {
    brush.fillStyle = '#ffffff';
    brush.fillRect(458, 488, 138, 9);
  }
  brush.fillStyle = '#23232e';
  brush.font = '700 11px "Instrument Sans", sans-serif';
  brush.textAlign = 'center';
  brush.fillText(NOTICES[month]!, 527, 522, 118);
}
function weather(brush: Brush, month: number, time: number): void {
  if (month < 2 || month === 11) {
    for (let i = 0; i < 110; i++) disc(brush, (luck(i, 7) * WIDE + Math.sin(time * 0.7 + i) * 24 + WIDE) % WIDE, (luck(i, 8) * HIGH + time * (34 + luck(i, 9) * 40)) % HIGH, 2.4 + luck(i, 10) * 3.4, '#ffffff');
  } else if (month === 3 || month === 9) {
    for (let i = 0; i < 34; i++) {
      brush.fillStyle = month === 3 ? '#ffd9e8' : ['#e0702a', '#c8481f', '#e8a92c'][i % 3]!;
      brush.beginPath();
      brush.ellipse((luck(i, 7) * WIDE + time * 30) % WIDE, (luck(i, 8) * HIGH + time * (26 + luck(i, 9) * 26)) % HIGH, 8, 4.5, time + i, 0, Math.PI * 2);
      brush.fill();
    }
  } else if (month === 10) {
    for (let i = 0; i < 6; i++) {
      brush.fillStyle = `rgb(214 219 221 / ${0.24 + 0.07 * Math.sin(time * 0.3 + i)})`;
      brush.fillRect(0, 300 + i * 52, WIDE, 90);
    }
  } else if (month === 2) {
    brush.strokeStyle = 'rgb(255 255 255 / .55)';
    brush.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const [x, y] = [luck(i, 7) * WIDE, (luck(i, 8) * HIGH + time * 520) % HIGH];
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x - 4, y + 18);
      brush.stroke();
    }
  }
}

/** Paints the street on a canvas, no clearer than it’s been told to. */
export class Street {
  private readonly full = document.createElement('canvas');
  private readonly half = document.createElement('canvas');
  constructor(private readonly shown: HTMLCanvasElement) {}
  paint(month: number, time: number, [wide, high]: readonly [number, number]): void {
    const sharp = Math.min(1920, Math.max(WIDE, wide));
    if (this.full.width !== sharp) {
      this.full.width = sharp;
      this.full.height = (sharp * 9) / 16;
    }
    const brush = this.full.getContext('2d');
    if (!brush) return;
    brush.setTransform(sharp / WIDE, 0, 0, sharp / WIDE, 0, 0);
    street(brush, month, time);
    const [w, h] = [Math.min(1920, wide), Math.min(1080, high)];
    if (this.shown.width !== w || this.shown.height !== h) {
      this.shown.width = w;
      this.shown.height = h;
    }
    // Halved over and over, or most of it would be skipped instead of mixed.
    let from: HTMLCanvasElement = this.full;
    let [fw, fh] = [this.full.width, this.full.height];
    const step = this.half.getContext('2d')!;
    if (fw >= w * 2) {
      this.half.width = fw;
      this.half.height = fh;
    }
    while (fw >= w * 2) {
      const [nw, nh] = [Math.max(w, Math.round(fw / 2)), Math.max(h, Math.round(fh / 2))];
      step.globalCompositeOperation = 'copy';
      step.drawImage(from, 0, 0, fw, fh, 0, 0, nw, nh);
      from = this.half;
      [fw, fh] = [nw, nh];
    }
    const out = this.shown.getContext('2d')!;
    out.drawImage(from, 0, 0, fw, fh, 0, 0, w, h);
  }
}
