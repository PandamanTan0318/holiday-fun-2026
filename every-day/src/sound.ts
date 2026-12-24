import type { Sound } from './happenings';

/** Small noises made on the spot, and one carol on a tired organ. */
export class Noises {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.02);
  }
  /** Browsers only let a page make a sound once it’s been pressed. */
  private ready(): AudioContext | null {
    if (!this.on) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.context.destination);
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  private note(shape: OscillatorType, from: number, to: number, start: number, long: number, loud: number): void {
    const context = this.context!;
    const at = context.currentTime + 0.02 + start;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = shape;
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + long);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.008);
    level.gain.exponentialRampToValueAtTime(0.0008, at + long);
    voice.connect(level).connect(this.out!);
    voice.start(at);
    voice.stop(at + long + 0.05);
  }
  private hiss(start: number, long: number, loud: number, pitch: number): void {
    const context = this.context!;
    const at = context.currentTime + 0.02 + start;
    const noise = context.createBuffer(1, Math.ceil(context.sampleRate * long), context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = 0.8;
    const level = context.createGain();
    level.gain.value = loud;
    source.connect(filter).connect(level).connect(this.out!);
    source.start(at);
  }

  tick(): void {
    if (!this.ready()) return;
    this.note('square', 1700, 900, 0, 0.03, 0.05);
    this.note('square', 1200, 700, 0.16, 0.03, 0.05);
  }
  shutter(): void {
    if (!this.ready()) return;
    this.hiss(0, 0.06, 0.7, 3200);
    this.hiss(0.1, 0.09, 0.5, 1900);
  }
  /** Deck the Halls, as it comes out of a clock radio. */
  carol(short: boolean): void {
    if (!this.ready()) return;
    const tune = [[72, 1.5], [70, 0.5], [69, 1], [67, 1], [65, 1], [67, 1], [69, 1], [65, 1], [67, 0.5], [69, 0.5], [70, 0.5], [67, 0.5], [69, 1.5], [67, 0.5], [65, 1], [64, 1], [65, 2]] as const;
    let at = 0;
    for (const [pitch, beats] of short ? tune.slice(0, 8) : tune) {
      const hertz = 440 * 2 ** ((pitch - 69) / 12);
      const long = beats * 0.27;
      this.note('square', hertz, hertz, at, long * 1.05, 0.055);
      this.note('triangle', hertz / 2, hertz / 2, at, long, 0.12);
      this.note('sine', hertz * 2.01, hertz * 2.01, at, long * 0.8, 0.04);
      at += long;
    }
  }
  play(sound: Sound): void {
    if (!this.ready()) return;
    switch (sound) {
      case 'crash':
        this.hiss(0, 0.5, 0.9, 700);
        for (let i = 0; i < 6; i++) this.note('sine', 2100 + i * 370, 1900 + i * 300, 0.22 + i * 0.13, 0.22, 0.09);
        break;
      case 'bell':
        this.note('sine', 660, 655, 0, 0.7, 0.3);
        this.note('sine', 523, 520, 0.38, 1.1, 0.3);
        break;
      case 'phone':
        for (const start of [0, 0.42]) for (let i = 0; i < 9; i++) this.note('triangle', i % 2 ? 1320 : 1100, i % 2 ? 1310 : 1090, start + i * 0.035, 0.05, 0.16);
        break;
      case 'shout':
        this.note('sawtooth', 320, 440, 0, 0.18, 0.09);
        this.note('sawtooth', 470, 250, 0.17, 0.34, 0.1);
        break;
      case 'click':
        this.note('square', 240, 90, 0, 0.06, 0.2);
        this.hiss(0, 0.05, 0.4, 1500);
        break;
      case 'bolt':
        this.hiss(0, 0.14, 0.7, 380);
        this.note('square', 190, 70, 0.17, 0.08, 0.22);
        break;
      case 'squeak':
        for (const start of [0, 0.2, 0.4]) {
          this.note('sine', 900, 1900, start, 0.07, 0.16);
          this.note('sine', 1900, 1100, start + 0.07, 0.08, 0.13);
        }
        break;
      case 'knock':
        for (let i = 0; i < 3; i++) this.note('square', 340, 200, i * 0.2, 0.03, 0.09);
        break;
      case 'toot':
        for (const [start, long] of [[0, 0.16], [0.22, 0.16], [0.4, 0.06], [0.5, 0.16], [0.72, 0.18], [1.12, 0.14], [1.32, 0.2]] as const) for (const hertz of [392, 494]) this.note('sawtooth', hertz, hertz, start, long, 0.06);
        break;
      case 'anthem':
        [55, 55, 57, 54, 55, 57].forEach((pitch, i) => {
          const hertz = 440 * 2 ** ((pitch - 57) / 12);
          for (const many of [1, 1.5]) this.note('sawtooth', hertz * many, hertz * many, i * 0.34, 0.4, 0.05);
        });
        break;
      case 'nice':
        [523, 659, 784, 1047].forEach((hertz, i) => this.note('triangle', hertz, hertz, i * 0.09, 0.42, 0.15));
    }
  }
}
