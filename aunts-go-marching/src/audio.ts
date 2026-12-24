/** The tune the ants use, from 1863: semitones from the A below middle C, and eighths. */
export const TUNE: readonly (readonly [note: number | null, long: number])[] = [
  [7, 1], [12, 1], [12, 1], [12, 1], [12, 2], [14, 1], [15, 2], [14, 1], [15, 2], [12, 1], [10, 3], [7, 3], [10, 3], [null, 2],
  [7, 1], [12, 1], [12, 1], [12, 1], [12, 2], [14, 1], [15, 2], [14, 1], [15, 2], [17, 1], [19, 3], [15, 3], [19, 3], [null, 2],
  [15, 1], [19, 2], [19, 1], [19, 1], [17, 1], [15, 1], [17, 2], [17, 1], [17, 2], [14, 1], [15, 2], [15, 1], [15, 1], [14, 1], [12, 1], [14, 2], [14, 1], [14, 2], [12, 1],
  [12, 3], [19, 3], [17, 3], [15, 3], [14, 2], [12, 1], [11, 2], [14, 1], [12, 3], [null, 2],
];
const BASS = [0, 7, 0, 7, -2, 5, -2, 5] as const;
const EIGHTH = 0.2;

/** A kazoo, a biscuit tin and a recorder, played by somebody who has been told to keep it down. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  /** Where the tune has got to, and when its next note is due. */
  private note = 0;
  private beat = 0;
  private due = 0;
  private drum = 0;
  /** Whether anybody is marching, and how many are in the band. */
  marching = false;
  band = 1;
  private lately = new Map<string, number>();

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
      this.hiss = this.context.createBuffer(1, this.context.sampleRate / 2, this.context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
    this.timer ??= setInterval(() => this.play(), 90);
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

  /** From the top, with one more in the band than last time. */
  strikeUp(band: number): void {
    this.band = band;
    if (this.marching) return;
    this.marching = true;
    this.note = 0;
    this.beat = 0;
    this.due = 0;
  }

  private play(): void {
    const { context } = this;
    if (!this.marching || !context || context.state !== 'running') return;
    const now = context.currentTime;
    if (this.due < now) this.drum = this.due = now + 0.05;
    while (this.due < now + 0.25) {
      const [note, long] = TUNE[this.note]!;
      const wait = this.due - now;
      if (note !== null) {
        this.tone(220 * 2 ** (note / 12), long * EIGHTH * 0.92, 0.03, 'sawtooth', wait);
        if (this.band > 2) this.tone(440 * 2 ** (note / 12), long * EIGHTH * 0.8, 0.028, 'sine', wait);
        if (this.band > 5) this.tone(220 * 2 ** ((note - 5) / 12), long * EIGHTH * 0.9, 0.018, 'triangle', wait);
      }
      this.due += long * EIGHTH;
      this.note = (this.note + 1) % TUNE.length;
    }
    while (this.drum < now + 0.25) {
      const wait = this.drum - now;
      this.tone(55 * 2 ** (BASS[Math.floor(this.beat / 2) % 8]! / 12), 0.24, 0.1, 'triangle', wait);
      this.noise(0.05, 0.05, this.beat % 2 ? 2600 : 900, wait);
      if (this.band > 3) this.noise(0.03, 0.03, 3600, wait + EIGHTH * 2);
      this.drum += EIGHTH * 3;
      this.beat++;
    }
  }

  private tone(pitch: number, length: number, loud: number, kind: OscillatorType = 'sine', wait = 0, to = pitch): void {
    const { context, out } = this;
    if (!this.on || !context || !out || context.state !== 'running') return;
    const start = context.currentTime + Math.max(0, wait);
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = kind;
    voice.frequency.setValueAtTime(pitch, start);
    if (to !== pitch) voice.frequency.exponentialRampToValueAtTime(to, start + length);
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(loud, start + 0.012);
    level.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.03, length));
    voice.connect(level).connect(out);
    voice.start(start);
    voice.stop(start + Math.max(0.03, length) + 0.02);
  }
  private noise(length: number, loud: number, pitch: number, wait = 0): void {
    const { context, out, hiss } = this;
    if (!this.on || !context || !out || !hiss || context.state !== 'running') return;
    const start = context.currentTime + Math.max(0, wait);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const level = context.createGain();
    source.buffer = hiss;
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    level.gain.setValueAtTime(loud, start);
    level.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter).connect(level).connect(out);
    source.start(start);
    source.stop(start + length + 0.01);
  }
  /** A crowd makes a lot of the same noise at once. Once is enough. */
  private often(what: string, seconds: number): boolean {
    const now = this.context?.currentTime ?? 0;
    if (now - (this.lately.get(what) ?? -9) < seconds) return true;
    this.lately.set(what, now);
    return false;
  }

  throw(): void {
    if (!this.often('throw', 0.12)) this.tone(420, 0.09, 0.03, 'sine', 0, 760);
  }
  land(big: boolean): void {
    if (!this.often('land', 0.1)) this.noise(big ? 0.18 : 0.07, big ? 0.13 : 0.05, big ? 500 : 1100);
  }
  coin(): void {
    if (this.often('coin', 0.09)) return;
    this.tone(1320, 0.08, 0.045);
    this.tone(1760, 0.2, 0.045, 'sine', 0.07);
  }
  kiss(): void {
    this.noise(0.1, 0.35, 2200);
    this.tone(900, 0.16, 0.12, 'sine', 0.02, 1900);
    this.tone(200, 0.3, 0.1, 'triangle', 0.18, 120);
  }
  place(): void {
    this.noise(0.09, 0.2, 320);
    this.tone(330, 0.12, 0.08, 'triangle', 0.02, 440);
  }
  better(): void {
    [0, 4, 7].forEach((note, i) => this.tone(523 * 2 ** (note / 12), 0.16, 0.06, 'triangle', i * 0.07));
  }
  no(): void {
    this.tone(170, 0.14, 0.08, 'triangle', 0, 130);
  }
  bell(): void {
    this.tone(1319, 0.7, 0.09);
    this.tone(1047, 1, 0.09, 'sine', 0.32);
  }
  baby(): void {
    [0, 5, 3, 8].forEach((note, i) => this.tone(780 * 2 ** (note / 12), 0.14, 0.07, 'sine', i * 0.1, 860 * 2 ** (note / 12)));
  }
  waltz(): void {
    if (!this.often('waltz', 1)) [0, 7, 7].forEach((note, i) => this.tone(262 * 2 ** (note / 12), 0.22, 0.05, 'triangle', i * 0.24));
  }
  held(): void {
    this.marching = false;
    [0, 4, 7, 12, 7, 12, 16].forEach((note, i) => this.tone(392 * 2 ** (note / 12), 0.4, 0.07, 'triangle', i * 0.12));
  }
  kissed(): void {
    this.marching = false;
    [7, 5, 3, 0].forEach((note, i) => this.tone(262 * 2 ** (note / 12), 0.4, 0.08, 'sawtooth', i * 0.24));
  }
}
