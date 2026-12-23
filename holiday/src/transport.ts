/** Turns clock time into a place on the street, and lists the steps to play. */
export class Transport {
  private playing = false;
  private anchorTime = 0;
  private anchorStep: number;
  private secondsPerStep: number;
  private nextStep: number;

  constructor(tempo: number, step = 0) {
    this.secondsPerStep = 30 / tempo;
    this.anchorStep = step;
    this.nextStep = step;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  get stepLength(): number {
    return this.secondsPerStep;
  }

  /** Steps since the start of the street. Keeps counting up as it loops. */
  position(now: number): number {
    if (!this.playing) return this.anchorStep;
    return this.anchorStep + Math.max(0, now - this.anchorTime) / this.secondsPerStep;
  }

  play(now: number, delay = 0.08): void {
    if (this.playing) return;
    this.playing = true;
    this.anchorTime = now + delay;
    // Resuming part way through a step waits for the next one.
    this.nextStep = Math.ceil(this.anchorStep - 1e-6) + 0; // Never -0.
  }

  pause(now: number): void {
    this.anchorStep = this.position(now);
    this.playing = false;
  }

  /** Move the sleigh. Whatever was due before is forgotten. */
  seek(now: number, step: number): void {
    this.anchorStep = step;
    this.anchorTime = now;
    this.nextStep = Math.ceil(step - 1e-6) + 0; // Never -0.
  }

  setTempo(now: number, tempo: number): void {
    if (this.playing) {
      // Before the first beat, position() is clamped, so keep the start time.
      if (now > this.anchorTime) {
        this.anchorStep = this.position(now);
        this.anchorTime = now;
      }
    }
    this.secondsPerStep = 30 / tempo;
  }

  /** The steps that begin before `now + ahead`, each handed out once. */
  due(now: number, ahead: number): { step: number; time: number }[] {
    const steps: { step: number; time: number }[] = [];
    if (!this.playing) return steps;
    for (;;) {
      const time = this.anchorTime + (this.nextStep - this.anchorStep) * this.secondsPerStep;
      if (time >= now + ahead) return steps;
      // After a long stall, skip what was missed instead of playing it at once.
      if (time > now - 0.1) steps.push({ step: this.nextStep, time: Math.max(time, now) });
      this.nextStep += 1;
    }
  }
}
