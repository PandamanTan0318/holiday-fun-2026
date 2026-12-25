/** Boots, bells, livestock and an accordion, all made here. */
import type { Gift } from './walk';

/** Auld Lang Syne, a note for every step. */
const TUNE = [60, 65, 65, 65, 69, 67, 65, 67, 69, 65, 65, 69, 72, 74, 74, 72, 69, 69, 65, 67, 65, 67, 69, 65, 62, 62, 60, 65, 74, 72, 69, 69, 65, 67, 65, 67, 74, 72, 69, 69, 72, 74, 77, 72, 69, 69, 65, 67, 65, 67, 69, 65, 62, 62, 60, 65];
const pitch = (note: number): number => 440 * 2 ** ((note - 69) / 12);

export class Sound {
  on = true;
  private context: AudioContext | null = null;
  private out!: GainNode;
  private hiss!: AudioBuffer;
  private wind: GainNode | null = null;
  private step = 0;

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (this.context) {
      if (this.on && this.context.state === 'suspended' && !document.hidden) void this.context.resume();
      return;
    }
    if (!this.on || typeof AudioContext === 'undefined') return;
    const context = (this.context = new AudioContext());
    this.out = context.createGain();
    this.out.gain.value = 0.55;
    const squash = context.createDynamicsCompressor();
    this.out.connect(squash).connect(context.destination);
    this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 1.4;
    this.wind = context.createGain();
    this.wind.gain.value = 0.02;
    source.connect(filter).connect(this.wind).connect(this.out);
    source.start();
  }
  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else void this.context?.suspend();
  }
  hush(hidden: boolean): void {
    if (hidden) void this.context?.suspend();
    else if (this.on) void this.context?.resume();
  }
  private get live(): AudioContext | null {
    return this.on && this.context?.state === 'running' ? this.context : null;
  }
  blow(strong: number): void {
    if (this.live) this.wind!.gain.setTargetAtTime(0.02 + Math.min(0.5, Math.abs(strong) * 0.09), this.live.currentTime, 0.15);
  }
  private noise(at: number, long: number, tone: number, loud: number, type: BiquadFilterType = 'lowpass'): void {
    const context = this.live;
    if (!context) return;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = tone;
    const gain = context.createGain();
    const start = context.currentTime + at;
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + long);
    source.connect(filter).connect(gain).connect(this.out);
    source.start(start, Math.random() * 0.5, long);
  }
  private note(at: number, from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine', attack = 0.008): void {
    const context = this.live;
    if (!context) return;
    const source = context.createOscillator();
    source.type = type;
    const start = context.currentTime + at;
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + long);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + long);
    source.connect(gain).connect(this.out);
    source.start(start);
    source.stop(start + long + 0.02);
  }

  /** Walking plays the tune. */
  tread(on: 'snow' | 'ice' | 'stone' | 'wood' | 'water', hard: number): void {
    if (on === 'water') return;
    if (on === 'snow') for (const at of [0, 0.03, 0.055]) this.noise(at, 0.09, 2100, 0.2 + hard * 0.2, 'bandpass');
    else if (on === 'ice') this.noise(0, 0.12, 5200, 0.16, 'highpass');
    else this.noise(0, 0.07, on === 'wood' ? 420 : 900, 0.6);
    const pluck = pitch(TUNE[this.step++ % TUNE.length]!);
    this.note(0.01, pluck, pluck, 0.55, 0.2, 'triangle');
    this.note(0.01, pluck * 2, pluck * 2, 0.25, 0.05);
  }
  again(): void {
    this.step = 0;
  }
  bell(last: boolean): void {
    for (const [part, loud] of [[1, 0.16], [2.02, 0.1], [2.74, 0.06], [4.1, 0.035]] as const) this.note(0, 196 * part, 196 * part, (last ? 4.5 : 2.6) / part ** 0.4, loud);
  }
  cat(): void {
    this.note(0, 520, 980, 0.16, 0.2, 'sawtooth');
    this.note(0.15, 980, 430, 0.42, 0.2, 'sawtooth');
    this.noise(0.1, 0.4, 3000, 0.12, 'highpass');
  }
  sheep(): void {
    for (let i = 0; i < 6; i++) this.note(i * 0.07, 330 - i * 6, 300 - i * 6, 0.075, 0.14, 'sawtooth', 0.012);
  }
  drop(gift: Gift): void {
    if (gift === 'ginger') for (let i = 0; i < 6; i++) this.note(0.32 + i * 0.03, 2400 + Math.random() * 2600, 2200, 0.22, 0.08);
    else if (gift === 'coal') for (const at of [0.3, 0.42, 0.5]) this.noise(at, 0.08, 500, 0.6);
    else for (const at of [0.3, 0.44, 0.52]) this.note(at, gift === 'salt' ? 1500 : 820, gift === 'salt' ? 1400 : 640, 0.12, 0.14, 'square');
  }
  fall(): void {
    this.note(0, 620, 150, 0.6, 0.18, 'triangle');
    this.noise(0.55, 0.4, 260, 1);
    this.note(0.55, 95, 45, 0.35, 0.7);
  }
  splash(): void {
    this.noise(0, 0.7, 1300, 0.7);
    this.noise(0.12, 0.6, 3400, 0.25, 'highpass');
  }
  tap(): void {
    this.note(0, 660, 660, 0.09, 0.12, 'triangle');
  }
  /** The door, and somebody with an accordion behind it. */
  welcome(big: boolean): void {
    this.noise(0, 0.5, 300, 0.25);
    const reeds = (at: number, note: number, long: number, loud: number): void => {
      for (const off of [0.996, 1.004]) this.note(at, pitch(note) * off, pitch(note) * off, long, loud, 'sawtooth', 0.05);
    };
    const tune: readonly (readonly [note: number, long: number])[] = [[60, 1], [65, 1.5], [65, 0.5], [65, 1], [69, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [65, 0.5], [69, 1], [72, 1], [74, 3]];
    let at = 0.5;
    for (const [note, long] of tune.slice(0, big ? 14 : 9)) {
      reeds(at, note, long * 0.42, 0.055);
      at += long * 0.4;
    }
    for (const [i, chord] of [[53, 57, 60], [52, 55, 60], [53, 57, 60], [53, 58, 62]].slice(0, big ? 4 : 3).entries()) for (const note of chord) reeds(0.9 + i * 1.6, note, 1.5, 0.018);
  }
}
