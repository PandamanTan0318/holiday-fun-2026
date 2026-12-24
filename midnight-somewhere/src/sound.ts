/** Everything you hear. Each midnight plays the next bit of the song, so a good night gets to the end of it. */

const TUNE: readonly (readonly [note: number, beats: number])[][] = [
  [[60, 1], [65, 1.5], [65, 0.5], [65, 1], [69, 1]],
  [[67, 1.5], [65, 0.5], [67, 1], [69, 1]],
  [[65, 1.5], [65, 0.5], [69, 1], [72, 1], [74, 3]],
  [[74, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1]],
  [[67, 1.5], [65, 0.5], [67, 1], [69, 1]],
  [[65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 3]],
  [[74, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1]],
  [[67, 1.5], [65, 0.5], [67, 1], [74, 1]],
  [[72, 1.5], [69, 0.5], [69, 1], [72, 1], [74, 3]],
  [[77, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1]],
  [[67, 1.5], [65, 0.5], [67, 1], [69, 1]],
  [[65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 3]],
];
const BEAT = 0.42;

export class Sound {
  on = true;
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private song: GainNode | null = null;

  /** Browsers only allow sound once somebody has pressed something. */
  wake(): void {
    if (!this.on) return;
    if (!this.context) {
      try {
        this.context = new AudioContext();
      } catch {
        return;
      }
      this.out = this.context.createGain();
      this.out.gain.value = 0.5;
      const soft = this.context.createDynamicsCompressor();
      this.out.connect(soft).connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
  }

  set(on: boolean): void {
    this.on = on;
    if (!on) this.hushSong();
    if (on) this.wake();
    else if (this.context) void this.context.suspend().catch(() => undefined);
  }

  /** Quiet while nobody's looking. */
  hush(away: boolean): void {
    if (!this.context || !this.on) return;
    void (away ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }

  private ready(): boolean {
    return this.on && this.context?.state === 'running' && !!this.out;
  }

  private tone(kind: OscillatorType, note: number, at: number, long: number, loud: number, slide = 0, out = this.out): void {
    const { context } = this;
    if (!context || !out) return;
    const from = context.currentTime + at;
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = kind;
    const pitch = 440 * 2 ** ((note - 69) / 12);
    voice.frequency.setValueAtTime(pitch, from);
    if (slide) voice.frequency.exponentialRampToValueAtTime(pitch * 2 ** (slide / 12), from + long);
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(loud, from + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + long);
    voice.connect(gain).connect(out);
    voice.start(from);
    voice.stop(from + long + 0.05);
  }

  private hiss(at: number, long: number, loud: number, pitch: number, wide = 1): void {
    const { context, out } = this;
    if (!context || !out) return;
    const from = context.currentTime + at;
    const length = Math.ceil(context.sampleRate * long);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = wide;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(loud, from + Math.min(0.08, long * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, from + long);
    source.connect(filter).connect(gain).connect(out);
    source.start(from);
  }

  /** A letter turning over on the board. */
  flick(): void {
    if (this.ready()) for (let i = 0; i < 4; i++) this.hiss(i * 0.035, 0.03, 0.16, 2600 + i * 300, 2);
  }

  flap(count: number): void {
    if (this.ready()) for (let i = 0; i < count; i++) this.hiss(i * 0.24, 0.17, 0.12, 420, 0.8);
  }

  /** The stroke of midnight, and what comes after it. */
  strike(loud: boolean, stop: number): void {
    if (!this.ready()) return;
    for (const [note, level] of [[53, 0.32], [60, 0.12], [65.2, 0.1], [77, 0.05]] as const) this.tone('sine', note, 0, 2.6, level);
    if (loud) {
      for (let i = 0; i < 5; i++) {
        this.tone('sine', 84, 0.1 + i * 0.22, 0.3, 0.03, 14);
        this.hiss(0.36 + i * 0.22, 0.5, 0.2, 700 + i * 120, 0.5);
      }
    }
    this.hiss(0.25, loud ? 1.8 : 0.9, loud ? 0.13 : 0.04, 1200, 0.6);
    this.phrase(stop, 0.7);
  }

  /** One line of the song, like a music box. */
  phrase(line: number, after = 0, out = this.out): void {
    if (!this.ready()) return;
    let at = after;
    for (const [note, beats] of TUNE[line % TUNE.length]!) {
      this.tone('triangle', note + 12, at, beats * BEAT + 0.5, 0.15, 0, out);
      this.tone('sine', note + 24, at, beats * BEAT * 0.7 + 0.2, 0.045, 0, out);
      at += beats * BEAT;
    }
  }

  bawl(): void {
    if (!this.ready()) return;
    for (let i = 0; i < 4; i++) {
      this.tone('sawtooth', 74 + (i % 2), i * 0.52, 0.42, 0.06, -3);
      this.tone('triangle', 86 + (i % 2), i * 0.52, 0.42, 0.07, -3);
    }
  }

  present(): void {
    if (this.ready()) [77, 81, 84, 89].forEach((note, i) => this.tone('triangle', note, 0.5 + i * 0.09, 0.5, 0.1));
  }

  /** Stop the song, wherever it's got to. */
  hushSong(): void {
    this.song?.disconnect();
    this.song = null;
  }

  /** The whole song. */
  sing(): void {
    this.hushSong();
    if (!this.ready() || !this.context || !this.out) return;
    this.song = this.context.createGain();
    this.song.connect(this.out);
    let after = 0.5;
    for (let line = 0; line < 6; line++) {
      this.phrase(line, after, this.song);
      after += TUNE[line]!.reduce((sum, [, beats]) => sum + beats, 0) * BEAT;
    }
  }
}
