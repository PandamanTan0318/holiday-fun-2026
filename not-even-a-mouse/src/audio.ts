import type { Creature } from './rules';

/** Semitones above D, and beats. Every step the mouse takes plays the next note. */
const TUNES: readonly (readonly number[])[] = [
  // Good King Wenceslas
  [0, 0, 0, 2, 0, 0, -5, -3, -5, -3, -1, 0, 0, 0, 0, 0, 2, 0, 0, -5, -3, -5, -3, -1, 0, 0, 7, 5, 4, 2, 4, 2, 0, -3, -5, -3, -1, 0, 0, -5, -5, -3, -1, 0, 0, 2, 7, 5, 4, 2, 0, 5, 0],
  // Jingle Bells
  [4, 4, 4, 4, 4, 4, 4, 7, 0, 2, 4, 5, 5, 5, 5, 5, 4, 4, 4, 4, 2, 2, 4, 2, 7, 4, 4, 4, 4, 4, 4, 4, 7, 0, 2, 4, 5, 5, 5, 5, 5, 4, 4, 4, 7, 7, 5, 2, 0],
  // God Rest Ye Merry, Gentlemen
  [0, 0, 7, 7, 5, 3, 2, 0, -2, 0, 2, 3, 5, 7, 0, 0, 7, 7, 5, 3, 2, 0, -2, 0, 2, 3, 5, 7, 7, 8, 5, 7, 8, 10, 12, 7, 5, 3, 0, 2, 3, 5, 3, 5, 7, 8, 7, 7, 5, 3, 2, 0],
  // Dance of the Sugar Plum Fairy
  [7, 4, 7, 6, 3, 6, 2, 2, 2, 1, 1, 1, 0, 0, 0, 4, -1, 4, 0, 4, -1, 7, 4, 7, 6, 3, 6, 2, 2, 2, 1, 1, 1, 0, 4, 7, 12],
  // We Three Kings
  [7, 5, 3, 0, 2, 3, 2, 0, 7, 5, 3, 0, 2, 3, 2, 0, 3, 3, 5, 5, 7, 7, 10, 8, 7, 5, 7, 5, 3, 2, 0, 2, 3, 3, 3, -2, 3, 0, 3, 3, 3, 3, -2, 3, 0, 3],
];
const step = (semitones: number, octave = 0): number => 293.66 * 2 ** (semitones / 12 + octave);

/** Everything you hear, made from plain tones and a little noise. There is no music unless the mouse makes it. */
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

  private tone(from: number, to: number, length: number, loud: number, kind: OscillatorType = 'sine', wait = 0): void {
    const { context, out } = this;
    if (!this.on || !context || !out || context.state === 'closed') return;
    const start = context.currentTime + wait;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = kind;
    voice.frequency.setValueAtTime(from, start);
    voice.frequency.exponentialRampToValueAtTime(to, start + length);
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(loud, start + 0.008);
    level.gain.exponentialRampToValueAtTime(0.0006, start + length);
    voice.connect(level).connect(out);
    voice.start(start);
    voice.stop(start + length + 0.02);
  }

  private noise(pitch: number, length: number, loud: number, sharp = 1, wait = 0): void {
    const { context, out } = this;
    if (!this.on || !context || !out || context.state === 'closed') return;
    const start = context.currentTime + wait;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    const level = context.createGain();
    level.gain.setValueAtTime(loud, start);
    level.gain.exponentialRampToValueAtTime(0.0006, start + length);
    source.connect(filter).connect(level).connect(out);
    source.start(start, Math.random() * 0.4, length + 0.02);
  }

  /** A plucked string, and tiny feet. */
  tiptoe(tune: number, steps: number): void {
    const notes = TUNES[tune % TUNES.length]!;
    const note = notes[(steps - 1) % notes.length]!;
    this.tone(step(note, 1), step(note, 1), 0.3, 0.2, 'triangle');
    this.tone(step(note), step(note), 0.42, 0.14);
    if (steps % 2) this.tone(step(note - 12, 0), step(note - 12, 0), 0.3, 0.12, 'triangle');
    this.noise(5200, 0.03, 0.12);
    this.noise(4600, 0.03, 0.08, 1, 0.07);
  }

  still(): void {
    this.noise(700, 0.12, 0.06);
  }

  back(): void {
    this.tone(520, 390, 0.09, 0.1, 'triangle');
  }

  bump(): void {
    this.tone(150, 100, 0.08, 0.18);
  }

  creak(): void {
    for (let i = 0; i < 9; i++) this.tone(210 + i * 17 + (i % 2) * 30, 230 + i * 19, 0.045, 0.13, 'sawtooth', i * 0.032);
  }

  clink(far: number): void {
    const wait = Math.min(0.7, 0.09 * far);
    this.noise(420, wait + 0.05, 0.25, 0.8);
    for (const [pitch, loud] of [[2637, 0.16], [3951, 0.1], [5274, 0.06]] as const) this.tone(pitch, pitch, 0.6, loud, 'sine', wait);
  }

  meow(): void {
    this.tone(480, 860, 0.16, 0.1, 'sawtooth', 0.12);
    this.tone(860, 430, 0.32, 0.1, 'sawtooth', 0.27);
  }

  given(): void {
    [7, 12, 16, 19].forEach((note, i) => this.tone(step(note, 1), step(note, 1), 0.36, 0.12, 'triangle', 0.08 + i * 0.07));
    for (let i = 0; i < 3; i++) this.tone(2100 + i * 240, 2700 + i * 200, 0.07, 0.07, 'sine', 0.42 + i * 0.1);
  }

  munch(): void {
    for (let i = 0; i < 5; i++) this.noise(1500 + (i % 2) * 600, 0.05, 0.24, 1.2, 0.06 + i * 0.08);
  }

  caught(by: Creature): void {
    if (by === 'santa') for (const i of [0, 1, 2]) this.tone(170 - i * 14, 120 - i * 10, 0.24, 0.32, 'sawtooth', 0.1 + i * 0.28);
    else if (by === 'sweeper') this.tone(110, 620, 0.5, 0.16, 'sawtooth');
    else if (by === 'child') this.tone(700, 1250, 0.35, 0.14, 'triangle');
    else this.meow();
    [6, 5, 4, 3].forEach((note, i) => this.tone(step(note), step(note - 0.4), i === 3 ? 0.7 : 0.2, 0.14, 'triangle', 0.75 + i * 0.2));
  }

  home(): void {
    [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((note, i) => {
      this.tone(step(note, 1), step(note, 1), 0.5, 0.13, 'triangle', i * 0.1);
      this.tone(step(note), step(note), 0.6, 0.09, 'sine', i * 0.1);
    });
  }
}
