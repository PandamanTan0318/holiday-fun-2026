import type { Cue } from './task';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
type Tune = readonly (readonly [note: number, beats: number])[];

/** Auld Lang Syne, a bar for each second of the countdown. */
const BARS: readonly Tune[] = [
  [[60, 1], [65, 1.5], [65, 0.5], [65, 1], [69, 1]],
  [[67, 1.5], [65, 0.5], [67, 1], [69, 1]],
  [[65, 1.5], [65, 0.5], [69, 1], [72, 1]],
  [[74, 3], [74, 1]],
  [[72, 1.5], [69, 0.5], [69, 1], [65, 1]],
  [[67, 1.5], [65, 0.5], [67, 1], [69, 1]],
  [[65, 1.5], [62, 0.5], [62, 1], [60, 1]],
  [[65, 3], [74, 1]],
  [[72, 1.5], [69, 0.5], [69, 1], [65, 1]],
  [[67, 1.5], [65, 0.5], [67, 1], [74, 1]],
];
const BASS = [53, 48, 53, 46, 53, 48, 46, 53, 53, 48];
const CHORUS: Tune = [[72, 1.5], [69, 0.5], [69, 1], [72, 1], [74, 3], [74, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 3]];
const CHORUS_BASS = [53, 50, 46, 46, 53, 53, 48, 48, 46, 48, 53];

