import type { Spirit } from './cards';
import { ghost, hatch, head, INK, line, shape } from './figures';
import type { MiserId } from './misers';

const DOOR: Readonly<Record<MiserId, string>> = {
  pinch: '#5d6b4a', percival: '#3e6d8c', frine: '#4a4a63', suet: '#8d2f3a', sneep: '#31557a', twins: '#96702a',
  rime: '#7d9db0', colonel: '#9a3426', mould: '#2b2e36', dredge: '#5f3f5c', marley: '#2c4a44',
};

/** Somebody's front door, in the snow. */
export function door(who: MiserId): string {
  return `<svg viewBox="0 0 200 250" aria-hidden="true">
    <path d="M22 236V70Q22 12 100 12T178 70V236Z" fill="#a9b3ad" stroke="${INK}" stroke-width="4"/>
    ${line('M22 110h22M22 150h22M22 190h22M178 110h-22M178 150h-22M178 190h-22M52 34l16 20M148 34l-16 20M100 12v22', 2.6)}
    <path d="M44 236V84H156V236Z" fill="${DOOR[who]}" stroke="${INK}" stroke-width="4"/>
    <path d="M44 78Q46 36 100 34T156 78Z" fill="#ffcf6b" stroke="${INK}" stroke-width="4"/>
    ${line('M100 34V78M72 40L88 78M128 40L112 78', 3)}
    <path d="M56 96h38v52h-38zM106 96h38v52h-38zM56 160h38v60h-38zM106 160h38v60h-38z" fill="rgba(0,0,0,.16)" stroke="${INK}" stroke-width="3"/>
    ${line(hatch(112, 204, 6, 24, 6), 2, 'opacity=".5"')}
    <circle cx="100" cy="122" r="11" fill="none" stroke="#e2b04a" stroke-width="5"/><circle cx="100" cy="110" r="6" fill="#e2b04a" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="146" cy="158" r="5" fill="#e2b04a" stroke="${INK}" stroke-width="2"/>
    <path d="M6 250Q10 232 40 236T100 232T162 236T194 250Z" fill="#eef4f3" stroke="${INK}" stroke-width="3.4"/>
    <path d="M20 72Q24 6 100 6T180 72Q170 30 100 26T20 72Z" fill="#eef4f3" stroke="${INK}" stroke-width="3"/>
  </svg>`;
}

/** Marley's face in the knocker, like a bad lobster in a dark cellar. */
export const knocker = `<svg viewBox="-200 -230 400 560" aria-hidden="true">
  <path d="M-185 330V-150Q-185 -226 0 -226T185 -150V330Z" fill="#23434a" stroke="${INK}" stroke-width="8"/>
  <path d="M-150 -40V-140Q-140 -188 -100 -196V-40ZM150 -40V-140Q140 -188 100 -196V-40ZM-150 220V310H-30V220ZM150 220V310H30V220Z" fill="#1b353b" stroke="${INK}" stroke-width="5"/>
  ${line(hatch(-172, 120, 12, 30, 14) + hatch(142, -10, 14, 26, 14), 2.4, 'opacity=".6"')}
  <circle class="glow" cx="0" cy="0" r="170" fill="url(#lobster)"/>
  <defs><radialGradient id="lobster"><stop offset="0" stop-color="#d6ffe9" stop-opacity=".75"/><stop offset="1" stop-color="#7fe0b8" stop-opacity="0"/></radialGradient></defs>
  <g class="ring"><path d="M-72 62Q-104 214 0 218T72 62" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><path d="M-72 62Q-104 214 0 218T72 62" fill="none" stroke="#c9973f" stroke-width="20" stroke-linecap="round"/><circle cx="0" cy="218" r="22" fill="#c9973f" stroke="${INK}" stroke-width="6"/></g>
  <g class="looker" transform="scale(1.36)">${head('marley', 'doubt', 0)}</g>
</svg>`;

