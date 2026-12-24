/** Everything you hear: a harmonium that is never quite in the room, a chain, and a good deal of blowing. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private bar = 0;
  /** How far they have thawed, from 0 to 1. The music warms up with them. */
  thaw = 0;
  /** Whether there should be music at all. */
  playing = false;

  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (!this.on || document.hidden) return;
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return;
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0.55;
      this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      this.hiss = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
    if (!this.timer) {
      this.timer = setInterval(() => this.music(), 2600);
      this.music();
    }
  }

  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else this.rest();
  }

  rest(): void {
    clearInterval(this.timer);
    this.timer = undefined;
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }

  /** Carry on after a rest, if it had ever started. */
  again(): void {
    if (this.context) this.wake();
  }

  private tone(pitch: number, length: number, loud: number, kind: OscillatorType = 'sine', wait = 0, to = pitch, swell = 0.012): void {
    const { context, out } = this;
    if (!this.on || !context || !out || context.state === 'closed') return;
    const start = context.currentTime + wait;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = kind;
    voice.frequency.setValueAtTime(pitch, start);
    if (to !== pitch) voice.frequency.exponentialRampToValueAtTime(to, start + length);
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(loud, start + swell);
    level.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(length, swell + 0.02));
    voice.connect(level).connect(out);
    voice.start(start);
    voice.stop(start + Math.max(length, swell + 0.02) + 0.02);
  }

  private noise(length: number, loud: number, from: number, to: number, wait = 0, tight = 1): void {
    const { context, out, hiss } = this;
    if (!this.on || !context || !out || !hiss || context.state === 'closed') return;
    const start = context.currentTime + wait;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const level = context.createGain();
    source.buffer = hiss;
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = tight;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(loud, start + length * 0.25);
    level.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter).connect(level).connect(out);
    source.start(start, Math.random() * 0.5);
    source.stop(start + length + 0.02);
  }

  /** Two slow chords. They start in the minor, and get their thirds raised as the ice goes. */
  private music(): void {
    if (!this.playing || document.hidden) return;
    const warm = this.thaw > 0.55;
    const chords = warm ? [[0, 4, 7, 12], [5, 9, 12, 17], [7, 11, 14, 19], [0, 7, 12, 16]] : [[0, 3, 7, 12], [-4, 0, 3, 8], [5, 8, 12, 15], [-5, -1, 2, 7]];
    const chord = chords[this.bar++ % 4]!;
    for (const note of chord.slice(0, 3)) this.tone(110 * 2 ** (note / 12), 3, 0.022, 'triangle', 0, undefined, 0.9);
    // A celesta, now and then, more often as it gets warmer.
    for (let i = 0; i < 4; i++) if (Math.random() < 0.18 + this.thaw * 0.5) this.tone(440 * 2 ** (chord[(i * 3 + this.bar) % 4]! / 12), 1.1, 0.03, 'sine', i * 0.65);
  }

  card(): void {
    this.noise(0.12, 0.1, 2400, 900);
  }
  chain(hard: number): void {
    for (let i = 0; i < 3 + Math.min(6, hard); i++) this.tone(1500 + Math.random() * 1900, 0.09, 0.035, 'square', i * 0.045 + Math.random() * 0.02);
    this.tone(92, 0.5, 0.12, 'sawtooth', 0, 58, 0.08);
  }
  warm(much: number): void {
    const notes = [0, 4, 7, 12, 16];
    for (let i = 0; i < Math.min(5, 2 + Math.floor(much / 6)); i++) this.tone(392 * 2 ** (notes[i]! / 12), 0.7, 0.085, 'sine', i * 0.07);
    this.noise(0.5, 0.025, 900, 2600, 0, 4);
  }
  huff(hard: number): void {
    this.noise(0.45, Math.min(0.5, 0.16 + hard * 0.02), 500, 1500);
  }
  kept(): void {
    this.noise(0.25, 0.09, 700, 400);
    this.tone(196, 0.2, 0.08);
  }
  relight(): void {
    this.noise(0.35, 0.16, 900, 3800);
    this.tone(523, 0.6, 0.05, 'sine', 0.1, 784);
  }
  frost(): void {
    for (let i = 0; i < 5; i++) this.tone(2400 + Math.random() * 1600, 0.16, 0.025, 'sine', i * 0.05);
  }
  bah(): void {
    this.tone(180, 0.22, 0.1, 'sawtooth', 0, 110, 0.03);
  }
  faint(): void {
    this.tone(700, 0.7, 0.12, 'triangle', 0, 130);
    this.noise(0.3, 0.3, 160, 60, 0.7);
  }
  thawed(): void {
    [0, 4, 7, 12, 7, 12, 16, 19].forEach((note, i) => this.tone(392 * 2 ** (note / 12), 1, 0.09, 'sine', i * 0.12));
    this.noise(0.9, 0.14, 3000, 500, 0, 3);
  }
  snuffed(): void {
    this.noise(0.7, 0.3, 1400, 200);
    this.tone(110, 2.4, 0.12, 'triangle', 0.5, 55, 0.3);
  }
  /** A church clock, a street or two away. */
  strike(times: number): void {
    for (let i = 0; i < times; i++) for (const [ratio, loud] of [[1, 0.1], [2.02, 0.05], [2.74, 0.035], [0.5, 0.06]] as const) this.tone(233 * ratio, 2, loud, 'sine', i * 0.8);
  }
  /** Every bell in town. */
  morning(): void {
    for (let round = 0; round < 3; round++) [12, 11, 9, 7, 5, 4, 2, 0].forEach((note, i) => this.tone(330 * 2 ** (note / 12), 1.4, 0.07, 'sine', (round * 8 + i) * 0.19));
  }
}
