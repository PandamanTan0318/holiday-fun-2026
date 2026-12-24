import type { Thing, Who } from './day';

export type Pen = CanvasRenderingContext2D;
export type Doll = Who | 'you';
export type Mood = 'happy' | 'flat' | 'cross' | 'oh' | 'asleep' | 'beam' | 'glare';

export interface Pose {
  readonly x: number;
  /** The floor. */
  readonly y: number;
  /** How tall a grown-up is. */
  readonly size: number;
  readonly mood?: Mood;
  /** Where they’re looking: -1 is left, and 1 is right. */
  readonly look?: number;
  readonly lean?: number;
  readonly hop?: number;
  /** The colour of a paper hat. */
  readonly hat?: string;
  readonly back?: boolean;
  readonly green?: boolean;
  /** Only remembered, so only an outline. */
  readonly memory?: boolean;
  readonly teeth?: 'none' | 'big';
  readonly pyjamas?: boolean;
  readonly thermometer?: boolean;
  readonly round?: boolean;
}

interface Look {
  readonly tall: number;
  readonly wide: number;
  readonly skin: string;
  readonly hair: string;
  readonly style: 'bob' | 'side' | 'bun' | 'long' | 'tuft' | 'comb' | 'mop' | 'waves' | 'bowl';
  readonly top: string;
  readonly under: string;
  readonly trim: string;
  readonly print: 'collar' | 'stripes' | 'tie' | 'beads' | 'star' | 'apron' | 'bib' | 'flower';
  readonly glasses?: boolean;
  readonly tache?: boolean;
}
export const LOOKS: Readonly<Record<Exclude<Doll, 'dog'>, Look>> = {
  you: { tall: 0.66, wide: 0.42, skin: '#d99a6a', hair: '#5b2d1a', style: 'bowl', top: '#e23d28', under: '#2f4d8f', trim: '#ffd23c', print: 'star' },
  mum: { tall: 0.96, wide: 0.44, skin: '#c98556', hair: '#3a1c14', style: 'bob', top: '#1f8a83', under: '#e98a1f', trim: '#fff1d6', print: 'apron' },
  dad: { tall: 1.04, wide: 0.42, skin: '#eab88d', hair: '#8a4a21', style: 'side', top: '#8d9a2c', under: '#5a3a22', trim: '#f4c21f', print: 'collar', glasses: true },
  gran: { tall: 0.8, wide: 0.5, skin: '#efc5a0', hair: '#e9e4ea', style: 'bun', top: '#9a5bb0', under: '#6d3a86', trim: '#fff6e0', print: 'beads', glasses: true },
  holly: { tall: 0.9, wide: 0.38, skin: '#d99a6a', hair: '#7a3416', style: 'long', top: '#ef6fa0', under: '#5a2a78', trim: '#ffe26a', print: 'flower' },
  noel: { tall: 0.44, wide: 0.36, skin: '#e0a577', hair: '#8a4a21', style: 'tuft', top: '#6cc0d8', under: '#f6f0dc', trim: '#ffffff', print: 'bib' },
  clive: { tall: 1, wide: 0.52, skin: '#eab088', hair: '#53301c', style: 'comb', top: '#b8412a', under: '#c99a5a', trim: '#ffe9bd', print: 'tie', tache: true },
  kev: { tall: 1.1, wide: 0.34, skin: '#8f5a38', hair: '#1f1512', style: 'mop', top: '#2f6fb3', under: '#3a3f55', trim: '#f5b52a', print: 'stripes' },
  pym: { tall: 0.84, wide: 0.42, skin: '#7d4c30', hair: '#cfc8cc', style: 'waves', top: '#27407a', under: '#27407a', trim: '#e9b8c6', print: 'collar', glasses: true },
};

function body(pen: Pen, h: number, w: number): void {
  pen.beginPath();
  pen.moveTo(-w / 2, -h * 0.05);
  pen.quadraticCurveTo(-w * 0.5, -h * 0.3, -w * 0.36, -h * 0.55);
  pen.quadraticCurveTo(-w * 0.3, -h * 0.68, 0, -h * 0.68);
  pen.quadraticCurveTo(w * 0.3, -h * 0.68, w * 0.36, -h * 0.55);
  pen.quadraticCurveTo(w * 0.5, -h * 0.3, w / 2, -h * 0.05);
  pen.quadraticCurveTo(w * 0.5, 0, w * 0.4, 0);
  pen.lineTo(-w * 0.4, 0);
  pen.quadraticCurveTo(-w * 0.5, 0, -w / 2, -h * 0.05);
  pen.closePath();
}
const spot = (pen: Pen, x: number, y: number, r: number, colour?: string): void => {
  if (colour) pen.fillStyle = colour;
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
};

