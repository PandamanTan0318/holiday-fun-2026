import { random } from './chance';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
/** The end of O Come, All Ye Faithful, a note at a time, in beats. It starts on the last beat of a bar. */
export const TUNE: readonly (readonly [note: number, beats: number])[] = [
  [67, 1], [67, 1], [66, 1], [67, 1], [69, 1], [67, 2], [62, 1],
  [71, 1], [71, 1], [69, 1], [71, 1], [72, 1], [71, 2], [69, 1],
  [71, 1], [72, 1], [71, 1], [69, 1], [67, 1], [66, 2], [67, 1],
  [72, 1], [71, 2], [69, 1.5], [67, 0.5], [67, 3],
];
/** What the bass has under it, a bar at a time. */
const ROOTS = [43, 43, 43, 38, 48, 38, 38, 43] as const;
/** `desk` is only bass and brushes. `film` has the trumpet as well. `colour` is the same tune once somebody’s let the light in. */
export type Mood = 'desk' | 'film' | 'colour';
const TEMPO: Readonly<Record<Mood, number>> = { desk: 76, film: 76, colour: 112 };
const BEATS = 32;

/** A very small band in a very late bar. */
export class Sounds {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hush: AudioBuffer | null = null;
  private rub: GainNode | null = null;
  private beat = 0;
  private due = 0;
  private mood: Mood = 'film';
  private readonly chance = random(77);
  /** Which notes start on which beat. */
  private readonly starts = new Map<number, (readonly [note: number, beats: number])[]>();

