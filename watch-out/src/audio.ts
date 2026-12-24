/** Jingle Bells (James Pierpont, 1857), verse and chorus: notes from middle C, and how many eighths each lasts. */
type Note = readonly [pitch: number | null, eighths: number];
const G = -5;
const VERSE: readonly Note[] = [
  [G, 2], [4, 2], [2, 2], [0, 2], [G, 6], [G, 1], [G, 1], [G, 2], [4, 2], [2, 2], [0, 2], [-3, 8],
  [-3, 2], [5, 2], [4, 2], [2, 2], [-1, 8], [7, 2], [7, 2], [5, 2], [2, 2], [4, 8],
  [G, 2], [4, 2], [2, 2], [0, 2], [G, 8], [G, 2], [4, 2], [2, 2], [0, 2], [-3, 6], [-3, 2],
  [-3, 2], [5, 2], [4, 2], [2, 2], [7, 2], [7, 2], [7, 2], [7, 2], [9, 2], [7, 2], [5, 2], [2, 2], [0, 4], [7, 4],
];
const CHORUS: readonly Note[] = [
  [4, 2], [4, 2], [4, 4], [4, 2], [4, 2], [4, 4], [4, 2], [7, 2], [0, 3], [2, 1], [4, 8],
  [5, 2], [5, 2], [5, 3], [5, 1], [5, 2], [4, 2], [4, 2], [4, 1], [4, 1], [4, 2], [2, 2], [2, 2], [4, 2], [2, 4], [7, 4],
  [4, 2], [4, 2], [4, 4], [4, 2], [4, 2], [4, 4], [4, 2], [7, 2], [0, 3], [2, 1], [4, 8],
  [5, 2], [5, 2], [5, 3], [5, 1], [5, 2], [4, 2], [4, 2], [4, 1], [4, 1], [7, 2], [7, 2], [5, 2], [2, 2], [0, 8],
];
export const TUNE: readonly Note[] = [...VERSE, ...CHORUS];
/** A chord to a bar, by its root. */
const CHORDS = [0, 0, 0, 5, 5, 7, 7, 0, 0, 0, 0, 5, 5, 7, 7, 0, 0, 0, 0, 0, 5, 0, 2, 7, 0, 0, 0, 0, 5, 0, 7, 0] as const;
export const BARS = CHORDS.length;
const EIGHTH = 0.155;
const hertz = (notes: number): number => 261.63 * 2 ** (notes / 12);
const STARTS = TUNE.reduce<number[]>((starts, [, long], i) => [...starts, starts[i]! + long], [0]);