/** A wooden peg doll, painted. */
export function doll(pen: Pen, who: Doll, pose: Pose): void {
  if (who === 'dog') return dog(pen, pose);
  const look = LOOKS[who];
  const h = pose.size * look.tall;
  const w = pose.size * look.wide;
  const r = pose.size * (who === 'noel' ? 0.13 : who === 'you' ? 0.15 : 0.155);
  const up = h - r * 1.02;
  pen.save();
  pen.translate(pose.x, pose.y - (pose.hop ?? 0));
  pen.rotate(pose.lean ?? 0);
  pen.lineJoin = pen.lineCap = 'round';
  if (pose.memory) {
    pen.strokeStyle = '#fff4d8';
    pen.fillStyle = `${look.top}99`;
    pen.lineWidth = Math.max(2, pose.size * 0.028);
    pen.setLineDash([pose.size * 0.07, pose.size * 0.055]);
    body(pen, h, w);
    pen.fill();
    pen.stroke();
    pen.fillStyle = `${look.skin}99`;
    pen.beginPath();
    pen.arc(0, -up, r, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    pen.setLineDash([]);
    hair(pen, look, r, up, `${look.hair}cc`, false);
    pen.restore();
    return;
  }
  const top = pose.pyjamas ? '#cfe3f2' : look.top;
  const under = pose.pyjamas ? '#cfe3f2' : look.under;
  // Hair that hangs down behind.
  if (look.style === 'long' && !pose.back) {
    pen.fillStyle = look.hair;
    pen.beginPath();
    pen.roundRect(-r * 1.12, -up - r * 0.4, r * 2.24, r * 2.7, r * 0.8);
    pen.fill();
  }
  body(pen, h, w);
  pen.save();
  pen.clip();
  pen.fillStyle = top;
  pen.fillRect(-w, -h, w * 2, h);
  pen.fillStyle = under;
  const hem = who === 'mum' || who === 'gran' || who === 'pym' ? 0.24 : 0.3;
  pen.fillRect(-w, -h * hem, w * 2, h);
  if (pose.pyjamas) {
    pen.fillStyle = '#7ea6cc';
    for (let x = -w / 2; x < w / 2; x += w / 7) pen.fillRect(x, -h, w / 22, h);
  } else print(pen, look, h, w, pose.back === true);
  // Arms, painted on.
  pen.strokeStyle = '#00000038';
  pen.lineWidth = pose.size * 0.02;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(side * w * 0.26, -h * 0.58);
    pen.quadraticCurveTo(side * w * 0.3, -h * 0.42, side * w * 0.12, -h * 0.36);
    pen.stroke();
    if (!pose.back) spot(pen, side * w * 0.11, -h * 0.36, pose.size * 0.034, look.skin);
  }
  const shade = pen.createLinearGradient(-w / 2, 0, w / 2, 0);
  shade.addColorStop(0, '#ffffff30');
  shade.addColorStop(0.3, '#ffffff00');
  shade.addColorStop(0.62, '#00000000');
  shade.addColorStop(1, '#2a0d0055');
  pen.fillStyle = shade;
  pen.fillRect(-w, -h, w * 2, h);
  pen.restore();

  spot(pen, 0, -up, r, pose.green ? '#9fbf6a' : look.skin);
  if (pose.back) {
    pen.fillStyle = look.hair;
    pen.beginPath();
    pen.arc(0, -up, r * 1.03, 0, Math.PI * 2);
    pen.fill();
    if (look.style === 'long') {
      pen.beginPath();
      pen.roundRect(-r * 1.12, -up - r * 0.4, r * 2.24, r * 2.7, r * 0.8);
      pen.fill();
    }
  } else {
    face(pen, who, look, r, up, pose);
    hair(pen, look, r, up, look.hair, true);
  }
  pen.fillStyle = '#ffffff44';
  pen.beginPath();
  pen.ellipse(-r * 0.42, -up - r * 0.52, r * 0.24, r * 0.13, -0.6, 0, Math.PI * 2);
  pen.fill();
  if (pose.hat) paperHat(pen, r, -up - r * 0.62, pose.hat);
  pen.restore();
}