/** A music box, a clock and a cupboard full of noises, made on the spot. */
export class Noises {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  /** What the chorus goes through, so that it can be cut short. */
  private song: GainNode | null = null;
  private hush: AudioBuffer | null = null;
  private readonly last = new Map<string, number>();

  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.02);
  }

  /** Stop the clock's own sounds with the clock. */
  rest(resting: boolean): void {
    if (!this.context) return;
    void (resting ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }

  /** Call from inside a press. Safari lets a page make a sound only if it starts there. */
  wake(): void {
    this.ready();
  }

  /** Fade out a chorus that's still going. */
  cutSong(): void {
    if (!this.song || !this.context) return;
    this.song.gain.setTargetAtTime(0, this.context.currentTime, 0.06);
    this.song = null;
  }

  private ready(): boolean {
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
      return false;
    }
  }

  private note(form: OscillatorType, from: number, to: number, start: number, long: number, loud: number, into: AudioNode = this.out!): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = form;
    voice.frequency.setValueAtTime(from, at);
    if (to !== from) voice.frequency.exponentialRampToValueAtTime(to, at + long);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0008, at + long);
    voice.connect(level).connect(into);
    voice.start(at);
    voice.stop(at + long + 0.02);
  }

  private rush(from: number, to: number, start: number, long: number, loud: number, sharp = 1): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const voice = context.createBufferSource();
    const band = context.createBiquadFilter();
    const level = context.createGain();
    voice.buffer = this.hush;
    band.type = 'bandpass';
    band.Q.value = sharp;
    band.frequency.setValueAtTime(from, at);
    band.frequency.exponentialRampToValueAtTime(to, at + long);
    level.gain.setValueAtTime(loud, at);
    level.gain.exponentialRampToValueAtTime(0.0008, at + long);
    voice.connect(band).connect(level).connect(this.out!);
    voice.start(at, Math.random() * 0.5);
    voice.stop(at + long + 0.02);
  }

  private chime(note: number, start: number, long: number, loud: number, into?: AudioNode): void {
    this.note('triangle', hertz(note), hertz(note), start, long, loud, into);
    this.note('sine', hertz(note + 12), hertz(note + 12), start, long * 0.6, loud * 0.4, into);
    this.note('sine', hertz(note + 24), hertz(note + 24), start, long * 0.2, loud * 0.22, into);
  }

  /** The next bar of the tune, off key if the last thing went wrong. */
  bar(at: number, well: boolean, quick = 1): void {
    if (!this.ready()) return;
    const beat = 0.23 / quick;
    const flat = well ? 0 : -0.45;
    let when = 0;
    for (const [note, beats] of BARS[at % BARS.length]!) {
      this.chime(note + 12 + flat, when * beat, 0.5, 0.2);
      when += beats;
    }
    for (const n of [0, 1, 2, 3]) {
      const bass = BASS[at % BASS.length]!;
      if (n % 2 === 0) this.note('triangle', hertz(bass - 12), hertz(bass - 12), n * beat, 0.22, 0.3);
      else for (const up of [12, 16, 19]) this.note('sine', hertz(bass + up + flat), hertz(bass + up + flat), n * beat, 0.12, 0.06);
    }
  }

  /** The whole chorus. A poor midnight gets it slower. */
  chorus(well: boolean): void {
    if (!this.ready()) return;
    this.cutSong();
    const song = this.context!.createGain();
    song.connect(this.out!);
    this.song = song;
    const beat = well ? 0.34 : 0.46;
    let when = 0.6;
    for (const [note, beats] of CHORUS) {
      this.chime(note + (well ? 12 : 11.6), when * beat, beats * beat + 0.5, 0.2, song);
      if (well) this.chime(note + 7, when * beat, beats * beat + 0.4, 0.07, song);
      when += beats;
    }
    CHORUS_BASS.forEach((note, i) => {
      for (const n of [0, 1]) this.note('triangle', hertz(note - n * 5), hertz(note - n * 5), (0.6 + i * 2 + n) * beat, 0.4, 0.2, song);
    });
  }

  ruling(well: boolean): void {
    if (!this.ready()) return;
    if (well) [79, 84, 91].forEach((note, i) => this.chime(note, i * 0.07, 0.3, 0.16));
    else [58, 57, 53].forEach((note, i) => this.note('sawtooth', hertz(note), hertz(note - 1), i * 0.13, 0.22, 0.09));
  }

  tock(high: boolean, hurry: boolean): void {
    if (!this.ready()) return;
    this.rush(high ? 2600 : 1900, high ? 2400 : 1700, 0, 0.04, hurry ? 0.5 : 0.22, 9);
    if (hurry) this.note('square', high ? 990 : 740, high ? 990 : 740, 0, 0.05, 0.05);
  }

  cue(cue: Cue): void {
    if (!this.ready()) return;
    const now = this.context!.currentTime;
    const gap = cue === 'fizz' || cue === 'crackle' || cue === 'pat' ? 0.09 : 0.035;
    if (now - (this.last.get(cue) ?? -1) < gap) return;
    this.last.set(cue, now);
    switch (cue) {
      case 'pop': this.note('sine', 240, 900, 0, 0.07, 0.5); this.rush(1800, 500, 0, 0.16, 0.5); break;
      case 'clink': this.note('sine', 2300, 2280, 0, 0.35, 0.16); this.note('sine', 3480, 3460, 0.01, 0.25, 0.09); break;
      case 'squeak': this.note('sine', 700, 1300, 0, 0.1, 0.12); this.note('sine', 1250, 800, 0.1, 0.09, 0.1); break;
      case 'honk': this.note('sawtooth', 330, 220, 0, 0.12, 0.14); this.note('square', 338, 226, 0, 0.12, 0.08); break;
      case 'thud': this.note('sine', 150, 48, 0, 0.2, 0.7); this.rush(400, 120, 0, 0.1, 0.5); break;
      case 'whoosh': this.rush(500, 2200, 0, 0.18, 0.32); break;
      case 'tick': this.rush(3000, 2600, 0, 0.03, 0.5, 6); this.note('square', 520, 420, 0, 0.03, 0.07); break;
      case 'munch': this.rush(900, 300, 0, 0.07, 0.6, 2); this.note('sine', 300, 180, 0, 0.06, 0.22); break;
      case 'crackle': this.rush(3800 + Math.random() * 1500, 3000, 0, 0.05, 0.12, 2); break;
      case 'zip': this.rush(1600, 2100, 0, 0.05, 0.3, 5); break;
      case 'smash': for (const n of [0, 1, 2, 3]) this.note('sine', 1700 + n * 640, 1500 + n * 600, n * 0.025, 0.2, 0.09); this.rush(5200, 2400, 0, 0.3, 0.42); break;
      case 'snap': this.rush(3400, 1200, 0, 0.05, 0.6, 2); this.rush(2000, 900, 0.09, 0.06, 0.4, 2); break;
      case 'bong': for (const [by, loud] of [[1, 0.36], [2.02, 0.2], [2.76, 0.12], [5.4, 0.04]] as const) this.note('sine', 196 * by, 195 * by, 0, 1.9 / by + 0.4, loud); break;
      case 'snore': this.rush(180, 420, 0, 0.42, 0.5, 4); this.rush(420, 200, 0.44, 0.36, 0.25, 4); break;
      case 'fizz': this.rush(5600, 4200, 0, 0.1, 0.1); break;
      case 'step': this.note('sine', 220, 120, 0, 0.07, 0.4); this.rush(1500, 700, 0, 0.04, 0.24, 2); break;
      case 'pat': this.rush(700, 380, 0, 0.09, 0.28, 1.4); break;
    }
  }
}
