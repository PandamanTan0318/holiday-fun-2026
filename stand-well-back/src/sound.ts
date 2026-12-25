/** The bangs, the band and the crowd. */
import { STEP } from './show';

/** Auld Lang Syne, in half beats. The first note comes before the first bar. */
const TUNE: readonly (readonly [note: number, long: number])[] = [
  [60, 2], [65, 3], [65, 1], [65, 2], [69, 2], [67, 3], [65, 1], [67, 2], [69, 2], [65, 3], [65, 1], [69, 2], [72, 2], [74, 6],
  [74, 2], [72, 3], [69, 1], [69, 2], [65, 2], [67, 3], [65, 1], [67, 2], [69, 2], [65, 3], [62, 1], [62, 2], [60, 2], [65, 6],
  [74, 2], [72, 3], [69, 1], [69, 2], [65, 2], [67, 3], [65, 1], [67, 2], [74, 2], [72, 3], [69, 1], [69, 2], [72, 2], [74, 6],
  [77, 2], [72, 3], [69, 1], [69, 2], [65, 2], [67, 3], [65, 1], [67, 2], [69, 2], [65, 3], [62, 1], [62, 2], [60, 2], [65, 10],
];
const CHORDS = { F: [53, 57, 60], C: [52, 55, 60], B: [53, 58, 62], D: [53, 57, 62], G: [55, 58, 62] } as const;
const ROOTS = { F: 41, C: 36, B: 46, D: 38, G: 43 } as const;
type Chord = keyof typeof CHORDS;
/** Two to a bar. */
const HARMONY = 'FFCCFFBBFFCCDCFF'.repeat(2);

export interface Note {
  readonly at: number;
  readonly long: number;
  readonly note: number;
  readonly who: 'tune' | 'horn' | 'tuba' | 'drum' | 'snare';
}
export const SCORE: readonly Note[] = (() => {
  const notes: Note[] = [];
  let at = -2;
  for (const [note, long] of TUNE) {
    notes.push({ at, long, note, who: 'tune' });
    // The second time round there are more of them.
    if (at >= 62) notes.push({ at, long, note: note - (note > 66 ? 5 : 8), who: 'horn' });
    at += long;
  }
  for (let half = 0; half < 32; half++) {
    const chord = HARMONY[half] as Chord;
    notes.push({ at: half * 4, long: 2, note: ROOTS[chord], who: 'tuba' }, { at: half * 4, long: 1, note: 0, who: 'drum' }, { at: half * 4 + 2, long: 1, note: 0, who: 'snare' });
    for (const note of CHORDS[chord]) notes.push({ at: half * 4 + 2, long: 1.4, note, who: 'horn' });
  }
  for (const note of [41, 53, 57, 60, 65, 69]) notes.push({ at: 128, long: 7, note, who: note < 50 ? 'tuba' : 'horn' });
  notes.push({ at: 128, long: 1, note: 0, who: 'drum' });
  return notes.sort((a, b) => a.at - b.at);
})();

const pitch = (note: number): number => 440 * 2 ** ((note - 69) / 12);

export class Sound {
  on = true;
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private band: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private played = 0;