function print(pen: Pen, look: Look, h: number, w: number, back: boolean): void {
  pen.fillStyle = pen.strokeStyle = look.trim;
  switch (look.print) {
    case 'apron':
      if (back) return;
      pen.beginPath();
      pen.roundRect(-w * 0.24, -h * 0.5, w * 0.48, h * 0.44, w * 0.08);
      pen.fill();
      for (const [x, y] of [[-0.12, -0.18], [0.12, -0.26], [0, -0.12], [0.02, -0.4]] as const) spot(pen, x * w, y * h, w * 0.045, '#e8542c');
      break;
    case 'collar':
      if (back) return;
      pen.beginPath();
      pen.moveTo(-w * 0.26, -h * 0.68);
      pen.lineTo(0, -h * 0.52);
      pen.lineTo(w * 0.26, -h * 0.68);
      pen.fill();
      for (let i = 0; i < 3; i++) spot(pen, 0, -h * (0.47 - i * 0.07), w * 0.03);
      break;
    case 'stripes':
      for (let i = 0; i < 3; i++) pen.fillRect(-w, -h * (0.38 + i * 0.09), w * 2, h * 0.035);
      break;
    case 'tie':
      if (back) return;
      pen.beginPath();
      pen.moveTo(-w * 0.2, -h * 0.68);
      pen.lineTo(0, -h * 0.42);
      pen.lineTo(w * 0.2, -h * 0.68);
      pen.fill();
      pen.fillStyle = '#1f8a83';
      pen.beginPath();
      pen.moveTo(-w * 0.05, -h * 0.62);
      pen.lineTo(-w * 0.12, -h * 0.4);
      pen.lineTo(0, -h * 0.34);
      pen.lineTo(w * 0.12, -h * 0.4);
      pen.lineTo(w * 0.05, -h * 0.62);
      pen.fill();
      break;
    case 'beads':
      for (let i = -3; i <= 3; i++) spot(pen, i * w * 0.075, -h * 0.55 + (9 - i * i) * h * 0.0065, w * 0.04);
      break;
    case 'star':
      pen.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const far = w * (i % 2 ? 0.09 : 0.2);
        pen.lineTo(Math.cos(angle) * far, -h * 0.46 + Math.sin(angle) * far);
      }
      pen.fill();
      break;
    case 'bib':
      spot(pen, 0, -h * 0.58, w * 0.24);
      break;
    case 'flower':
      for (const [x, y] of [[-0.16, -0.5], [0.15, -0.42], [-0.06, -0.36], [0.2, -0.57]] as const) {
        for (let i = 0; i < 5; i++) spot(pen, x * w + Math.cos(i * 1.257) * w * 0.05, y * h + Math.sin(i * 1.257) * w * 0.05, w * 0.034, look.trim);
        spot(pen, x * w, y * h, w * 0.03, '#e8542c');
      }
  }
}