  constructor(private on: boolean) {
    let at = -1;
    for (const [note, beats] of TUNE) {
      const beat = Math.floor((at + BEATS) % BEATS);
      this.starts.set(beat, [...(this.starts.get(beat) ?? []), [note, beats]]);
      at += beats;
    }
  }
  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.55 : 0, this.context.currentTime, 0.04);
    if (on) this.wake();
  }
  rest(resting: boolean): void {
    if (this.context) void (resting ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }
  /** From the top whenever the light changes. */
  play(mood: Mood): void {
    if (mood === this.mood) return;
    if (mood === 'colour' || this.mood === 'colour') this.beat = 0;
    this.mood = mood;
  }

  /** Call from inside a press. Safari lets a page make a sound only if it starts there. */
  wake(): boolean {
    if (!this.on) return false;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        const { context } = this;
        this.out = context.createGain();
        this.out.gain.value = 0.55;
        this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
        this.hush = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
        const data = this.hush.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = this.chance() * 2 - 1;
        const [noise, band] = [context.createBufferSource(), context.createBiquadFilter()];
        this.rub = context.createGain();
        this.rub.gain.value = 0;
        noise.buffer = this.hush;
        noise.loop = true;
        band.type = 'bandpass';
        band.frequency.value = 1900;
        band.Q.value = 0.8;
        noise.connect(band).connect(this.rub).connect(this.out);
        noise.start();
        this.due = context.currentTime + 0.15;
        window.setInterval(() => this.band(), 90);
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return true;
    } catch {
      return false; // No sound here.
    }
  }

  private band(): void {
    const context = this.context;
    if (!context || context.state !== 'running') return;
    // After a long rest there’s nothing to catch up on.
    if (this.due < context.currentTime - 0.5) this.due = context.currentTime + 0.1;
    while (this.due < context.currentTime + 0.3) {
      const long = 60 / TEMPO[this.mood];
      this.one(this.due, long);
      this.due += long;
      this.beat = (this.beat + 1) % BEATS;
    }
  }
  private one(at: number, long: number): void {
    const { beat, mood } = this;
    const bright = mood === 'colour';
    const [bar, step] = [Math.floor(beat / 4), beat % 4];
    const root = ROOTS[bar]!;
    const third = root === 38 || bright ? 4 : 3;
    // Up through the chord, and a step towards wherever’s next.
    const next = ROOTS[(bar + 1) % 8]!;
    const walk = [root, root + third, root + 7, next + (next > root ? -1 : 1)][step]!;
    this.pluck(walk, at, long * 0.95);
    // Brushes: round on every beat, and a tap on two and four.
    this.brush(at, step % 2 ? 0.1 : 0.05, step % 2 ? 0.16 : 0.3);
    if (step % 2) this.brush(at + long * 0.66, 0.045, 0.09);
    if (step === 1 || (step === 3 && bar % 2)) for (const part of [12 + third, 19, 22]) this.key(root + part, at + long * 0.02, long * (bright ? 0.7 : 1.4), 0.028);
    if (mood === 'desk') return;
    let into = 0;
    for (const [note, beats] of this.starts.get(beat) ?? []) {
      const starts = at + into * long;
      if (bright) {
        this.key(note + 12, starts, beats * long * 1.3, 0.1);
        this.horn(note, starts, beats * long * 0.92, 0.05);
      } else this.horn(note === 71 ? 70 : note, starts + (this.chance() * 0.05), beats * long * 0.94, 0.055);
      into = 0.5;
    }
  }

  private tone(shape: OscillatorType, note: number, at: number, long: number, loud: number, attack: number, through?: AudioNode): OscillatorNode {
    const context = this.context!;
    const [voice, gain] = [context.createOscillator(), context.createGain()];
    voice.type = shape;
    voice.frequency.value = hertz(note);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    voice.connect(gain).connect(through ?? this.out!);
    voice.start(at);
    voice.stop(at + long + 0.05);
    return voice;
  }
  private pluck(note: number, at: number, long: number): void {
    this.tone('triangle', note, at, long, 0.32, 0.012);
    this.tone('sine', note, at, long * 0.7, 0.2, 0.02);
  }
  private key(note: number, at: number, long: number, loud: number): void {
    this.tone('sine', note, at, long, loud, 0.008);
    this.tone('sine', note + 12, at, long * 0.4, loud * 0.4, 0.004);
  }
  /** A trumpet with a hat over it. */
  private horn(note: number, at: number, long: number, loud: number): void {
    const context = this.context!;
    const [low, gain, shake, much] = [context.createBiquadFilter(), context.createGain(), context.createOscillator(), context.createGain()];
    low.type = 'bandpass';
    low.frequency.value = 1250;
    low.Q.value = 0.9;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + 0.07);
    gain.gain.setValueAtTime(loud, at + Math.max(0.08, long - 0.12));
    gain.gain.linearRampToValueAtTime(0, at + long);
    shake.frequency.value = 5.2;
    much.gain.setValueAtTime(0, at);
    much.gain.linearRampToValueAtTime(5, at + long);
    shake.connect(much);
    for (const off of [0, 0.06]) {
      const voice = context.createOscillator();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(hertz(note + off - 0.5), at);
      voice.frequency.linearRampToValueAtTime(hertz(note + off), at + 0.07);
      much.connect(voice.frequency);
      voice.connect(low);
      voice.start(at);
      voice.stop(at + long + 0.05);
    }
    shake.start(at);
    shake.stop(at + long + 0.05);
    low.connect(gain).connect(this.out!);
  }
  private brush(at: number, loud: number, long: number, pitch = 5200): void {
    const context = this.context!;
    const [noise, band, gain] = [context.createBufferSource(), context.createBiquadFilter(), context.createGain()];
    noise.buffer = this.hush;
    band.type = 'highpass';
    band.frequency.value = pitch;
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    noise.connect(band).connect(gain).connect(this.out!);
    noise.start(at, this.chance());
    noise.stop(at + long);
  }

  /** Wax on paper. 0 stops it. */
  scratch(speed: number): void {
    if (!this.rub || !this.context) return;
    const now = this.context.currentTime;
    this.rub.gain.cancelScheduledValues(now);
    this.rub.gain.setTargetAtTime(Math.min(0.34, speed * 0.1), now, 0.02);
    // Holding still makes no noise.
    this.rub.gain.setTargetAtTime(0, now + 0.07, 0.04);
  }
  /** A rubber stamp, on a desk. */
  stamp(): void {
    if (!this.wake()) return;
    const now = this.context!.currentTime;
    this.tone('triangle', 36, now, 0.22, 0.6, 0.004);
    this.brush(now, 0.4, 0.09, 700);
  }
  flash(): void {
    if (!this.wake()) return;
    const now = this.context!.currentTime;
    this.brush(now, 0.5, 0.35, 2600);
    this.tone('sine', 98, now + 0.1, 0.9, 0.03, 0.3);
  }
  bells(): void {
    if (!this.wake()) return;
    const now = this.context!.currentTime;
    for (let i = 0; i < 9; i++) for (const note of [101, 104.4, 107.9]) this.tone('sine', note, now + i * 0.15, 0.16, i % 2 ? 0.018 : 0.034, 0.003);
  }
}
