/** Fish singing, you humming, and the reel. All made here. */
import type { Note, Part } from './fish';

const STEPS = [0, 2, 4, 7, 9];
const HOME: Readonly<Record<Part | 'you', number>> = { soprano: 72, alto: 67 - 7, tenor: 60, bass: 48, you: 60 };
const pitch = (note: number): number => 440 * 2 ** ((note - 69) / 12);
/** Three humps that make a buzz into a vowel. */
const MOUTHS: Readonly<Record<Part, readonly (readonly [number, number])[]>> = {
  soprano: [[800, 1], [1150, 0.5], [2900, 0.18]],
  alto: [[700, 1], [1050, 0.55], [2700, 0.14]],
  tenor: [[560, 1], [900, 0.5], [2500, 0.16]],
  bass: [[420, 1], [740, 0.5], [2300, 0.1]],
};

export class Sound {
  on = true;
  private context: AudioContext | null = null;
  private out!: GainNode;
  private wet!: GainNode;
  private hiss!: AudioBuffer;
  /** What the choir's going through, so that it can be stopped. */
  private stalls: GainNode | null = null;

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (this.context) {
      if (this.on && this.context.state === 'suspended' && !document.hidden) void this.context.resume();
      return;
    }
    if (!this.on || typeof AudioContext === 'undefined') return;
    const context = (this.context = new AudioContext());
    const { sampleRate } = context;
    this.out = context.createGain();
    this.out.gain.value = 0.7;
    this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
    this.hiss = context.createBuffer(1, sampleRate, sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    // It's a big lake, and there's a church in it.
    const echo = context.createBuffer(2, sampleRate * 2.6, sampleRate);
    for (const side of [0, 1]) {
      const wall = echo.getChannelData(side);
      let soft = 0;
      for (let i = 0; i < wall.length; i++) wall[i] = soft += ((Math.random() * 2 - 1) * (1 - i / wall.length) ** 3 - soft) * 0.35;
    }
    const room = context.createConvolver();
    room.buffer = echo;
    this.wet = context.createGain();
    this.wet.gain.value = 0.9;
    this.wet.connect(room).connect(this.out);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else {
      this.stop();
      void this.context?.suspend();
    }
  }
  hush(hidden: boolean): void {
    if (hidden) void this.context?.suspend();
    else if (this.on) void this.context?.resume();
  }
  get now(): number | null {
    return this.on && this.context?.state === 'running' ? this.context.currentTime : null;
  }

  private voice(part: Part, note: number, at: number, long: number, loud: number, to?: GainNode): void {
    const context = this.context!;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + Math.min(0.09, long / 3));
    gain.gain.setValueAtTime(loud, at + long * 0.75);
    gain.gain.linearRampToValueAtTime(0, at + long + 0.12);
    const wobble = context.createOscillator();
    wobble.frequency.value = 5 + Math.random() * 0.8;
    const deep = context.createGain();
    deep.gain.setValueAtTime(0, at);
    deep.gain.linearRampToValueAtTime(13, at + Math.min(0.5, long));
    wobble.connect(deep);
    const source = context.createGain();
    const waves = [-5, 6].map((detune) => {
      const wave = context.createOscillator();
      wave.type = 'sawtooth';
      wave.frequency.value = pitch(note);
      wave.detune.value = detune + (Math.random() - 0.5) * 6;
      deep.connect(wave.detune);
      wave.connect(source);
      return wave;
    });
    for (const [frequency, much] of MOUTHS[part]) {
      const mouth = context.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.frequency.value = Math.max(frequency, pitch(note));
      mouth.Q.value = 5;
      const each = context.createGain();
      each.gain.value = much;
      source.connect(mouth).connect(each).connect(gain);
    }
    gain.connect(to ?? this.out);
    if (!to) gain.connect(this.wet);
    for (const wave of [...waves, wobble]) {
      wave.start(at);
      wave.stop(at + long + 0.15);
    }
  }
  /** Fainter the further off it is. `near` is from 0 to 1. */
  sing(part: Part, note: Note, long: number, near: number): void {
    if (this.now !== null) this.voice(part, HOME[part] + STEPS[note]!, this.now, long * 0.8, 0.14 + near * 0.4);
  }
  hum(note: Note): void {
    if (this.now === null) return;
    this.tone(pitch(HOME.you + STEPS[note]!), 0.34, 0.24, 'triangle');
    this.tone(pitch(HOME.you + 12 + STEPS[note]!), 0.3, 0.06);
  }
  private tone(from: number, long: number, loud: number, type: OscillatorType = 'sine', to = from, wait = 0, inside = false): void {
    if (this.now === null) return;
    const context = this.context!;
    const at = this.now + wait;
    const wave = context.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + long);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + long);
    wave.connect(gain);
    if (inside) gain.connect(this.church());
    else {
      gain.connect(this.out);
      gain.connect(this.wet);
    }
    wave.start(at);
    wave.stop(at + long + 0.02);
  }
  private rush(long: number, frequency: number, loud: number): void {
    if (this.now === null) return;
    const context = this.context!;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(loud, this.now);
    gain.gain.exponentialRampToValueAtTime(0.0008, this.now + long);
    source.connect(filter).connect(gain).connect(this.out);
    source.start(this.now, Math.random() * 0.4, long);
  }
  /** The reel, a click at a time. It goes up as the line gets tighter. */
  click(strain: number): void {
    this.rush(0.025, 1900 + strain * 2600, 0.35);
  }
  bite(): void {
    this.rush(0.4, 500, 0.7);
    this.tone(180, 0.25, 0.3, 'triangle', 420);
  }
  tug(): void {
    this.tone(150, 0.3, 0.32, 'triangle', 85);
  }
  snap(): void {
    this.rush(0.12, 3500, 0.9);
    this.tone(700, 0.4, 0.2, 'triangle', 110);
  }
  splash(): void {
    this.rush(0.8, 900, 0.8);
    [0, 4, 7, 12].forEach((step, i) => this.tone(pitch(67 + step), 0.7, 0.13, 'triangle', undefined, 0.15 + i * 0.09));
  }
  clunk(): void {
    this.tone(330, 0.9, 0.2, 'triangle', 322);
    this.rush(0.1, 700, 0.5);
  }
  /** Has the choir sing something `wait` seconds from now. */
  choir(part: Part, note: number, wait: number, long: number, many: number): void {
    if (this.now !== null) this.voice(part, note, this.now + Math.max(0, wait), long, 0.13 + many * 0.05, this.church());
  }
  private church(): GainNode {
    if (!this.stalls) {
      this.stalls = this.context!.createGain();
      this.stalls.gain.value = 0.55;
      this.stalls.connect(this.out);
      this.stalls.connect(this.wet);
    }
    return this.stalls;
  }
  toll(): void {
    for (const [ratio, loud] of [[1, 0.3], [2, 0.16], [2.4, 0.13], [3, 0.08], [4.5, 0.04]] as const) this.tone(98 * ratio, 4.5 / Math.sqrt(ratio), loud * 1.8, 'sine', undefined, 0, true);
  }
  stop(): void {
    this.stalls?.disconnect();
    this.stalls = null;
  }
}
