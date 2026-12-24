import type { Name } from './sprites';

/** Good King Wenceslas, which is as old as the hills: steps in semitones from G, and how many beats. */
const CAROL: readonly (readonly [number, number])[] = [
  [0, 1], [0, 1], [0, 1], [2, 1], [0, 1], [0, 1], [-5, 2],
  [-3, 1], [-5, 1], [-3, 1], [-1, 1], [0, 2], [0, 2],
  [0, 1], [0, 1], [0, 1], [2, 1], [0, 1], [0, 1], [-5, 2],
  [-3, 1], [-5, 1], [-3, 1], [-1, 1], [0, 2], [0, 2],
  [7, 1], [5, 1], [4, 1], [2, 1], [4, 1], [2, 1], [0, 2],
  [-3, 1], [-5, 1], [-3, 1], [-1, 1], [0, 2], [0, 2],
  [-5, 1], [-5, 1], [-3, 1], [-1, 1], [0, 1], [0, 1], [2, 2],
  [7, 1], [5, 1], [4, 1], [2, 1], [0, 2], [5, 2], [0, 4],
];
/** The part of it in which nobody is quite together yet. */
const DREADFUL = 13;

/** Seconds before the first note. */
export const LEAD = 0.2;

/** Everybody in the house, made from plain tones and a little noise. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  /** Everything that is playing goes through this, so that it can be cut short. */
  private bus: GainNode | null = null;
  private hiss: AudioBuffer | null = null;

  constructor(private on: boolean) {}

  get audible(): boolean {
    return this.on;
  }

  toggle(): boolean {
    this.on = !this.on;
    if (!this.on) this.hush();
    return this.on;
  }

  /** Stop what is playing or about to. */
  hush(): void {
    if (this.context && this.bus) {
      const { bus, context } = this;
      bus.gain.setTargetAtTime(0, context.currentTime, 0.04);
      setTimeout(() => bus.disconnect(), 400);
    }
    this.bus = null;
  }

  /** Stop the clock while nobody is looking, and go on from there afterwards. */
  pause(paused: boolean): void {
    if (paused) void this.context?.suspend();
    else void this.context?.resume();
  }

  /** Silent until somebody has pressed something, because browsers insist. */
  private ready(): { context: AudioContext; bus: GainNode } | null {
    if (!this.on || typeof AudioContext === 'undefined' || navigator.userActivation?.hasBeenActive === false) return null;
    if (!this.context) {
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
    }
    if (this.context.state !== 'running') void this.context.resume();
    if (!this.bus) {
      this.bus = this.context.createGain();
      this.bus.connect(this.out!);
    }
    return { context: this.context, bus: this.bus };
  }

  private tone(type: OscillatorType, from: number, to: number, delay: number, seconds: number, loud: number, muffle = 5000): void {
    const ready = this.ready();
    if (!ready) return;
    const { context, bus } = ready;
    const when = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, when);
    source.frequency.exponentialRampToValueAtTime(to, when + seconds);
    const filter = context.createBiquadFilter();
    filter.frequency.value = muffle;
    source.connect(filter).connect(this.swell(context, when, seconds, loud)).connect(bus);
    source.start(when);
    source.stop(when + seconds + 0.02);
  }

  private noise(pitch: number, delay: number, seconds: number, loud: number): void {
    const ready = this.ready();
    if (!ready) return;
    const { context, bus } = ready;
    if (!this.hiss) {
      this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const when = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    source.connect(filter).connect(this.swell(context, when, seconds, loud)).connect(bus);
    source.start(when, 0, seconds + 0.02);
  }

  private swell(context: AudioContext, when: number, seconds: number, loud: number): GainNode {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + Math.min(0.02, seconds / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    return gain;
  }

  doorbell(): void {
    for (const [pitch, delay] of [[659, 0], [523, 0.32]] as const) {
      this.tone('sine', pitch, pitch * 0.999, delay, 0.9, 0.3);
      this.tone('sine', pitch * 2.76, pitch * 2.75, delay, 0.3, 0.06);
    }
  }

  /** A stamp, and into the box. */
  post(): void {
    this.noise(500, 0, 0.09, 0.9);
    this.tone('sine', 150, 70, 0, 0.12, 0.5);
    this.noise(2200, 0.22, 0.16, 0.25);
  }

  /** What each of them has to say. */
  voice(name: Name): void {
    const odd = 0.92 + Math.random() * 0.16;
    switch (name) {
      case 'dove':
      case 'pigeon':
        this.tone('sine', 480 * odd, 560 * odd, 0, 0.13, 0.25);
        this.tone('sine', 560 * odd, 430 * odd, 0.16, 0.3, 0.25);
        break;
      case 'partridge':
      case 'bird':
        for (const at of [0, 0.1, 0.24]) this.tone('sawtooth', 900 * odd, 620 * odd, at, 0.07, 0.12, 2200);
        break;
      case 'hen':
        for (const at of [0, 0.12, 0.24]) this.tone('sawtooth', 520 * odd, (at === 0.24 ? 900 : 430) * odd, at, at === 0.24 ? 0.22 : 0.07, 0.15, 1800);
        break;
      case 'caller':
        for (let i = 0; i < 8; i++) this.tone('square', (i % 2 ? 1050 : 850) * odd, (i % 2 ? 1050 : 850) * odd, i * 0.045, 0.04, 0.05);
        break;
      case 'ring':
        this.tone('sine', 2400 * odd, 2390 * odd, 0, 0.6, 0.12);
        break;
      case 'goose':
        this.tone('sawtooth', 330 * odd, 250 * odd, 0, 0.2, 0.3, 1300);
        this.tone('square', 660 * odd, 480 * odd, 0, 0.16, 0.05, 2000);
        break;
      case 'swan':
        this.tone('sawtooth', 210 * odd, 250 * odd, 0, 0.26, 0.2, 900);
        this.noise(900, 0.1, 0.3, 0.12);
        break;
      case 'gosling':
        for (const at of [0, 0.12]) this.tone('sine', 1900 * odd, 2600 * odd, at, 0.07, 0.15);
        break;
      case 'cow':
        this.tone('sawtooth', 150 * odd, 118 * odd, 0, 0.75, 0.4, 500);
        break;
      case 'piper':
        for (const [i, pitch] of [784, 988, 880, 1175].entries()) this.tone('triangle', pitch * odd, pitch * odd, i * 0.08, 0.09, 0.2);
        break;
      case 'drummer':
        for (const at of [0, 0.09, 0.18, 0.24, 0.3]) this.noise(1700, at, 0.06, 0.35);
        break;
      case 'walrus':
        this.tone('sawtooth', 95 * odd, 70 * odd, 0, 0.5, 0.45, 420);
        break;
      default:
        for (const at of [0, 0.11]) this.tone('sawtooth', 230 * odd, 270 * odd, at, 0.09, 0.18, 800);
    }
  }

  /** `beat` in seconds, the same as the house jumps to. */
  concert(beat: number): void {
    let at = LEAD;
    CAROL.forEach(([step, beats], i) => {
      const bad = i < DREADFUL ? 1 : 0;
      const pitch = 784 * 2 ** (step / 12);
      const long = beats * beat * 0.92;
      const off = (by: number): number => 1 + bad * by * (Math.random() - 0.5);
      this.tone('triangle', pitch * off(0.12), pitch * off(0.12), at + bad * Math.random() * 0.12, long, 0.22);
      this.tone('sawtooth', (pitch / 2) * off(0.14), (pitch / 2) * off(0.14), at + bad * Math.random() * 0.16, long, 0.09, 1400);
      if (!bad) this.tone('sine', (pitch / 2) * 1.2599, (pitch / 2) * 1.2599, at, long, 0.1);
      for (let n = 0; n < beats; n++) {
        this.noise(1700, at + n * beat, 0.07, 0.3);
        this.noise(1700, at + (n + 0.5) * beat, 0.04, 0.14);
      }
      // The cows have one note, and they mean it.
      if (i % 7 === 0) this.tone('sawtooth', 98, 98, at, beat * 1.8, 0.3, 420);
      at += beats * beat;
    });
  }
}
