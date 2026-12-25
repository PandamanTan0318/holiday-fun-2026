/** The tune, in half steps above middle C, a line at a time. */
type Tune = readonly (readonly [note: number, beats: number])[];
export const LINES: readonly Tune[] = [
  [[0, 1], [5, 1.5], [5, 0.5], [5, 1], [9, 1], [7, 1.5], [5, 0.5], [7, 1]],
  [[9, 1], [5, 1.5], [5, 0.5], [9, 1], [12, 1], [14, 3]],
  [[14, 1], [12, 1.5], [9, 0.5], [9, 1], [5, 1], [7, 1.5], [5, 0.5], [7, 1]],
  [[9, 1], [5, 1.5], [2, 0.5], [2, 1], [0, 1], [5, 3]],
  [[14, 1], [12, 1.5], [9, 0.5], [9, 1], [5, 1], [7, 1.5], [5, 0.5], [7, 1]],
  [[14, 1], [12, 1.5], [9, 0.5], [9, 1], [12, 1], [14, 3]],
  [[14, 1], [12, 1.5], [9, 0.5], [9, 1], [5, 1], [7, 1.5], [5, 0.5], [7, 1]],
  [[9, 1], [5, 1.5], [2, 0.5], [2, 1], [0, 1], [5, 3]],
];
export const BEAT = 0.4;
export const LONG = 8 * BEAT;
const CHORDS: readonly (readonly [number, number])[] = [[-7, -12], [-7, -2], [-7, -12], [-12, -7], [-7, -12], [-7, -2], [-7, -12], [-12, -7]];
const hertz = (steps: number): number => 261.63 * 2 ** (steps / 12);

export interface Singer {
  readonly voice: number;
  /** Knows the words, because you knew the name. Everybody else hums, and not very well. */
  readonly sings: boolean;
}

/** People, glasses and a small accordion. */
export class Noise {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private song: GainNode | null = null;
  constructor(private on: boolean) {}
  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.6 : 0, this.context.currentTime, 0.02);
  }
  private ready(): AudioContext | null {
    if (!this.on) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.6;
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  private voice(shape: OscillatorType, notes: readonly (readonly [hertz: number, at: number, long: number])[], loud: number, vowel: number, into: AudioNode, wobble = 0): void {
    const context = this.context!;
    const now = context.currentTime + 0.02;
    const throat = context.createOscillator();
    const mouth = context.createBiquadFilter();
    const level = context.createGain();
    throat.type = shape;
    mouth.type = 'bandpass';
    mouth.frequency.value = vowel;
    mouth.Q.value = 1.1;
    level.gain.value = 0;
    for (const [pitch, at, long] of notes) {
      throat.frequency.setTargetAtTime(pitch, now + at, 0.018);
      level.gain.setTargetAtTime(loud, now + at, 0.03);
      level.gain.setTargetAtTime(loud * 0.05, now + at + long * 0.86, 0.03);
    }
    const [, last, long] = notes.at(-1)!;
    const end = now + last + long;
    level.gain.setTargetAtTime(0, end - 0.05, 0.04);
    if (wobble) {
      const shake = context.createOscillator();
      const depth = context.createGain();
      shake.frequency.value = 4.6 + wobble;
      depth.gain.value = 7;
      shake.connect(depth).connect(throat.detune);
      shake.start(now);
      shake.stop(end + 0.3);
    }
    throat.connect(mouth).connect(level).connect(into);
    throat.start(now);
    throat.stop(end + 0.3);
  }
  /** Somebody saying something, more or less. */
  chatter(pitch: number, words: number): void {
    if (!this.ready()) return;
    const many = Math.max(2, Math.min(9, words));
    const base = hertz(pitch - 4);
    this.voice('sawtooth', Array.from({ length: many }, (_, i) => [base * (0.88 + Math.random() * 0.3 - (i === many - 1 ? 0.1 : 0)), i * 0.115, 0.1] as const), 0.16, 500 + Math.random() * 500, this.out!);
  }
  private ping(steps: number, at: number, long: number, loud: number): void {
    const context = this.context!;
    const start = context.currentTime + 0.01 + at;
    const bell = context.createOscillator();
    const level = context.createGain();
    bell.frequency.value = hertz(steps);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(loud, start + 0.004);
    level.gain.exponentialRampToValueAtTime(0.0005, start + long);
    bell.connect(level).connect(this.out!);
    bell.start(start);
    bell.stop(start + long + 0.05);
  }
  clink(): void {
    if (!this.ready()) return;
    for (const [steps, at] of [[43, 0], [50, 0.012], [55, 0.02]] as const) this.ping(steps, at, 0.5, 0.05);
  }
  right(): void {
    if (!this.ready()) return;
    for (const [i, steps] of [12, 17, 21].entries()) this.ping(steps, i * 0.08, 0.4, 0.14);
  }
  wrong(): void {
    if (this.ready()) this.voice('sawtooth', [[hertz(-6), 0, 0.2], [hertz(-7), 0.22, 0.2], [hertz(-8), 0.44, 0.5]], 0.2, 420, this.out!, 1);
  }
  bong(): void {
    if (!this.ready()) return;
    for (const [steps, loud] of [[-5, 0.24], [7, 0.1], [15.2, 0.06]] as const) this.ping(steps, 0, 1.6, loud);
  }
  bell(): void {
    if (!this.ready()) return;
    this.ping(28, 0, 0.7, 0.16);
    this.ping(24, 0.38, 1, 0.16);
  }
  /** One line of the song, from everybody who’s joined in so far. */
  sing(line: number, singers: readonly Singer[]): void {
    const context = this.ready();
    if (!context) return;
    this.song ??= context.createGain();
    this.song.connect(this.out!);
    const tune = LINES[line % LINES.length]!;
    const notes = (move: number): (readonly [number, number, number])[] => {
      let at = 0;
      return tune.map(([note, beats]) => {
        const one = [hertz(note + move), at * BEAT, beats * BEAT] as const;
        at += beats;
        return one;
      });
    };
    for (const steps of CHORDS[line % CHORDS.length]!) this.voice('sawtooth', [[hertz(steps), BEAT, LONG - BEAT]], 0.07, 700, this.song);
    this.voice('square', notes(0), 0.05, 1200, this.song);
    // Enough voices for a crowd, and not so many that a phone gives up.
    const heard = singers.slice(-9);
    const loud = 0.3 / Math.sqrt(Math.max(1, heard.length));
    heard.forEach(({ voice, sings }, i) => {
      const octave = voice < -1 ? -12 : voice > 10 ? 12 : 0;
      this.voice(sings ? 'sawtooth' : 'triangle', notes(octave + (sings ? (i % 3) * 0.06 - 0.06 : 0.55)), sings ? loud : loud * 0.6, sings ? 620 + ((i * 170) % 520) : 300, this.song!, 1 + (i % 4) * 0.3);
    });
  }
  hush(): void {
    this.song?.disconnect();
    this.song = null;
  }
}
