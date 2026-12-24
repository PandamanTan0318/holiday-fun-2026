import type { GuestId } from './guests';
import type { Mood } from './party';

/** What is on somebody's face. `away` is Ted, most of the time. */
export type Face = Mood | 'calm' | 'robbed' | 'away';
/** The picture's own units. The lap is at the bottom, where the present goes. */
export const BOX = { wide: 200, tall: 230 } as const;

interface Look {
  readonly chair: string;
  readonly shade: string;
  readonly skin: string;
  readonly blush: string;
  readonly crown: string;
  readonly brow: string;
  readonly body: string;
  /** Behind the head, and in front of it. */
  readonly behind: string;
  readonly front: string;
}

const torso = (fill: string, more = ''): string =>
  `<path fill="${fill}" d="M34 232c-2-52 6-84 36-94 18-6 42-6 60 0 30 10 38 42 36 94z"/>${more}`;
const clip = (id: string, inside: string): string =>
  `<clipPath id="${id}"><path d="M34 232c-2-52 6-84 36-94 18-6 42-6 60 0 30 10 38 42 36 94z"/></clipPath><g clip-path="url(#${id})">${inside}</g>`;
const neck = (skin: string): string => `<path fill="${skin}" d="M84 120h32v22q-16 14-32 0z"/><path fill="#00000022" d="M84 126q16 12 32 0v6q-16 12-32 0z"/>`;

