import type { Looks } from './gents';
import type { Pattern, Stitch } from './knit';
import { shade, wool, type Trio } from './wools';

const f = (n: number): string => String(Math.round(n * 10) / 10);

/** One stitch: two lozenges leaning together. */
export const vee = (x: number, y: number, w: number, h: number): string =>
  `M${f(x)} ${f(y)}l${f(w / 2)} ${f(h * 0.62)}v${f(h * 0.5)}l${f(-w / 2)} ${f(-h * 0.62)}zM${f(x + w)} ${f(y)}l${f(-w / 2)} ${f(h * 0.62)}v${f(h * 0.5)}l${f(w / 2)} ${f(-h * 0.62)}z`;

/** The picture as knitting, `across` wide and centred on `x`, from `y` down. */
function picture({ wide, tall, stitches }: Pattern, wools: Trio, x: number, y: number, across: number): string {
  const size = Math.min(across / wide, across / tall);
  const left = x - (size * wide) / 2;
  const put = (which: Stitch): string => {
    const all = stitches.flatMap((stitch, i) => (stitch === which ? [vee(left + (i % wide) * size, y + Math.floor(i / wide) * size, size, size)] : []));
    const hex = wool(wools[which]);
    return all.length > 0 ? `<path d="${all.join('')}" fill="${hex}" stroke="${shade(hex, -0.28)}" stroke-width=".35"/>` : '';
  };
  return put(1) + put(2);
}

let made = 0;

