import type { Blip } from './games';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
/** Should auld acquaintance, as far as a keyring can manage it. */
const AULD: readonly (readonly [note: number, beats: number])[] = [
  [60, 1], [65, 1.5], [65, 0.5], [65, 1], [69, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [65, 0.5], [69, 1], [72, 1], [74, 3],
  [74, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 3],
];
export type Tune = 'call' | 'eat' | 'yes' | 'no' | 'sleep' | 'wake' | 'sweep' | 'flew' | 'moment' | 'grow' | 'cry' | 'tut' | 'press' | 'monday';
const TUNES: Readonly<Record<Tune, readonly (readonly [note: number, at: number, long: number])[]>> = {
  call: [[84, 0, 0.08], [84, 0.14, 0.08], [84, 0.28, 0.08]],
  eat: [[60, 0, 0.05], [62, 0.4, 0.05], [60, 0.8, 0.05], [62, 1.2, 0.05], [72, 1.7, 0.14]],
  yes: [[72, 0, 0.08], [76, 0.09, 0.08], [79, 0.18, 0.08], [84, 0.27, 0.18]],
  no: [[55, 0, 0.12], [50, 0.15, 0.2]],
  sleep: [[76, 0, 0.16], [72, 0.2, 0.16], [67, 0.4, 0.3]],
  wake: [[67, 0, 0.1], [72, 0.12, 0.1], [76, 0.24, 0.2]],
  sweep: [[72, 0, 0.04], [74, 0.12, 0.04], [76, 0.24, 0.04], [77, 0.36, 0.04], [79, 0.48, 0.04], [81, 0.6, 0.04]],
  flew: [[60, 0, 0.05], [64, 0.06, 0.05], [67, 0.12, 0.05], [72, 0.18, 0.05], [76, 0.24, 0.05], [79, 0.3, 0.05], [84, 0.36, 0.05], [88, 0.42, 0.05], [91, 0.48, 0.2]],
  moment: [[79, 0, 0.1], [84, 0.12, 0.1], [79, 0.24, 0.1], [84, 0.36, 0.24]],
  grow: [[65, 0, 0.12], [65, 0.14, 0.06], [69, 0.21, 0.12], [72, 0.35, 0.12], [77, 0.49, 0.34]],
  cry: [[74, 0, 0.18], [71, 0.2, 0.18], [74, 0.42, 0.18], [70, 0.62, 0.3]],
  tut: [[57, 0, 0.06], [57, 0.12, 0.06], [52, 0.24, 0.16]],
  press: [[88, 0, 0.025]],
  monday: [[48, 0, 0.16], [47, 0.18, 0.3]],
};
const BLIPS: Readonly<Record<Blip, readonly [note: number, long: number]>> = { tick: [76, 0.05], good: [84, 0.12], bad: [46, 0.35], low: [60, 0.16], mid: [67, 0.16], high: [76, 0.16] };

/** One very small speaker. */
export class Speaker {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  constructor(private on: boolean) {}
  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.16 : 0, this.context.currentTime, 0.01);
  }
  private ready(): AudioContext | null {
    if (!this.on) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.16;
        const thin = this.context.createBiquadFilter();
        thin.type = 'lowpass';
        thin.frequency.value = 3800;
        this.out.connect(thin).connect(this.context.destination);
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  private beep(note: number, start: number, long: number): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = 'square';
    voice.frequency.value = hertz(note);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(0.5, at + 0.004);
    level.gain.setValueAtTime(0.5, at + long);
    level.gain.linearRampToValueAtTime(0, at + long + 0.015);
    voice.connect(level).connect(this.out!);
    voice.start(at);
    voice.stop(at + long + 0.03);
  }
  play(tune: Tune): void {
    if (this.ready()) for (const [note, at, long] of TUNES[tune]) this.beep(note, at, long);
  }
  blip(blip: Blip): void {
    if (this.ready()) this.beep(BLIPS[blip][0], 0, BLIPS[blip][1]);
  }
  count(left: number): void {
    if (this.ready()) this.beep(left > 0 ? 72 : 84, 0, left > 0 ? 0.09 : 0.6);
  }
  auld(): void {
    if (!this.ready()) return;
    let at = 0;
    for (const [note, beats] of AULD) {
      this.beep(note + 12, at, beats * 0.36 - 0.05);
      at += beats * 0.38;
    }
  }
}