function face(pen: Pen, who: Doll, look: Look, r: number, up: number, pose: Pose): void {
  const mood = pose.mood ?? 'happy';
  const x = (pose.look ?? 0) * r * 0.2;
  const y = -up;
  spot(pen, x - r * 0.52, y + r * 0.26, r * 0.2, '#e8542c55');
  spot(pen, x + r * 0.52, y + r * 0.26, r * 0.2, '#e8542c55');
  pen.strokeStyle = pen.fillStyle = '#2a120a';
  pen.lineWidth = r * 0.11;
  for (const side of [-1, 1]) {
    const at = x + side * r * 0.36;
    if (mood === 'asleep' || mood === 'beam') {
      pen.beginPath();
      if (mood === 'beam') pen.arc(at, y + r * 0.08, r * 0.15, Math.PI * 1.1, Math.PI * 1.9);
      else pen.arc(at, y - r * 0.04, r * 0.15, Math.PI * 0.1, Math.PI * 0.9);
      pen.stroke();
    } else spot(pen, at, y, r * 0.105);
    if (mood === 'cross' || mood === 'glare') {
      pen.beginPath();
      pen.moveTo(at - side * r * 0.2, y - r * 0.18);
      pen.lineTo(at + side * r * 0.2, y - r * 0.36);
      pen.stroke();
    }
    if (look.glasses) {
      pen.save();
      pen.strokeStyle = who === 'dad' ? '#2a120a' : '#b5762c';
      pen.lineWidth = r * 0.075;
      pen.beginPath();
      pen.arc(at, y, r * 0.27, 0, Math.PI * 2);
      pen.stroke();
      pen.restore();
    }
  }
  const lip = y + r * 0.44;
  pen.beginPath();
  if (pose.teeth === 'none') {
    // Folded in on themselves.
    pen.moveTo(x - r * 0.2, lip);
    pen.lineTo(x + r * 0.2, lip);
    pen.moveTo(x - r * 0.12, lip - r * 0.1);
    pen.lineTo(x - r * 0.1, lip + r * 0.1);
    pen.moveTo(x + r * 0.12, lip - r * 0.1);
    pen.lineTo(x + r * 0.1, lip + r * 0.1);
    pen.stroke();
  } else if (pose.teeth === 'big') {
    pen.roundRect(x - r * 0.5, lip - r * 0.16, r, r * 0.42, r * 0.12);
    pen.fillStyle = '#fffdf0';
    pen.fill();
    pen.lineWidth = r * 0.06;
    for (let i = -2; i <= 2; i++) {
      pen.moveTo(x + i * r * 0.17, lip - r * 0.16);
      pen.lineTo(x + i * r * 0.17, lip + r * 0.26);
    }
    pen.stroke();
  } else if (mood === 'happy') {
    pen.arc(x, lip - r * 0.2, r * 0.3, Math.PI * 0.15, Math.PI * 0.85);
    pen.stroke();
  } else if (mood === 'beam') {
    pen.arc(x, lip - r * 0.12, r * 0.32, 0, Math.PI);
    pen.closePath();
    pen.fillStyle = '#7a1d14';
    pen.fill();
    pen.fillStyle = '#fffdf0';
    pen.fillRect(x - r * 0.25, lip - r * 0.12, r * 0.5, r * 0.11);
  } else if (mood === 'cross') {
    pen.arc(x, lip + r * 0.22, r * 0.26, Math.PI * 1.15, Math.PI * 1.85);
    pen.stroke();
  } else if (mood === 'oh') spot(pen, x, lip, r * 0.14);
  else {
    pen.moveTo(x - r * 0.2, lip);
    pen.lineTo(x + r * 0.2, lip);
    pen.stroke();
  }
  if (look.tache) {
    pen.fillStyle = look.hair;
    pen.beginPath();
    pen.ellipse(x - r * 0.2, y + r * 0.27, r * 0.27, r * 0.1, -0.25, 0, Math.PI * 2);
    pen.ellipse(x + r * 0.2, y + r * 0.27, r * 0.27, r * 0.1, 0.25, 0, Math.PI * 2);
    pen.fill();
  }
  if (pose.thermometer) {
    pen.save();
    pen.translate(x + r * 0.1, lip);
    pen.rotate(-0.35);
    pen.fillStyle = '#fff';
    pen.fillRect(0, -r * 0.08, r * 1.1, r * 0.16);
    pen.fillStyle = '#d4301c';
    pen.fillRect(0, -r * 0.03, r * 0.8, r * 0.06);
    pen.restore();
  }
}

