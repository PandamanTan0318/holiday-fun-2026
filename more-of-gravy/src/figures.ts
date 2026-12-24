import type { MiserId } from './misers';

export type Mood = 'cross' | 'doubt' | 'scared' | 'soft' | 'faint' | 'thawed' | 'huff';

interface Look {
  readonly skin: string;
  /** Half the width and height of the head. */
  readonly wide: number;
  readonly tall: number;
  /** How much of the head is jaw. */
  readonly jaw: number;
  readonly nose: 'beak' | 'button' | 'bulb' | 'long' | 'snub';
  readonly cap: 'long' | 'mob' | 'tasselled' | 'lace' | 'square' | 'topper' | 'kerchief' | 'none';
  readonly capColour: string;
  readonly hair: 'none' | 'tufts' | 'bun' | 'curls' | 'wild' | 'side' | 'pigtail';
  readonly hairColour: string;
  readonly face?: 'moustache' | 'whiskers' | 'chins' | 'stubble';
  readonly glasses?: 'round' | 'half' | 'monocle' | 'up';
  readonly shirt: string;
}

const LOOKS: Readonly<Record<MiserId | 'scrooge' | 'clutch', Look>> = {
  pinch: { skin: '#d9b48f', wide: 44, tall: 66, jaw: 0.72, nose: 'long', cap: 'long', capColour: '#b9c4b0', hair: 'tufts', hairColour: '#8b8578', shirt: '#c9cdb8' },
  percival: { skin: '#eec3a0', wide: 52, tall: 50, jaw: 1, nose: 'button', cap: 'none', capColour: '#fff', hair: 'curls', hairColour: '#c47a35', shirt: '#dfe4ea' },
  frine: { skin: '#d8ab90', wide: 46, tall: 64, jaw: 0.66, nose: 'beak', cap: 'lace', capColour: '#e6e1d2', hair: 'bun', hairColour: '#5c4a42', glasses: 'half', shirt: '#4c4a63' },
  suet: { skin: '#e3a081', wide: 70, tall: 62, jaw: 1.2, nose: 'bulb', cap: 'tasselled', capColour: '#8d2f3a', hair: 'none', hairColour: '#b9b3a5', face: 'chins', shirt: '#e3d6b2' },
  sneep: { skin: '#cfa886', wide: 48, tall: 68, jaw: 0.6, nose: 'snub', cap: 'square', capColour: '#31344f', hair: 'wild', hairColour: '#cfccc2', glasses: 'round', shirt: '#7d8a9b' },
  twins: { skin: '#cda587', wide: 40, tall: 56, jaw: 0.8, nose: 'beak', cap: 'long', capColour: '#b98a2f', hair: 'side', hairColour: '#3a332f', face: 'stubble', shirt: '#b5a888' },
  clutch: { skin: '#c99a7c', wide: 46, tall: 50, jaw: 0.95, nose: 'bulb', cap: 'long', capColour: '#7a3f6b', hair: 'side', hairColour: '#3a332f', face: 'stubble', shirt: '#a7937c' },
  rime: { skin: '#dfc4b6', wide: 46, tall: 62, jaw: 0.7, nose: 'snub', cap: 'none', capColour: '#fff', hair: 'curls', hairColour: '#e4e8ea', shirt: '#8fa9bd' },
  colonel: { skin: '#d98d6c', wide: 58, tall: 60, jaw: 1.05, nose: 'bulb', cap: 'tasselled', capColour: '#2f3f6b', hair: 'none', hairColour: '#e9e4d6', face: 'moustache', glasses: 'monocle', shirt: '#c0392f' },
  mould: { skin: '#bfae93', wide: 44, tall: 72, jaw: 0.62, nose: 'long', cap: 'topper', capColour: '#22252b', hair: 'side', hairColour: '#22252b', shirt: '#d8d6cc' },
  dredge: { skin: '#cb9c82', wide: 56, tall: 58, jaw: 0.9, nose: 'button', cap: 'mob', capColour: '#d8c9d2', hair: 'curls', hairColour: '#8a8f94', glasses: 'round', shirt: '#6b4f68' },
  marley: { skin: '#c5e6d6', wide: 46, tall: 64, jaw: 0.76, nose: 'long', cap: 'kerchief', capColour: '#eefaf2', hair: 'pigtail', hairColour: '#8fb7a6', glasses: 'up', shirt: '#9cc7b5' },
  scrooge: { skin: '#e0b494', wide: 42, tall: 64, jaw: 0.6, nose: 'beak', cap: 'long', capColour: '#f1ede0', hair: 'side', hairColour: '#eeeae0', shirt: '#f1ede0' },
};

