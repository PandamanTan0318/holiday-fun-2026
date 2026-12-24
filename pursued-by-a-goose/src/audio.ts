import type { Id, Light, Noise } from './cast';
import type { Reaction } from './plays';

/** A small waltz for a toy piano: a chord to a bar, and the tune over it, in semitones from C. */
const BARS = [
  { root: 0, chord: [4, 7], tune: [12, 16, 19] },
  { root: -5, chord: [2, 5], tune: [17, 14, 11] },
  { root: 0, chord: [4, 7], tune: [12, null, 7] },
  { root: -3, chord: [4, 7], tune: [9, 12, 16] },
  { root: 2, chord: [5, 9], tune: [14, 17, 21] },
  { root: -5, chord: [2, 5], tune: [19, 17, 14] },
  { root: 0, chord: [4, 7], tune: [16, 14, 12] },
  { root: -5, chord: [2, 7], tune: [11, null, null] },
] as const;
/** The Sugar Plum Fairy, more or less: for the ballet. */
const BALLET = [
  { root: -8, chord: [-1, 4], tune: [16, 13, 15] },
  { root: -8, chord: [-1, 4], tune: [14, 15, 9] },
  { root: -3, chord: [1, 4], tune: [13, 9, 13] },
  { root: -1, chord: [3, 6], tune: [12, 12, 11] },
] as const;
const BEAT: Readonly<Record<Light, number>> = { amber: 0.36, blue: 0.5, rose: 0.34 };
const AHEAD = 0.3;

const pitch = (steps: number): number => 261.63 * 2 ** (steps / 12);

