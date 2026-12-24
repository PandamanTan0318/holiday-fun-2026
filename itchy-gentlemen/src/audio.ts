import { hertz, type Note } from './tune';

/** Where the throat lets sound through, for an "ah" and an "oh". */
const THROATS = [[[730, 6, 1], [1090, 8, 0.6], [2440, 9, 0.22]], [[520, 6, 1], [880, 8, 0.55], [2400, 9, 0.16]]] as const;

interface Singer {
  readonly voice: OscillatorNode;
  readonly level: GainNode;
}

/** Needles, and gentlemen. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private singers: Singer[] = [];
  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  async wake(): Promise<void> {
    if (!this.on || document.hidden || typeof AudioContext === 'undefined') return;
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      this.out = context.createGain();
      this.out.gain.value = 0.55;
      this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
      this.noise = context.createBuffer(1, context.sampleRate / 4, context.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') await this.context.resume().catch(() => undefined);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) void this.wake();
    else {
      this.hush();
      this.rest();
    }
  }
  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }
  again(): void {
    if (this.context) void this.wake();
  }
  private get live(): { context: AudioContext; out: GainNode; noise: AudioBuffer } | null {
    const { context, out, noise } = this;
    return this.on && context && out && noise && context.state === 'running' ? { context, out, noise } : null;
  }

  private tone(pitch: number, long: number, loud: number, wait = 0, type: OscillatorType = 'sine'): void {
    const { live } = this;
    if (!live) return;
    const start = live.context.currentTime + wait;
    const voice = live.context.createOscillator();
    const gain = live.context.createGain();
    voice.type = type;
    voice.frequency.value = pitch;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(loud, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    voice.connect(gain).connect(live.out);
    voice.start(start);
    voice.stop(start + long + 0.02);
  }
  private tap(pitch: number, loud: number, wait = 0): void {
    const { live } = this;
    if (!live) return;
    const start = live.context.currentTime + wait;
    const from = live.context.createBufferSource();
    from.buffer = live.noise;
    const band = live.context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = pitch;
    band.Q.value = 7;
    const gain = live.context.createGain();
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
    from.connect(band).connect(gain).connect(live.out);
    from.start(start);
    from.stop(start + 0.06);
  }

  /** Two needles meeting. */
  click(plain: boolean): void {
    this.tap(plain ? 1500 : 2900 + Math.random() * 500, plain ? 0.5 : 0.9);
    if (!plain) this.tap(4200, 0.5, 0.035);
  }
  unpick(): void {
    this.tap(900, 0.6);
  }
  /** A row that adds up. */
  row(which: number): void {
    const step = [0, 2, 4, 7, 9][which % 5]!;
    this.tone(hertz(76 + step), 0.35, 0.1, 0, 'triangle');
    this.tone(hertz(83 + step), 0.45, 0.07, 0.07, 'triangle');
  }
  done(): void {
    [64, 67, 71, 76, 80].forEach((note, i) => {
      this.tone(hertz(note), 0.9, 0.16, i * 0.09, 'triangle');
      this.tone(hertz(note + 12), 0.5, 0.05, i * 0.09);
    });
  }
  /** Teeth, on the note. */
  chatter(midi: number, loud = 1): void {
    for (let i = 0; i < 3; i++) {
      this.tone(hertz(midi + 12), 0.045, 0.13 * loud, i * 0.062, 'square');
      this.tap(2300, 0.35 * loud, i * 0.062);
    }
  }

  /** Stand so many gentlemen in a row, ready. */
  gather(count: number): void {
    this.hush();
    const { live } = this;
    if (!live) return;
    const { context, out } = live;
    this.singers = Array.from({ length: count }, (_, i) => {
      const voice = context.createOscillator();
      voice.type = 'sawtooth';
      // Nobody is quite in tune, and nobody is quite with anybody else.
      voice.detune.value = ((i * 37) % 17) - 8;
      const shake = context.createOscillator();
      shake.frequency.value = 4.7 + ((i * 13) % 10) / 10;
      const deep = context.createGain();
      deep.gain.value = 14;
      shake.connect(deep).connect(voice.detune);
      const level = context.createGain();
      level.gain.value = 0;
      for (const [at, narrow, much] of THROATS[i % 2]!) {
        const band = context.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = at * (0.93 + ((i * 7) % 5) * 0.035);
        band.Q.value = narrow;
        const share = context.createGain();
        share.gain.value = much * 1.9;
        voice.connect(band).connect(share).connect(level);
      }
      const side = context.createStereoPanner();
      side.pan.value = count > 1 ? (i / (count - 1)) * 1.2 - 0.6 : 0;
      level.connect(side).connect(out);
      voice.start();
      shake.start();
      voice.addEventListener('ended', () => shake.stop());
      return { voice, level };
    });
  }
  /** Everybody on their own note, for so many seconds. */
  sing({ parts }: Note, long: number): void {
    const { live } = this;
    if (!live) return;
    const now = live.context.currentTime;
    const each = 0.62 / Math.sqrt(this.singers.length + 1);
    this.singers.forEach(({ voice, level }, i) => {
      const part = i % 4;
      const start = now + 0.01 + ((i * 11) % 7) * 0.004;
      voice.frequency.setTargetAtTime(hertz(parts[part]! - (part === 0 && i > 0 ? 12 : 0)), start, 0.018);
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(each * (part === 0 ? 1.25 : part === 1 ? 1.1 : 0.8), start, 0.035);
      level.gain.setTargetAtTime(0, start + Math.max(0.1, long - 0.07), 0.035);
    });
  }
  hush(): void {
    for (const { voice, level } of this.singers) {
      const now = this.context!.currentTime;
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(0, now, 0.05);
      voice.stop(now + 0.4);
    }
    this.singers = [];
  }
}
