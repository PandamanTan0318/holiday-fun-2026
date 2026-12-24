import type { Happening } from './house';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

type Tune = readonly (readonly [note: number, beats: number])[];
/** On the tenth day of Christmas my true love gave to me. */
const VERSE: Tune = [[60, 0.5], [60, 0.5], [60, 1], [65, 0.5], [65, 0.5], [65, 1], [64, 0.5], [65, 0.5], [67, 0.5], [69, 0.5], [70, 0.5], [67, 0.5], [69, 1.5]];
/** Ten lords a-leaping. */
const LEAP: Tune = [[72, 0.5], [67, 0.5], [69, 0.5], [70, 0.5], [67, 1]];
/** And a partridge in a pear tree, a note for each lord in. */
export const PARTRIDGE: readonly number[] = [69, 70, 72, 74, 70, 69, 65, 67, 65, 77];

/** A harpsichord and some furniture, made on the spot. */
export class Noises {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private tune: GainNode | null = null;
  private hush: AudioBuffer | null = null;
  private readonly last: Partial<Record<string, number>> = {};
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
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
        this.hush = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
        const data = this.hush.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  private often(what: string, gap: number): boolean {
    const now = this.context!.currentTime;
    if (now - (this.last[what] ?? -1) < gap) return true;
    this.last[what] = now;
    return false;
  }
  private note(shape: OscillatorType, from: number, to: number, start: number, long: number, loud: number, into: AudioNode = this.out!): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = shape;
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + long);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.004);
    level.gain.exponentialRampToValueAtTime(0.0006, at + long);
    voice.connect(level).connect(into);
    voice.start(at);
    voice.stop(at + long + 0.05);
  }
  private hiss(start: number, long: number, loud: number, pitch: number, q = 0.8): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const source = context.createBufferSource();
    source.buffer = this.hush;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = q;
    const level = context.createGain();
    level.gain.setValueAtTime(loud, at);
    level.gain.exponentialRampToValueAtTime(0.0008, at + long);
    source.connect(filter).connect(level).connect(this.out!);
    source.start(at, Math.random() * 0.5, long + 0.05);
  }
  /** One string of the harpsichord. */
  private pluck(note: number, start: number, loud = 0.12, into: AudioNode = this.out!): void {
    const pitch = hertz(note);
    this.note('sawtooth', pitch, pitch, start, 0.55, loud, into);
    this.note('square', pitch * 2, pitch * 2, start, 0.3, loud * 0.35, into);
    this.note('triangle', pitch * 4, pitch * 4, start, 0.09, loud * 0.6, into);
  }
  private play(tune: Tune, beat: number): void {
    const context = this.ready();
    if (!context) return;
    this.tune?.disconnect();
    this.tune = context.createGain();
    this.tune.connect(this.out!);
    let at = 0;
    for (const [note, beats] of tune) {
      this.pluck(note, at, 0.1, this.tune);
      if (beats >= 1) this.pluck(note - 12, at + 0.02, 0.07, this.tune);
      at += beats * beat;
    }
  }
  verse(): void {
    this.play(VERSE, 0.44);
  }
  fanfare(): void {
    this.play(LEAP, 0.42);
  }
  /** A sword on the shoulder. */
  dub(): void {
    if (!this.ready()) return;
    for (const part of [1, 2.7, 4.2]) this.note('sine', 1320 * part, 1310 * part, 0, 0.5 / part + 0.1, 0.09 / part);
  }
  no(): void {
    if (!this.ready() || this.often('no', 0.2)) return;
    this.note('triangle', 190, 170, 0, 0.12, 0.25);
    this.note('triangle', 160, 140, 0.12, 0.18, 0.25);
  }
  hear({ what }: Happening, home: number): void {
    if (!this.ready() || (what !== 'home' && this.often(what, 0.07))) return;
    switch (what) {
      case 'home':
        this.pluck(PARTRIDGE[Math.max(0, home - 1) % PARTRIDGE.length]!, 0, 0.16);
        break;
      case 'out':
        this.note('sine', 420, 760, 0, 0.12, 0.14);
        this.note('sine', 2100, 2090, 0.02, 0.2, 0.04);
        break;
      case 'leap':
        this.note('sine', 300, 520, 0, 0.13, 0.07);
        break;
      case 'boing':
        this.note('sine', 150, 520, 0, 0.3, 0.3);
        this.note('triangle', 300, 1000, 0, 0.2, 0.07);
        break;
      case 'wool':
        this.hiss(0, 0.2, 0.5, 340);
        break;
      case 'roll':
        this.note('sine', 260, 190, 0, 0.07, 0.2);
        this.hiss(0, 0.04, 0.2, 1500);
        break;
      case 'knock':
        this.note('square', 170, 90, 0, 0.07, 0.12);
        this.hiss(0, 0.07, 0.4, 800);
        break;
      case 'dig':
        this.hiss(0, 0.09, 0.4, 1100);
        this.note('triangle', 900, 700, 0, 0.05, 0.08);
        break;
      case 'clang':
        for (const part of [1, 2.76, 5.4]) this.note('triangle', 520 * part, 515 * part, 0, 0.7 / part, 0.12);
        break;
      case 'seal':
        for (const at of [0, 0.2]) {
          this.note('sawtooth', 330, 250, at, 0.14, 0.1);
          this.note('sawtooth', 660, 480, at, 0.12, 0.04);
        }
        break;
      case 'bump':
      case 'put':
        this.note('sine', 150, 70, 0, 0.1, 0.35);
        break;
      case 'snuff':
        this.hiss(0, 0.5, 0.4, 5200);
        break;
      case 'splash':
      case 'wet':
        this.hiss(0, 0.3, 0.5, 900);
        this.note('sine', 500, 180, 0.03, 0.2, 0.15);
        break;
      default:
        // In a huff.
        this.note('sawtooth', 200, 110, 0, 0.3, 0.09);
        this.hiss(0, 0.16, 0.4, 420);
    }
  }
}