const INK = '#15191d';
const line = (d: string, wide = 3.4, more = ''): string => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const shape = (d: string, fill: string, wide = 3.4): string => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${wide}" stroke-linejoin="round"/>`;
/** Shading in short strokes, as an engraver would. */
const hatch = (x: number, y: number, lines: number, long: number, step = 6, lean = 0.5): string =>
  Array.from({ length: lines }, (_, i) => `M${x + i * step * 0.2} ${y + i * step}l${long - i * 1.5} ${-(long - i * 1.5) * lean}`).join('');

function skull({ wide: w, tall: h, jaw }: Look): string {
  const j = w * jaw;
  return `M${-w} ${-h * 0.25}C${-w} ${-h * 1.05} ${w} ${-h * 1.05} ${w} ${-h * 0.25}C${w * 1.04} ${h * 0.3} ${j} ${h * 0.55} ${j * 0.62} ${h * 0.86}C${j * 0.35} ${h * 1.06} ${-j * 0.35} ${h * 1.06} ${-j * 0.62} ${h * 0.86}C${-j} ${h * 0.55} ${-w * 1.04} ${h * 0.3} ${-w} ${-h * 0.25}Z`;
}

function hair({ hair: kind, hairColour: colour, wide: w, tall: h }: Look, scared: boolean): string {
  const up = scared ? 14 : 0;
  switch (kind) {
    case 'none':
      return '';
    case 'tufts':
      return [-1, 1].map((s) => shape(`M${s * (w - 6)} ${-h * 0.3}q${s * 22} ${-12 - up} ${s * 28} ${4 - up}q${s * -8} 0 ${s * -6} 8q${s * 6} 4 ${s * 2} 12q${s * -14} 4 ${s * -22} -2z`, colour)).join('');
    case 'side':
      return [-1, 1].map((s) => shape(`M${s * (w - 4)} ${-h * 0.45}q${s * 20} ${4 - up} ${s * 16} 22l${s * 5} 8l${s * -8} 4l${s * 2} 10l${s * -17} -4z`, colour)).join('');
    case 'wild':
      return [-1, 1].map((s) => shape(`M${s * (w - 10)} 14L${s * (w + 22)} 20L${s * (w + 14)} 4L${s * (w + 36)} ${-6 - up}L${s * (w + 14)} -14L${s * (w + 30)} ${-34 - up}L${s * (w + 6)} ${-32}L${s * (w + 8)} ${-54 - up}L${s * (w - 14)} -40Z`, colour)).join('');
    case 'bun':
      return shape(`M${-w - 4} -6C${-w - 10} ${-h * 1.2} ${w + 10} ${-h * 1.2} ${w + 4} -6l-10 4q-6 -34 -${w - 8} -36q-${w - 14} 2 -${w - 8} 36z`, colour);
    case 'curls': {
      const ring = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (1.02 + (i / 8) * 0.96);
        return `<circle cx="${(Math.cos(a) * (w + 6)).toFixed(1)}" cy="${(Math.sin(a) * (h * 0.78 + up * 0.5) - 6).toFixed(1)}" r="${15 + (i % 2) * 3}" fill="${colour}" stroke="${INK}" stroke-width="3.2"/>`;
      });
      return ring.join('') + [-1, 1].map((s) => `<circle cx="${s * (w + 4)}" cy="10" r="13" fill="${colour}" stroke="${INK}" stroke-width="3.2"/>`).join('');
    }
    case 'pigtail':
      return shape(`M${-w + 4} -14q-18 6 -22 26q-10 6 -4 18l-6 ${22 - up}l12 -10l8 8q4 -20 -2 -26q6 -12 16 -18z`, colour) + shape(`M${w - 4} ${-h * 0.4}q16 6 12 24q-8 6 -14 2z`, colour);
  }
}

