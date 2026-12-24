/** In the Bleak Midwinter, to Holst’s tune, a note for every tap. Semitones from middle C, and which chord is under it. */
const TUNE: readonly (readonly [note: number, chord?: string])[] = [
  [9, 'F'], [10], [12], [9], [7, 'C'], [5, 'Dm'], [7, 'Gm'], [9], [7], [2], [7, 'C'],
  [9, 'F'], [10], [12], [9], [7, 'C'], [5, 'Dm'], [7, 'Bb'], [9], [7, 'C'], [5], [5, 'F'],
  [10, 'Bb'], [9], [10], [12], [14, 'Gm'], [14], [9, 'Dm'], [12, 'F'], [9], [7, 'C'],
  [9, 'F'], [10], [12], [9], [7, 'C'], [5, 'Dm'], [7, 'Bb'], [9], [7, 'C'], [5], [5, 'F'],
];
const CHORDS: Record<string, readonly number[]> = { F: [-19, -7, 0], C: [-12, -8, -5], Dm: [-22, -10, -3], Gm: [-17, -5, -2], Bb: [-14, -7, -2] };
const pitch = (semitones: number): number => 261.63 * 2 ** (semitones / 12);

/** Everything’s made on the spot. */
export class Sounds {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private wind: { level: GainNode; filter: BiquadFilterNode } | null = null;
  private at = 0;
  private last = 0;
  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.6 : 0, this.context.currentTime, 0.03);
  }
  /** Browsers only let a page make a sound once it’s been pressed. */
  private ready(): AudioContext | null {
    if (!this.on) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        const squash = this.context.createDynamicsCompressor();
        this.out = this.context.createGain();
        this.out.gain.value = 0.6;
        this.out.connect(squash).connect(this.context.destination);
        this.blowing();
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  /** For when nobody’s looking. */
  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }
  wake(): void {
    if (this.context && this.on) void this.context.resume().catch(() => undefined);
  }
  private blowing(): void {
    const context = this.context!;
    const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    const data = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) data[i] = last = last * 0.96 + (Math.random() * 2 - 1) * 0.12;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 1.6;
    const level = context.createGain();
    level.gain.value = 0;
    source.connect(filter).connect(level).connect(this.out!);
    source.start();
    this.wind = { level, filter };
  }
  /** Called now and then. `high` goes from 0 to 1 with how far up it is. */
  breeze(high: number, gust: boolean, time: number): void {
    if (!this.context || !this.wind || !this.on) return;
    const now = this.context.currentTime;
    this.wind.level.gain.setTargetAtTime(gust ? 0.5 : 0.05 + high * 0.09, now, gust ? 0.2 : 0.9);
    this.wind.filter.frequency.setTargetAtTime((gust ? 620 : 260 + high * 200) * (1 + Math.sin(time * 0.7) * 0.25), now, 0.5);
  }
  private bell(semitones: number, start: number, loud: number, long: number, soft = false): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    for (const [times, share] of soft ? [[1, 1], [2, 0.14]] as const : [[1, 1], [3.01, 0.22], [5.4, 0.07]] as const) {
      const voice = context.createOscillator();
      const level = context.createGain();
      voice.type = soft ? 'triangle' : 'sine';
      voice.frequency.value = pitch(semitones) * times;
      level.gain.setValueAtTime(0, at);
      level.gain.linearRampToValueAtTime(loud * share, at + (soft ? 0.09 : 0.005));
      level.gain.exponentialRampToValueAtTime(0.0006, at + long / Math.sqrt(times));
      voice.connect(level).connect(this.out!);
      voice.start(at);
      voice.stop(at + long + 0.05);
    }
  }
  /** The next note of the carol. */
  tap(): void {
    const context = this.ready();
    if (!context) return;
    // It starts the tune again if you’ve wandered off.
    if (context.currentTime - this.last > 9) this.at = 0;
    this.last = context.currentTime;
    const [note, chord] = TUNE[this.at]!;
    this.at = (this.at + 1) % TUNE.length;
    this.bell(note + 12, 0, 0.17, 1.3);
    if (chord) for (const low of CHORDS[chord]!) this.bell(low, 0, 0.085, 2.6, true);
  }
  private run(notes: readonly number[], gap: number, loud: number, long = 0.9): void {
    if (this.ready()) notes.forEach((note, i) => this.bell(note, i * gap, loud, long));
  }
  hire(): void {
    this.run([5, 12], 0.07, 0.1, 0.5);
  }
  learn(): void {
    this.run([5, 9, 12, 17], 0.06, 0.1, 0.7);
  }
  news(): void {
    this.run([17, 12, 9, 12, 17, 21, 24], 0.09, 0.12, 1.4);
  }
  match(): void {
    this.run([24, 24, 29, 29, 33], 0.08, 0.1, 1);
  }
  miss(): void {
    this.run([4, 3], 0.12, 0.07, 0.4);
  }
  gust(): void {
    this.ready();
  }
  thaw(): void {
    this.run([24, 21, 17, 12, 9, 5, 0, -7], 0.16, 0.1, 1.6);
  }
  /** The last line, slowly. */
  end(): void {
    if (!this.ready()) return;
    let start = 0.4;
    for (const [i, [note, chord]] of TUNE.slice(32).entries()) {
      this.bell(note + 12, start, 0.15, 2.6);
      if (chord) for (const low of CHORDS[chord]!) this.bell(low, start, 0.09, 3.6, true);
      start += [0.75, 0.3, 0.5, 0.5, 1, 1, 0.55, 0.55, 0.8, 0.3, 1][i] ?? 0.5;
    }
  }
}
