import type { Mood } from './party';

/** Deck the Halls, as a home organ would: steps from F and beats. */
const TUNE: readonly (readonly [number, number])[] = [
  [7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5], [4, 1.5], [2, 0.5], [0, 1], [-1, 1], [0, 2],
  [7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5], [4, 1.5], [2, 0.5], [0, 1], [-1, 1], [0, 2],
  [2, 1.5], [4, 0.5], [5, 1], [2, 1], [4, 1.5], [5, 0.5], [7, 1], [2, 1], [4, 0.5], [6, 0.5], [7, 1], [9, 0.5], [11, 0.5], [12, 1], [11, 1], [9, 1], [7, 2],
  [7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [9, 0.5], [9, 0.5], [9, 0.5], [9, 0.5], [7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 2],
];
/** A chord for every two beats, by its root. */
const CHORDS = [0, 0, 0, 0, 7, 0, 7, 0, 0, 0, 0, 0, 7, 0, 7, 0, 7, 7, 0, 7, 0, 2, 2, 7, 0, 0, 0, 0, 5, 0, 7, 0];
const BEAT = 0.5;
const LENGTH = TUNE.reduce((sum, [, beats]) => sum + beats, 0);
const step = (semitones: number, octave = 0): number => 349.23 * 2 ** (semitones / 12 + octave);

/** Everything you hear, made from plain tones and a little noise. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private band: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private timer = 0;
  /** Where the band has got to: its next beat, and when that is. */
  private beat = 0;
  private due = 0;

  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (!this.on || document.hidden) return;
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return;
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0.5;
      this.band = this.context.createGain();
      this.band.gain.value = 0.35;
      this.band.connect(this.out);
      this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      this.hiss = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
    if (!this.timer) this.timer = window.setInterval(() => this.play(), 200);
  }

  /** Carry on after a rest, if it had ever started. */
  again(): void {
    if (this.context) this.wake();
  }

  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else this.rest();
  }

  /** Silence, and no work, while muted or out of sight. */
  rest(): void {
    clearInterval(this.timer);
    this.timer = 0;
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }

  private get ready(): boolean {
    return this.on && this.context?.state === 'running';
  }

  private tone(from: number, to: number, length: number, loud: number, kind: OscillatorType = 'sine', wait = 0, into = this.out): void {
    if (!this.ready) return;
    const context = this.context!;
    const start = context.currentTime + Math.max(0, wait);
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = kind;
    voice.frequency.setValueAtTime(from, start);
    voice.frequency.exponentialRampToValueAtTime(to, start + length);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(loud, start + 0.012);
    level.gain.setValueAtTime(loud * 0.8, start + length * 0.6);
    level.gain.exponentialRampToValueAtTime(0.0008, start + length);
    voice.connect(level).connect(into!);
    voice.start(start);
    voice.stop(start + length + 0.02);
  }

  private noise(pitch: number, length: number, loud: number, sharp = 1, wait = 0, into = this.out): void {
    if (!this.ready) return;
    const context = this.context!;
    const start = context.currentTime + Math.max(0, wait);
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    const level = context.createGain();
    level.gain.setValueAtTime(loud, start);
    level.gain.exponentialRampToValueAtTime(0.0008, start + length);
    source.connect(filter).connect(level).connect(into!);
    source.start(start, Math.random() * 0.4, length + 0.02);
  }

  /** The next half second of the band in the corner: an organ, a bass and a shaker. */
  private play(): void {
    if (!this.ready) return;
    const now = this.context!.currentTime;
    if (this.due < now) this.due = now + 0.1;
    while (this.due < now + 0.5) {
      const wait = this.due - now;
      const at = this.beat % LENGTH;
      let passed = 0;
      for (const [note, beats] of TUNE) {
        if (passed >= at && passed < at + 1) {
          const from = wait + (passed - at) * BEAT;
          this.tone(step(note), step(note), beats * BEAT * 0.9, 0.14, 'triangle', from, this.band);
          this.tone(step(note, 1), step(note, 1), beats * BEAT * 0.8, 0.045, 'sine', from, this.band);
        }
        passed += beats;
      }
      const root = CHORDS[Math.floor(at / 2) % CHORDS.length]!;
      const bass = at % 2 === 0 ? root : root + 7;
      this.tone(step(bass, bass > 6 ? -3 : -2), step(bass, bass > 6 ? -3 : -2), BEAT * 0.8, 0.26, 'triangle', wait, this.band);
      for (const third of [0, root === 2 ? 3 : 4, 7]) this.tone(step(root + third, -1), step(root + third, -1), 0.12, 0.035, 'square', wait + BEAT / 2, this.band);
      for (const [offset, loud] of [[0, 0.05], [0.5, 0.11], [0.75, 0.05]] as const) this.noise(6200, 0.05, loud, 0.8, wait + offset * BEAT, this.band);
      this.beat++;
      this.due += BEAT;
    }
  }

  tap(): void {
    this.tone(620, 560, 0.05, 0.1, 'triangle');
  }

  shake(): void {
    for (let i = 0; i < 5; i++) {
      this.noise(1700 + (i % 2) * 700, 0.07, 0.22, 1.4, i * 0.1);
      this.tone(180 + (i % 2) * 60, 140, 0.06, 0.16, 'triangle', i * 0.1 + 0.02);
    }
  }

  unwrap(): void {
    for (let i = 0; i < 7; i++) this.noise(2600 + Math.random() * 3200, 0.09 + Math.random() * 0.08, 0.2, 0.7, i * 0.055 + Math.random() * 0.03);
  }

  react(mood: Mood): void {
    const notes = { wow: [0, 4, 7, 12, 16], smile: [0, 4, 7], meh: [3, 2], ugh: [3, 2, 1, 0] }[mood];
    const low = mood === 'meh' || mood === 'ugh';
    notes.forEach((note, i) => this.tone(step(note, low ? -1 : 1), step(note - (low ? 0.4 : 0), low ? -1 : 1), low ? 0.28 : 0.2, 0.13, low ? 'sawtooth' : 'triangle', i * (low ? 0.2 : 0.075)));
  }

  snatch(): void {
    this.tone(260, 1150, 0.2, 0.2, 'triangle');
    this.noise(1500, 0.16, 0.2, 0.7, 0.04);
  }

  trumpet(): void {
    for (const [wait, from, to, length] of [[0, 300, 520, 0.22], [0.24, 480, 660, 0.6]] as const) {
      this.tone(from, to, length, 0.16, 'sawtooth', wait);
      this.tone(from * 1.51, to * 1.5, length, 0.07, 'square', wait);
      this.noise(1300, length, 0.12, 0.8, wait);
    }
  }

  munch(): void {
    for (let i = 0; i < 6; i++) this.noise(900 + (i % 2) * 500, 0.1, 0.34, 1.1, i * 0.17);
    this.tone(120, 70, 0.4, 0.3, 'triangle', 1.15);
  }

  strike(): void {
    for (const i of [0, 1, 2]) {
      this.tone(step(-5, 0), step(-5, 0), 1.2, 0.2, 'triangle', i * 0.4);
      this.tone(step(-5, 1) * 1.02, step(-5, 1) * 1.02, 0.7, 0.07, 'sine', i * 0.4);
    }
  }

  finish(won: boolean): void {
    (won ? [0, 4, 7, 12, 7, 12, 16] : [7, 5, 4, 0]).forEach((note, i) => this.tone(step(note, won ? 1 : 0), step(note, won ? 1 : 0), won ? 0.3 : 0.4, 0.15, 'triangle', i * (won ? 0.12 : 0.24)));
  }
}