function head(looks: Looks, x: number, y: number, warm: boolean): string {
  const { skin, shock, hair, whiskers, hat, cloth = '#444', specs, nose, kind } = looks;
  const w = 31 * looks.face;
  const h = 38 * looks.long;
  const dark = shade(skin, -0.16);
  const cold = !warm && !kind;
  const flesh = cold ? mix(skin, '#9fb9d8', 0.24) : skin;
  const parts: string[] = [];
  if (kind === 'moth')
    parts.push(`<path d="M${f(-w * 0.4)} ${f(-h * 0.8)}C-30 -76 -44 -70 -47 -58M${f(w * 0.4)} ${f(-h * 0.8)}C30 -76 44 -70 47 -58" fill="none" stroke="${shock}" stroke-width="3" stroke-linecap="round"/><path d="M-50 -66l3 9-9 1M50 -66l-3 9 9 1M-42 -72l-1 9M42 -72l1 9" fill="none" stroke="${shock}" stroke-width="2.4" stroke-linecap="round"/>`);
  if (hair === 'mop') parts.push(`<path d="M${f(-w - 6)} 8C${f(-w - 14)} -60 ${f(w + 14)} -60 ${f(w + 6)} 8L${f(w - 4)} 14V-14H${f(-w + 4)}V14z" fill="${shock}"/>`);
  if (!kind) parts.push(`<ellipse cx="${f(-w)}" cy="3" rx="6.5" ry="9" fill="${flesh}"/><ellipse cx="${f(w)}" cy="3" rx="6.5" ry="9" fill="${flesh}"/><path d="M${f(-w - 1)} -1q-4 4 0 8M${f(w + 1)} -1q4 4 0 8" stroke="${dark}" stroke-width="1.6" fill="none"/>`);
  parts.push(`<path d="M${f(-w)} -4C${f(-w)} ${f(-h * 1.28)} ${f(w)} ${f(-h * 1.28)} ${f(w)} -4C${f(w)} ${f(h * 0.72)} ${f(w * 0.55)} ${f(h)} 0 ${f(h)}C${f(-w * 0.55)} ${f(h)} ${f(-w)} ${f(h * 0.72)} ${f(-w)} -4z" fill="${flesh}"/>`);
  if (kind !== 'snowman') parts.push(`<circle cx="${f(-w * 0.6)}" cy="${f(h * 0.28)}" r="6.5" fill="${cold ? '#8d9fc9' : '#d9604a'}" opacity=".32"/><circle cx="${f(w * 0.6)}" cy="${f(h * 0.28)}" r="6.5" fill="${cold ? '#8d9fc9' : '#d9604a'}" opacity=".32"/>`);

  if (whiskers === 'full') parts.push(`<path d="M${f(-w)} 0C${f(-w - 8)} 46 -22 ${f(h + 26)} 0 ${f(h + 26)}S${f(w + 8)} 46 ${f(w)} 0Q${f(w * 0.8)} 16 0 15T${f(-w)} 0z" fill="${shock}"/>`);
  if (whiskers === 'beard') parts.push(`<path d="M${f(-w)} 0C${f(-w)} 36 -18 ${f(h + 13)} 0 ${f(h + 13)}S${f(w)} 36 ${f(w)} 0Q${f(w * 0.75)} 14 0 14T${f(-w)} 0z" fill="${shock}"/>`);
  if (whiskers === 'chops') parts.push(`<path d="M${f(-w - 1)} -8Q${f(-w - 5)} 24 ${f(-w * 0.45)} 27Q${f(-w * 0.66)} 10 ${f(-w * 0.76)} -8zM${f(w + 1)} -8Q${f(w + 5)} 24 ${f(w * 0.45)} 27Q${f(w * 0.66)} 10 ${f(w * 0.76)} -8z" fill="${shock}"/>`);

  // The mouth, shut and open. Which one shows is up to the stylesheet.
  const lips = kind === 'snowman' ? '#2f2b33' : lightness(skin) < 0.42 ? '#e39a86' : '#7c2f2a';
  const my = h * 0.56;
  parts.push(warm
    ? `<path class="shut" d="M-9 ${f(my)}q9 7 18 0" fill="none" stroke="${lips}" stroke-width="2.6" stroke-linecap="round"/>`
    : `<path class="shut" d="M-9 ${f(my + 1)}l3.6 -3 3.6 3 3.6 -3 3.6 3 3.6 -3" fill="none" stroke="${lips}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`);
  parts.push(`<ellipse class="wide" cx="0" cy="${f(my + 2)}" rx="6.5" ry="8.5" fill="#5a1d1d"/>`);

  const eye = w * 0.4;
  if (kind === 'moth') parts.push(`<circle cx="${f(-eye)}" cy="-6" r="9.5" fill="#241c22"/><circle cx="${f(eye)}" cy="-6" r="9.5" fill="#241c22"/><circle cx="${f(-eye + 3)}" cy="-9" r="2.8" fill="#fff"/><circle cx="${f(eye + 3)}" cy="-9" r="2.8" fill="#fff"/>`);
  else {
    parts.push(`<g class="eyes"><ellipse cx="${f(-eye)}" cy="-4" rx="2.9" ry="3.7" fill="#2b1d1a"/><ellipse cx="${f(eye)}" cy="-4" rx="2.9" ry="3.7" fill="#2b1d1a"/></g>`);
    if (kind !== 'snowman') {
      const brow = hair === 'none' && shock === '#ffffff' ? '#b9b2a8' : mix(shock, '#4a342a', 0.2);
      const up = cold ? 3 : 0;
      parts.push(`<path d="M${f(-eye - 6)} ${f(-13 + up)}q6 -4 11 ${f(-up)}M${f(eye + 6)} ${f(-13 + up)}q-6 -4 -11 ${f(-up)}" fill="none" stroke="${brow}" stroke-width="3" stroke-linecap="round"/>`);
    }
  }
  if (specs === 'round' || specs === 'square') {
    const box = (cx: number) => (specs === 'round' ? `<circle cx="${f(cx)}" cy="-4" r="9.5"/>` : `<rect x="${f(cx - 10)}" y="-12" width="20" height="15.5" rx="3"/>`);
    parts.push(`<g fill="#fff" fill-opacity=".22" stroke="#2f2b33" stroke-width="2.4">${box(-eye - 0.5)}${box(eye + 0.5)}<path d="M-3.4 -5q3.4 -3 6.8 0" fill="none"/></g>`);
  }
  if (specs === 'monocle') parts.push(`<g fill="none" stroke="#caa03a"><circle cx="${f(eye)}" cy="-4" r="9.5" stroke-width="2.4" fill="#fff" fill-opacity=".25"/><path d="M${f(eye + 8)} 1Q${f(w + 6)} 22 ${f(w - 4)} ${f(h + 8)}" stroke-width="1.3"/></g>`);
  if (kind === 'snowman') parts.push('<path d="M-3 2l27 6-26 5q-5 -5 -1 -11z" fill="#e2702a"/>');
  else if (kind !== 'moth') {
    const n = nose * 6.4;
    parts.push(`<path d="M0 -4Q${f(-n * 1.3)} ${f(n + 1)} ${f(-n * 0.7)} ${f(n * 1.55)}Q0 ${f(n * 2.1)} ${f(n * 0.7)} ${f(n * 1.55)}Q${f(n * 1.3)} ${f(n + 1)} 0 -4z" fill="${cold ? mix(skin, '#7f83c9', 0.45) : mix(skin, '#c9503c', 0.32)}"/>`);
  }

  if (whiskers === 'walrus') parts.push('<path d="M0 13C-9 8 -21 14 -22 28Q-13 24 0 24T22 28C21 14 9 8 0 13z" fill="' + shock + '"/>');
  if (whiskers === 'handlebar') parts.push(`<path d="M0 14C-8 9 -15 21 -26 11Q-28 24 -14 23Q-5 23 0 18Q5 23 14 23Q28 24 26 11C15 21 8 9 0 14z" fill="${shock}"/>`);
  if (whiskers === 'full' || whiskers === 'beard') parts.push(`<path d="M0 13C-8 9 -17 14 -20 22Q-8 23 0 18Q8 23 20 22C17 14 8 9 0 13z" fill="${shade(shock, shock === '#ffffff' ? -0.06 : 0.12)}"/>`);
  if (whiskers === 'pencil') parts.push('<path d="M-2 15q-7 0 -12 4M2 15q7 0 12 4" stroke="' + mix(shock, '#4a342a', 0.35) + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>');

  if (hair === 'sides' || (hat !== 'none' && hair !== 'none' && hair !== 'mop')) parts.push(`<path d="M${f(-w + 1)} -22Q${f(-w - 13)} -12 ${f(-w - 5)} 1Q${f(-w + 3)} -4 ${f(-w + 5)} -18zM${f(w - 1)} -22Q${f(w + 13)} -12 ${f(w + 5)} 1Q${f(w - 3)} -4 ${f(w - 5)} -18z" fill="${shock}"/>`);
  if (hat === 'none') {
    const top = -h * 0.98;
    if (hair === 'parting') parts.push(`<path d="M${f(-w - 1)} -4C${f(-w - 6)} ${f(top - 12)} ${f(w + 6)} ${f(top - 14)} ${f(w + 1)} -4Q${f(w - 2)} -20 ${f(w * 0.5)} -24Q${f(-w * 0.2)} -18 ${f(-w * 0.5)} -28Q${f(-w + 2)} -20 ${f(-w - 1)} -4z" fill="${shock}"/>`);
    if (hair === 'quiff') parts.push(`<path d="M${f(-w - 1)} -4C${f(-w - 5)} -30 ${f(-w * 0.7)} ${f(top - 4)} -8 ${f(top)}C4 ${f(top - 20)} ${f(w + 8)} ${f(top - 14)} ${f(w * 0.7)} ${f(top + 6)}Q${f(w + 4)} -22 ${f(w + 1)} -4Q${f(w - 4)} -24 0 -23T${f(-w - 1)} -4z" fill="${shock}"/>`);
    if (hair === 'mop') parts.push(`<path d="M${f(-w - 2)} 2C${f(-w - 8)} ${f(top - 16)} ${f(w + 8)} ${f(top - 16)} ${f(w + 2)} 2Q${f(w - 3)} -18 ${f(w * 0.4)} -19L${f(w * 0.2)} -14L${f(-w * 0.1)} -20L${f(-w * 0.4)} -14Q${f(-w + 2)} -16 ${f(-w - 2)} 2z" fill="${shock}"/>`);
    if (hair === 'curls') parts.push(`<g fill="${shock}">${[-1, -0.78, -0.42, 0, 0.42, 0.78, 1].map((at) => `<circle cx="${f(at * w)}" cy="${f(-h * 0.3 - Math.sqrt(1 - at * at * 0.86) * h * 0.52)}" r="${f(w * 0.33)}"/>`).join('')}</g>`);
  } else {
    const y0 = -h * 0.55;
    const r = w + 5;
    parts.push({
      flat: `<path d="M${f(-r)} ${f(y0 + 3)}C${f(-r - 4)} ${f(y0 - 30)} ${f(r)} ${f(y0 - 32)} ${f(r + 2)} ${f(y0)}Q${f(r + 12)} ${f(y0 + 4)} ${f(r + 8)} ${f(y0 + 9)}Q0 ${f(y0 - 5)} ${f(-r)} ${f(y0 + 3)}z" fill="${cloth}"/><path d="M${f(-r + 4)} ${f(y0 - 6)}Q0 ${f(y0 - 16)} ${f(r)} ${f(y0 - 4)}M-6 ${f(y0 - 23)}q-6 10 -4 14M12 ${f(y0 - 22)}q3 8 2 14" stroke="${shade(cloth, -0.25)}" stroke-width="1.6" fill="none"/>`,
      bowler: `<path d="M${f(-w * 0.86)} ${f(y0)}C${f(-w)} ${f(y0 - 42)} ${f(w)} ${f(y0 - 42)} ${f(w * 0.86)} ${f(y0)}z" fill="${cloth}"/><path d="M${f(-w * 0.9)} ${f(y0 - 8)}H${f(w * 0.9)}V${f(y0)}H${f(-w * 0.9)}z" fill="${shade(cloth, 0.3)}"/><path d="M${f(-r - 9)} ${f(y0 - 5)}Q0 ${f(y0 + 13)} ${f(r + 9)} ${f(y0 - 5)}Q${f(r + 4)} ${f(y0 + 7)} 0 ${f(y0 + 8)}T${f(-r - 9)} ${f(y0 - 5)}z" fill="${cloth}"/>`,
      topper: `<path d="M${f(-w * 0.72)} ${f(y0)}L${f(-w * 0.8)} ${f(y0 - 48)}Q0 ${f(y0 - 56)} ${f(w * 0.8)} ${f(y0 - 48)}L${f(w * 0.72)} ${f(y0)}z" fill="${cloth}"/><path d="M${f(-w * 0.74)} ${f(y0 - 12)}H${f(w * 0.74)}V${f(y0)}H${f(-w * 0.74)}z" fill="#c8332a"/><ellipse cx="0" cy="${f(y0)}" rx="${f(r + 6)}" ry="6" fill="${cloth}"/>`,
      santa: `<path d="M${f(-w)} ${f(y0)}C${f(-w)} ${f(y0 - 42)} 14 ${f(y0 - 58)} ${f(w + 20)} ${f(y0 - 12)}Q${f(w)} ${f(y0 - 24)} ${f(w)} ${f(y0)}z" fill="#c8332a"/><rect x="${f(-r)}" y="${f(y0 - 5)}" width="${f(r * 2)}" height="13" rx="6.5" fill="#fff"/><circle cx="${f(w + 21)}" cy="${f(y0 - 8)}" r="8.5" fill="#fff"/>`,
      beret: `<path d="M${f(-r)} ${f(y0 + 3)}C${f(-r - 18)} ${f(y0 - 26)} ${f(r - 4)} ${f(y0 - 36)} ${f(r + 8)} ${f(y0 - 10)}Q${f(r + 6)} ${f(y0 + 2)} ${f(w - 2)} ${f(y0 + 3)}Q0 ${f(y0 - 5)} ${f(-r)} ${f(y0 + 3)}z" fill="${cloth}"/><path d="M0 ${f(y0 - 25)}l2 -7" stroke="${cloth}" stroke-width="3" stroke-linecap="round"/>`,
      bobble: `<path d="M${f(-w - 1)} ${f(y0 + 3)}C${f(-w)} ${f(y0 - 44)} ${f(w)} ${f(y0 - 44)} ${f(w + 1)} ${f(y0 + 3)}z" fill="${cloth}"/><rect x="${f(-r)}" y="${f(y0 - 5)}" width="${f(r * 2)}" height="12" rx="4" fill="${shade(cloth, 0.3)}"/><circle cx="0" cy="${f(y0 - 36)}" r="9" fill="#efe3c8"/>`,
      turban: `<path d="M${f(-r - 2)} ${f(y0 + 9)}C${f(-r - 14)} ${f(y0 - 42)} ${f(r + 14)} ${f(y0 - 42)} ${f(r + 2)} ${f(y0 + 9)}Q0 ${f(y0 - 24)} ${f(-r - 2)} ${f(y0 + 9)}z" fill="${cloth}"/><path d="M${f(-r)} ${f(y0 - 4)}Q-10 ${f(y0 - 30)} 8 ${f(y0 - 31)}M${f(-r + 1)} ${f(y0 - 14)}Q-14 ${f(y0 - 32)} 0 ${f(y0 - 33)}M${f(r)} ${f(y0 - 4)}Q12 ${f(y0 - 28)} -8 ${f(y0 - 30)}" fill="none" stroke="${shade(cloth, 0.28)}" stroke-width="2"/>`,
    }[hat]);
  }
  return `<g transform="translate(${f(x)} ${f(y)})"><g class="head">${parts.join('')}</g></g>`;
}

const lightness = (hex: string): number => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0) / 765;
function mix(a: string, b: string, much: number): string {
  const read = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [from, to] = [read(a), read(b)];
  return `#${from.map((c, i) => Math.round(c + (to[i]! - c) * much).toString(16).padStart(2, '0')).join('')}`;
}

