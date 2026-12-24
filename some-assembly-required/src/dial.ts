import { outline, rim } from './contraption';
import { lift, NOTCHES, TOP, wrap, type Cam } from './machine';

const SIZE = 116;
const NUMBERS = 141;
const HOURS = Array.from({ length: NOTCHES }, (_, i) => i || 12);
const spot = (notch: number, r: number): [string, string] => {
  const a = (notch / NOTCHES) * Math.PI * 2;
  return [(Math.sin(a) * r).toFixed(1), (-Math.cos(a) * r).toFixed(1)];
};

export interface Handlers {
  /** A drag or a key is about to change the cam. */
  begin(): void;
  carve(notch: number, level: number): void;
  end(): void;
}

/** The cam being carved, held still in the vice. Twelve sliders, drawn as one wheel. */
export class Dial {
  private cam: Cam = [];
  private rollers: readonly number[] = [];
  private pointer: number | null = null;
  private last: number | null = null;
  private level = 0;
  /** The rim has been pushed in as far as the hub, and the press is still there or beyond. */
  private through = false;
  private readonly sliders: HTMLInputElement[];
  private readonly rimPath: SVGElement;
  private readonly knobs: SVGElement[];
  private readonly numbers: SVGElement[];

  constructor(private readonly svg: SVGSVGElement, sliders: HTMLElement, private readonly handlers: Handlers) {
    svg.innerHTML = `
      ${Array.from({ length: TOP + 1 }, (_, v) => `<circle class="ring" r="${rim(v, SIZE).toFixed(1)}"/>`).join('')}
      <path class="rim"/><g class="spokes">${HOURS.map((_, i) => { const [x, y] = spot(i, rim(TOP, SIZE)); return `<path d="M0 0L${x} ${y}"/>`; }).join('')}</g>
      <circle class="hub" r="13"/><circle class="hole" r="5"/>
      ${HOURS.map(() => '<circle class="knob" r="9.5"/>').join('')}
      ${HOURS.map((_, i) => { const [x, y] = spot(i, NUMBERS); return `<g class="hour" transform="translate(${x} ${y})"><circle r="15"/><text y="6" text-anchor="middle"></text></g>`; }).join('')}
      <g class="rollers"></g>`;
    this.rimPath = svg.querySelector('.rim')!;
    this.knobs = [...svg.querySelectorAll<SVGElement>('.knob')];
    this.numbers = [...svg.querySelectorAll<SVGElement>('.hour')];
    this.sliders = HOURS.map((_, i) => {
      const slider = document.createElement('input');
      Object.assign(slider, { type: 'range', min: '0', max: String(TOP), step: '1', tabIndex: i ? -1 : 0 });
      slider.addEventListener('input', () => {
        const level = Number(slider.value);
        handlers.begin();
        handlers.carve(i, level);
        handlers.end();
      });
      slider.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (!by) return;
        event.preventDefault();
        this.focus(wrap(i + by, NOTCHES));
      });
      slider.addEventListener('focus', () => {
        this.sliders.forEach((other, j) => (other.tabIndex = i === j ? 0 : -1));
        this.knobs.forEach((knob, j) => knob.classList.toggle('held', i === j && slider.matches(':focus-visible')));
      });
      slider.addEventListener('blur', () => this.knobs[i]!.classList.remove('held'));
      return slider;
    });
    sliders.append(...this.sliders);

    svg.addEventListener('pointerdown', (event) => {
      if (this.pointer !== null || event.button !== 0) return;
      const place = this.place(event);
      // The hub and the numbers are not for cutting.
      if (place.r < 30 || place.r > 131) return;
      event.preventDefault();
      this.pointer = event.pointerId;
      this.last = null;
      this.through = false;
      svg.setPointerCapture(event.pointerId);
      handlers.begin();
      this.cut(place);
    });
    svg.addEventListener('pointermove', (event) => {
      if (event.pointerId !== this.pointer) return;
      // Every point on the way, also the ones the browser rolled into one event.
      const all = event.getCoalescedEvents?.() ?? [];
      for (const one of all.length ? all : [event]) this.cut(this.place(one));
    });
    const done = (event: PointerEvent) => {
      if (event.pointerId !== this.pointer) return;
      this.pointer = null;
      handlers.end();
    };
    svg.addEventListener('pointerup', done);
    svg.addEventListener('pointercancel', done);
    svg.addEventListener('lostpointercapture', done);
  }

  /** Let go of the rim without another word. */
  cancel(): void {
    const { pointer } = this;
    this.pointer = null;
    if (pointer !== null && this.svg.hasPointerCapture(pointer)) this.svg.releasePointerCapture(pointer);
  }

  get busy(): boolean {
    return this.pointer !== null;
  }

  private focus(notch: number): void {
    this.sliders[notch]!.focus();
  }

  private place(event: PointerEvent): { notch: number; r: number } {
    const box = this.svg.getBoundingClientRect();
    const scale = 320 / Math.min(box.width, box.height);
    const x = (event.clientX - box.left - box.width / 2) * scale;
    const y = (event.clientY - box.top - box.height / 2) * scale;
    return { notch: wrap((Math.atan2(x, -y) / (Math.PI * 2)) * NOTCHES, NOTCHES), r: Math.hypot(x, y) };
  }

  private cut({ notch, r }: { notch: number; r: number }): void {
    const away = (): number => Math.abs(wrap(notch - this.last! + NOTCHES / 2, NOTCHES) - NOTCHES / 2);
    if (this.last !== null && (r < 20 || away() > 4.6)) this.through = true;
    if (this.last !== null && this.through) {
      // Coming out on the far side is not a cut over there.
      if (r < 30 || away() > 2) {
        this.level = 0;
        this.handlers.carve(this.last, 0);
        return;
      }
      this.through = false;
    }
    let to = wrap(Math.round(notch), NOTCHES);
    // Near the line between two notches, a pull straight in or out stays on its own.
    if (this.last !== null && to !== this.last) {
      if (away() < 0.68) to = this.last;
    }
    const level = Math.max(0, Math.min(TOP, Math.round(((r / SIZE - 0.36) / 0.64) * TOP)));
    // A quick sweep skips notches. Cut those as well, the short way round.
    const from = this.last ?? to;
    const way = wrap(to - from + NOTCHES / 2, NOTCHES) - NOTCHES / 2;
    if (Math.abs(way) > 1 && Math.abs(way) < 5) {
      for (let i = Math.sign(way); i !== way; i += Math.sign(way)) this.handlers.carve(wrap(from + i, NOTCHES), Math.round(this.level + ((level - this.level) * i) / way));
    }
    this.last = to;
    this.level = level;
    this.handlers.carve(to, level);
  }

  /** Show another cam. `rollers` are the hours its followers read ahead. */
  show(cam: Cam, name: string, fast: boolean, rollers: readonly number[]): void {
    this.cam = cam;
    this.rollers = rollers;
    this.rimPath.setAttribute('d', outline(cam, SIZE));
    cam.forEach((v, i) => {
      const [x, y] = spot(i, rim(v, SIZE));
      this.knobs[i]!.setAttribute('cx', x);
      this.knobs[i]!.setAttribute('cy', y);
      const slider = this.sliders[i]!;
      slider.value = String(v);
      const hour = fast ? `${i % 2 ? `half past ${Math.floor(i / 2) || 12} and half past ${Math.floor(i / 2) + 6}` : `${i / 2 || 12} and ${i / 2 + 6} o’clock`}` : `${HOURS[i]} o’clock`;
      slider.setAttribute('aria-label', `${name}, ${hour}`);
      slider.setAttribute('aria-valuetext', ['right in', 'in', 'half way', 'out', 'right out'][v]!);
      this.numbers[i]!.querySelector('text')!.textContent = fast ? (i % 2 ? '·' : `${i / 2 || 12}·${i / 2 + 6}`) : String(HOURS[i]);
    });
    this.svg.classList.toggle('fast', fast);
    const group = this.svg.querySelector('.rollers')!;
    if (group.children.length !== rollers.length) group.innerHTML = rollers.map(() => '<circle r="8"/>').join('');
  }

  /** Which notches are spoiling something. */
  trouble(notches: ReadonlySet<number>): void {
    this.numbers.forEach((number, i) => number.classList.toggle('wrong', notches.has(i)));
  }

  turn(notch: number): void {
    const rollers = this.svg.querySelectorAll('.rollers circle');
    this.rollers.forEach((ahead, i) => {
      const at = notch + ahead;
      const [x, y] = spot(at, rim(lift(this.cam, at), SIZE) + 9);
      rollers[i]?.setAttribute('transform', `translate(${x} ${y})`);
    });
  }
}
