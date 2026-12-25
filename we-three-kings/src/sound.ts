const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
/** We Three Kings, a note for every card in a run. In eighths. */
export const TUNE: readonly (readonly [note: number, beats: number])[] = [
  [71, 2], [69, 1], [67, 2], [64, 1], [66, 1], [67, 1], [66, 1], [64, 3],
  [71, 2], [69, 1], [67, 2], [64, 1], [66, 1], [67, 1], [66, 1], [64, 3],
  [67, 2], [67, 1], [69, 2], [69, 1], [71, 2], [71, 1], [74, 1], [72, 1], [71, 1], [69, 1], [71, 1], [69, 1], [67, 2], [66, 1], [64, 3],
];

/** Cards on a tablecloth, and a front room piano. */
export class Sounds {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hush: AudioBuffer | null = null;

  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.03);
  }
  rest(resting: boolean): void {
    if (this.context) void (resting ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }
  /** Call from inside a press. Safari lets a page make a sound only if it starts there. */
  wake(): boolean {
    if (!this.on) return false;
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
      return true;
    } catch {
      return false; // No sound here.
    }
  }

  /** The piano hasn’t been tuned since it was delivered. */
  private piano(note: number, at: number, loud = 0.2, long = 1.1): void {
    const context = this.context!;
    const start = context.currentTime + at;
    [1, 1.004, 2.003, 3.01].forEach((times, i) => {
      const [voice, gain] = [context.createOscillator(), context.createGain()];
      voice.type = i < 2 ? 'triangle' : 'sine';
      voice.frequency.value = hertz(note) * times;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(loud / (1 + i), start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + long / (1 + i * 0.4));
      voice.connect(gain).connect(this.out!);
      voice.start(start);
      voice.stop(start + long + 0.05);
    });
  }
  private brush(at: number, long: number, loud: number, pitch: number, wide = 1.2): void {
    const context = this.context!;
    const start = context.currentTime + at;
    const [noise, band, gain] = [context.createBufferSource(), context.createBiquadFilter(), context.createGain()];
    noise.buffer = this.hush;
    band.type = 'bandpass';
    band.Q.value = wide;
    band.frequency.setValueAtTime(pitch, start);
    band.frequency.exponentialRampToValueAtTime(pitch * 0.5, start + long);
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    noise.connect(band).connect(gain).connect(this.out!);
    noise.start(start);
    noise.stop(start + long);
  }

  deal(many: number): void {
    if (!this.wake()) return;
    for (let i = 0; i < many; i++) this.brush(i * 0.035, 0.05, 0.4, 2600 + (i % 3) * 300);
  }
  /** The longer the run, the more of the tune you get. */
  card(run: number): void {
    if (!this.wake()) return;
    this.brush(0, 0.07, 0.5, 2200);
    this.piano(TUNE[(run - 1) % TUNE.length]![0], 0.02);
  }
  turn(): void {
    if (this.wake()) this.brush(0, 0.11, 0.5, 1700);
  }
  no(): void {
    if (!this.wake()) return;
    this.piano(40, 0, 0.2, 0.25);
    this.piano(41, 0, 0.2, 0.25);
  }
  jam(): void {
    if (!this.wake()) return;
    this.brush(0, 0.18, 0.9, 500, 5);
    this.brush(0.1, 0.08, 0.7, 1300, 6);
  }
  bang(): void {
    if (!this.wake()) return;
    this.brush(0, 0.35, 1.6, 1500, 0.3);
    [79, 83, 86].forEach((note, i) => this.piano(note, 0.12 + i * 0.07, 0.1, 0.4));
  }
  dog(): void {
    if (!this.wake()) return;
    for (const at of [0, 0.2]) {
      this.brush(at, 0.12, 1, 700, 3);
      this.piano(45, at, 0.16, 0.12);
    }
  }
  /** As much of it as there is, with a left hand. */
  song(whole: boolean): void {
    if (!this.wake()) return;
    const notes = whole ? TUNE : TUNE.slice(0, 8);
    let at = 0.25;
    let beat = 0;
    for (const [note, beats] of notes) {
      this.piano(note, at, 0.17);
      if (beat % 3 === 0) this.piano(beat >= 24 && beat < 36 ? 43 : 40, at, 0.12, 0.9);
      if (beat % 3 === 0) this.piano(52, at + 0.36, 0.05, 0.5);
      at += beats * 0.18;
      beat += beats;
    }
  }
}