export function spirit(which: Spirit): string {
  const body: Record<Spirit, string> = {
    past: `<circle cx="100" cy="70" r="66" fill="#fff6d8" opacity=".5"/><path class="flame" style="transform-origin:100px 36px" d="M100 38q-22 -18 0 -36q22 18 0 36z" fill="#ffd879" stroke="${INK}" stroke-width="3"/>
      ${shape('M70 116Q56 190 48 226H152Q144 190 130 116Z', '#f4f1fa', 4)}${shape('M66 150Q100 166 134 150L136 164Q100 180 64 164Z', '#c9b6e4', 3)}
      ${shape('M72 74Q70 36 100 36T128 74Q126 108 100 110T72 74Z', '#f6dfc8', 4)}${shape('M70 74Q60 40 100 36Q140 40 130 74Q134 112 144 124Q120 118 122 72Q100 62 78 72Q80 118 56 124Q66 112 70 74Z', '#e9e4f2', 3)}
      ${line('M86 78v4M114 78v4M92 94q8 6 16 0', 4.4)}${shape('M58 128Q30 150 24 176L36 182Q48 160 70 150Z', '#f4f1fa', 3.4)}${shape('M16 214L30 168L46 214Z', '#8f8aa3', 3.4)}${line('M30 168v-8', 5)}${line(hatch(112, 208, 6, 24, 8), 2, 'opacity=".5"')}`,
    present: `${shape('M60 96Q20 130 14 228H186Q180 130 140 96Z', '#2f6b45', 4)}${shape('M78 98Q92 180 84 228H116Q108 180 122 98Z', '#f0c9a4', 3)}${shape('M60 96Q100 120 140 96Q126 170 124 228H112Q116 160 100 122Q84 160 88 228H76Q74 170 60 96Z', '#f4f1e6', 3)}
      ${shape('M62 60Q60 24 100 24T138 60Q138 112 100 114T62 60Z', '#eab48c', 4)}${shape('M62 56Q58 118 100 122Q142 118 138 56Q134 82 122 84Q100 72 78 84Q66 82 62 56Z', '#7a4326', 3.4)}
      ${line('M80 62q6 -8 12 0M108 62q6 -8 12 0', 4.4)}${shape('M86 92Q100 98 114 92Q112 106 100 106T86 92Z', '#7a2c30', 3)}
      ${[-3, -2, -1, 0, 1, 2, 3].map((i) => shape(`M${100 + i * 13} ${30 + Math.abs(i) * 4}q-9 -8 0 -20q9 12 0 20z`, '#3f8a5a', 2.6)).join('')}${[-2, 0, 2].map((i) => `<circle cx="${100 + i * 13}" cy="${32 + Math.abs(i) * 4}" r="5" fill="#c0392f" stroke="${INK}" stroke-width="2"/>`).join('')}
      ${shape('M148 116Q176 96 170 64L158 66Q160 88 138 102Z', '#2f6b45', 3.4)}${shape('M156 66l-6 -34h30l-8 34z', '#c9973f', 3.4)}<path class="flame" style="transform-origin:165px 30px" d="M165 32q-20 -14 0 -34q20 20 0 34z" fill="#ffd879" stroke="${INK}" stroke-width="3"/>`,
    yet: `${shape('M100 14Q148 22 146 96Q164 180 172 228H28Q36 180 54 96Q52 22 100 14Z', '#1a1f25', 4)}<path d="M72 78Q72 40 100 38T128 78Q124 108 100 112T72 78Z" fill="#05070a"/><circle cx="91" cy="76" r="3" fill="#cfe9dc"/><circle cx="109" cy="76" r="3" fill="#cfe9dc"/>
      <path d="M60 120Q54 180 44 226M84 126Q80 180 76 226M118 126Q122 180 126 226M140 120Q148 180 156 226" fill="none" stroke="#4a5661" stroke-width="3"/>
      ${shape('M58 118Q30 124 14 146L4 142l-2 7l12 6l-4 8l8 0Q36 150 66 150Z', '#1a1f25', 3)}<path d="M14 146l-12 -4M13 154l-10 4" stroke="#dfe6e2" stroke-width="4.4" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 -8 200 246" aria-hidden="true">${body[which]}</svg>`;
}

export const portrait = (who: MiserId, thawed = true): string => `<svg viewBox="-112 -146 224 240" aria-hidden="true">${head(who, thawed ? 'thawed' : 'cross', 0)}</svg>`;

/** Roofs along the bottom of the sky. */
export const roofs = `<svg class="roofs" viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  ${Array.from({ length: 11 }, (_, i) => {
    const x = i * 150 - 20;
    const y = 90 + ((i * 53) % 70);
    const lit = i % 3 !== 1;
    return `<path d="M${x} 260V${y + 50}L${x + 75} ${y}L${x + 150} ${y + 50}V260Z" fill="${i % 2 ? '#10232c' : '#152b34'}" stroke="${INK}" stroke-width="4"/><path d="M${x - 6} ${y + 54}L${x + 75} ${y - 2}L${x + 156} ${y + 54}L${x + 140} ${y + 56}L${x + 75} ${y + 14}L${x + 10} ${y + 56}Z" fill="#dfe9ea" stroke="${INK}" stroke-width="3"/><path d="M${x + 104} ${y + 18}v-34h20v48" fill="#1b353b" stroke="${INK}" stroke-width="3"/><rect x="${x + 42}" y="${y + 74}" width="24" height="32" fill="${lit ? '#ffcf6b' : '#0b171d'}" stroke="${INK}" stroke-width="3"/><rect x="${x + 88}" y="${y + 74}" width="24" height="32" fill="${lit ? '#0b171d' : '#ffcf6b'}" stroke="${INK}" stroke-width="3"/>`;
  }).join('')}</svg>`;

/** Everybody who thawed tonight, out in the snow on Christmas morning, and somebody with nothing to carry. */
export function crowd(thawed: readonly MiserId[]): string {
  const places = thawed.filter((id) => id !== 'marley');
  return `<svg viewBox="0 0 900 400" aria-hidden="true">
    <circle cx="450" cy="250" r="210" fill="#ffe2a0" opacity=".55"/>
    <path d="M-1500 326H0Q200 290 450 312T900 326H2400V400H-1500Z" fill="#fbf6ea" stroke="${INK}" stroke-width="4"/>
    ${places.map((id, i) => {
      const x = 90 + (i + (i >= places.length / 2 ? 1.35 : 0)) * (720 / Math.max(1, places.length + 0.35));
      const twins = id === 'twins' ? `<g transform="translate(${(x + 40).toFixed(0)} 236) scale(.56)">${coat('#7a3f6b')}${head('clutch', 'thawed', -1)}</g>` : '';
      return `<g class="cheer" style="animation-delay:${-i * 0.37}s">${twins}<g transform="translate(${x.toFixed(0)} ${i % 2 ? 244 : 226}) scale(.62)">${coat(DOOR[id])}${head(id, 'thawed', x < 450 ? 1 : -1)}</g></g>`;
    }).join('')}
    <g class="haunt"><g transform="translate(450 118) scale(.72)">${ghost('thawed', 0)}</g></g>
    <g transform="translate(560 344)" fill="none" stroke="${INK}" stroke-width="5">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${i * 17 - 60}" cy="${Math.sin(i * 1.3) * 8}" rx="11" ry="6" transform="rotate(${(i * 47) % 70} ${i * 17 - 60} ${Math.sin(i * 1.3) * 8})"/>`).join('')}</g>
    <path d="M470 352Q560 336 660 356L650 372H480Z" fill="#fbf6ea" opacity=".85"/>
  </svg>`;
}
const coat = (colour: string): string => shape('M-26 46Q-84 64 -90 220H90Q84 64 26 46Z', colour, 4) + shape('M-44 58Q0 86 44 58L48 76Q0 104 -48 76Z', '#c0392f', 3.4) + shape('M18 82l22 0l6 60l-24 2z', '#c0392f', 3.4) + line(hatch(44, 150, 7, 30, 11), 2.4, 'opacity=".5"');

export const snuffed = `<svg viewBox="0 0 200 220" aria-hidden="true"><path class="smoke" d="M100 118q-16 -24 4 -48t-4 -56" fill="none" stroke="#b9c7c6" stroke-width="6" stroke-linecap="round"/>${line('M100 134v-14', 5)}<path d="M80 200V140q6 -12 20 -8t20 6V200Z" fill="#f3e8cb" stroke="${INK}" stroke-width="4"/><path d="M50 198q50 22 100 0l-12 -14H62z" fill="#c9973f" stroke="${INK}" stroke-width="4"/><path d="M150 194q24 -26 30 -2t-24 10" fill="none" stroke="#c9973f" stroke-width="8"/></svg>`;
