import { bare, FIGURES, poseOf, poseScenery, SCENERY, type FigureId, type Place } from './figures';
import { height, lift, MOMENTS, NOTCHES, TOP, wrap, type Cam } from './machine';
import type { Toy } from './toys';

export const FLOOR = 340;
const AXLE = 510;
export const HANDLE = { x: 594, y: AXLE };
const PULLEY = 24;
const WOOD = '#d9ab6c';
const DARK = '#8a5a35';

/** How far from the middle the rim is at a height, for a cam this big. */
export const rim = (v: number, size: number): number => size * (0.36 + (0.64 * v) / TOP);

export function outline(cam: Cam, size: number): string {
  const steps = 96;
  let d = '';
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = rim(lift(cam, (i / steps) * NOTCHES), size);
    d += `${i ? 'L' : 'M'}${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  }
  return `${d}Z`;
}

const rod = (name: string, d = ''): string => `<path data-rod="${name}" d="${d}" fill="none" stroke="${WOOD}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>`;

/** What makes a toy, apart from its words. */
export type Works = Pick<Toy, 'wheels' | 'parts' | 'scenery' | 'paint'>;

let made = 0;
function markup({ wheels, parts, scenery, paint }: Works): string {
  const { back, front } = SCENERY[scenery];
  const last = Math.max(...wheels.map(({ x }) => x));
  const first = Math.min(...wheels.map(({ x }) => x));
  const shut = `stage-${++made}`;
  return `
<defs><clipPath id="${shut}"><path d="M-10 -60H690V${FLOOR + 4}H-10Z"/></clipPath></defs>
<g class="works">
  <rect x="34" y="${FLOOR + 14}" width="612" height="266" fill="#4b3122"/>
  <path d="M34 ${FLOOR + 60}H646M34 ${FLOOR + 118}H646M34 ${FLOOR + 176}H646M34 ${FLOOR + 232}H646" stroke="#573a29" stroke-width="3" fill="none"/>
  <path class="belt" d="M${first} ${AXLE - PULLEY}H${last}M${last} ${AXLE + PULLEY}H${first}" fill="none" stroke="#b98a56" stroke-width="7"/>
  <path class="belt teeth" data-belt="" d="M${first} ${AXLE - PULLEY}H${last}M${last} ${AXLE + PULLEY}H${first}" fill="none" stroke="#7d5733" stroke-width="7" stroke-dasharray="3 9"/>
  <path class="belt" d="M${last} ${AXLE - PULLEY}L${HANDLE.x} ${AXLE + PULLEY}M${last} ${AXLE + PULLEY}L${HANDLE.x} ${AXLE - PULLEY}" fill="none" stroke="#b98a56" stroke-width="7"/>
  <g data-gear="big" transform="translate(${last} ${AXLE})">${gear(31)}</g>
  ${wheels.map((wheel, i) => `
  <g class="wheel" data-wheel="${i}" transform="translate(${wheel.x} ${AXLE})">
    <circle r="${wheel.size + 5}" fill="#000" opacity="0"/>
    <g data-spin="${i}">
      <circle r="${wheel.fast ? PULLEY / 1.6 : PULLEY}" fill="#b98a56"/>
      <path data-cam="${i}" fill="${WOOD}" stroke="${DARK}" stroke-width="2.5"/>
      <path data-grain="${i}" d="M${-wheel.size * 0.3} ${wheel.size * 0.2}Q0 ${wheel.size * 0.32} ${wheel.size * 0.3} ${wheel.size * 0.14}M${-wheel.size * 0.32} ${-wheel.size * 0.12}Q0 ${-wheel.size * 0.02} ${wheel.size * 0.32} ${-wheel.size * 0.16}" fill="none" stroke="#c18f52" stroke-width="2.5" stroke-linecap="round"/>
      <circle cy="${-wheel.size * 0.27}" r="4" fill="${paint}"/>
      <circle r="8" fill="${wheel.fast ? '#c9402e' : '#5c4a3c'}"/><circle r="3" fill="#e3c08d"/>
    </g>
    ${wheel.fast ? `<g transform="translate(${wheel.size * 0.86} ${wheel.size * 0.86})"><circle r="17" fill="#c9402e"/><text y="6" text-anchor="middle" font-size="17" font-weight="600" fill="#fffaf0">×2</text></g>` : ''}
  </g>`).join('')}
  ${parts.map((_, i) => `<g data-link="${i}">${rod('a')}${rod('b')}<circle data-roller="" r="8" fill="#c9402e" stroke="#7a2318" stroke-width="2"/><circle data-pin="" r="5" fill="#3a2a20" cx="-50"/></g>`).join('')}
</g>
<g clip-path="url(#${shut})">
  <g data-paintable="">
    <g transform="translate(340 ${FLOOR})" data-back="">${back}</g>
    ${parts.map((part, i) => `<g data-part="${i}" transform="translate(${part.x} ${FLOOR})">${FIGURES[part.figure].art}</g>`).join('')}
    <g transform="translate(340 ${FLOOR})" data-front="">${front}</g>
  </g>
</g>
<g data-paintable="">
  <rect x="14" y="${FLOOR}" width="652" height="24" rx="5" fill="${paint}"/>
  <rect x="24" y="${FLOOR + 24}" width="22" height="256" fill="${paint}"/>
  <rect x="634" y="${FLOOR + 24}" width="22" height="256" fill="${paint}"/>
  <rect x="14" y="${FLOOR + 268}" width="652" height="26" rx="5" fill="${paint}"/>
  <path d="M32 ${FLOOR + 8}H648M32 ${FLOOR + 281}H648" stroke="#fbf1dc" stroke-width="3" stroke-dasharray="1 13" stroke-linecap="round" fill="none"/>
</g>
<path d="M18 ${FLOOR + 4}H662" stroke="#fff" opacity="0.25" stroke-width="3" fill="none" stroke-linecap="round"/>
<g data-dial="" transform="translate(${HANDLE.x} ${HANDLE.y})">
  <circle class="face" r="62"/>
  ${Array.from({ length: MOMENTS }, (_, i) => `<circle class="pip" r="${i % 2 ? 2.2 : 4}" cy="-53" transform="rotate(${(i * 360) / MOMENTS})"/>`).join('')}
  <g class="crank" data-crank=""><path d="M0 0V-38"/><circle class="knob" cy="-38" r="15"/><circle class="axle" r="8"/></g>
  <circle class="grip" r="72"/>
</g>`;
}

function gear(size: number): string {
  const teeth = Array.from({ length: 12 }, (_, i) => `<rect x="-4" y="${-size - 5}" width="8" height="10" rx="2" fill="#a87a48" transform="rotate(${i * 30})"/>`).join('');
  return `${teeth}<circle r="${size}" fill="#a87a48"/>`;
}

const LEVER = 38;

/** A toy, drawn once and then moved. */
export class Contraption {
  private readonly parts: { pieces: Map<string, SVGElement>; link: SVGElement }[];
  private readonly scenery: Map<string, SVGElement>;
  private readonly spins: SVGElement[];
  private readonly belt: SVGElement;
  private readonly big: SVGElement;
  private readonly crank: SVGElement;
  private readonly paintable: [SVGElement, 'fill' | 'stroke', string][] = [];
  private painted = true;

  constructor(readonly svg: SVGSVGElement, readonly works: Works) {
    svg.innerHTML = markup(works);
    const all = (selector: string, from: Element = svg) => [...from.querySelectorAll<SVGElement>(selector)];
    const pieces = (from: Element) => new Map(all('[data-piece]', from).map((piece) => [piece.dataset.piece!, piece]));
    const figures = all('[data-part]');
    const links = all('[data-link]');
    this.parts = works.parts.map((_, i) => ({ pieces: pieces(figures[i]!), link: links[i]! }));
    // The second cam of the star moves a piece of the first one's figure.
    const across = works.parts.findIndex(({ figure }) => figure === 'starAcross');
    if (across > 0) this.parts[across]!.pieces.set('across', this.parts[across - 1]!.pieces.get('across')!);
    this.scenery = new Map([...pieces(svg.querySelector('[data-back]')!), ...pieces(svg.querySelector('[data-front]')!)]);
    this.spins = all('[data-spin]');
    this.belt = svg.querySelector('[data-belt]')!;
    this.big = svg.querySelector('[data-gear]')!;
    this.crank = svg.querySelector('[data-crank]')!;
    for (const element of all('[data-paintable] *')) {
      for (const kind of ['fill', 'stroke'] as const) {
        const paint = element.getAttribute(kind);
        if (paint?.startsWith('#')) this.paintable.push([element, kind, paint]);
      }
    }
  }

  /** In its colours, or still bare wood. */
  paint(on: boolean): void {
    if (on === this.painted) return;
    this.painted = on;
    for (const [element, kind, paint] of this.paintable) element.style[kind] = on ? '' : bare(paint, element.closest('[data-back]') !== null);
  }

  carve(cams: readonly Cam[]): void {
    this.works.wheels.forEach((wheel, i) => this.svg.querySelector(`[data-cam="${i}"]`)!.setAttribute('d', outline(cams[i]!, wheel.size)));
  }

  choose(wheel: number | null): void {
    this.svg.querySelectorAll<SVGElement>('[data-wheel]').forEach((group, i) => group.classList.toggle('chosen', i === wheel));
  }

  /** Put everything where it is after this many turns. */
  pose(cams: readonly Cam[], turns: number): void {
    const { wheels, parts, scenery } = this.works;
    this.spins.forEach((spin, i) => spin.setAttribute('transform', `rotate(${-wrap(turns * (wheels[i]!.fast ? 2 : 1), 1) * 360})`));
    this.belt.setAttribute('stroke-dashoffset', (wrap(turns, 1) * 144).toFixed(1));
    this.crank.setAttribute('transform', `rotate(${(wrap(turns, 1) * 360).toFixed(1)})`);
    const gearAt = wheels.reduce((most, wheel) => Math.max(most, wheel.x), 0);
    this.big.setAttribute('transform', `translate(${gearAt} ${AXLE}) rotate(${-wrap(turns, 1) * 360})`);
    const heights = parts.map((part) => height(part, cams[part.cam]!, wheels[part.cam]!.fast === true, turns));
    parts.forEach((part, i) => {
      const { pieces, link } = this.parts[i]!;
      poseOf(part.figure)(heights[i]! / TOP, (name, place) => put(pieces.get(name), place));
      this.link(link, i, heights[i]!);
    });
    poseScenery(scenery, heights, (name, place) => put(this.scenery.get(name), place));
  }

  /** The rods and rockers between a cam and what it moves. */
  private link(link: SVGElement, i: number, high: number): void {
    const { wheels, parts } = this.works;
    const { cam, ahead = 0, flip, x } = parts[i]!;
    const wheel = wheels[cam]!;
    const push = flip ? TOP - high : high;
    const from = rim(push, wheel.size) + 8;
    const middle = rim(TOP / 2, wheel.size) + 8;
    const [a, b, roller, pin] = link.children as unknown as SVGElement[];
    const set = (element: SVGElement | undefined, attributes: Record<string, string | number>) => Object.entries(attributes).forEach(([key, value]) => element!.setAttribute(key, String(value)));
    const shelf = FLOOR + 38 + (i % 4) * 9;
    if (ahead) {
      // A bell crank turns the push sideways into a push up.
      const side = ahead === 3 ? 1 : -1;
      const pivot = { x: wheel.x + side * (middle + 2), y: AXLE - LEVER };
      const turn = Math.max(-1, Math.min(1, (from - middle) / LEVER));
      const drop = Math.sqrt(1 - turn * turn) * LEVER;
      const foot = { x: pivot.x + side * turn * LEVER, y: pivot.y + drop };
      const hand = { x: pivot.x + side * drop, y: pivot.y - turn * LEVER };
      const bar = shelf - turn * 14;
      set(a, { d: `M${foot.x} ${foot.y}L${pivot.x} ${pivot.y}L${hand.x} ${hand.y}` });
      set(b, { d: `M${hand.x} ${hand.y}V${bar}H${x}V${FLOOR}` });
      set(roller, { cx: foot.x, cy: foot.y });
      set(pin, { cx: pivot.x, cy: pivot.y });
      return;
    }
    const top = AXLE - from;
    set(roller, { cx: wheel.x, cy: top });
    if (flip) {
      const tilt = (push - TOP / 2) * 3.2;
      const beam = FLOOR + 44;
      set(a, { d: `M${wheel.x} ${top}V${beam - tilt}L${x} ${beam + tilt}` });
      set(b, { d: `M${x} ${beam + tilt}V${FLOOR}` });
      set(pin, { cx: (wheel.x + x) / 2, cy: beam });
      return;
    }
    const bar = shelf - (push - TOP / 2) * 3;
    set(a, { d: `M${wheel.x} ${top}V${bar}` });
    set(b, { d: `M${wheel.x} ${bar}H${x}V${FLOOR}` });
  }
}

function put(element: SVGElement | undefined, { x = 0, y = 0, turn = 0, wide = 1, tall = 1, px = 0, py = 0 }: Place): void {
  const f = (v: number) => v.toFixed(2);
  const swing = turn ? ` rotate(${f(turn)} ${px} ${py})` : '';
  const size = wide === 1 && tall === 1 ? '' : ` translate(${px} ${py}) scale(${f(wide)} ${f(tall)}) translate(${-px} ${-py})`;
  element?.setAttribute('transform', `translate(${f(x)} ${f(y)})${swing}${size}`);
}

/** Whether a figure can be chosen for its own place. */
export const isFigure = (id: string): id is FigureId => id in FIGURES;
