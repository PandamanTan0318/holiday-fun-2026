const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
/** I Saw Three Ships, a note at a time, in eighths. */
export const TUNE: readonly (readonly [note: number, beats: number])[] = [
  [62, 1], [67, 2], [67, 1], [69, 2], [72, 1], [71, 2], [74, 1], [71, 2], [67, 1], [69, 2], [72, 1], [69, 2], [69, 1], [66, 2], [69, 1], [66, 2],
  [62, 1], [67, 2], [67, 1], [69, 2], [72, 1], [71, 2], [74, 1], [71, 2], [71, 1], [72, 2], [71, 1], [69, 1], [71, 1], [69, 1], [67, 3], [67, 2],
];

/** The sea, some bells and a lot of horns. */
export class Sounds {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hush: AudioBuffer | null = null;
  private sea: GainNode | null = null;
  private high = false;
  /** How far through the tune they’ve got. */
  private next = 0;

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
        this.hush = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
        const data = this.hush.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        this.waves();
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return true;
    } catch {
      return false; // No sound here.
    }
  }

  private waves(): void {
    const [context, noise, low, slow, much] = [this.context!, this.context!.createBufferSource(), this.context!.createBiquadFilter(), this.context!.createOscillator(), this.context!.createGain()];
    this.sea = context.createGain();
    this.sea.gain.value = 0;
    this.swell(this.high);
    noise.buffer = this.hush;
    noise.loop = true;
    low.type = 'lowpass';
    low.frequency.value = 420;
    slow.frequency.value = 0.13;
    much.gain.value = 180;
    slow.connect(much).connect(low.frequency);
    noise.connect(low).connect(this.sea).connect(this.out!);
    noise.start();
    slow.start();
  }
  /** The sea, louder while there are ships on it. */
  swell(on: boolean): void {
    this.high = on;
    if (this.sea && this.context) this.sea.gain.setTargetAtTime(on ? 0.16 : 0.05, this.context.currentTime, 0.8);
  }

  private tone(note: number, at: number, long: number, loud: number, shape: OscillatorType, partials: readonly number[] = [1]): void {
    const context = this.context!;
    const start = context.currentTime + at;
    partials.forEach((times, i) => {
      const [voice, gain] = [context.createOscillator(), context.createGain()];
      voice.type = shape;
      voice.frequency.value = hertz(note) * times;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(loud / (i + 1), start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + long / (1 + i * 0.6));
      voice.connect(gain).connect(this.out!);
      voice.start(start);
      voice.stop(start + long + 0.05);
    });
  }
  private bell(note: number, at = 0, loud = 0.2): void {
    this.tone(note + 12, at, 1.5, loud, 'sine', [1, 2.01, 3.02, 4.2]);
  }
  private blow(note: number, at: number, long: number, loud: number): void {
    const context = this.context!;
    const start = context.currentTime + at;
    const low = context.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 700;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(loud, start + 0.06);
    gain.gain.setValueAtTime(loud, start + long * 0.75);
    gain.gain.linearRampToValueAtTime(0, start + long);
    for (const off of [0, 0.08, 7]) {
      const voice = context.createOscillator();
      voice.type = 'sawtooth';
      voice.frequency.value = hertz(note + off);
      voice.connect(low);
      voice.start(start);
      voice.stop(start + long + 0.05);
    }
    low.connect(gain).connect(this.out!);
  }
  private splash(at: number, long: number, loud: number, pitch: number): void {
    const context = this.context!;
    const start = context.currentTime + at;
    const [noise, band, gain] = [context.createBufferSource(), context.createBiquadFilter(), context.createGain()];
    noise.buffer = this.hush;
    band.type = 'bandpass';
    band.frequency.setValueAtTime(pitch, start);
    band.frequency.exponentialRampToValueAtTime(pitch / 3, start + long);
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    noise.connect(band).connect(gain).connect(this.out!);
    noise.start(start);
    noise.stop(start + long);
  }

  /** Every ship that gets in plays the next bit of the tune. */
  landed(): void {
    if (!this.wake()) return;
    let at = 0;
    for (let i = 0; i < 3; i++) {
      const [note, beats] = TUNE[this.next]!;
      this.bell(note, at);
      at += beats * 0.13;
      this.next = (this.next + 1) % TUNE.length;
    }
  }
  begin(): void {
    this.next = 0;
  }
  /** All of it, for a morning’s work. */
  song(): void {
    if (!this.wake()) return;
    let at = 0.3;
    for (const [note, beats] of TUNE) {
      this.bell(note, at, 0.16);
      if (beats > 1) this.tone(note - 12, at, beats * 0.24, 0.07, 'triangle', [1, 2]);
      at += beats * 0.16;
    }
  }
  horn(low = 0): void {
    if (this.wake()) this.blow(50 - low, 0, 0.42, 0.07);
  }
  /** Three of them, low, one after another. */
  three(): void {
    if (!this.wake()) return;
    [38, 41, 45].forEach((note, i) => this.blow(note, i * 0.34, 0.9, 0.07));
  }
  set(): void {
    if (this.wake()) this.tone(79, 0, 0.12, 0.1, 'triangle');
  }
  near(): void {
    if (!this.wake()) return;
    this.tone(81, 0, 0.12, 0.13, 'square');
    this.tone(76, 0.1, 0.2, 0.12, 'square');
    this.splash(0, 0.4, 0.2, 1800);
  }
  bump(): void {
    if (!this.wake()) return;
    this.tone(33, 0, 0.5, 0.6, 'triangle', [1, 1.5]);
    this.splash(0.03, 0.9, 0.8, 900);
    this.blow(46, 0.25, 0.3, 0.09);
    this.blow(45, 0.6, 0.5, 0.09);
  }
}