const LOOKS: Readonly<Record<GuestId, Look>> = {
  nana: {
    chair: '#d9587a', shade: '#b43f61', skin: '#f3c9a8', blush: '#e98f7e', crown: '#7fc4b8', brow: '#b9a9c9',
    behind: '<path fill="#cdbfe0" d="M100 34c-14-12-34-4-37 8-15 2-22 20-13 31-8 13 0 29 13 31h74c13-2 21-18 13-31 9-11 2-29-13-31-3-12-23-20-37-8z"/>',
    body: neck('#f3c9a8') + torso('#7a4f9c', clip('nana', '<path fill="#8f63b3" d="M34 170h132v16H34zM34 204h132v16H34z"/>')) + '<path fill="#fff3da" d="M70 138q30 26 60 0l6 14q-36 28-72 0z"/>' + [72, 84, 100, 116, 128].map((x, i) => `<circle cx="${x}" cy="${[158, 166, 169, 166, 158][i]}" r="5.500" fill="#fff"/>`).join(''),
    front: '<path fill="#cdbfe0" d="M58 78c0-26 18-36 42-36s42 10 42 36c-8-4-10-12-14-18-8 6-20 2-26-4-6 8-20 10-28 6-4 6-6 12-16 16z"/><g fill="none" stroke="#7a2f4d" stroke-width="4"><circle cx="82" cy="90" r="15"/><circle cx="118" cy="90" r="15"/><path d="M97 88q3-3 6 0"/></g>',
  },
  desmond: {
    chair: '#5e8c4a', shade: '#46702f', skin: '#8a5636', blush: '#a9543a', crown: '#f0b93a', brow: '#24150f',
    behind: '<path fill="#24150f" d="M52 92c-14-40 14-66 48-66s62 26 48 66c-4 14-14 18-14 18H66s-10-4-14-18z"/>',
    body: neck('#8a5636') + torso('#e2622e', clip('desmond', '<g fill="none" stroke="#f7c35a" stroke-width="9"><path d="M30 176q18-18 35 0t35 0 35 0 35 0"/><path d="M30 206q18-18 35 0t35 0 35 0 35 0"/></g>')) + '<path fill="#8a5636" d="m82 136 18 36 18-36z"/><path fill="#fff1d2" d="m80 132-26 12 22 30 24-8zM120 132l26 12-22 30-24-8z"/><circle cx="100" cy="164" r="7" fill="#f6c945"/>',
    front: '<path fill="#24150f" d="M56 82c-2-28 18-42 44-42s46 14 44 42c-8-8-8-16-14-22-18 6-42 6-60 0-6 6-6 14-14 22z"/><path class="tache" fill="#24150f" d="M100 104c-8-6-26-4-34 10 10 4 26 4 34-2 8 6 24 6 34 2-8-14-26-16-34-10z"/>',
  },
  pippa: {
    chair: '#2f9c95', shade: '#1f7a75', skin: '#fbd3b4', blush: '#f0917a', crown: '#ef6f8f', brow: '#b5521c',
    behind: '<path fill="#d96a26" d="M56 60c10-28 78-28 88 0l6 44H50z"/><g fill="#d96a26"><path d="M52 92c-22 6-26 26-14 34-10 8-6 24 6 26 2-14 14-20 14-32zM148 92c22 6 26 26 14 34 10 8 6 24-6 26-2-14-14-20-14-32z"/></g><path fill="#ffe08a" d="m36 146 14 2-4 10-12-2zM164 146l-14 2 4 10 12-2z"/>',
    body: neck('#fbd3b4') + torso('#f4c542', clip('pippa', '<path fill="#fff3da" d="M34 174h132v12H34z"/><path fill="#d9452e" d="M34 186h132v12H34z"/><path fill="#2f9c95" d="M34 198h132v12H34z"/>')) + '<path fill="#f4c542" d="M78 130h44v14q-22 12-44 0z"/><path fill="#00000018" d="M78 140q22 12 44 0v5q-22 12-44 0z"/>',
    front: '<path fill="#d96a26" d="M57 82c-4-28 16-42 43-42s47 14 43 42c-6-4-8-10-9-16H66c-1 6-3 12-9 16z"/><g fill="#d98a5c"><circle cx="72" cy="104" r="1.800"/><circle cx="78" cy="107" r="1.800"/><circle cx="122" cy="107" r="1.800"/><circle cx="128" cy="104" r="1.800"/></g>',
  },
  okafor: {
    chair: '#c98a2b', shade: '#a56c1b', skin: '#6a3f2a', blush: '#8c4433', crown: '#8bc0e0', brow: '#d9d3cc',
    behind: '<path fill="#d9d3cc" d="M55 92c-6-30 8-50 45-50s51 20 45 50z"/>',
    body: neck('#6a3f2a') + torso('#24606b', clip('okafor', '<g fill="#e9d9b0"><path d="m100 168 12 14-12 14-12-14zM68 168l12 14-12 14-12-14zM132 168l12 14-12 14-12-14z"/></g><path fill="none" stroke="#f0a04b" stroke-width="3" d="m36 204 32-34 64 68M164 204l-32-34-64 68"/>')) + '<path fill="#fdf6e6" d="m84 134 16 30 16-30z"/><path fill="#b8322c" d="m94 146 6-5 6 5-3 7 5 18-8 8-8-8 5-18z"/>',
    front: '<path fill="#6a3f2a" d="M60 72c2-18 20-26 40-26s38 8 40 26z"/><path fill="#d9d3cc" d="M56 92c-3-14 0-22 6-26 0 10 2 18-1 28zM144 92c3-14 0-22-6-26 0 10-2 18 1 28z"/><g fill="#ffffff22" stroke="#2b1a14" stroke-width="4"><path d="M67 80h28v14q-14 14-28 0zM105 80h28v14q-14 14-28 0z"/><path d="M95 84h10"/></g>',
  },
  sylvia: {
    chair: '#7b4a9e', shade: '#5f3581', skin: '#e0a57c', blush: '#d96c5a', crown: '#f0b93a', brow: '#3a2030',
    behind: '<path fill="#fbe7b0" d="M100 8c-34 0-52 26-48 58-10 12-6 34 8 42h80c14-8 18-30 8-42 4-32-14-58-48-58z"/>',
    body: neck('#e0a57c') + torso('#1f8a70', clip('sylvia', Array.from({ length: 16 }, (_, i) => `<circle cx="${44 + (i % 6) * 22 + (Math.floor(i / 6) % 2) * 11}" cy="${178 + Math.floor(i / 6) * 18}" r="3" fill="#c9f2dc"/>`).join(''))) + '<path fill="#e0a57c" d="M80 134q20 44 40 0z"/><path fill="none" stroke="#ffe48a" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round" d="M76 138q24 50 48 0"/><path fill="#e2468a" d="m100 160 8 9-8 10-8-10z"/>',
    front: '<path fill="#fbe7b0" d="M58 84c-6-34 14-46 42-46 30 0 48 14 42 46-10-6-12-20-18-28-16 14-46 12-56 6-4 8-4 16-10 22z"/><path fill="#fff" opacity=".6" d="M70 28q14-14 34-12-18 4-28 16z"/><path fill="#ffe48a" d="m56 104 5 9-5 11-5-11zM144 104l5 9-5 11-5-11z"/>',
  },
  barry: {
    chair: '#3f7cb0', shade: '#2d6190', skin: '#f6c3a3', blush: '#ee7f68', crown: '#7fc46a', brow: '#7b4a22',
    behind: '<path fill="#7b4a22" d="M57 96c-8-20-4-38 6-46h74c10 8 14 26 6 46z"/>',
    body: neck('#f6c3a3') + torso('#a8322d', clip('barry', '<path fill="#fff" d="M34 186h132v5H34z"/><path fill="#fff3e0" d="M100 160c12 0 18 10 18 22s-6 18-18 18-18-6-18-18 6-22 18-22z"/><circle cx="93" cy="178" r="2.600" fill="#222"/><circle cx="107" cy="178" r="2.600" fill="#222"/><path fill="#f08a2c" d="m98 183 18 3-18 4z"/>')) + '<path fill="#fdf6e6" d="m84 134-8 14 24 8 24-8-8-14-16 12z"/><path fill="#e0b13a" d="m100 144-8 6 8 10 8-10z"/>',
    front: '<path fill="#f6c3a3" d="M62 74q2-32 38-32t38 32z"/><path fill="none" stroke="#7b4a22" stroke-width="4" stroke-linecap="round" d="M66 62q30-26 66-8M68 68q30-24 62-8"/><path fill="none" stroke="#2f3d4d" stroke-width="3.500" d="M66 90a16 14 0 1 0 32 0 16 14 0 1 0-32 0M102 90a16 14 0 1 0 32 0 16 14 0 1 0-32 0"/>',
  },
  panda: {
    chair: '#e08a2e', shade: '#ba6c1b', skin: '#fffaf0', blush: '#f4a9a0', crown: '#d9452e', brow: '#22201f',
    behind: '<circle cx="60" cy="50" r="19" fill="#22201f"/><circle cx="140" cy="50" r="19" fill="#22201f"/>',
    body: '<path fill="#22201f" d="M30 232c-4-56 10-88 40-96 18-5 42-5 60 0 30 8 44 40 40 96z"/><path fill="#fffaf0" d="M60 232c-4-34 8-54 40-54s44 20 40 54z"/><path fill="#d9452e" d="m100 142-24-12v26zM100 142l24-12v26z"/><circle cx="100" cy="143" r="6" fill="#a82f1c"/>',
    front: '<ellipse cx="80" cy="91" rx="15" ry="18" transform="rotate(24 80 91)" fill="#22201f"/><ellipse cx="120" cy="91" rx="15" ry="18" transform="rotate(-24 120 91)" fill="#22201f"/><path fill="#22201f" d="M93 103h14q-1 8-7 8t-7-8z"/>',
  },
  ted: {
    chair: '#8c8f3a', shade: '#6d7025', skin: '#f0bfa0', blush: '#e5806b', crown: '#c98ad0', brow: '#f4efe6',
    behind: '<path fill="#f4efe6" d="M52 100c-6-18 0-30 8-34h80c8 4 14 16 8 34z"/>',
    body: neck('#f0bfa0') + torso('#5b4636', clip('ted', '<path fill="#c9a66b" d="M84 130h32v102H84z"/><g fill="#5b4636"><circle cx="100" cy="176" r="3.500"/><circle cx="100" cy="196" r="3.500"/><circle cx="100" cy="216" r="3.500"/></g><g stroke="#75604f" stroke-width="3"><path d="M50 140v92M66 140v92M134 140v92M150 140v92"/></g>')) + '<path fill="#f4efe6" d="M62 104c2 34 18 50 38 50s36-16 38-50c-8 6-16 4-22 0-10-6-22-6-32 0-6 4-14 6-22 0z"/>',
    front: '',
  },
};