/** The band, the noises off and the audience, all made on the spot. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private band: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private next = 0;
  private beat = 0;

  constructor(private on: boolean) {}

  get audible(): boolean {
    return this.on;
  }

  toggle(): boolean {
    this.on = !this.on;
    if (this.context && this.out) this.out.gain.setTargetAtTime(this.on ? 0.5 : 0, this.context.currentTime, 0.03);
    this.wake();
    return this.on;
  }

  pause(paused: boolean): void {
    if (paused) void this.context?.suspend();
    else if (this.on) void this.context?.resume();
  }

  /** Call it often. The light sets the mood, and the goose sets the speed. */
  play(playing: boolean, light: Light, chase: boolean): void {
    const { context, band } = this;
    if (!context || !band || !this.on || context.state !== 'running') return;
    const now = context.currentTime;
    band.gain.setTargetAtTime(playing ? 0.34 : 0, now, 0.3);
    // After a pause, go on from here instead of catching up.
    if (this.next < now) this.next = now + 0.05;
    while (this.next < now + AHEAD) {
      const bars = light === 'rose' && !chase ? BALLET : BARS;
      const bar = bars[Math.floor(this.beat / 3) % bars.length]!;
      const third = this.beat % 3;
      const long = chase ? 0.17 : BEAT[light];
      // It goes minor in the dark.
      const sour = (step: number): number => (light === 'blue' && !chase && [4, 9, 11].includes(((step % 12) + 12) % 12) ? step - 1 : step);
      if (third === 0) this.pluck(sour(bar.root - 12), this.next, 0.5, 0.3);
      else for (const step of bar.chord) this.pluck(sour(step), this.next, 0.22, 0.1);
      const tune = bar.tune[third];
      if (tune !== null && tune !== undefined) this.pluck(sour(tune) + (chase ? 5 : 0), this.next, 0.7, 0.2);
      this.next += long;
      this.beat = (this.beat + 1) % 240;
    }
  }

  private pluck(step: number, when: number, seconds: number, loud: number): void {
    const context = this.context!;
    for (const [ratio, share] of [[1, 1], [4, 0.18]] as const) {
      const source = context.createOscillator();
      source.type = ratio === 1 ? 'triangle' : 'sine';
      source.frequency.value = pitch(step) * ratio;
      source.connect(this.swell(when, seconds / Math.sqrt(ratio), loud * share, this.band!, 0.006));
      source.start(when);
      source.stop(when + seconds + 0.03);
    }
  }

  noise(noise: Noise): void {
    if (!this.ready()) return;
    if (noise === 'bell') {
      for (const [ratio, loud, long] of [[1, 0.3, 2.4], [2.76, 0.16, 1.5], [5.4, 0.08, 0.8], [0.5, 0.12, 2.6]] as const) this.tone('sine', 620 * ratio, 618 * ratio, 0, long, loud);
    } else if (noise === 'thunder') {
      for (let i = 0; i < 7; i++) this.rush(90 + Math.random() * 260, i * 0.17 + Math.random() * 0.1, 0.9, 0.9 - i * 0.09, 0.7);
      this.tone('sawtooth', 70, 34, 0, 1.7, 0.16);
    } else {
      for (let i = 0; i < 14; i++) this.rush(210 + (i % 2) * 40, i * 0.055, 0.09, 0.16 + i * 0.035, 1.6);
      this.rush(5200, 0.8, 0.8, 0.3, 0.6);
      this.tone('sine', 120, 62, 0.8, 0.3, 0.5);
    }
  }

  /** What each of them says for itself. */
  voice(id: Id): void {
    if (!this.ready()) return;
    const say = (type: OscillatorType, notes: readonly (readonly [number, number])[], long: number, loud: number): void =>
      notes.forEach(([from, to], i) => this.tone(type, from, to, i * long * 1.1, long, loud));
    switch (id) {
      case 'goose':
        for (const at of [0, 0.2]) {
          this.tone('sawtooth', 420, 300, at, 0.15, 0.2);
          this.tone('square', 640, 440, at, 0.13, 0.07);
          this.rush(1100, at, 0.12, 0.35, 3);
        }
        return;
      case 'granny': return say('triangle', [[520, 620], [600, 480], [540, 680]], 0.12, 0.2);
      case 'snowman': return say('triangle', [[150, 190], [180, 130]], 0.24, 0.4);
      case 'star': return say('sine', [[1318, 1318], [1568, 1568], [2093, 2093], [2637, 2637]], 0.12, 0.13);
      case 'moon': return say('sine', [[180, 260], [250, 140]], 0.5, 0.35);
      case 'pip': return say('triangle', [[720, 900], [820, 1050]], 0.11, 0.2);
      case 'clara': return say('sine', [[784, 784], [988, 988], [1175, 1175]], 0.13, 0.2);
      case 'nutcracker':
        for (let i = 0; i < 4; i++) this.rush(1800, i * 0.27, 0.035, 0.8, 5);
        return;
      case 'mouse': return say('square', [[1400, 2100], [1900, 1300], [1500, 2300]], 0.09, 0.05);
      case 'santa': return say('triangle', [[210, 150], [200, 140], [190, 120]], 0.22, 0.5);
      case 'reindeer':
        for (let i = 0; i < 6; i++) this.tone('sine', 2500 + (i % 2) * 380, 2500 + (i % 2) * 380, i * 0.09, 0.16, 0.08);
        return;
      case 'cat': return say('sawtooth', [[560, 820], [820, 420]], 0.2, 0.07);
      case 'pudding': return say('sine', [[140, 260], [160, 300]], 0.1, 0.4);
      case 'slipper': return say('sine', [[500, 1000]], 0.12, 0.15);
    }
  }

  knock(hard: boolean): void {
    if (!this.ready()) return;
    this.rush(hard ? 170 : 700, 0, hard ? 0.18 : 0.05, hard ? 0.9 : 0.25, 1.4);
    if (hard) this.tone('sine', 130, 50, 0, 0.2, 0.4);
  }

  /** The curtain, on its rings. */
  curtain(): void {
    if (!this.ready()) return;
    for (let i = 0; i < 12; i++) this.rush(2600 + Math.random() * 900, i * 0.1, 0.09, 0.09, 2);
    this.rush(500, 0, 1.4, 0.12, 0.5);
  }

  react(reaction: Reaction): void {
    if (!this.ready()) return;
    const people = (count: number, each: (delay: number, high: number) => void): void => {
      for (let i = 0; i < count; i++) each(Math.random() * 0.22, 0.75 + Math.random() * 0.9);
    };
    const claps = (seconds: number, loud: number): void => {
      for (let i = 0; i < seconds * 34; i++) {
        const at = Math.random() * seconds;
        this.rush(1000 + Math.random() * 1500, at, 0.028, loud * (1 - at / seconds / 1.4), 1.2);
      }
    };
    switch (reaction) {
      case 'laugh':
        return people(5, (delay, high) => {
          for (let i = 0; i < 5; i++) this.vowel(240 * high * (1 - i * 0.03), 800, delay + i * 0.15, 0.1, 0.075);
        });
      case 'gasp':
        this.rush(2200, 0, 0.35, 0.2, 0.7);
        return people(5, (delay, high) => this.vowel(330 * high, 500, 0.12 + delay * 0.4, 0.42, 0.05, 1.25));
      case 'aww': return people(6, (delay, high) => this.vowel(300 * high, 760, delay * 0.6, 1, 0.05, 0.78));
      case 'clap': return claps(1.7, 0.34);
      case 'cheer':
        claps(3, 0.42);
        return people(6, (delay, high) => this.vowel(330 * high, 700, delay, 0.9, 0.045, 1.2));
      case 'cough':
        for (const at of [0, 0.24]) this.rush(620, at, 0.1, 0.5, 1.2);
    }
  }

  private ready(): boolean {
    this.wake();
    return !!this.context && this.on;
  }

  /** Silent until somebody has pressed something, because browsers insist. */
  wake(): void {
    if (!this.on || typeof AudioContext === 'undefined' || navigator.userActivation?.hasBeenActive === false) return;
    if (!this.context) {
      const context = (this.context = new AudioContext());
      this.out = context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
      this.band = context.createGain();
      this.band.gain.value = 0;
      this.band.connect(this.out);
      this.hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running' && !document.hidden) void this.context.resume();
  }

  /** Somebody opening their mouth. */
  private vowel(from: number, around: number, delay: number, seconds: number, loud: number, bend = 0.9): void {
    const context = this.context!;
    const when = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = 'sawtooth';
    source.frequency.setValueAtTime(from, when);
    source.frequency.exponentialRampToValueAtTime(from * bend, when + seconds);
    const mouth = context.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.frequency.value = around;
    mouth.Q.value = 2;
    source.connect(mouth).connect(this.swell(when, seconds, loud * 3, this.out!));
    source.start(when);
    source.stop(when + seconds + 0.02);
  }

  private tone(type: OscillatorType, from: number, to: number, delay: number, seconds: number, loud: number): void {
    const context = this.context!;
    const when = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, when);
    source.frequency.exponentialRampToValueAtTime(to, when + seconds);
    source.connect(this.swell(when, seconds, loud, this.out!));
    source.start(when);
    source.stop(when + seconds + 0.02);
  }

  private rush(around: number, delay: number, seconds: number, loud: number, narrow: number): void {
    const context = this.context!;
    const when = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = around;
    filter.Q.value = narrow;
    source.connect(filter).connect(this.swell(when, seconds, loud, this.out!));
    source.start(when, Math.random() * 0.4, seconds + 0.02);
  }

  private swell(when: number, seconds: number, loud: number, into: AudioNode, attack = 0.03): GainNode {
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + Math.min(attack, seconds / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    gain.connect(into);
    return gain;
  }
}
