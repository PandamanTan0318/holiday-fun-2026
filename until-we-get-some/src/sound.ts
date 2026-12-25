/** The singers, and everything that goes squelch. All made here. */
import { TUNES, UNDER, type Singer } from './singers';

const pitch = (note: number): number => 440 * 2 ** ((note - 69) / 12);
/** Seconds to a beat. They want to get to the food. */
const BEAT = 0.19;

export class Sound {
  on = true;
  private context: AudioContext | null = null;
  private out!: GainNode;
  private hiss!: AudioBuffer;
  private step: GainNode | null = null;
  /** What everything in the kitchen goes through. */
  private kitchen: GainNode | null = null;
  /** When they'll have finished the bar they're on. */
  private busy = 0;

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (this.context) {
      if (this.on && this.context.state === 'suspended' && !document.hidden) void this.context.resume();
      return;
    }
    if (!this.on || typeof AudioContext === 'undefined') return;
    const context = (this.context = new AudioContext());
    this.out = context.createGain();
    this.out.gain.value = 0.6;
    this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
    this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else {
      this.stop();
      void this.context?.suspend();
    }
  }
  hush(hidden: boolean): void {
    if (hidden) void this.context?.suspend();
    else if (this.on) void this.context?.resume();
  }
  /** Cuts everything off, wherever it had got to. */
  stop(): void {
    this.step?.disconnect();
    this.kitchen?.disconnect();
    this.step = this.kitchen = null;
    this.busy = 0;
  }
  private get now(): number | null {
    return this.on && this.context?.state === 'running' ? this.context.currentTime : null;
  }
  private door(): GainNode {
    if (!this.step) {
      this.step = this.context!.createGain();
      this.step.connect(this.out);
    }
    return this.step;
  }

  private table(): GainNode {
    if (!this.kitchen) {
      this.kitchen = this.context!.createGain();
      this.kitchen.connect(this.out);
    }
    return this.kitchen;
  }

  /** A bar of it, from everyone who's there. */
  bar(verse: number, bar: number, who: readonly Singer[]): void {
    if (this.now === null || !who.length) return;
    // If things are being dropped faster than they can sing, they just get on with it.
    const start = Math.min(Math.max(this.now + 0.02, this.busy), this.now + 0.35);
    let at = start;
    for (const [note, beats] of TUNES[verse]![bar]!) {
      who.forEach((singer, i) => this.voice(singer, note, at + i * 0.009, beats * BEAT * 0.92, 0.3 / Math.sqrt(who.length)));
      at += beats * BEAT;
    }
    this.busy = at;
    const under = UNDER[verse === 1 ? 1 : 0][bar]!;
    if (who.some(({ look }) => look.has === 'trombone')) under.forEach((note, i) => this.horn(note + 12, start + i * BEAT * 1.5, BEAT * 1.3));
    if (who.some(({ look }) => look.has === 'drum')) [0, 1, 2].forEach((beat) => this.thump(start + beat * BEAT, beat ? 0.2 : 0.5));
    if (who.some(({ look }) => look.has === 'triangle')) this.ring(2637, 0.6, 0.05, start);
  }
  private voice({ look, loud }: Singer, note: number, at: number, long: number, much: number): void {
    const context = this.context!;
    // Little ones are up an octave, and big ones down one.
    const own = note + (look.tall < 0.7 ? 12 : look.wide > 1.12 ? -12 : 0);
    const wave = context.createOscillator();
    wave.type = 'sawtooth';
    wave.frequency.setValueAtTime(pitch(own) * 0.97, at);
    wave.frequency.exponentialRampToValueAtTime(pitch(own), at + 0.05);
    wave.detune.value = (look.wide * 100 + look.tall * 70) % 23 - 11;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(much * (0.6 + loud * 0.3), at + 0.03);
    gain.gain.setValueAtTime(much * (0.6 + loud * 0.3), at + long * 0.7);
    gain.gain.linearRampToValueAtTime(0, at + long);
    for (const [frequency, share] of [[680 + look.wide * -90 + (look.tall < 0.7 ? 260 : 0), 1], [1150, 0.45], [2700, 0.12]] as const) {
      const mouth = context.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.Q.value = 4;
      mouth.frequency.value = frequency;
      const each = context.createGain();
      each.gain.value = share;
      wave.connect(mouth).connect(each).connect(gain);
    }
    gain.connect(this.door());
    wave.start(at);
    wave.stop(at + long + 0.02);
  }
  private horn(note: number, at: number, long: number): void {
    const context = this.context!;
    const wave = context.createOscillator();
    wave.type = 'sawtooth';
    wave.frequency.setValueAtTime(pitch(note - 2), at);
    wave.frequency.exponentialRampToValueAtTime(pitch(note), at + 0.09);
    const filter = context.createBiquadFilter();
    filter.frequency.value = 850;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.13, at + 0.04);
    gain.gain.linearRampToValueAtTime(0, at + long);
    wave.connect(filter).connect(gain).connect(this.door());
    wave.start(at);
    wave.stop(at + long);
  }
  private tone(from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine', wait = 0): void {
    if (this.now === null) return;
    const at = this.now + wait;
    const wave = this.context!.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + long);
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + long);
    wave.connect(gain).connect(this.table());
    wave.start(at);
    wave.stop(at + long);
  }
  private ring(frequency: number, long: number, loud: number, at: number): void {
    const wave = this.context!.createOscillator();
    wave.frequency.value = frequency;
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + long);
    wave.connect(gain).connect(this.door());
    wave.start(at);
    wave.stop(at + long);
  }
  private thump(at: number, loud: number): void {
    const wave = this.context!.createOscillator();
    wave.frequency.setValueAtTime(130, at);
    wave.frequency.exponentialRampToValueAtTime(48, at + 0.16);
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
    wave.connect(gain).connect(this.door());
    wave.start(at);
    wave.stop(at + 0.2);
  }
  private squish(long: number, from: number, to: number, loud: number): void {
    if (this.now === null) return;
    const source = this.context!.createBufferSource();
    source.buffer = this.hiss;
    const filter = this.context!.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3;
    filter.frequency.setValueAtTime(from, this.now);
    filter.frequency.exponentialRampToValueAtTime(to, this.now + long);
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(loud, this.now);
    gain.gain.exponentialRampToValueAtTime(0.001, this.now + long);
    source.connect(filter).connect(gain).connect(this.table());
    source.start(this.now, Math.random() * 0.5, long);
  }
  land(what: number, hard: number): void {
    this.tone(190 - what * 14, 70, 0.12, 0.12 * hard);
  }
  /** Deeper the bigger it is. */
  merge(made: number): void {
    this.squish(0.16, 500, 1500, 0.5);
    this.tone(pitch(76 - made * 3), pitch(83 - made * 3), 0.2, 0.2, 'triangle');
    if (made > 4) this.tone(pitch(88 - made * 3), pitch(95 - made * 3), 0.35, 0.14, 'triangle', 0.09);
  }
  pudding(): void {
    [67, 71, 74, 79, 83].forEach((note, i) => this.tone(pitch(note), pitch(note), 0.6, 0.18, 'triangle', i * 0.07));
  }
  served(): void {
    this.squish(0.12, 1300, 700, 0.4);
    [79, 83, 86].forEach((note, i) => this.tone(pitch(note), pitch(note), 0.3, 0.14, 'triangle', 0.08 + i * 0.07));
  }
  spill(): void {
    this.squish(0.3, 900, 200, 0.8);
    [0, 0.16, 0.32].forEach((wait) => this.tone(210, 120, 0.08, 0.2, 'square', 0.45 + wait));
  }
  shake(hard: number): void {
    this.tone(90, 45, 0.35, Math.min(0.5, 0.12 + hard * 0.05));
  }
  arrive(): void {
    [0, 0.13].forEach((wait) => this.tone(240, 130, 0.07, 0.3, 'triangle', wait));
  }
  lost(): void {
    [62, 61, 60, 59].forEach((note, i) => this.tone(pitch(note - 12), pitch(note - 12.4), 0.36, 0.2, 'sawtooth', i * 0.32));
  }
}