const line = (d: string, color: string, wide = 4.5): string => `<path fill="none" stroke="${color}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;

/** Eyes that can look about. The page moves everything with the class `pupil`. */
function eyes(size: number, tall: number, shut = false): string {
  if (shut) return '';
  return [82, 118].map((x) => `<ellipse cx="${x}" cy="90" rx="${size}" ry="${tall}" fill="#fff"/><g class="pupil"><circle cx="${x}" cy="90" r="4.600" fill="#24150f"/><circle cx="${x + 1.6}" cy="88.300" r="1.500" fill="#fff"/></g>`).join('');
}

function expression(id: GuestId, face: Face): string {
  const { brow } = LOOKS[id];
  const ink = id === 'okafor' ? '#2b120b' : '#4a1d14';
  const y = id === 'ted' || id === 'desmond' ? 6 : 0;
  const brows = (left: string, right: string): string => (id === 'panda' ? '' : line(left, brow, 5) + line(right, brow, 5));
  const mouth = (d: string): string => `<g transform="translate(0 ${y})">${d}</g>`;
  switch (face) {
    case 'wow':
      return eyes(10, 11.5) + brows('M71 70q10-9 20-3', 'M109 67q10-6 20 3') + mouth(`<path fill="${ink}" d="M82 109h36q0 22-18 22t-18-22z"/><path fill="#e8594f" d="M88 124q12-8 24 0-4 7-12 7t-12-7z"/><path fill="#fff" d="M85 109h30v4H85z"/>`);
    case 'smile':
      return eyes(9, 9.5) + brows('M72 74q9-6 18-2', 'M110 72q9-4 18 2') + mouth(line('M86 112q14 13 28 0', ink));
    case 'meh':
      return eyes(9, 7) + brows('M72 76h18', 'M110 73q10-4 18 2') + mouth(line('M88 117q10-4 22 1', ink));
    case 'ugh':
      return eyes(9, 7) + brows('M72 72l18 7', 'M128 72l-18 7') + mouth(`<path fill="${ink}" d="M84 124q16-18 32 0-4-3-8 0-4 4-8 0-4 4-8 0-4-3-8 0z"/>`);
    case 'robbed':
      return eyes(11, 12) + brows('M70 74l19-8', 'M130 74l-19-8') + mouth(`<ellipse cx="100" cy="119" rx="8" ry="10" fill="${ink}"/>`);
    case 'away':
      return `<g>${line('M73 91q9 6 18 0', ink, 4)}${line('M109 91q9 6 18 0', ink, 4)}</g>` + brows('M72 78q9-4 18 0', 'M110 78q9-4 18 0') + mouth(`<ellipse class="snore" cx="100" cy="117" rx="5" ry="6" fill="${ink}"/>`);
    default:
      return eyes(9, 9) + brows('M72 75q9-5 18-1', 'M110 74q9-4 18 1') + (id === 'panda' ? mouth(line('M92 117q4 4 8 0q4 4 8 0', '#24150f', 3.5)) : mouth(line(`M89 114q11 6 22 0`, ink)));
  }
}

/** Somebody in an armchair, with nothing in their lap yet. */
export function figure(id: GuestId, face: Face = 'calm'): string {
  const look = LOOKS[id];
  const nose = id === 'panda' ? '' : `<path fill="#00000022" d="M95 100q5-12 10 0 1 6-5 6t-5-6z"/>`;
  const head = id === 'panda'
    ? '<path fill="#fffaf0" d="M100 42c34 0 52 20 52 48s-20 46-52 46-52-18-52-46 18-48 52-48z"/>'
    : `<circle cx="57" cy="94" r="8" fill="${look.skin}"/><circle cx="143" cy="94" r="8" fill="${look.skin}"/><path fill="${look.skin}" d="M100 44c30 0 43 18 43 46s-16 46-43 46-43-18-43-46 13-46 43-46z"/>`;
  const drop = id === 'sylvia' ? -20 : id === 'desmond' ? -10 : 0;
  return `<svg viewBox="0 0 ${BOX.wide} ${BOX.tall}" aria-hidden="true">
