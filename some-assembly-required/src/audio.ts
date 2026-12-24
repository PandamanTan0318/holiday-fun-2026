import type { FigureId } from './figures';

type Noise = 'chirp' | 'honk' | 'squeak' | 'howl' | 'thump' | 'drum' | 'rim' | 'cymbal' | 'bell' | 'snort' | 'hop' | 'cuckoo' | 'sing';

/** What a figure sounds like, and whether that is as it comes up or as it goes down. */
export const NOISES: Partial<Record<FigureId, { readonly noise: Noise; readonly when: 'up' | 'down' }>> = {
  robin: { noise: 'chirp', when: 'up' },
  seesawMouse: { noise: 'squeak', when: 'up' },
  father: { noise: 'thump', when: 'down' },
  thief: { noise: 'honk', when: 'down' },
  dog: { noise: 'howl', when: 'up' },
  tenor: { noise: 'sing', when: 'up' },
  alto: { noise: 'sing', when: 'up' },
  treble: { noise: 'sing', when: 'up' },
  grandad: { noise: 'snort', when: 'up' },
  leftPaw: { noise: 'drum', when: 'down' },
  rightPaw: { noise: 'rim', when: 'down' },
  cymbals: { noise: 'cymbal', when: 'down' },
  brenda: { noise: 'hop', when: 'down' },
  keith: { noise: 'hop', when: 'down' },
  moss: { noise: 'hop', when: 'down' },
  derek: { noise: 'hop', when: 'down' },
  cuckoo: { noise: 'cuckoo', when: 'up' },
  hammer: { noise: 'bell', when: 'down' },
};

const hertz = (pitch: number): number => 32.703 * 2 ** (pitch / 12);

/** A musical box, some wood, and the animals. All of it is made from plain tones and a little noise. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;

  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (!this.on || document.hidden) return;
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return;
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      this.hiss = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
  }

  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else this.rest();
  }

  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }

  /** Carry on after a rest, if it had ever started. */
  again(): void {
    if (this.context) this.wake();
  }

  private tone(from: number, to: number, length: number, loud: number, kind: OscillatorType = 'sine', wait = 0, soft = 0.004): void {
    const { context, out } = this;
    if (!this.on || !context || !out || context.state !== 'running') return;
    const start = context.currentTime + wait;
    const source = context.createOscillator();
    const gain = context.createGain();
    source.type = kind;
    source.frequency.setValueAtTime(from, start);
    if (to !== from) source.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + soft);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(gain).connect(out);
    source.start(start);
    source.stop(start + length + 0.02);
  }

  private puff(tone: number, length: number, loud: number, wait = 0, sharp = 1): void {
    const { context, out, hiss } = this;
    if (!this.on || !context || !out || !hiss || context.state !== 'running') return;
    const start = context.currentTime + wait;
    const source = context.createBufferSource();
    const band = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = hiss;
    band.type = 'bandpass';
    band.frequency.value = tone;
    band.Q.value = sharp;
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(band).connect(gain).connect(out);
    source.start(start, Math.random() * 0.5, length + 0.02);
  }

  /** One pin of the musical box. */
  pluck(pitch: number): void {
    const low = pitch < 48;
    const f = hertz(pitch + 12);
    this.tone(f, f, low ? 1.5 : 1.2, low ? 0.12 : 0.17);
    this.tone(f * 3.01, f * 3.01, 0.35, 0.03);
    this.tone(f * 5.4, f * 5.4, 0.09, 0.02);
  }

  /** A curl of wood coming off, higher the further in the knife goes. */
  whittle(level: number): void {
    this.puff(2600 - level * 340, 0.09, 0.3, 0, 2.5);
    this.tone(520 - level * 60, 380 - level * 50, 0.05, 0.12, 'triangle');
  }

  tick(): void {
    this.puff(1900, 0.025, 0.12, 0, 6);
  }

  make(noise: Noise, which = 0): void {
    switch (noise) {
      case 'chirp':
        for (const i of [0, 1, 2]) this.tone(2500 + i * 200, 3300, 0.07, 0.07, 'sine', i * 0.09);
        break;
      case 'honk':
        this.tone(330, 250, 0.2, 0.07, 'sawtooth');
        this.tone(495, 370, 0.18, 0.05, 'square');
        break;
      case 'squeak':
        this.tone(1500, 2400, 0.12, 0.06);
        break;
      case 'howl':
        this.tone(330, 520, 0.5, 0.12, 'triangle', 0, 0.12);
        this.tone(520, 420, 0.7, 0.12, 'triangle', 0.45, 0.05);
        break;
      case 'thump':
        this.tone(150, 45, 0.3, 0.5);
        this.puff(300, 0.3, 0.4);
        break;
      case 'drum':
        this.tone(170, 70, 0.16, 0.42);
        this.puff(900, 0.07, 0.16);
        break;
      case 'rim':
        this.tone(260, 130, 0.12, 0.34);
        this.puff(1800, 0.05, 0.16);
        break;
      case 'cymbal':
        this.puff(7000, 0.8, 0.3, 0, 0.7);
        break;
      case 'bell':
        for (const [k, loud] of [[1, 0.2], [2.4, 0.09], [3.9, 0.05]] as const) this.tone(587 * k, 587 * k, 1.6 / k, loud);
        break;
      case 'snort':
        this.puff(420, 0.3, 0.45, 0, 3);
        this.tone(110, 190, 0.22, 0.1, 'sawtooth');
        break;
      case 'hop':
        this.tone(240, 120, 0.08, 0.22, 'triangle');
        this.tone(240, 120, 0.08, 0.16, 'triangle', 0.07);
        break;
      case 'cuckoo':
        this.tone(784, 784, 0.22, 0.14, 'triangle');
        this.tone(622, 622, 0.34, 0.14, 'triangle', 0.28);
        break;
      case 'sing': {
        const f = hertz([36, 43, 52][which % 3]!) * 2;
        this.tone(f, f, 0.9, 0.09, 'triangle', 0, 0.08);
        this.tone(f * 2, f * 2.01, 0.8, 0.04, 'sine', 0, 0.1);
        break;
      }
    }
  }

  /** Everything on the list is done. */
  cheer(): void {
    [60, 64, 67, 72, 76].forEach((pitch, i) => this.tone(hertz(pitch), hertz(pitch), 1.1, 0.14, 'sine', i * 0.09));
  }
}