  /** Browsers only allow sound once somebody has pressed something. */
  wake(): void {
    if (!this.on) return;
    if (!this.context) {
      try {
        this.context = new AudioContext();
      } catch {
        return;
      }
      const { context } = this;
      this.out = context.createGain();
      this.out.gain.value = 0.55;
      const soft = context.createDynamicsCompressor();
      soft.threshold.value = -16;
      this.out.connect(soft).connect(context.destination);
      this.band = context.createGain();
      this.band.connect(this.out);
      this.hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else if (this.context) void this.context.suspend().catch(() => undefined);
  }
  /** Quiet while nobody's looking. */
  hush(away: boolean): void {
    if (!this.context || !this.on) return;
    void (away ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }
  private get ready(): AudioContext | null {
    return this.on && this.context && this.context.state !== 'suspended' ? this.context : null;
  }

  private tone(kind: OscillatorType, from: number, to: number, at: number, long: number, loud: number, muffled = 0, out = this.out, attack = 0.012): void {
    const context = this.ready;
    if (!context || !out) return;
    const start = context.currentTime + Math.max(0, at);
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = kind;
    voice.frequency.setValueAtTime(from, start);
    if (to !== from) voice.frequency.exponentialRampToValueAtTime(to, start + long);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + attack);
    gain.gain.setValueAtTime(loud, start + Math.max(attack, long * 0.55));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    if (muffled) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = muffled;
      voice.connect(filter).connect(gain);
    } else voice.connect(gain);
    gain.connect(out);
    voice.start(start);
    voice.stop(start + long + 0.03);
  }
  private rush(kind: BiquadFilterType, from: number, to: number, at: number, long: number, loud: number, sharp = 0.8, out = this.out): void {
    const context = this.ready;
    if (!context || !out || !this.hiss) return;
    const start = context.currentTime + Math.max(0, at);
    const noise = context.createBufferSource();
    noise.buffer = this.hiss;
    noise.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = kind;
    filter.Q.value = sharp;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + long);
    const gain = context.createGain();
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    noise.connect(filter).connect(gain).connect(out);
    noise.start(start, Math.random());
    noise.stop(start + long + 0.03);
  }

  rise(long: number): void {
    this.rush('lowpass', 500, 90, 0, 0.14, 0.4);
    this.tone('sine', 520 + Math.random() * 160, 1500 + Math.random() * 500, 0.05, Math.max(0.12, long - 0.1), 0.035, 0, this.out, 0.05);
  }
  /** Sound's slower than light, even in Little Drenching. */
  bang(size: number, crackles: boolean, willow: boolean): void {
    const far = 0.09;
    this.tone('sine', 150 - size * 28, 34, far, 0.34 + size * 0.16, 0.55 + size * 0.17);
    this.rush('lowpass', 1500 - size * 260, 120, far, 0.45 + size * 0.28, 0.6 + size * 0.14);
    this.rush('lowpass', 420, 90, far + 0.28, 0.8, 0.12);
    if (crackles) for (let i = 0; i < 26; i++) this.rush('highpass', 2600 + Math.random() * 2600, 2000, far + 0.75 + Math.random() * 1.2, 0.03, 0.1 + Math.random() * 0.16);
    if (willow) this.rush('highpass', 5200, 3400, far + 0.2, 2.4, 0.045);
  }
  /** `loud` from 1 to 3. A lot of people, breathing out. */
  ooh(loud: number, aah: boolean): void {
    const context = this.ready;
    if (!context || !this.out || loud < 1) return;
    const start = context.currentTime + 0.32;
    const long = 0.7 + loud * 0.35;
    const mouth = context.createGain();
    mouth.gain.setValueAtTime(0.0001, start);
    mouth.gain.exponentialRampToValueAtTime(0.09 + loud * 0.075, start + 0.22);
    mouth.gain.exponentialRampToValueAtTime(0.0001, start + long);
    mouth.connect(this.out);
    const formants = (aah ? [[760, 1], [1180, 0.5], [2600, 0.1]] : [[330, 1], [800, 0.4], [2300, 0.05]]).map(([at, much]) => {
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = at!;
      filter.Q.value = 5;
      const gain = context.createGain();
      gain.gain.value = much!;
      filter.connect(gain).connect(mouth);
      return filter;
    });
    for (let i = 0; i < 4 + loud * 3; i++) {
      const voice = context.createOscillator();
      voice.type = 'sawtooth';
      const at = (i % 3 ? 125 : 225) * (0.86 + Math.random() * 0.34);
      voice.frequency.setValueAtTime(at * 1.06, start);
      voice.frequency.linearRampToValueAtTime(at * 1.2, start + long * 0.3);
      voice.frequency.linearRampToValueAtTime(at * 0.8, start + long);
      const level = context.createGain();
      level.gain.value = 0.35;
      voice.connect(level);
      for (const filter of formants) level.connect(filter);
      voice.start(start + Math.random() * 0.12);
      voice.stop(start + long + 0.05);
    }
  }
  clap(long: number): void {
    for (let i = 0; i < long * 55; i++) this.rush('bandpass', 1000 + Math.random() * 1100, 900, (i / 55) * (0.9 + Math.random() * 0.2), 0.035, 0.12 * Math.min(1, (long * 55 - i) / 60), 1.6);
  }
  tick(): void {
    this.tone('triangle', 900, 520, 0, 0.05, 0.12);
  }
  pop(pot: number): void {
    this.tone('sine', pot ? 280 + pot * 45 : 180, pot ? 420 + pot * 60 : 110, 0, 0.07, 0.2);
  }

  /** Forgets where the band had got to. */
  strikeUp(from: number): void {
    this.played = SCORE.findIndex(({ at }) => at * STEP >= from);
    if (this.played < 0) this.played = SCORE.length;
    if (this.band && this.context) {
      this.band.gain.cancelScheduledValues(this.context.currentTime);
      this.band.gain.setValueAtTime(0.8, this.context.currentTime);
    }
  }
  /** Plays whatever's due in the next moment. `clock` is seconds into the tune. */
  play(clock: number): void {
    while (this.played < SCORE.length && SCORE[this.played]!.at * STEP < clock + 0.12) {
      const { at, long, note, who } = SCORE[this.played++]!;
      const wait = at * STEP - clock;
      if (wait < -0.15) continue;
      const lasts = long * STEP;
      if (who === 'tune') {
        this.tone('sawtooth', pitch(note), pitch(note), wait, lasts * 0.94, 0.11, 1500 + note * 14, this.band, 0.035);
        this.tone('square', pitch(note) * 1.003, pitch(note) * 1.003, wait, lasts * 0.94, 0.035, 1900, this.band, 0.05);
      } else if (who === 'horn') this.tone('sawtooth', pitch(note), pitch(note), wait, lasts * 0.9, 0.034, 900, this.band, 0.03);
      else if (who === 'tuba') this.tone('triangle', pitch(note), pitch(note), wait, lasts * 0.85, 0.24, 700, this.band, 0.03);
      else if (who === 'drum') this.tone('sine', 88, 42, wait, 0.24, 0.34, 0, this.band);
      else this.rush('highpass', 1900, 1500, wait, 0.09, 0.05, 0.8, this.band);
    }
  }
  stopBand(): void {
    this.played = SCORE.length;
    if (this.band && this.context) this.band.gain.setTargetAtTime(0.0001, this.context.currentTime, 0.12);
  }
}