/** Somebody from the hips up, 200 by 250, in a jumper or in a string vest. */
export function portrait(looks: Looks, jumper: { pattern: Pattern; wools: Trio } | null): string {
  const { broad, skin, kind, neck = 0, pair = false } = looks;
  const id = `g${++made}`;
  const warm = jumper !== null;
  const flesh = warm || kind ? skin : mix(skin, '#9fb9d8', 0.24);
  const base = jumper ? wool(jumper.wools[0]) : '#f4f1e8';
  const one = jumper ? wool(jumper.wools[1]) : base;
  const two = jumper ? wool(jumper.wools[2]) : base;
  const deep = shade(base, base === '#2f2b33' ? 0.16 : -0.14);
  const heads = pair ? [-33, 33] : [0];
  const top = 128;
  const hold = 50 * broad;
  const flip = looks.scratches === 'left' ? -1 : 1;
  const sleeve = kind === 'snowman' && !warm ? '#6b4a32' : warm ? base : flesh;
  const thick = kind === 'snowman' && !warm ? 6 : warm ? 31 : 23;
  const edge = warm ? deep : kind === 'snowman' ? sleeve : shade(flesh, -0.13);
  const hand = kind === 'snowman' ? '#6b4a32' : flesh;
  const parts: string[] = [];

  if (kind === 'moth') parts.push('<g class="wings"><path d="M100 150C40 70 -14 84 4 140C-8 176 30 226 100 196z" fill="#cdbb9c"/><path d="M100 150C160 70 214 84 196 140C208 176 170 226 100 196z" fill="#cdbb9c"/><g fill="#a48d6c"><circle cx="34" cy="128" r="13"/><circle cx="166" cy="128" r="13"/><circle cx="34" cy="178" r="8"/><circle cx="166" cy="178" r="8"/></g><g fill="#4a3a30"><circle cx="34" cy="128" r="6"/><circle cx="166" cy="128" r="6"/></g></g>');

  /** An arm from the shoulder, with the forearm able to move about the elbow. */
  const arm = (side: number, elbow: [number, number], to: [number, number], scratching: boolean): string => {
    const from = [100 + side * (hold - 8), 156] as const;
    const [ex, ey] = [100 + side * elbow[0], elbow[1]];
    const [hx, hy] = [100 + side * to[0], to[1]];
    const back = Math.hypot(hx - ex, hy - ey) || 1;
    const cuff = [hx - ((hx - ex) / back) * 13, hy - ((hy - ey) / back) * 13] as const;
    const stroke = (hex: string, wide: number, d: string, cap = 'round') => `<path d="${d}" fill="none" stroke="${hex}" stroke-width="${f(wide)}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
    const fist = kind === 'snowman'
      ? `<path d="M${f(cuff[0])} ${f(cuff[1])}L${f(hx)} ${f(hy)}m0 0l${f(side * 7)} -8m${f(-side * 7)} 8l${f(-side * 6)} -9m${f(side * 6)} 9l${f(side * 9)} 2" stroke="${hand}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`
      : `<circle cx="${f(hx)}" cy="${f(hy)}" r="11.5" fill="${hand}"/><path d="M${f(hx - side * 9)} ${f(hy - 5)}l${f(-side * 5)} -5M${f(hx - side * 10)} ${f(hy)}l${f(-side * 7)} -2M${f(hx - side * 9)} ${f(hy + 5)}l${f(-side * 6)} 2" stroke="${hand}" stroke-width="5" stroke-linecap="round"/>`;
    const lower = [
      fist,
      stroke(edge, thick + 1.8, `M${f(ex)} ${f(ey)}L${f(cuff[0])} ${f(cuff[1])}`),
      stroke(sleeve, thick - 0.5, `M${f(ex)} ${f(ey)}L${f(cuff[0])} ${f(cuff[1])}`),
      ...(warm ? [stroke(one, thick - 4, `M${f(ex + (cuff[0] - ex) * 0.8)} ${f(ey + (cuff[1] - ey) * 0.8)}L${f(ex + (cuff[0] - ex) * 0.96)} ${f(ey + (cuff[1] - ey) * 0.96)}`, 'butt')] : []),
    ].join('');
    return `${stroke(edge, thick + 1.8, `M${f(from[0])} ${from[1]}L${f(ex)} ${f(ey)}`)}${stroke(sleeve, thick - 0.5, `M${f(from[0])} ${from[1]}L${f(ex)} ${f(ey)}`)}<g${scratching ? ` class="scratch" style="transform-origin:${f(ex)}px ${f(ey)}px"` : ''}>${lower}</g>`;
  };

  const hip = arm(-flip, [hold + 24, 206], [hold - 2, 244], false);
  const itch = arm(flip, [hold + 27, 196], [pair ? 74 : 40, pair ? 116 : 124 - neck * 0.4], true);
  if (warm) parts.push(hip);

  for (const at of heads) parts.push(`<path d="M${f(100 + at - 14)} ${f(92 - neck)}h28v${f(46 + neck)}h-28z" fill="${shade(flesh, -0.14)}"/>`);
  const [l, r] = [100 - hold, 100 + hold];
  const collar = pair ? 47 : 16;
  const body = `M${f(100 - collar)} ${top - 3}Q${f(l + 14)} 131 ${f(l)} 147L${f(l + 5)} 252H${f(r - 5)}L${f(r)} 147Q${f(r - 14)} 131 ${f(100 + collar)} ${top - 3}Q100 ${top + 9} ${f(100 - collar)} ${top - 3}z`;
  if (jumper) {
    parts.push(`<defs><pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse"><path d="${vee(0, 0, 7, 7)}" fill="none" stroke="${deep}" stroke-width=".9"/></pattern><clipPath id="${id}c"><path d="${body}"/></clipPath></defs>`);
    parts.push(`<path d="${body}" fill="${base}"/><path d="${body}" fill="url(#${id})"/><g clip-path="url(#${id}c)">`);
    // A band across the shoulders, and the ribbing.
    const band = Array.from({ length: Math.ceil((hold * 2) / 7) + 1 }, (_, i) => 100 + (i - Math.ceil((hold * 2) / 7) / 2) * 7);
    parts.push(`<path d="${band.filter((_, i) => i % 2 === 0).map((x) => vee(x - 3.5, 143, 7, 6)).join('')}" fill="${one}"/><path d="${band.filter((_, i) => i % 2 === 1).map((x) => vee(x - 3.5, 137, 7, 6)).join('')}" fill="${two}"/>`);
    parts.push(picture(jumper.pattern, jumper.wools, 100, 152, Math.min(84, hold * 1.72)));
    parts.push(`<rect x="0" y="240" width="200" height="12" fill="${one}"/><path d="${band.map((x) => `M${f(x)} 240v12`).join('')}" stroke="${shade(one, -0.22)}" stroke-width="1.6"/></g>`);
    for (const at of heads) {
      const tall = neck > 15 ? 30 : 10;
      parts.push(`<rect x="${f(100 + at - 18)}" y="${f(top - tall + 1)}" width="36" height="${tall + 4}" rx="6" fill="${two}"/><path d="${[-12, -6, 0, 6, 12].map((x) => `M${f(100 + at + x)} ${f(top - tall + 3)}v${tall}`).join('')}" stroke="${shade(two, -0.22)}" stroke-width="1.6"/>`);
    }
  } else {
    parts.push(`<path d="${body}" fill="${kind === 'snowman' ? '#d3dfe4' : flesh}"/>`);
    const vest = `M${f(l + 13)} 134Q${f(l + 20)} 164 ${f(l + 5)} 178L${f(l + 6)} 252H${f(r - 6)}L${f(r - 5)} 178Q${f(r - 20)} 164 ${f(r - 13)} 134${pair ? `H${f(155)}Q133 172 111 139H89Q67 172 45 134` : `H122Q120 162 100 162T78 134`}z`;
    parts.push(`<defs><pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H8M0 0V8" stroke="#fffdf4" stroke-width="3.4"/></pattern></defs><path d="${vest}" fill="url(#${id})" stroke="#fffdf4" stroke-width="3.6" stroke-linejoin="round"/>`);
    if (kind === 'moth') parts.push(`<g fill="${shade(flesh, -0.1)}" stroke="#fffdf4" stroke-width="1.5"><path d="M78 186q8 -8 14 0t-3 13-13 -3zM118 210q10 -6 13 3t-9 9-8 -7z"/></g>`);
  }
  heads.forEach((at, i) => parts.push(head(pair && i === 1 ? { ...looks, face: looks.face * 1.06, hair: 'parting', whiskers: 'pencil' } : looks, 100 + at, 74 - neck, warm)));
  if (warm) parts.push(itch);
  else parts.push(`<g class="hug">${arm(-1, [hold + 14, 212], [-24, 194], false)}${arm(1, [hold + 14, 218], [-22, 208], false)}</g>`);
  return `<svg viewBox="0 0 200 250" aria-hidden="true" focusable="false"><g class="body ${warm ? 'warm' : 'cold'}">${parts.join('')}</g></svg>`;
}
