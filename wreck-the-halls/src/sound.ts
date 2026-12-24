import { NOTES, VERSE } from './claim';
import type { Made } from './things';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

/** Crashes, and a cat who can carry a tune. All made on the spot. */
export class Noises {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private tune: GainNode | null = null;
  private hush: AudioBuffer | null = null;
  /** When each sort of crash was last heard, so that forty at once don’t deafen anybody. */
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
        const squash = this.context.createDynamicsCompressor();
        this.out.connect(squash).connect(this.context.destination);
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
  private note(shape: OscillatorType, from: number, to: number, start: number, long: number, loud: number, into = this.out!): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = shape;
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + long);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.006);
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

  /** One syllable of the song, in cat. */
  sing(at: number): void {
    const context = this.ready();
    if (!context) return;
    const pitch = hertz(NOTES[at % NOTES.length]! + 12);
    const start = context.currentTime + 0.01;
    const long = at === 8 ? 0.7 : 0.34;
    const voice = context.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(pitch * 0.8, start);
    voice.frequency.exponentialRampToValueAtTime(pitch, start + 0.07);
    voice.frequency.setValueAtTime(pitch, start + long * 0.7);
    voice.frequency.exponentialRampToValueAtTime(pitch * 0.9, start + long);
    const level = context.createGain();
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(0.5, start + 0.05);
    level.gain.exponentialRampToValueAtTime(0.001, start + long);
    // Her mouth opens and shuts again.
    for (const [low, high, loud] of [[500, 1000, 1], [1500, 1900, 0.5]] as const) {
      const mouth = context.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.Q.value = 5;
      mouth.frequency.setValueAtTime(low, start);
      mouth.frequency.linearRampToValueAtTime(high, start + long * 0.35);
      mouth.frequency.linearRampToValueAtTime(low * 0.8, start + long);
      const part = context.createGain();
      part.gain.value = loud;
      voice.connect(mouth).connect(part).connect(level);
    }
    level.connect(this.out!);
    voice.start(start);
    voice.stop(start + long + 0.05);
  }
  /** Deck the Halls with boughs of holly, on something small and polite. */
  verse(): void {
    if (!this.ready()) return;
    const context = this.context!;
    // A new one cuts off the last.
    this.tune?.disconnect();
    this.tune = context.createGain();
    this.tune.connect(this.out!);
    let at = 0;
    for (const [note, beats] of VERSE) {
      this.note('triangle', hertz(note + 12), hertz(note + 12), at, 0.5, 0.16, this.tune);
      this.note('sine', hertz(note + 24), hertz(note + 24), at, 0.25, 0.05, this.tune);
      at += beats * 0.25;
    }
  }
  smash(made: Made, size: number): void {
    if (!this.ready() || this.often(made, 0.05)) return;
    const loud = Math.min(1, 0.45 + size * 0.4);
    switch (made) {
      case 'china':
      case 'glass': {
        const high = made === 'glass' ? 1.5 : 1;
        this.hiss(0, 0.16, loud * 0.8, 3600 * high);
        for (let i = 0; i < 6; i++) this.note('sine', (1700 + Math.random() * 2600) * high, 1500 * high, i * 0.035 * Math.random() * 2, 0.12 + Math.random() * 0.2, loud * 0.13);
        break;
      }
      case 'metal':
        this.hiss(0, 0.2, loud * 0.5, 1800);
        for (const part of [1, 2.76, 5.4]) this.note('triangle', 310 * part, 305 * part, 0, 0.7 / part + 0.15, loud * 0.2);
        break;
      case 'food':
        this.hiss(0, 0.18, loud, 420, 1.6);
        this.note('sine', 240, 60, 0, 0.16, loud * 0.5);
        break;
      case 'paper':
      case 'soft':
        this.hiss(0, 0.13, loud * 0.7, 1300);
        this.note('sine', 190, 70, 0, 0.1, loud * 0.3);
        break;
      default:
        this.hiss(0, 0.22, loud, 700);
        this.note('square', 150, 50, 0, 0.14, loud * 0.3);
        this.hiss(0.07, 0.12, loud * 0.6, 1200);
    }
  }
  thud(hard: number): void {
    if (!this.ready() || this.often('thud', 0.07)) return;
    const loud = Math.min(0.7, 0.1 + hard * 0.035);
    this.note('sine', 130, 45, 0, 0.16, loud);
    this.hiss(0, 0.06, loud * 0.4, 500);
  }
  boing(): void {
    if (!this.ready() || this.often('boing', 0.12)) return;
    this.note('sine', 130, 420, 0, 0.3, 0.45);
    this.note('triangle', 260, 830, 0, 0.22, 0.12);
  }
  /** Hhhhhh. */
  puff(): void {
    if (!this.ready()) return;
    this.hiss(0, 0.45, 0.9, 5200, 0.5);
    this.hiss(0.02, 0.3, 0.5, 2600, 0.7);
  }
  snap(): void {
    if (!this.ready() || this.often('snap', 0.05)) return;
    this.note('square', 900, 160, 0, 0.06, 0.2);
    this.hiss(0, 0.05, 0.5, 2800);
  }
  door(): void {
    if (!this.ready()) return;
    this.note('sawtooth', 95, 150, 0, 0.35, 0.09);
    this.hiss(0.3, 0.12, 0.7, 300);
    this.note('sine', 90, 45, 0.3, 0.2, 0.6);
  }
  stamp(at: number): void {
    if (!this.ready()) return;
    this.note('sine', 170, 60, at, 0.12, 0.6);
    this.hiss(at, 0.05, 0.4, 900);
  }
}