function hair(pen: Pen, look: Look, r: number, up: number, colour: string, solid: boolean): void {
  pen.save();
  pen.translate(0, -up);
  pen.fillStyle = colour;
  pen.beginPath();
  switch (look.style) {
    case 'bob':
      pen.arc(0, 0, r * 1.1, Math.PI * 0.82, Math.PI * 2.18);
      pen.quadraticCurveTo(r * 0.7, -r * 0.1, r * 0.55, -r * 0.5);
      pen.quadraticCurveTo(-r * 0.2, -r * 0.25, -r * 0.72, -r * 0.42);
      pen.quadraticCurveTo(-r * 0.75, 0, -r * 0.9, r * 0.6);
      break;
    case 'long':
      pen.arc(0, 0, r * 1.1, Math.PI * 0.95, Math.PI * 2.05);
      pen.quadraticCurveTo(r * 0.7, -r * 0.45, 0, -r * 0.72);
      pen.quadraticCurveTo(-r * 0.7, -r * 0.45, -r * 1.08, r * 0.15);
      break;
    case 'side':
      pen.arc(0, 0, r * 1.06, Math.PI * 1.02, Math.PI * 1.98);
      pen.quadraticCurveTo(r * 0.6, -r * 0.5, -r * 0.3, -r * 0.52);
      pen.quadraticCurveTo(-r * 0.7, -r * 0.5, -r * 1.05, -r * 0.05);
      break;
    case 'bowl':
      pen.arc(0, 0, r * 1.09, Math.PI * 0.98, Math.PI * 2.02);
      pen.lineTo(r * 0.92, -r * 0.28);
      pen.lineTo(-r * 0.92, -r * 0.28);
      break;
    case 'bun':
      pen.arc(0, -r * 1.18, r * 0.42, 0, Math.PI * 2);
      pen.moveTo(r * 1.04, -r * 0.1);
      pen.arc(0, 0, r * 1.05, -0.1, Math.PI * 1.03, true);
      pen.quadraticCurveTo(-r * 0.6, -r * 0.6, 0, -r * 0.62);
      pen.quadraticCurveTo(r * 0.6, -r * 0.6, r * 1.04, -r * 0.1);
      break;
    case 'tuft':
      pen.ellipse(0, -r * 1.02, r * 0.16, r * 0.4, 0.5, 0, Math.PI * 2);
      pen.ellipse(-r * 0.2, -r * 1, r * 0.14, r * 0.34, -0.4, 0, Math.PI * 2);
      break;
    case 'comb':
      pen.ellipse(-r * 0.98, -r * 0.05, r * 0.2, r * 0.4, 0, 0, Math.PI * 2);
      pen.ellipse(r * 0.98, -r * 0.05, r * 0.2, r * 0.4, 0, 0, Math.PI * 2);
      break;
    case 'mop':
      for (let i = 0; i < 9; i++) {
        const angle = Math.PI * (1.02 + (i / 8) * 0.96);
        pen.moveTo(Math.cos(angle) * r * 0.95, Math.sin(angle) * r * 0.9);
        pen.arc(Math.cos(angle) * r * 0.92, Math.sin(angle) * r * 0.88, r * 0.42, 0, Math.PI * 2);
      }
      break;
    case 'waves':
      for (let i = 0; i < 7; i++) {
        const angle = Math.PI * (0.94 + (i / 6) * 1.12);
        pen.moveTo(Math.cos(angle) * r * 1.0, Math.sin(angle) * r * 0.95);
        pen.arc(Math.cos(angle) * r * 0.96, Math.sin(angle) * r * 0.92, r * 0.34, 0, Math.PI * 2);
      }
  }
  pen.fill();
  if (look.style === 'comb' && solid) {
    // Six hairs, doing their best.
    pen.strokeStyle = colour;
    pen.lineWidth = r * 0.07;
    for (let i = 0; i < 4; i++) {
      pen.beginPath();
      pen.moveTo(-r * 0.95, -r * (0.3 + i * 0.07));
      pen.quadraticCurveTo(0, -r * (1.2 + i * 0.03) + i * r * 0.1, r * 0.8, -r * (0.55 - i * 0.02));
      pen.stroke();
    }
  }
  pen.restore();
}

function paperHat(pen: Pen, r: number, y: number, colour: string): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.moveTo(-r * 0.86, y + r * 0.16);
  pen.lineTo(-r * 0.98, y - r * 0.62);
  for (let i = 0; i < 4; i++) {
    pen.lineTo(-r * 0.98 + (i + 0.5) * r * 0.49, y - r * 0.2);
    pen.lineTo(-r * 0.98 + (i + 1) * r * 0.49, y - r * 0.66);
  }
  pen.lineTo(r * 0.86, y + r * 0.16);
  pen.quadraticCurveTo(0, y - r * 0.12, -r * 0.86, y + r * 0.16);
  pen.fill();
  pen.fillStyle = '#00000022';
  pen.fillRect(-r * 0.05, y - r * 0.6, r * 0.1, r * 0.6);
}

