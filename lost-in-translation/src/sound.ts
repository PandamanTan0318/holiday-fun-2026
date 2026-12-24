import type { Token, Word } from './tongue';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
type Vowel = 'a' | 'e' | 'i' | 'o' | 'u';
/** Where a throat puts its three loudest bits for each vowel. */
const THROAT: Record<Vowel, readonly [number, number, number]> = { a: [800, 1200, 2700], e: [480, 1850, 2600], i: [300, 2250, 3000], o: [470, 830, 2600], u: [330, 750, 2400] };
type Note = readonly [vowel: Vowel, note: number];
/** Every word has its own tune, and it’s always the same one. Fa is a fa, and la is a la. */
export const TUNES: Readonly<Record<Word, readonly Note[]>> = {
  hey: [['e', 67]], nonny: [['o', 64], ['i', 60]], fa: [['a', 65]], nowell: [['o', 67], ['e', 64]], ding: [['i', 79]], dong: [['o', 72]], pan: [['a', 62]], pat: [['a', 74]],
  tra: [['a', 71]], ho: [['o', 55]], la: [['a', 69]], fum: [['u', 57]], wassail: [['o', 60], ['e', 67]], lully: [['u', 69], ['i', 65]], lullay: [['u', 65], ['e', 69]],
  gloria: [['o', 67], ['i', 69], ['a', 71]], hosanna: [['o', 62], ['a', 67], ['a', 64]], in: [['i', 65]], excelsis: [['e', 67], ['e', 72], ['i', 67]],
};
/** Seconds a word takes. */
export const length = ({ word, long }: Pick<Token, 'word' | 'long'>): number => TUNES[word].length * 0.17 + 0.12 + (long ? 0.65 : 0);
/** How high each of them sings, in semitones. */
const PITCH: Readonly<Record<string, number>> = { child: 7, slider: 7, baker: -5, sledge: -7, team: -5, keeper: -12, conductor: -5, window: -12, cook: 0, goose: -14, gosling: 12, chimney: -12, first: -12, torch: -5, customer: 0, cold: 2, you: 0 };

export class Choir {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private line: GainNode | null = null;
  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.55 : 0, this.context.currentTime, 0.02);
  }
  /** Browsers only let a page make a sound once it’s been pressed. */
  private ready(): AudioContext | null {
    if (!this.on) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.55;
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  /** Stops whoever’s singing, so that two lines never run into each other. */
  hush(): void {
    this.line?.disconnect();
    this.line = null;
  }
  private fresh(): GainNode {
    this.hush();
    this.line = this.context!.createGain();
    this.line.connect(this.out!);
    return this.line;
  }
  private sing(vowel: Vowel, note: number, start: number, long: number, into: AudioNode, loud = 0.5): void {
    const context = this.context!;
    const at = context.currentTime + 0.02 + start;
    const cords = context.createOscillator();
    cords.type = 'sawtooth';
    cords.frequency.setValueAtTime(hertz(note) * 0.96, at);
    cords.frequency.exponentialRampToValueAtTime(hertz(note), at + 0.05);
    const wobble = context.createOscillator();
    wobble.frequency.value = 5.4;
    const width = context.createGain();
    width.gain.setValueAtTime(0, at);
    width.gain.linearRampToValueAtTime(hertz(note) * 0.012, at + 0.35);
    wobble.connect(width).connect(cords.frequency);
    const level = context.createGain();
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.03);
    level.gain.setValueAtTime(loud, at + Math.max(0.04, long - 0.06));
    level.gain.linearRampToValueAtTime(0, at + long);
    THROAT[vowel].forEach((pitch, i) => {
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = pitch;
      filter.Q.value = 7;
      const part = context.createGain();
      part.gain.value = [1, 0.6, 0.25][i]!;
      cords.connect(filter).connect(part).connect(level);
    });
    level.connect(into);
    for (const part of [cords, wobble]) {
      part.start(at);
      part.stop(at + long + 0.05);
    }
  }
  /** Somebody says something. The breath between words is the same as on the screen. */
  say(tokens: readonly Token[], who: string): void {
    if (!this.ready()) return;
    const into = this.fresh();
    let at = 0;
    for (const token of tokens) {
      const tune = TUNES[token.word];
      tune.forEach(([vowel, note], i) => {
        const long = 0.17 + (i === 0 && token.long ? 0.65 : 0);
        this.sing(vowel, note + (PITCH[who] ?? -3), at, long, into);
        at += long;
      });
      at += token.after ? 0.24 : 0.07;
    }
  }
  /** A refrain, to the proper tune, with somebody underneath. */
  refrain(tokens: readonly Token[], tune: readonly (readonly (readonly [number, number])[])[]): void {
    if (!this.ready()) return;
    const into = this.fresh();
    let at = 0;
    tokens.forEach(({ word }, i) => {
      const vowels = TUNES[word];
      const notes = tune[i] ?? [];
      notes.forEach(([note, beats], n) => {
        const [vowel] = vowels[Math.min(vowels.length - 1, Math.floor((n / notes.length) * vowels.length))]!;
        this.sing(vowel, note, at, beats * 0.42, into, 0.36);
        this.sing(vowel, note - 12, at, beats * 0.42, into, 0.3);
        this.sing(vowel, note + (n % 2 ? -5 : -8), at + 0.01, beats * 0.42, into, 0.08);
        at += beats * 0.42;
      });
    });
  }
  private plink(notes: readonly number[], gap: number): void {
    if (!this.ready()) return;
    const context = this.context!;
    notes.forEach((note, i) => {
      const at = context.currentTime + 0.01 + i * gap;
      const string = context.createOscillator();
      const level = context.createGain();
      string.type = 'triangle';
      string.frequency.value = hertz(note);
      level.gain.setValueAtTime(0.22, at);
      level.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
      string.connect(level).connect(this.out!);
      string.start(at);
      string.stop(at + 0.55);
    });
  }
  /** A page inked in. */
  right(): void {
    this.plink([72, 76, 79, 84], 0.09);
  }
  wrong(): void {
    this.plink([64, 63], 0.14);
  }
}
