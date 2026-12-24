/** The First Nowell, as steps of the scale and beats. It was old before anybody wrote it down. */
const VERSE = '3.5 2.5 1:1.5 2.5 3.5 4.5 5:2 6.5 7.5 8 7 6 5:2 6.5 7.5 8 7 6 5 6 7 8 5 4 3:2';
const REFRAIN = '3.5 2.5 1:1.5 2.5 3.5 4.5 5:2 8.5 7.5 6:2 6 5:3 8 7 6 5 6 7 8 5 4 3:3';
type Note = readonly [step: number, beats: number];
/** `5:2` is the fifth for two beats, `6.5` the sixth for half a one, `8` the eighth for one. */
const read = (tune: string): Note[] => tune.split(' ').map((note) => {
  const [step, beats] = note.includes(':') ? note.split(':').map(Number) : note.endsWith('.5') ? [parseInt(note), 0.5] : [Number(note), 1];
  return [step!, beats!];
});
export const TUNE: readonly Note[] = [...read(VERSE), ...read(VERSE), ...read(REFRAIN)];

const SCALE = [0, 2, 4, 5, 7, 9, 11];
export const pitch = (step: number, octave = 0): number => 293.66 * 2 ** ((SCALE[(step - 1) % 7]! + 12 * (Math.floor((step - 1) / 7) + octave)) / 12);

/** A line of the tune for each page, so that they add up to a verse. */
const PHRASES = [[0, 7], [7, 13], [13, 19], [19, 25], [25, 32], [32, 38], [38, 44], [44, 50], [50, 57], [57, 62]] as const;

/** A music box, and Ls coming out of things. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  /** What is ringing, so that a tune can be cut short. */
  private tune: OscillatorNode[] = [];

  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (!this.on || document.hidden || typeof AudioContext === 'undefined') return;
    if (!this.context) {
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
  }

  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else this.rest();
  }

  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }

  /** Carry on after a rest, if it had ever started. */
  again(): void {
    if (this.context) this.wake();
  }

  private tone(from: number, length: number, loud: number, kind: OscillatorType = 'sine', wait = 0, to = from): OscillatorNode | null {
    const { context, out } = this;
    if (!this.on || !context || !out) return null;
    const start = context.currentTime + wait;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = kind;
    voice.frequency.setValueAtTime(from, start);
    if (to !== from) voice.frequency.exponentialRampToValueAtTime(to, start + length * 0.7);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(loud, start + 0.008);
    level.gain.exponentialRampToValueAtTime(0.0008, start + length);
    voice.connect(level).connect(out);
    voice.start(start);
    voice.stop(start + length + 0.02);
    return voice;
  }

  /** The L comes out like a cork. */
  take(): void {
    this.tone(240, 0.16, 0.5, 'sine', 0, 720);
    this.tone(1180, 0.3, 0.12, 'triangle', 0.09);
  }

  /** And goes in like a drawer. */
  put(): void {
    this.tone(620, 0.12, 0.4, 'sine', 0, 180);
    this.tone(130, 0.2, 0.5, 'triangle', 0.08, 90);
  }

  nope(): void {
    this.tone(170, 0.14, 0.3, 'triangle', 0, 140);
    this.tone(140, 0.2, 0.3, 'triangle', 0.13, 110);
  }

  tap(): void {
    this.tone(880, 0.06, 0.12, 'triangle');
  }

  private chime(notes: readonly Note[], beat: number, full: boolean): void {
    this.hush();
    let when = 0.35;
    let beats = -1;
    for (const [step, long] of notes) {
      const bells = [this.tone(pitch(step, 1), 1.5, 0.2, 'sine', when), this.tone(pitch(step, 2), 0.7, 0.06, 'sine', when)];
      if (full) {
        bells.push(this.tone(pitch(step), 1.1, 0.13, 'triangle', when));
        // A low note on the first of every three beats.
        if (beats % 3 === 0) bells.push(this.tone(pitch([1, 5, 8].includes(step) ? 1 : [2, 7].includes(step) ? 5 : step === 6 ? 4 : 1, -1), 1.9, 0.26, 'triangle', when));
      }
      for (const bell of bells) if (bell) this.tune.push(bell);
      when += long * beat;
      beats += long;
    }
  }

  /** The line that belongs to a page. */
  phrase(index: number): void {
    const [from, to] = PHRASES[index % PHRASES.length]!;
    this.chime(TUNE.slice(from, to), 0.42, false);
  }

  /** All of it. */
  nowell(): void {
    this.chime(TUNE, 0.5, true);
  }

  hush(): void {
    for (const bell of this.tune.splice(0)) {
      try {
        bell.stop();
      } catch {
        // It had stopped already.
      }
    }
  }
}
