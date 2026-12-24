import type { Kind } from './flock';
import type { Speaker } from './pages';
import { BEAT, hertz, TUNE } from './tune';

const VOICES: Record<Speaker, readonly [pitch: number, type: OscillatorType]> = {
  coll: [98, 'sawtooth'], gib: [123, 'sawtooth'], daw: [208, 'triangle'], mak: [147, 'square'], angel: [330, 'triangle'],
};

/** A small band of monks, some sheep and a dog. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private choir: GainNode | null = null;
  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  async wake(): Promise<void> {
    if (!this.on || document.hidden || typeof AudioContext === 'undefined') return;
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      this.out = context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
      this.noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') await this.context.resume().catch(() => undefined);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) void this.wake();
    else {
      this.stop();
      this.rest();
    }
  }
  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }
  again(): void {
    if (this.context) void this.wake();
  }
  private get live(): { context: AudioContext; out: GainNode; noise: AudioBuffer } | null {
    const { context, out, noise } = this;
    return this.on && context && out && noise && context.state === 'running' ? { context, out, noise } : null;
  }

  private tone(pitch: number, long: number, loud: number, wait = 0, type: OscillatorType = 'sine', slide = 1, to?: AudioNode): void {
    const { live } = this;
    if (!live) return;
    const start = live.context.currentTime + wait;
    const voice = live.context.createOscillator();
    const gain = live.context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, start);
    if (slide !== 1) voice.frequency.exponentialRampToValueAtTime(pitch * slide, start + long);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(loud, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    voice.connect(gain).connect(to ?? live.out);
    voice.start(start);
    voice.stop(start + long + 0.02);
  }
  private hiss(pitch: number, long: number, loud: number, wait = 0): void {
    const { live } = this;
    if (!live) return;
    const start = live.context.currentTime + wait;
    const from = live.context.createBufferSource();
    from.buffer = live.noise;
    const band = live.context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = pitch;
    const gain = live.context.createGain();
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    from.connect(band).connect(gain).connect(live.out);
    from.start(start);
    from.stop(start + long);
  }
  /** A gut string, plucked. */
  private pluck(pitch: number, loud: number, wait = 0, to?: AudioNode): void {
    this.tone(pitch, 1.1, loud, wait, 'triangle', 1, to);
    this.tone(pitch * 2, 0.5, loud * 0.35, wait, 'sine', 1, to);
    this.tone(pitch * 3, 0.25, loud * 0.2, wait, 'sine', 1, to);
  }

  /** Meh, at a pitch. */
  baa(pitch: number, long: number, loud: number, wait = 0, to?: AudioNode): void {
    const { live } = this;
    if (!live) return;
    const { context } = live;
    const start = context.currentTime + wait;
    const throat = context.createOscillator();
    throat.type = 'sawtooth';
    throat.frequency.setValueAtTime(pitch * 0.94, start);
    throat.frequency.linearRampToValueAtTime(pitch, start + 0.06);
    // What makes it a sheep and not a trombone.
    const shake = context.createOscillator();
    shake.frequency.value = 8.5 + Math.random() * 2.5;
    const deep = context.createGain();
    deep.gain.value = pitch * 0.022;
    shake.connect(deep).connect(throat.frequency);
    const level = context.createGain();
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(loud, start + 0.05);
    level.gain.setValueAtTime(loud, start + long * 0.7);
    level.gain.linearRampToValueAtTime(0, start + long);
    const tremble = context.createGain();
    tremble.gain.value = 0.72;
    const some = context.createGain();
    some.gain.value = 0.28;
    shake.connect(some).connect(tremble.gain);
    for (const [at, width, much] of [[780, 5, 1], [1750, 7, 0.8], [2700, 8, 0.35]] as const) {
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = at;
      band.Q.value = width;
      const share = context.createGain();
      share.gain.value = much * 2.2;
      throat.connect(band).connect(share).connect(tremble);
    }
    tremble.connect(level).connect(to ?? live.out);
    for (const voice of [throat, shake]) {
      voice.start(start);
      voice.stop(start + long + 0.05);
    }
  }

  /** One more in: the next note of the carol, on a string and in sheep. */
  folded(count: number, kind: Kind): void {
    const [note] = TUNE[(count - 1) % TUNE.length]!;
    this.pluck(hertz(note, 1), 0.34);
    this.pluck(hertz(note, 0), 0.2);
    this.baa(hertz(note, kind === 'lamb' ? 1 : kind === 'ram' ? -1 : 0), 0.5, kind === 'ram' ? 0.3 : 0.2, 0.05);
  }
  bleat(kind: Kind, loud = 1): void {
    const pitch = { ewe: 250, lamb: 420, black: 210, ram: 125, wolf: 165 }[kind];
    this.baa(pitch * (0.9 + Math.random() * 0.25), 0.35 + Math.random() * 0.25, 0.09 * loud);
  }
  bark(): void {
    this.tone(430, 0.13, 0.4, 0, 'sawtooth', 0.42);
    this.hiss(1100, 0.1, 0.5);
    this.tone(390, 0.15, 0.34, 0.16, 'sawtooth', 0.4);
    this.hiss(950, 0.1, 0.4, 0.16);
  }
  /** Somebody by the tub says something. */
  mutter(who: Speaker, words: string): void {
    const [pitch, type] = VOICES[who];
    const beats = Math.min(14, Math.max(2, Math.round(words.length / 4)));
    for (let i = 0; i < beats; i++) {
      const up = 1 + Math.sin(i * 2.3 + words.length) * 0.13 - (i / beats) * 0.14;
      this.tone(pitch * up, 0.09, type === 'triangle' ? 0.13 : 0.045, i * 0.095, type, 0.94);
    }
  }
  sock(): void {
    [4, 6, 7, 9].forEach((note, i) => this.pluck(hertz(note === 6 ? 5 : note, 1), 0.24, i * 0.08));
  }
  thud(big = false): void {
    this.tone(big ? 90 : 130, 0.25, 0.6, 0, 'sine', 0.4);
    this.hiss(400, 0.18, 0.6);
    if (big) for (let i = 0; i < 5; i++) this.hiss(900 + i * 300, 0.07, 0.4, 0.05 + i * 0.06);
  }
  tumble(): void {
    this.tone(700, 0.5, 0.2, 0, 'triangle', 0.3);
    this.tone(500, 0.25, 0.16, 0.45, 'triangle', 1.6);
  }
  growl(): void {
    this.baa(72, 0.8, 0.5);
    this.tone(560, 1, 0.12, 0.7, 'triangle', 1.5);
  }
  meow(): void {
    this.tone(620, 0.28, 0.18, 0, 'sawtooth', 1.4);
    this.tone(860, 0.4, 0.16, 0.24, 'sawtooth', 0.55);
  }
  waah(): void {
    for (const wait of [0, 0.55]) this.baa(520, 0.5, 0.3, wait);
  }
  page(): void {
    this.hiss(2600, 0.3, 0.16);
    this.hiss(1700, 0.22, 0.13, 0.12);
  }
  fanfare(): void {
    [0, 2, 4, 7].forEach((note, i) => this.pluck(hertz(note, 1), 0.3, i * 0.1));
    for (const note of [0, 4]) this.tone(hertz(note, 0), 1.6, 0.12, 0.4, 'sawtooth');
  }

  /** All of them, all of it, twenty in a stable. The second line is a fourth below, as monks liked it. */
  sing(): void {
    const { live } = this;
    if (!live) return;
    this.stop();
    const choir = live.context.createGain();
    choir.connect(live.out);
    this.choir = choir;
    let wait = 0.4;
    for (const [note, beats] of TUNE) {
      const long = beats * BEAT;
      this.baa(hertz(note, 1), long * 0.94, 0.12, wait, choir);
      this.baa(hertz(note, 0), long * 0.94, 0.18, wait + 0.015, choir);
      this.baa(hertz(note, 0) * 0.75, long * 0.9, 0.09, wait + 0.03, choir);
      this.pluck(hertz(note, 1), 0.2, wait, choir);
      wait += long;
    }
    // The hurdy-gurdy, which only has the one idea.
    for (const [pitch, loud] of [[87.3, 0.07], [130.8, 0.05], [174.6, 0.03]] as const) {
      const drone = live.context.createOscillator();
      drone.type = 'sawtooth';
      drone.frequency.value = pitch;
      const gain = live.context.createGain();
      const start = live.context.currentTime;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(loud, start + 0.6);
      gain.gain.setValueAtTime(loud, start + wait);
      gain.gain.linearRampToValueAtTime(0, start + wait + 0.8);
      drone.connect(gain).connect(choir);
      drone.start(start);
      drone.stop(start + wait + 0.9);
    }
  }
  stop(): void {
    this.choir?.disconnect();
    this.choir = null;
  }
}
