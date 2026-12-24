import type { Noise } from './world';

/** The first line of "In dulci jubilo", in semitones from F, and beats. */
const CAROL = [[0, 1], [0, 2], [0, 1], [4, 2], [5, 1], [7, 2], [9, 1], [7, 3]] as const;
/** Seconds before the same noise can sound again. */
const REST: Partial<Record<Noise, number>> = { hiss: 0.18, crackle: 0.1, pop: 0.035, grow: 0.09, hop: 0.12, splat: 0.1, sing: 7 };

/** Every sound in the box, made on the spot. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private readonly last = new Map<Noise, number>();

  constructor(private on: boolean) {}

  get audible(): boolean {
    return this.on;
  }

  toggle(): boolean {
    this.on = !this.on;
    if (this.context && this.out) this.out.gain.setTargetAtTime(this.on ? 0.5 : 0, this.context.currentTime, 0.03);
    return this.on;
  }

  pause(paused: boolean): void {
    if (paused) void this.context?.suspend();
    else void this.context?.resume();
  }

  play(noise: Noise): void {
    const ready = this.ready();
    if (!ready) return;
    const now = ready.currentTime;
    if (now - (this.last.get(noise) ?? -99) < (REST[noise] ?? 0.05)) return;
    this.last.set(noise, now);
    const odd = 0.85 + Math.random() * 0.3;
    switch (noise) {
      case 'pop':
        this.tone('sine', 420 * odd, 900 * odd, 0, 0.05, 0.25);
        break;
      case 'boom':
        this.rush(300, 0, 0.9, 0.7);
        this.tone('sine', 120 * odd, 40, 0, 0.5, 0.6);
        for (let i = 0; i < 9; i++) this.rush(3500 + Math.random() * 3000, 0.25 + Math.random() * 0.7, 0.03, 0.2);
        break;
      case 'whoosh':
        this.rush(1800, 0, 0.4, 0.12);
        this.tone('sine', 500 * odd, 1900 * odd, 0.4, 0.8, 0.05);
        break;
      case 'hiss':
        this.rush(5200 * odd, 0, 0.3, 0.07);
        break;
      case 'crackle':
        this.rush(2400 * odd, 0, 0.025, 0.4);
        break;
      case 'splat':
        this.rush(900 * odd, 0, 0.12, 0.5);
        break;
      case 'grow':
        this.tone('triangle', 260 * odd, 380 * odd, 0, 0.09, 0.09);
        break;
      case 'slurp':
        this.tone('sawtooth', 160, 420, 0, 0.22, 0.03);
        this.rush(1400, 0, 0.24, 0.12);
        break;
      case 'hop':
        this.tone('triangle', 330 * odd, 620 * odd, 0, 0.11, 0.12);
        break;
      case 'chime':
        for (const [i, step] of [0, 4, 7, 12].entries()) this.tone('sine', pitch(step), pitch(step), i * 0.07, 0.5, 0.13);
        break;
      case 'bell':
        for (let i = 0; i < 6; i++) this.tone('sine', 2300 + (i % 2) * 260, 2300 + (i % 2) * 260, i * 0.13, 0.14, 0.07);
        break;
      case 'sing': {
        let beat = 0;
        for (const [step, beats] of CAROL) {
          for (const [part, loud] of [[0, 0.1], [-12, 0.07], [4, 0.03]] as const) this.tone('triangle', pitch(step + part), pitch(step + part), beat * 0.34, beats * 0.34, loud);
          beat += beats;
        }
      }
    }
  }

  /** Silent until somebody has pressed something, because browsers insist. */
  private ready(): AudioContext | null {
    if (!this.on || typeof AudioContext === 'undefined' || navigator.userActivation?.hasBeenActive === false) return null;
    if (!this.context) {
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      this.hiss = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') void this.context.resume();
    return this.context;
  }

  private tone(type: OscillatorType, from: number, to: number, delay: number, seconds: number, loud: number): void {
    const context = this.context!;
    const when = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, when);
    source.frequency.exponentialRampToValueAtTime(to, when + seconds);
    source.connect(this.swell(when, seconds, loud));
    source.start(when);
    source.stop(when + seconds + 0.02);
  }

  private rush(around: number, delay: number, seconds: number, loud: number): void {
    const context = this.context!;
    const when = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = around;
    source.connect(filter).connect(this.swell(when, seconds, loud));
    source.start(when, 0, seconds + 0.02);
  }

  private swell(when: number, seconds: number, loud: number): GainNode {
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + Math.min(0.02, seconds / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    gain.connect(this.out!);
    return gain;
  }
}

const pitch = (steps: number): number => 349.23 * 2 ** (steps / 12);