function cap({ cap: kind, capColour: colour, wide: w, tall: h }: Look, scared: boolean): string {
  const y = -h * 0.42;
  const band = (fill: string) => shape(`M${-w - 5} ${y + 4}Q0 ${y - 20} ${w + 5} ${y + 4}L${w + 3} ${y - 12}Q0 ${y - 36} ${-w - 3} ${y - 12}Z`, fill);
  switch (kind) {
    case 'none':
      return '';
    case 'long': {
      const flop = scared ? `Q${-w * 0.2} ${y - 120} 6 ${y - 150}Q${w * 0.5} ${y - 90} ${w + 2} ${y - 8}` : `Q${-w * 0.6} ${y - 86} ${w * 0.4} ${y - 78}Q${w + 34} ${y - 66} ${w + 38} ${y + 10}Q${w + 18} ${y - 30} ${w + 2} ${y - 8}`;
      const tip = scared ? [6, y - 154] : [w + 38, y + 16];
      return shape(`M${-w - 2} ${y - 8}${flop}Z`, colour) + line(hatch(-w * 0.5, y - 30, 4, 22), 2) + band(colour) + `<circle cx="${tip[0]}" cy="${tip[1]}" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
    }
    case 'tasselled':
      return (
        shape(`M${-w + 4} ${y - 8}Q${-w + 6} ${y - 54} 0 ${y - 56}Q${w - 6} ${y - 54} ${w - 4} ${y - 8}Z`, colour) +
        band(colour) +
        line(`M0 ${y - 56}Q${w * 0.9} ${y - (scared ? 90 : 58)} ${w + 6} ${y - (scared ? 70 : 14)}`, 3) +
        shape(`M${w} ${y - (scared ? 70 : 14)}h12l4 20h-20z`, '#e2b04a', 2.6)
      );
    case 'mob': {
      const puff = shape(`M${-w - 8} ${y}Q${-w - 26} ${y - 70} 0 ${y - 72}Q${w + 26} ${y - 70} ${w + 8} ${y}Z`, colour);
      const frill = Array.from({ length: 8 }, () => `q${(w * 2 + 24) / 16} 14 ${(w * 2 + 24) / 8} 0`).join('');
      return puff + shape(`M${-w - 12} ${y}${frill}L${w + 6} ${y - 14}Q0 ${y - 28} ${-w - 6} ${y - 14}Z`, colour) + line(`M${-w * 0.4} ${y - 30}q6 -20 2 -32M${w * 0.4} ${y - 30}q-6 -20 0 -32`, 2);
    }
    case 'lace':
      return shape(`M${-w - 2} ${y + 8}Q${-w - 6} ${y - 50} 0 ${y - 54}Q${w + 6} ${y - 50} ${w + 2} ${y + 8}q-8 6 -12 -4q-8 8 -14 -4q-8 8 -${w - 26} -4q-8 8 -${w - 26} 4q-8 8 -14 0q-6 8 -12 4z`, colour) + line(`M${w - 6} ${y + 6}q14 40 -6 78M${-w + 6} ${y + 6}q-14 40 6 78`, 3);
    case 'square':
      return shape(`M${-w + 2} ${y + 2}Q0 ${y - 18} ${w - 2} ${y + 2}L${w - 6} ${y - 24}H${-w + 6}Z`, colour) + shape(`M0 ${y - 46}L${w + 24} ${y - 26}L0 ${y - 8}L${-w - 24} ${y - 26}Z`, colour) + line(`M0 ${y - 27}L${w + 6} ${y - 22}v30`, 2.6, 'style="stroke:#e2b04a"') + `<circle cx="${w + 6}" cy="${y + 10}" r="5" fill="#e2b04a"/>`;
    case 'topper':
      return shape(`M${-w + 6} ${y - 4}L${-w + 2} ${y - 92}Q0 ${y - 102} ${w - 2} ${y - 92}L${w - 6} ${y - 4}Z`, colour) + shape(`M${-w - 18} ${y - 6}Q0 ${y - 24} ${w + 18} ${y - 6}Q0 ${y + 12} ${-w - 18} ${y - 6}Z`, colour) + shape(`M${-w + 6} ${y - 14}Q0 ${y - 26} ${w - 6} ${y - 14}l-1 -16Q0 ${y - 42} ${-w + 7} ${y - 30}Z`, '#5b5f6b', 2) + line(hatch(w * 0.1, y - 52, 5, 20), 2, 'opacity=".5"');
    case 'kerchief':
      return '';
  }
}

/** Marley's kerchief goes under the chin and over the top. */
const kerchief = ({ wide: w, tall: h, capColour }: Look): string =>
  shape(`M${-w - 2} ${-h * 0.3}C${-w - 4} ${h * 0.5} ${-w * 0.5} ${h * 1.1} 0 ${h * 1.12}C${w * 0.5} ${h * 1.1} ${w + 4} ${h * 0.5} ${w + 2} ${-h * 0.3}L${w - 12} ${-h * 0.3}C${w - 10} ${h * 0.45} ${w * 0.4} ${h * 0.86} 0 ${h * 0.88}C${-w * 0.4} ${h * 0.86} ${-w + 10} ${h * 0.45} ${-w + 12} ${-h * 0.3}Z`, capColour, 3) +
  shape(`M${-w - 2} ${-h * 0.28}Q0 ${-h * 1.22} ${w + 2} ${-h * 0.28}L${w - 12} ${-h * 0.28}Q0 ${-h * 0.96} ${-w + 12} ${-h * 0.28}Z`, capColour, 3) +
  shape(`M-4 ${-h * 0.82}q-26 -26 -30 -6q4 12 28 8q26 8 32 -6q-4 -18 -30 4z`, capColour, 3);

function eyes(mood: Mood, look: Look, watch: number): string {
  const at = look.wide * 0.46;
  const y = -4;
  const two = (draw: (s: number) => string): string => draw(-1) + draw(1);
  const white = (s: number, rx: number, ry: number, px: number, py: number, pr: number): string =>
    `<ellipse cx="${s * at}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fffdf4" stroke="${INK}" stroke-width="3"/><circle cx="${s * at + px}" cy="${y + py}" r="${pr}" fill="${INK}"/>`;
  switch (mood) {
    case 'cross':
      return two((s) => white(s, 10, 8, watch * 4, 1, 4) + shape(`M${s * (at + 12)} ${y - 11}L${s * (at - 12)} ${y - 1}L${s * (at - 12)} ${y - 12}L${s * (at + 12)} ${y - 18}Z`, look.skin, 0) + line(`M${s * (at + 13)} ${y - 11}L${s * (at - 12)} ${y - 2}`)) + two((s) => line(`M${s * (at + 15)} ${y - 21}Q${s * at} ${y - 20} ${s * (at - 14)} ${y - 9}`, 6.5, brow(look)));
    case 'huff':
      return two((s) => line(`M${s * (at - 11)} ${y + 3}L${s * (at + 9)} ${y - 3}M${s * (at - 11)} ${y + 3}l${s * 14} 5`)) + two((s) => line(`M${s * (at + 15)} ${y - 18}Q${s * at} ${y - 16} ${s * (at - 14)} ${y - 6}`, 6.5, brow(look)));
    case 'doubt':
      return two((s) => white(s, 10, s < 0 ? 9 : 6, watch * 6, 0, 4)) + line(`M${-at - 14} ${y - 20}Q${-at} ${y - 32} ${-at + 12} ${y - 20}`, 6, brow(look)) + line(`M${at - 13} ${y - 10}Q${at} ${y - 12} ${at + 14} ${y - 13}`, 6, brow(look));
    case 'scared':
      return two((s) => white(s, 14, 17, watch * 5, 1, 3.4)) + two((s) => line(`M${s * (at - 13)} ${y - 32}Q${s * at} ${y - 38} ${s * (at + 14)} ${y - 26}`, 5.5, brow(look)));
    case 'soft':
      return (
        two((s) => white(s, 11, 11, watch * 3, 1, 6) + `<circle cx="${s * at + watch * 3 + 2.4}" cy="${y - 2}" r="2.2" fill="#fff"/>`) +
        two((s) => line(`M${s * (at + 14)} ${y - 15}Q${s * at} ${y - 22} ${s * (at - 12)} ${y - 25}`, 5.5, brow(look))) +
        `<path class="tear" d="M${at + 9} ${y + 12}q7 10 0 14q-7 -4 0 -14z" fill="#a9dcf0" stroke="${INK}" stroke-width="2"/>`
      );
    case 'faint':
      return two((s) => line(`M${s * at - 9} ${y - 7}l18 14m0 -14l-18 14`, 4));
    case 'thawed':
      return two((s) => line(`M${s * at - 12} ${y + 4}q12 -16 24 0`, 4.4)) + two((s) => line(`M${s * (at - 12)} ${y - 21}Q${s * at} ${y - 28} ${s * (at + 13)} ${y - 18}`, 5.5, brow(look)));
  }
}
const brow = ({ hairColour }: Look): string => `style="stroke:color-mix(in srgb, ${hairColour} 60%, ${INK})"`;

function mouth(mood: Mood, { tall: h, wide: w, face }: Look): string {
  const y = h * 0.56;
  const drop = face === 'moustache' ? 6 : 0;
  switch (mood) {
    case 'cross':
      return line(`M${-w * 0.36} ${y + 5}Q0 ${y - 9} ${w * 0.36} ${y + 5}`, 4) + line(`M${-w * 0.18} ${y + 12}h${w * 0.36}`, 2);
    case 'doubt':
      return line(`M${-w * 0.36} ${y + 2}q${w * 0.18} -9 ${w * 0.36} -1t${w * 0.38} -6`, 4);
    case 'scared':
      return `<ellipse class="gape" cx="0" cy="${y + drop + 2}" rx="${w * 0.24}" ry="${h * 0.2}" fill="#3a1a1c" stroke="${INK}" stroke-width="3.4"/><path d="M${-w * 0.15} ${y + drop - h * 0.1}h${w * 0.3}v5h${-w * 0.3}z" fill="#fffdf4"/>`;
    case 'soft':
      return line(`M${-w * 0.3} ${y}q${w * 0.15} 8 ${w * 0.3} 6t${w * 0.3} -8`, 4);
    case 'faint':
      return shape(`M${-w * 0.3} ${y - 2}Q0 ${y + 4} ${w * 0.3} ${y - 2}Q0 ${y + 20} ${-w * 0.3} ${y - 2}Z`, '#3a1a1c') + shape(`M4 ${y + 3}q14 0 12 14q-6 8 -12 0z`, '#d9727a', 2.6);
    case 'thawed':
      return shape(`M${-w * 0.42} ${y - 6}Q0 ${y + 4} ${w * 0.42} ${y - 6}Q${w * 0.3} ${y + 22} 0 ${y + 22}Q${-w * 0.3} ${y + 22} ${-w * 0.42} ${y - 6}Z`, '#7a2c30') + `<path d="M${-w * 0.33} ${y - 1}Q0 ${y + 6} ${w * 0.33} ${y - 1}l-3 6Q0 ${y + 11} ${-w * 0.33 + 3} ${y + 5}z" fill="#fffdf4"/>`;
    case 'huff':
      return `<ellipse cx="0" cy="${y + 2}" rx="7" ry="8" fill="#3a1a1c" stroke="${INK}" stroke-width="3.4"/>` + line(`M-14 ${y - 6}q-4 8 0 16M14 ${y - 6}q4 8 0 16`, 2.4);
  }
}

function nose({ nose: kind, skin, tall: h }: Look): string {
  const n = h * 0.3;
  switch (kind) {
    case 'long':
      return shape(`M-6 -6Q-12 ${n * 0.8} -13 ${n}Q0 ${n + 14} 12 ${n}Q8 ${n * 0.6} 6 -6`, skin, 3.2);
    case 'beak':
      return shape(`M-5 -8Q-20 6 -16 ${n * 0.8}Q-10 ${n + 12} 2 ${n}Q10 ${n - 2} 6 -8`, skin, 3.2);
    case 'bulb':
      return shape(`M-6 0Q-20 6 -19 ${n * 0.8}Q-14 ${n + 14} 0 ${n + 11}Q14 ${n + 14} 19 ${n * 0.8}Q20 6 6 0`, `color-mix(in srgb, ${skin} 72%, #c4453a)`, 3.2);
    case 'button':
      return shape(`M-9 ${n * 0.7}Q-9 ${n + 9} 0 ${n + 9}Q9 ${n + 9} 9 ${n * 0.7}Q0 ${n * 0.3} -9 ${n * 0.7}`, `color-mix(in srgb, ${skin} 80%, #c4453a)`, 3.2);
    case 'snub':
      return line(`M-4 -2Q-12 ${n * 0.8} -10 ${n}Q0 ${n + 9} 11 ${n}`, 3.4);
  }
}

function extras(look: Look, mood: Mood): string {
  const { glasses, face, wide: w, tall: h } = look;
  const at = w * 0.46;
  const parts: string[] = [];
  const slip = mood === 'scared' ? 8 : 0;
  if (glasses === 'round') parts.push(line(`M${-at - 17} ${-2 + slip}a17 17 0 1 0 34 0a17 17 0 1 0 -34 0M${at - 17} ${-2 + slip}a17 17 0 1 0 34 0a17 17 0 1 0 -34 0M${-at + 17} ${-3 + slip}Q0 ${-9 + slip} ${at - 17} ${-3 + slip}`, 3));
  if (glasses === 'half') parts.push(line(`M${-at - 15} ${8 + slip}h30q-2 17 -15 17t-15 -17M${at - 15} ${8 + slip}h30q-2 17 -15 17t-15 -17M${-at + 15} ${8 + slip}Q0 ${3 + slip} ${at - 15} ${8 + slip}`, 3));
  if (glasses === 'monocle') parts.push(mood === 'scared' || mood === 'faint' ? line(`M${at + 12} 34a15 15 0 1 0 30 0a15 15 0 1 0 -30 0M${at + 40} 44q14 30 -4 50`, 3) : line(`M${at - 18} -3a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M${at + 17} 4q16 40 2 84`, 3));
  if (glasses === 'up') parts.push(line(`M${-at - 14} ${-h * 0.52}a13 11 0 1 0 26 0a13 11 0 1 0 -26 0M${at - 12} ${-h * 0.52}a13 11 0 1 0 26 0a13 11 0 1 0 -26 0M${-at + 12} ${-h * 0.54}Q0 ${-h * 0.6} ${at - 12} ${-h * 0.54}`, 2.8));
  if (face === 'moustache') parts.push(shape(`M0 ${h * 0.4}Q-20 ${h * 0.32} -34 ${h * 0.5}Q-50 ${h * 0.62} -58 ${h * 0.4}Q-60 ${h * 0.78} -34 ${h * 0.7}Q-12 ${h * 0.7} 0 ${h * 0.52}Q12 ${h * 0.7} 34 ${h * 0.7}Q60 ${h * 0.78} 58 ${h * 0.4}Q50 ${h * 0.62} 34 ${h * 0.5}Q20 ${h * 0.32} 0 ${h * 0.4}Z`, look.hairColour));
  if (face === 'chins') parts.push(line(`M${-w * 0.62} ${h * 0.84}Q0 ${h * 1.12} ${w * 0.62} ${h * 0.84}M${-w * 0.78} ${h * 1.02}Q0 ${h * 1.4} ${w * 0.78} ${h * 1.02}`, 3));
  if (face === 'stubble') parts.push(`<path d="M${-w * 0.4} ${h * 0.7}h1m9 5h1m9 3h1m9 0h1m9 -4h1m-25 10h1m9 2h1m8 -3h1" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>`);
  return parts.join('');
}

/** A head on its own, about 200 units tall, with (0,0) between the eyes. `watch` is where it looks, from -1 to 1. */
export function head(who: keyof typeof LOOKS, mood: Mood, watch = -1): string {
  const look = LOOKS[who];
  const { wide: w, tall: h, skin } = look;
  const pink = mood === 'thawed' || mood === 'soft';
  const puffed = mood === 'huff' ? [-1, 1].map((s) => shape(`M${s * w * 0.3} ${h * 0.3}Q${s * (w + 16)} ${h * 0.14} ${s * (w + 4)} ${h * 0.52}Q${s * w * 0.7} ${h * 0.8} ${s * w * 0.3} ${h * 0.7}`, `color-mix(in srgb, ${skin} 80%, #d0553f)`)).join('') : '';
  const ears = [-1, 1].map((s) => shape(`M${s * (w - 4)} -6Q${s * (w + 16)} -14 ${s * (w + 12)} 6Q${s * (w + 8)} 20 ${s * (w - 4)} 14Z`, skin)).join('');
  return (
    (look.hair === 'curls' || look.hair === 'wild' ? hair(look, mood === 'scared') : '') +
    (look.hair === 'bun' ? `<circle cx="0" cy="${-h * 0.98}" r="20" fill="${look.hairColour}" stroke="${INK}" stroke-width="3.4"/>` : '') +
    ears +
    shape(skull(look), skin, 4) +
    line(hatch(w * 0.34, h * 0.34, 5, w * 0.42) + hatch(-w * 0.94, -h * 0.02, 3, 11, 7), 1.8, 'opacity=".45"') +
    (pink ? [-1, 1].map((s) => `<ellipse cx="${s * w * 0.62}" cy="${h * 0.26}" rx="12" ry="8" fill="#e2574c" opacity=".45"/>`).join('') : '') +
    (look.hair === 'bun' || look.hair === 'tufts' || look.hair === 'side' || look.hair === 'pigtail' ? hair(look, mood === 'scared') : '') +
    eyes(mood, look, watch) +
    puffed +
    mouth(mood, look) +
    extras(look, mood) +
    nose(look) +
    (look.cap === 'kerchief' ? kerchief(look) : cap(look, mood === 'scared'))
  );
}

/** From the shoulders down to the blanket, with both hands on it. */
export function shoulders(who: keyof typeof LOOKS, mood: Mood): string {
  const { shirt, skin, wide: w, tall: h } = LOOKS[who];
  const neck = h * 0.7;
  const up = mood === 'scared' ? -34 : 0;
  const hand = (s: number): string => shape(`M${s * (w + 30)} ${neck + 92 + up}q${s * -4} -20 ${s * -16} -18q${s * -8} -6 ${s * -14} 2q${s * -10} -4 ${s * -13} 6q${s * -8} 2 ${s * -5} 14z`, skin, 3.2) + line(`M${s * (w + 14)} ${neck + 78 + up}v10M${s * (w + 0)} ${neck + 80 + up}v9`, 2.2);
  return (
    shape(`M${-w * 0.42} ${neck - 6}V${neck + 16}Q${-w - 30} ${neck + 20} ${-w - 46} ${neck + 130}H${w + 46}Q${w + 30} ${neck + 20} ${w * 0.42} ${neck + 16}V${neck - 6}Z`, shirt, 4) +
    line(hatch(w * 0.5, neck + 50, 7, 34, 9) + `M0 ${neck + 24}V${neck + 120}`, 2, 'opacity=".55"') +
    shape(`M${-w * 0.5} ${neck + 12}q${w * 0.16} 20 ${w * 0.34} 8q${w * 0.16} 14 ${w * 0.32} 0q${w * 0.18} 12 ${w * 0.34} -8q${-w * 0.5} 8 ${-w} 0z`, shirt, 3) +
    hand(-1) +
    hand(1)
  );
}

/** Jacob himself, floating: coat, chain and `links` things still hanging from it. */
export function ghost(mood: Mood, links: number): string {
  const boxes = Array.from({ length: links }, (_, i) => {
    const t = links > 1 ? i / (links - 1) : 0.5;
    const x = -64 + t * 128;
    const y = 214 + Math.sin(t * Math.PI) * 34;
    return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(t - 0.5) * -24})">${i % 3 === 0 ? cashbox : i % 3 === 1 ? padlock : key}</g>`;
  }).join('');
  const beads = links ? Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    return `<ellipse cx="${(-76 + t * 152).toFixed(1)}" cy="${(176 + Math.sin(t * Math.PI) * 36).toFixed(1)}" rx="8" ry="5" transform="rotate(${((0.5 - t) * -50 + (i % 2) * 60).toFixed(0)} ${(-76 + t * 152).toFixed(1)} ${(176 + Math.sin(t * Math.PI) * 36).toFixed(1)})" fill="none" stroke="${INK}" stroke-width="3.6"/>`;
  }).join('') : '';
  return (
    shape('M40 112Q110 124 150 96Q158 78 146 74Q152 60 138 64Q124 62 122 76Q96 86 40 70Z', '#9cc7b5', 3.4) +
    shape('M-22 50V66Q-78 74 -88 190Q-104 270 -84 330Q-74 316 -62 336Q-50 316 -36 342Q-20 318 -2 344Q16 318 34 340Q48 316 62 334Q76 314 88 326Q104 260 88 190Q78 74 22 66V50Z', '#a9d3c1', 4) +
    shape('M-26 70L0 176L26 70Q0 84 -26 70Z', '#e2f6ea', 3) +
    line('M0 104v1M0 124v1M0 144v1', 7) +
    line(hatch(34, 120, 12, 36, 12) + hatch(-78, 210, 8, 24, 13), 2, 'opacity=".4"') +
    shape('M-70 98Q-108 150 -84 192Q-60 204 -46 190Q-60 160 -52 130Z', '#9cc7b5', 3.4) +
    beads +
    boxes +
    head('marley', mood, 1)
  );
}
const cashbox = `<path d="M-15 0h30v22h-30zM-15 7h30M-5 0q0 -9 5 -9t5 9" fill="#6f9786" stroke="${INK}" stroke-width="3"/><path d="M0 11v5" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
const padlock = `<path d="M-11 6h22v18h-22zM-7 6v-7q0 -8 7 -8t7 8v7" fill="#7fa594" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="14" r="3" fill="${INK}"/>`;
const key = `<path d="M0 0v30M0 22h8M0 29h10" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><circle cx="0" cy="-5" r="7" fill="#8fb7a6" stroke="${INK}" stroke-width="3"/>`;

export { hatch, INK, line, shape };