/** Biscuit. */
export function dog(pen: Pen, pose: Pose): void {
  const s = pose.size;
  pen.save();
  pen.translate(pose.x, pose.y - (pose.hop ?? 0));
  const side = (pose.look ?? 1) < 0 ? -1 : 1;
  pen.scale(side, 1);
  pen.lineCap = pen.lineJoin = 'round';
  const fur = '#d58a35';
  const ear = '#8a4a1c';
  if (pose.memory) {
    pen.strokeStyle = '#fff4d8';
    pen.lineWidth = Math.max(2, s * 0.028);
    pen.setLineDash([s * 0.07, s * 0.055]);
    pen.beginPath();
    pen.ellipse(0, -s * 0.2, s * 0.27, s * 0.15, 0, 0, Math.PI * 2);
    pen.moveTo(s * 0.44, -s * 0.36);
    pen.arc(s * 0.3, -s * 0.36, s * 0.14, 0, Math.PI * 2);
    pen.fillStyle = `${fur}88`;
    pen.fill();
    pen.stroke();
    pen.restore();
    return;
  }
  pen.strokeStyle = fur;
  if (pose.round) {
    // On his back, full to the ears.
    pen.lineWidth = s * 0.075;
    for (const x of [-0.16, -0.06, 0.1, 0.2]) {
      pen.beginPath();
      pen.moveTo(x * s, -s * 0.4);
      pen.lineTo(x * s * 1.25, -s * 0.56);
      pen.stroke();
    }
    pen.fillStyle = fur;
    pen.beginPath();
    pen.ellipse(0, -s * 0.25, s * 0.36, s * 0.25, 0, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = '#f7dfae';
    pen.beginPath();
    pen.ellipse(0, -s * 0.32, s * 0.25, s * 0.16, 0, 0, Math.PI * 2);
    pen.fill();
  } else {
    pen.lineWidth = s * 0.07;
    pen.beginPath();
    pen.moveTo(-s * 0.24, -s * 0.24);
    pen.quadraticCurveTo(-s * 0.4, -s * 0.3, -s * 0.36, -s * 0.46);
    pen.stroke();
    pen.lineWidth = s * 0.085;
    for (const x of [-0.2, -0.1, 0.12, 0.2]) {
      pen.beginPath();
      pen.moveTo(x * s, -s * 0.16);
      pen.lineTo(x * s, -s * 0.04);
      pen.stroke();
    }
    pen.fillStyle = fur;
    pen.beginPath();
    pen.ellipse(0, -s * 0.23, s * 0.29, s * 0.14, -0.08, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = '#d4301c';
    pen.beginPath();
    pen.ellipse(s * 0.2, -s * 0.3, s * 0.05, s * 0.12, -0.5, 0, Math.PI * 2);
    pen.fill();
  }
  const hx = pose.round ? s * 0.42 : s * 0.3;
  const hy = pose.round ? -s * 0.16 : -s * 0.4;
  spot(pen, hx, hy, s * 0.145, fur);
  pen.fillStyle = '#f7dfae';
  pen.beginPath();
  pen.ellipse(hx + s * 0.09, hy + s * 0.05, s * 0.095, s * 0.07, 0, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = ear;
  pen.beginPath();
  pen.ellipse(hx - s * 0.09, hy + s * 0.01, s * 0.055, s * 0.12, 0.25, 0, Math.PI * 2);
  pen.fill();
  spot(pen, hx + s * 0.165, hy + s * 0.03, s * 0.032, '#2a120a');
  if (pose.mood === 'asleep' || pose.round) {
    pen.strokeStyle = '#2a120a';
    pen.lineWidth = s * 0.018;
    pen.beginPath();
    pen.arc(hx + s * 0.05, hy - s * 0.035, s * 0.028, 0.2, Math.PI - 0.2);
    pen.stroke();
  } else spot(pen, hx + s * 0.05, hy - s * 0.035, s * 0.021, '#2a120a');
  if (pose.hat) {
    pen.translate(hx, 0);
    paperHat(pen, s * 0.12, hy - s * 0.1, pose.hat);
  }
  pen.restore();
}

/** The things you can carry, standing on `y`, about `s` across. */
export function thing(pen: Pen, what: Thing, x: number, y: number, s: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(s / 100, s / 100);
  pen.lineCap = pen.lineJoin = 'round';
  switch (what) {
    case 'teeth':
      pen.fillStyle = '#e8708a';
      pen.beginPath();
      pen.roundRect(-40, -56, 80, 50, 22);
      pen.fill();
      pen.fillStyle = '#fffdf0';
      for (const [row, top] of [[0, -46], [1, -29]] as const) for (let i = 0; i < 6; i++) {
        pen.beginPath();
        pen.roundRect(-33 + i * 11, top + row, 10, 15, 4);
        pen.fill();
      }
      break;
    case 'pole':
      pen.strokeStyle = '#a3652e';
      pen.lineWidth = 9;
      pen.beginPath();
      pen.moveTo(-34, -4);
      pen.lineTo(26, -78);
      pen.stroke();
      pen.strokeStyle = '#8d97a5';
      pen.beginPath();
      pen.arc(36, -88, 13, Math.PI * 0.8, Math.PI * 2.2);
      pen.stroke();
      break;
    case 'string':
      spot(pen, 0, -34, 33, '#d9b06c');
      pen.strokeStyle = '#a87a3a';
      pen.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        pen.beginPath();
        pen.ellipse(0, -34, 32, Math.abs(i) * 11 + 4, i * 0.5, 0, Math.PI);
        pen.stroke();
      }
      pen.beginPath();
      pen.moveTo(28, -14);
      pen.quadraticCurveTo(52, 6, 40, -22);
      pen.stroke();
      break;
    case 'battery':
      pen.fillStyle = '#d4301c';
      pen.beginPath();
      pen.roundRect(-20, -72, 40, 70, 7);
      pen.fill();
      pen.fillStyle = '#f0b429';
      pen.fillRect(-20, -72, 40, 20);
      pen.fillStyle = '#8d97a5';
      pen.fillRect(-9, -82, 18, 11);
      pen.fillStyle = '#fff';
      pen.fillRect(-10, -34, 20, 6);
      pen.fillRect(-3, -41, 6, 20);
      break;
    case 'game':
      pen.fillStyle = '#1f6d55';
      pen.beginPath();
      pen.roundRect(-46, -50, 92, 46, 4);
      pen.fill();
      pen.fillStyle = '#d4301c';
      pen.fillRect(-46, -40, 92, 24);
      pen.fillStyle = '#fff6e0';
      pen.font = '700 15px "Albert Sans", sans-serif';
      pen.textAlign = 'center';
      pen.fillText('MORTGAGE', 0, -22);
      break;
    case 'hedgehog':
      pen.fillStyle = '#7a3f9c';
      pen.beginPath();
      for (let i = 0; i <= 14; i++) {
        const angle = Math.PI + (i / 14) * Math.PI;
        const far = i % 2 ? 46 : 34;
        pen.lineTo(Math.cos(angle) * far, -14 + Math.sin(angle) * far);
      }
      pen.closePath();
      pen.fill();
      pen.fillStyle = '#f3a0b8';
      pen.beginPath();
      pen.moveTo(14, -34);
      pen.quadraticCurveTo(38, -26, 50, -10);
      pen.quadraticCurveTo(40, 0, 10, -2);
      pen.fill();
      pen.fillRect(-32, -14, 60, 12);
      spot(pen, 28, -20, 4, '#2a120a');
      spot(pen, 50, -11, 5, '#2a120a');
      break;
    case 'record':
      pen.fillStyle = '#e98a1f';
      pen.fillRect(-38, -76, 72, 72);
      spot(pen, 12, -40, 34, '#1d1418');
      spot(pen, 12, -40, 12, '#e8cf9a');
      spot(pen, 12, -40, 3, '#1d1418');
      pen.fillStyle = '#e98a1f';
      pen.fillRect(-38, -76, 44, 72);
      pen.fillStyle = '#fff1d6';
      spot(pen, -16, -44, 13);
      break;
    case 'fifty':
      pen.fillStyle = '#b8c0c8';
      pen.strokeStyle = '#7d8893';
      pen.lineWidth = 5;
      pen.beginPath();
      for (let i = 0; i < 7; i++) pen.lineTo(Math.sin((i / 7) * Math.PI * 2) * 34, -38 - Math.cos((i / 7) * Math.PI * 2) * 34);
      pen.closePath();
      pen.fill();
      pen.stroke();
      pen.fillStyle = '#4d5661';
      pen.font = '800 30px "Albert Sans", sans-serif';
      pen.textAlign = 'center';
      pen.fillText('50', 0, -27);
      break;
    case 'plate':
      pen.fillStyle = '#fff6e0';
      pen.beginPath();
      pen.ellipse(0, -12, 48, 11, 0, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = '#c3cbd3';
      pen.beginPath();
      pen.moveTo(-38, -14);
      pen.lineTo(-26, -44);
      pen.lineTo(-10, -40);
      pen.lineTo(4, -56);
      pen.lineTo(20, -42);
      pen.lineTo(38, -14);
      pen.closePath();
      pen.fill();
      pen.strokeStyle = '#ffffff';
      pen.lineWidth = 3;
      pen.beginPath();
      pen.moveTo(-20, -20);
      pen.lineTo(-10, -40);
      pen.lineTo(6, -22);
      pen.lineTo(20, -42);
      pen.stroke();
  }
  pen.restore();
}