export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private band: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private wind: GainNode | null = null;
  private howl: BiquadFilterNode | null = null;
  /** The eighth of the tune to be played next, and when. */
  private eighth = 0;
  private due = 0;
  private hoof = 0;
  private streak = 0;
  playing = false;

  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  async wake(): Promise<void> {
    if (!this.on || document.hidden || typeof AudioContext === 'undefined') return;
    if (!this.context) {
      const context = (this.context = new AudioContext());
      this.out = context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
      this.band = context.createGain();
      this.band.gain.value = 0.42;
      this.band.connect(this.out);
      this.hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const air = context.createBufferSource();
      air.buffer = this.hiss;
      air.loop = true;
      this.howl = context.createBiquadFilter();
      this.howl.type = 'bandpass';
      this.howl.frequency.value = 400;
      this.howl.Q.value = 0.7;
      this.wind = context.createGain();
      this.wind.gain.value = 0;
      air.connect(this.howl).connect(this.wind).connect(this.out);
      air.start();
    }
    if (this.context.state !== 'running') await this.context.resume().catch(() => undefined);
  }
  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }

  private tone(pitch: number, long: number, loud: number, type: OscillatorType, wait = 0, slide = 1, into = this.out): void {
    const { context } = this;
    if (!this.on || !context || !into || context.state !== 'running') return;
    const start = context.currentTime + Math.max(0, wait);
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, start);
    if (slide !== 1) voice.frequency.exponentialRampToValueAtTime(pitch * slide, start + long);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(loud, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    voice.connect(gain).connect(into);
    voice.start(start);
    voice.stop(start + long + 0.03);
  }
  private noise(long: number, loud: number, pitch: number, wait = 0, sharp = 1): void {
    const { context, out, hiss } = this;
    if (!this.on || !context || !out || !hiss || context.state !== 'running') return;
    const start = context.currentTime + Math.max(0, wait);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = hiss;
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    source.connect(filter).connect(gain).connect(out);
    source.start(start, Math.random());
    source.stop(start + long + 0.03);
  }
  private bell(pitch: number, loud: number, wait = 0, long = 1.1, into = this.out): void {
    this.tone(pitch, long, loud, 'sine', wait, 1, into);
    this.tone(pitch * 2.76, long * 0.4, loud * 0.35, 'sine', wait, 1, into);
    this.tone(pitch * 5.4, long * 0.16, loud * 0.16, 'sine', wait, 1, into);
  }

  /** Called every frame: the wind, the harness bells and the tune. */
  air(speed: number, dt: number, moving: boolean): void {
    const { context } = this;
    if (!context || context.state !== 'running') return;
    this.wind?.gain.setTargetAtTime(moving ? 0.03 + (speed / 56) ** 2 * 0.16 : 0.012, context.currentTime, 0.3);
    this.howl?.frequency.setTargetAtTime(260 + speed * 11, context.currentTime, 0.3);
    if (moving) {
      this.hoof += dt * (1.6 + speed * 0.055);
      if (this.hoof >= 1) {
        this.hoof %= 1;
        for (const [i, wait] of [0, 0.05].entries()) {
          this.noise(0.09, 0.035 - i * 0.012, 7600 + Math.random() * 900, wait, 5);
          this.tone(3100 + Math.random() * 500, 0.09, 0.012, 'sine', wait);
        }
      }
    }
    if (!this.playing) return;
    // A late start, or a tab that was away, picks the tune up where it was.
    if (this.due < context.currentTime - 0.3) this.due = context.currentTime + 0.1;
    while (this.due < context.currentTime + 0.25) {
      this.beat(this.eighth, this.due - context.currentTime);
      this.eighth = (this.eighth + 1) % (BARS * 8);
      this.due += EIGHTH;
    }
  }
  private beat(eighth: number, wait: number): void {
    const { band } = this;
    const n = STARTS.indexOf(eighth);
    const note = TUNE[n];
    if (note && note[0] !== null) {
      this.bell(hertz(note[0] + 12), 0.13, wait, 0.5 + note[1] * 0.1, band);
      this.tone(hertz(note[0]), note[1] * EIGHTH * 0.9, 0.07, 'triangle', wait, 1, band);
    }
    const root = CHORDS[Math.floor(eighth / 8)]!;
    if (eighth % 4 === 0) this.tone(hertz(root - (eighth % 8 ? 17 : 12) - 12), 0.34, 0.3, 'triangle', wait, 1, band);
    if (eighth % 4 === 2) for (const up of [0, root === 2 ? 3 : 4, 7]) this.tone(hertz(root + up - 12), 0.13, 0.07, 'triangle', wait, 1, band);
  }

  gate(): void {
    this.bell(hertz(19), 0.16);
    this.bell(hertz(24), 0.14, 0.07);
  }
  /** Up the scale, for as long as you keep not missing. */
  home(): void {
    const up = [0, 2, 4, 5, 7, 9, 11, 12][Math.min(7, this.streak++)]!;
    this.noise(0.3, 0.12, 500, 0, 1);
    [12, 16, 19, 24].forEach((note, i) => this.bell(hertz(note + up), 0.15, 0.08 + i * 0.075));
  }
  letGo(): void {
    this.tone(900, 0.55, 0.05, 'sine', 0, 0.45);
  }
  bump(soft: boolean): void {
    this.streak = 0;
    this.noise(soft ? 0.35 : 0.25, soft ? 0.25 : 0.45, soft ? 900 : 320, 0, 0.6);
    if (!soft) this.tone(130, 0.3, 0.4, 'triangle', 0, 0.45);
  }
  missed(): void {
    this.streak = 0;
    this.noise(0.2, 0.2, 260, 0, 0.7);
    this.tone(330, 0.3, 0.1, 'triangle', 0.05, 0.6);
  }
  parked(): void {
    this.noise(0.6, 0.2, 700, 0, 0.6);
    [0, 7, 12, 16].forEach((note, i) => this.bell(hertz(note), 0.12, 0.3 + i * 0.12, 1.5));
  }
  found(): void {
    [12, 11, 12, 16, 19, 24].forEach((note, i) => this.bell(hertz(note), 0.13, i * 0.09));
  }
  stamp(good: boolean): void {
    this.noise(0.12, 0.5, 200, 0, 0.7);
    this.tone(90, 0.16, 0.5, 'triangle', 0, 0.6);
    (good ? [0, 4, 7, 12, 16, 19, 24] : [7, 5, 4, 0]).forEach((note, i) => this.bell(hertz(note + (good ? 0 : -5)), 0.13, 0.35 + i * (good ? 0.08 : 0.2)));
  }
}
