import { ways } from './play';
import { ROOMS, has, holds, type RoomId, type State, type Way } from './world';

/** Where each room goes on the squared paper, in hundredths across and down. */
const PLACES: Readonly<Record<RoomId, readonly [number, number]>> = {
  battlements: [50, 6], solar: [50, 17], hall: [50, 29], kitchen: [19, 29], chapel: [82, 29], cellar: [19, 40], courtyard: [50, 41], woodshed: [82, 41], gate: [50, 52],
  deep: [38, 62], crisp: [54, 71], even: [36, 80], fence: [44, 91], fountain: [80, 90], hut: [80, 79],
};
const NAMES: Partial<Record<RoomId, string>> = { solar: 'King’s room', hall: 'hall', gate: 'gate', deep: 'the DEEP', crisp: 'the CRISP', even: 'the EVEN', fence: 'fence', fountain: 'fountain', hut: 'HUT!' };
const STUBS: Readonly<Record<Way, readonly [number, number]>> = { north: [0, -7], south: [0, 7], east: [15, 0], west: [-15, 0], up: [0, -7], down: [0, 7] };

/** What gets scribbled next to a room. */
function note(state: State, at: RoomId): string {
  switch (at) {
    case 'solar': return has(state, 'out') ? '' : 'who is he??';
    case 'battlements': return holds(state, 'boots') || has(state, 'bootsOn') ? '' : 'BIG boots';
    case 'hall': return has(state, 'hugging') ? 'B + cat ♥' : 'Boleslav (grr)';
    case 'kitchen': return has(state, 'thanked') ? 'cook :)' : 'cook :(';
    case 'cellar': return has(state, 'light') ? 'wine' : 'DARK';
    case 'chapel': return has(state, 'light') ? '' : 'candles';
    case 'woodshed': return has(state, 'cushioned') ? '' : 'cat on logs';
    case 'gate': return has(state, 'open') ? '' : 'SHUT';
    case 'deep': return has(state, 'treading') ? 'warm bits' : 'brrr';
    case 'crisp': return has(state, 'wolf') ? 'good wolf' : 'WOLF!!';
    case 'even': return has(state, 'twigs') ? 'twigs →' : '? ? ?';
    case 'fountain': return has(state, 'sign') ? 'Stephen’s?' : '';
    case 'hut': return has(state, 'fire') ? 'warm!' : '';
    default: return '';
  }
}

/** Two goes with the biro, neither of them straight. */
function scrawl([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], salt: number): string {
  const lean = Math.sin(salt * 12.9) * 1.6;
  const [mx, my] = [(ax + bx) / 2 + lean, (ay + by) / 2 - lean * 0.7];
  return `M${ax} ${ay}Q${mx} ${my} ${bx} ${by}`;
}

export function drawMap(state: State, lines: SVGPathElement, dashes: SVGPathElement, list: HTMLElement, go: (to: RoomId) => void): void {
  const focused = (document.activeElement as HTMLElement | null)?.dataset?.room;
  let solid = '';
  let dotted = '';
  state.seen.forEach((id, i) => {
    const from = PLACES[id];
    for (const [way, to] of Object.entries(ways({ ...state, at: id })) as [Way, RoomId][]) {
      if (state.seen.includes(to)) {
        if (state.seen.indexOf(to) > i) solid += scrawl(from, PLACES[to], i + way.length);
      } else {
        const [x, y] = STUBS[way];
        dotted += scrawl(from, [from[0] + x, from[1] + y], i);
      }
    }
    if (id === 'even' && state.seen.includes('fence')) solid += scrawl(from, PLACES.fence, 3);
  });
  lines.setAttribute('d', solid);
  dashes.setAttribute('d', dotted);
  list.replaceChildren(
    ...state.seen.map((id) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const [x, y] = PLACES[id];
      item.style.left = `${x}%`;
      item.style.top = `${y}%`;
      button.type = 'button';
      button.dataset.room = id;
      button.style.rotate = `${Math.sin(x * y) * 3}deg`;
      button.textContent = NAMES[id] ?? id;
      const name = ROOMS[id].name;
      if (id === state.at) button.setAttribute('aria-current', 'location');
      button.setAttribute('aria-label', id === state.at ? `${name}. You’re here` : `Go to ${name.charAt(0).toLowerCase()}${name.slice(1)}`);
      button.addEventListener('click', () => go(id));
      item.append(button);
      const scribble = note(state, id);
      if (scribble) {
        const small = document.createElement('small');
        small.textContent = scribble;
        small.setAttribute('aria-hidden', 'true');
        item.append(small);
      }
      return item;
    }),
  );
  if (focused) list.querySelector<HTMLElement>(`[data-room='${focused}']`)?.focus({ preventScroll: true });
}