<path fill="${look.shade}" d="M16 232V96C16 50 46 34 100 34s84 16 84 62v136z"/>
<path fill="${look.chair}" d="M26 232V98c0-38 26-54 74-54s74 16 74 54v134z"/>
<g fill="${look.shade}"><circle cx="50" cy="86" r="3"/><circle cx="150" cy="86" r="3"/><circle cx="42" cy="122" r="3"/><circle cx="158" cy="122" r="3"/></g>
<g class="body">${look.body}</g>
<g class="head">${look.behind}${head}
<path class="blush" fill="${look.blush}" opacity=".45" d="M60 108a9 6 0 1 0 18 0 9 6 0 1 0-18 0M122 108a9 6 0 1 0 18 0 9 6 0 1 0-18 0"/>
${id === 'panda' ? look.front : ''}${nose}<g class="face">${expression(id, face)}</g>${id === 'panda' ? '' : look.front}
<path transform="translate(0 ${drop})" fill="${look.crown}" d="m62 58-6-34 17 13 10-21 17 18 17-18 10 21 17-13-6 34q-38-14-76 0z"/><path transform="translate(0 ${drop})" fill="#ffffff40" d="m62 58-1-6q39-14 78 0l-1 6q-38-14-76 0z"/></g>
<path fill="${look.shade}" d="M6 232v-44c0-14 34-14 34 0v44zM194 232v-44c0-14-34-14-34 0v44z"/>
<path fill="${look.chair}" d="M6 190c0-16 34-16 34 0 0 8-34 8-34 0zM194 190c0-16-34-16-34 0 0 8 34 8 34 0z"/>
</svg>`;
}

/** Change somebody's face without drawing the rest again. */
export const faceOf = (id: GuestId, face: Face): string => expression(id, face);
