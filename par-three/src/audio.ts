import type { Happening } from './world';

const PEAR_TREE: readonly (readonly [number, number])[] = [[4, 0.5], [5, 0.5], [7, 1], [9, 1], [5, 1], [4, 1], [0, 1.5], [2, 0.5], [0, 2]];
/** The day's own line of the song: steps from F, and how many beats. */
const VERSES: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  2: [[7, 1], [2, 0.5], [4, 0.5], [5, 1]],
  3: [[7, 1], [2, 1], [4, 1]],
  4: [[7, 1], [2, 0.5], [4, 0.5], [5, 1]],
  5: [[7, 2], [9, 2], [6, 1], [7, 3]],
  6: [[7, 1], [2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5]],
};
const MANY: readonly (readonly [number, number])[] = [[7, 0.5], [7, 0.5], [2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5]];
/** The four calling birds, each on her own note. */
const CALLS = [0, 4, 7, 12] as const;
const F = 349.23;
const step = (semitones: number): number => F * 2 ** (semitones / 12);

/** Everything you hear, made from plain tones and a little noise. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private lastKnock = 0;

  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (!this.on) return;
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return;
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0.5;
      const squeeze = this.context.createDynamicsCompressor();
      this.out.connect(squeeze).connect(this.context.destination);
      this.hiss = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
  }

  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.02);
  }

  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }

  private get ready(): boolean {
    return this.on && this.context?.state === 'running';
  }

  private tone(from: number, to: number, length: number, loud: number, kind: OscillatorType = 'sine', wait = 0): void {
    if (!this.ready) return;
    const context = this.context!;
    const start = context.currentTime + wait;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = kind;
    voice.frequency.setValueAtTime(from, start);
    voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(loud, start + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0008, start + length);
    voice.connect(level).connect(this.out!);
    voice.start(start);
    voice.stop(start + length + 0.02);
  }

  private noise(pitch: number, length: number, loud: number, sharp = 1, wait = 0): void {
    if (!this.ready) return;
    const context = this.context!;
    const start = context.currentTime + wait;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    const level = context.createGain();
    level.gain.setValueAtTime(loud, start);
    level.gain.exponentialRampToValueAtTime(0.0008, start + length);
    source.connect(filter).connect(level).connect(this.out!);
    source.start(start, Math.random() * 0.5, length + 0.02);
  }

  /** A bell, for tunes. */
  private bell(semitones: number, length: number, loud: number, wait: number): void {
    this.tone(step(semitones), step(semitones), length, loud, 'triangle', wait);
    this.tone(step(semitones + 12), step(semitones + 12), length * 0.6, loud * 0.4, 'sine', wait);
    this.tone(step(semitones + 24) * 1.005, step(semitones + 24), length * 0.25, loud * 0.2, 'sine', wait);
  }

  /** The day's line of the song. */
  verse(day: number): void {
    const own = day === 1 || day > 12 ? [] : (VERSES[day] ?? MANY);
    const beat = 0.3;
    let wait = 0.35;
    for (const [note, beats] of [...own, ...PEAR_TREE]) {
      this.bell(note, beats * beat * 1.7, 0.2, wait);
      if (beats >= 1) this.bell(note - 12 - (note % 3 ? 0 : 5), beats * beat * 1.4, 0.07, wait);
      wait += beats * beat;
    }
  }

  cheer(big: boolean): void {
    for (let i = 0; i < (big ? 26 : 12); i++) this.noise(900 + Math.random() * 1800, 0.09, 0.1, 1.5, 0.1 + Math.random() * (big ? 1.6 : 0.9));
    if (big) for (let i = 0; i < 5; i++) this.tone(300 + Math.random() * 200, 560 + Math.random() * 300, 0.5, 0.05, 'triangle', 0.1 + i * 0.09);
  }

  call(which: number): void {
    const note = step(CALLS[which % CALLS.length]! + 12);
    for (const wait of [0, 0.16, 0.32]) {
      this.tone(note, note * 1.12, 0.12, 0.09, 'sine', wait);
      this.tone(note * 1.5, note * 1.4, 0.08, 0.04, 'triangle', wait + 0.06);
    }
  }

  /** The putter as it is drawn back. */
  tick(power: number): void {
    this.tone(500 + power * 700, 480 + power * 700, 0.03, 0.03, 'triangle');
  }

  play(happening: Happening): void {
    const { what } = happening;
    const force = 'force' in happening ? Math.min(1, happening.force) : 0.5;
    switch (what) {
      case 'putt':
        this.tone(900, 420, 0.07, 0.2 + force * 0.25, 'triangle');
        this.noise(2600, 0.04, 0.1 + force * 0.2);
        return;
      case 'knock':
      case 'thud':
      case 'land': {
        const now = this.context?.currentTime ?? 0;
        if (now - this.lastKnock < 0.035) return;
        this.lastKnock = now;
        this.tone(330 + force * 160, 170, 0.08, 0.08 + force * 0.3, 'triangle');
        this.noise(1500, 0.03, 0.05 + force * 0.2);
        return;
      }
      case 'turtle':
        this.tone(240, 150, 0.12, 0.3, 'triangle');
        this.tone(640, 420, 0.22, 0.1, 'sine', 0.12);
        return;
      case 'drum':
        this.tone(170 + (happening.which % 4) * 22, 58, 0.34, 0.55);
        this.noise(3400, 0.12, 0.16, 0.7);
        return;
      case 'ring':
        for (const [i, extra] of [0, 12].entries()) this.bell(7 + [0, 2, 4, 5, 7][Math.max(0, happening.count - 1) % 5]! + extra, 0.8, 0.2, i * 0.05);
        return;
      case 'hen':
      case 'squawk':
        for (const wait of [0, 0.1, 0.24]) this.tone(620, wait > 0.2 ? 980 : 520, wait > 0.2 ? 0.2 : 0.06, 0.12, 'sawtooth', wait);
        return;
      case 'lord':
        this.tone(210, 140, 0.2, 0.2, 'sawtooth');
        return;
      case 'lady':
        this.tone(760, 1020, 0.14, 0.14, 'triangle');
        return;
      case 'cow':
        this.tone(170, 118, 0.7, 0.16 + force * 0.2, 'sawtooth');
        this.tone(255, 180, 0.6, 0.06, 'triangle');
        return;
      case 'egg':
        this.tone(1100, 700, 0.06, 0.2, 'triangle');
        this.noise(4200, 0.05, 0.14);
        return;
      case 'pear':
        for (const wait of [0, 0.06, 0.13]) this.noise(2400, 0.08, 0.1, 0.8, wait);
        this.tone(420, 200, 0.1, 0.2, 'triangle', 0.3);
        return;
      case 'splash':
        this.noise(700, 0.5, 0.5, 0.6);
        this.tone(420, 110, 0.35, 0.2);
        return;
      case 'board':
      case 'alight':
        this.tone(330, 440, 0.18, 0.12, 'square');
        this.tone(440, 390, 0.16, 0.08, 'square', 0.16);
        return;
      case 'out':
        this.tone(500, 180, 0.4, 0.16, 'triangle');
        return;
      case 'jump':
        this.tone(280, 900, 0.4, 0.14);
        return;
      case 'pipe':
      case 'dud':
        for (const [i, note] of [0, 7, 12].entries()) this.tone(step(note - 12), step(note - 12) * (what === 'dud' ? 0.8 : 1.02), 0.5, 0.05, 'sawtooth', i * 0.03);
        this.tone(520, 130, 0.35, 0.2);
        return;
      case 'pop':
        this.tone(180, 760, 0.1, 0.35);
        return;
      case 'lip':
        this.noise(1800, 0.12, 0.18, 3);
        return;
      case 'sunk':
        this.tone(520, 190, 0.09, 0.35, 'triangle');
        for (const [i, wait] of [0.09, 0.17, 0.23, 0.27].entries()) this.tone(300 - i * 20, 170, 0.06, 0.22 - i * 0.045, 'triangle', wait);
        return;
      case 'back':
        this.tone(300, 420, 0.1, 0.1);
        return;
      case 'gust':
        this.noise(500, 0.5, 0.2, 0.8);
    }
  }
}
