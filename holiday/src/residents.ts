import { clamp, ellipse, shape, speck, type Pen } from './draw';

/** Who lives behind a window, drawn in a box one unit wide and one tall. */
interface Look {
  readonly face: string;
  readonly coat: string;
  readonly hair?: string;
  readonly style?: 'bun' | 'bob' | 'curls' | 'beard' | 'scarf' | 'long' | 'cap' | 'none';
  readonly ears?: 'cat' | 'round' | 'floppy' | 'long' | 'owl' | 'horns';
  readonly ear?: string;
  readonly muzzle?: string;
  readonly beak?: string;
  readonly patches?: string;
  readonly glasses?: boolean;
  readonly carrot?: boolean;
  readonly arms?: boolean;
}

const PEOPLE: readonly Look[] = [
  { face: '#f0c7a0', coat: '#a5372f', hair: '#e9e4da', style: 'bun', glasses: true },
  { face: '#8a5638', coat: '#e0a83c', hair: '#241713', style: 'curls' },
  { face: '#e8b48c', coat: '#2f6b5e', hair: '#f3efe6', style: 'beard' },
  { face: '#c98f63', coat: '#3f5f8c', hair: '#7c2f4a', style: 'scarf' },
  { face: '#f3cfae', coat: '#5b4a86', hair: '#c0562a', style: 'long' },
  { face: '#5f3a28', coat: '#c8503c', hair: '#1a1210', style: 'bob' },
  { face: '#dfa67a', coat: '#31504a', hair: '#2f4f8a', style: 'cap' },
  { face: '#efc09a', coat: '#8c3a5a', hair: '#4a2c1c', style: 'bob', glasses: true },
  { face: '#a86c45', coat: '#dcd2bd', hair: '#2a1a14', style: 'beard' },
];

const CREATURES: readonly Look[] = [
  { face: '#4a4650', coat: '#b23c33', ears: 'cat', ear: '#c98c92', muzzle: '#d9d3cf' },
  { face: '#fbf8f0', coat: '#c33f34', ears: 'round', ear: '#1d1b20', patches: '#1d1b20', muzzle: '#fbf8f0' },
  { face: '#c9662f', coat: '#2f5f74', ears: 'cat', ear: '#3a2018', muzzle: '#f8ead8' },
  { face: '#8b5a34', coat: '#3e7050', ears: 'round', ear: '#6d4326', muzzle: '#d6ab7d' },
  { face: '#f4efe6', coat: '#7b8fb0', ears: 'long', ear: '#e9b1ac', muzzle: '#ffffff' },
  { face: '#7a6148', coat: '#54432f', ears: 'owl', ear: '#54432f', patches: '#e3cfa6', beak: '#e39a2f' },
  { face: '#fdfdfb', coat: '#f4f6f6', carrot: true },
  { face: '#b9743c', coat: '#a86531', patches: undefined, style: 'none', arms: true },
  { face: '#c79a63', coat: '#a9403a', ears: 'floppy', ear: '#7d5530', muzzle: '#f2e2c4' },
  { face: '#dbe8ef', coat: '#b9d0de', ears: 'horns', ear: '#8c7a66', muzzle: '#9fc0d3' },
];

const CATS: readonly Look[] = [
  { face: '#d98a3d', coat: '#2f6b5e', ears: 'cat', ear: '#f0b9a0', muzzle: '#f7e6cf' },
  { face: '#3a3742', coat: '#b23c33', ears: 'cat', ear: '#c98c92', muzzle: '#56525f' },
  { face: '#f3eee4', coat: '#3f5f8c', ears: 'cat', ear: '#eeb3ae', muzzle: '#ffffff' },
  { face: '#8d8f98', coat: '#8c3a5a', ears: 'cat', ear: '#dba7a9', muzzle: '#d8d9de' },
  { face: '#b98a5c', coat: '#5b4a86', ears: 'cat', ear: '#4a3226', patches: '#4a3226', muzzle: '#4a3226' },
];

export function residentAt(step: number, row: number, cats: boolean): Look {
  const roll = speck(step, row, 7);
  const pool = cats ? CATS : speck(step, row, 3) < 0.55 ? PEOPLE : CREATURES;
  return pool[Math.floor(roll * pool.length)] as Look;
}

const INK = '#1c1518';

/** `mouth` is 0 when quiet and 1 mid-note. `blink` shuts the eyes. */
export function drawResident(pen: Pen, look: Look, mouth: number, blink: boolean, partyHat: boolean): void {
  const open = clamp(mouth, 0, 1);
  const y = 0.56 - open * 0.05;
  const r = 0.25;

  // Hair and ears that sit behind the head.
  if (look.style === 'long') {
    pen.fillStyle = look.hair ?? INK;
    ellipse(pen, 0.5, y + 0.08, 0.31, 0.36);
  }
  if (look.style === 'curls') {
    pen.fillStyle = look.hair ?? INK;
    for (let i = 0; i < 7; i++) {
      const turn = Math.PI + (i / 6) * Math.PI;
      ellipse(pen, 0.5 + Math.cos(turn) * 0.25, y - 0.04 + Math.sin(turn) * 0.24, 0.12);
    }
  }
  if (look.style === 'bun') {
    pen.fillStyle = look.hair ?? INK;
    ellipse(pen, 0.5, y - 0.3, 0.11);
  }

  pen.fillStyle = look.coat;
  ellipse(pen, 0.5, 1.02, 0.36, 0.27);
  if (look.arms) {
    ellipse(pen, 0.17, 0.84 - open * 0.08, 0.13, 0.08, 0.6);
    ellipse(pen, 0.83, 0.84 - open * 0.08, 0.13, 0.08, -0.6);
  }

  const ear = look.ear ?? look.face;
  for (const side of [-1, 1]) {
    const at = (dx: number): number => 0.5 + side * dx;
    if (look.ears === 'cat') {
      shape(pen, look.face, [[at(0.25), y - 0.08], [at(0.23), y - 0.37], [at(0.05), y - 0.21]]);
      shape(pen, ear, [[at(0.21), y - 0.14], [at(0.2), y - 0.29], [at(0.1), y - 0.2]]);
    } else if (look.ears === 'round') {
      pen.fillStyle = ear;
      ellipse(pen, at(0.2), y - 0.2, 0.1);
    } else if (look.ears === 'long') {
      pen.fillStyle = look.face;
      ellipse(pen, at(0.12), y - 0.34, 0.07, 0.2, side * 0.18);
      pen.fillStyle = ear;
      ellipse(pen, at(0.12), y - 0.33, 0.035, 0.13, side * 0.18);
    } else if (look.ears === 'owl') {
      shape(pen, ear, [[at(0.26), y - 0.05], [at(0.24), y - 0.33], [at(0.06), y - 0.2]]);
    } else if (look.ears === 'horns') {
      shape(pen, ear, [[at(0.22), y - 0.1], [at(0.3), y - 0.34], [at(0.1), y - 0.2]]);
    }
  }

  pen.fillStyle = look.face;
  ellipse(pen, 0.5, y, r + (look.ears ? 0.02 : 0), r);
  if (look.ears === 'floppy') {
    pen.fillStyle = ear;
    ellipse(pen, 0.26, y + 0.02, 0.075, 0.18, 0.2);
    ellipse(pen, 0.74, y + 0.02, 0.075, 0.18, -0.2);
  }
  if (look.patches) {
    pen.fillStyle = look.patches;
    ellipse(pen, 0.4, y - 0.02, 0.085, 0.1, 0.4);
    ellipse(pen, 0.6, y - 0.02, 0.085, 0.1, -0.4);
  }
  if (look.muzzle) {
    pen.fillStyle = look.muzzle;
    ellipse(pen, 0.5, y + 0.12, 0.13, 0.1);
  }

  // Hair that sits in front.
  pen.fillStyle = look.hair ?? INK;
  if (look.style === 'bun' || look.style === 'bob' || look.style === 'long') {
    pen.beginPath();
    pen.ellipse(0.5, y - 0.04, 0.27, 0.23, 0, Math.PI, 0);
    pen.quadraticCurveTo(0.6, y - 0.13, 0.42, y - 0.14);
    pen.quadraticCurveTo(0.3, y - 0.12, 0.23, y - 0.04);
    pen.fill();
    if (look.style === 'bob') {
      ellipse(pen, 0.25, y + 0.04, 0.06, 0.16);
      ellipse(pen, 0.75, y + 0.04, 0.06, 0.16);
    }
  } else if (look.style === 'beard') {
    pen.beginPath();
    pen.ellipse(0.5, y + 0.07, 0.25, 0.25, 0, 0, Math.PI);
    pen.quadraticCurveTo(0.5, y + 0.04, 0.75, y + 0.07);
    pen.fill();
  } else if (look.style === 'scarf') {
    pen.beginPath();
    pen.ellipse(0.5, y + 0.02, 0.31, 0.32, 0, 0, Math.PI * 2);
    pen.ellipse(0.5, y + 0.03, 0.18, 0.21, 0, 0, Math.PI * 2, true);
    pen.fill();
  } else if (look.style === 'cap') {
    pen.beginPath();
    pen.ellipse(0.5, y - 0.07, 0.26, 0.23, 0, Math.PI, 0);
    pen.fill();
    pen.fillStyle = '#f5efe0';
    pen.fillRect(0.22, y - 0.12, 0.56, 0.08);
    ellipse(pen, 0.5, y - 0.31, 0.06);
  }

  // Eyes. Singers close them for a held note, and so do sleepy ones.
  const pale = look.patches === '#1d1b20' || look.face === '#3a3742' || look.face === '#4a4650' || look.face === '#5f3a28';
  pen.fillStyle = pale ? '#fdf6e4' : INK;
  pen.strokeStyle = pen.fillStyle;
  pen.lineWidth = 0.035;
  for (const x of [0.4, 0.6]) {
    if (blink || open > 0.55) {
      pen.beginPath();
      pen.arc(x, y - 0.01, 0.045, Math.PI, 0);
      pen.stroke();
    } else {
      ellipse(pen, x, y - 0.03, 0.03, 0.038);
    }
  }
  if (look.glasses) {
    pen.strokeStyle = '#7a4b1f';
    pen.lineWidth = 0.025;
    for (const x of [0.4, 0.6]) {
      pen.beginPath();
      pen.arc(x, y - 0.02, 0.08, 0, Math.PI * 2);
      pen.stroke();
    }
  }

  if (look.beak) {
    shape(pen, look.beak, [[0.43, y + 0.05], [0.57, y + 0.05], [0.5, y + 0.13]]);
    if (open > 0.05) shape(pen, '#7d2a20', [[0.45, y + 0.09], [0.55, y + 0.09], [0.5, y + 0.12 + open * 0.1]]);
  } else {
    if (look.carrot) shape(pen, '#e2762b', [[0.49, y + 0.01], [0.49, y + 0.08], [0.72, y + 0.07]]);
    else if (look.muzzle) {
      pen.fillStyle = INK;
      ellipse(pen, 0.5, y + 0.065, 0.035, 0.025);
    }
    pen.fillStyle = '#5c1720';
    if (open > 0.05) ellipse(pen, 0.5, y + 0.15, 0.045 + open * 0.025, 0.02 + open * 0.06);
    else {
      pen.strokeStyle = look.face === '#3a3742' ? '#fdf6e4' : '#5c1720';
      pen.lineWidth = 0.025;
      pen.beginPath();
      pen.arc(0.5, y + 0.11, 0.05, 0.3, Math.PI - 0.3);
      pen.stroke();
    }
  }

  if (partyHat) {
    shape(pen, '#d8412f', [[0.33, y - 0.19], [0.67, y - 0.19], [0.5, y - 0.52]]);
    shape(pen, '#ffe08a', [[0.375, y - 0.27], [0.415, y - 0.355], [0.585, y - 0.355], [0.625, y - 0.27]]);
    pen.fillStyle = '#fff8e6';
    ellipse(pen, 0.5, y - 0.52, 0.06);
  }
}
