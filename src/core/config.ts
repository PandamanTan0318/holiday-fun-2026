/** Every gameplay tuning number lives here. */
export const CONFIG = {
  /** Fixed simulation step, in seconds. */
  stepSeconds: 1 / 120,
  /** Longest frame that is simulated, so a background tab cannot fast-forward. */
  maxFrameSeconds: 0.1,
  /** Speed down the slope, in units per second. */
  speed: 280,
  /** Radius of the panda without any snow. */
  pandaRadius: 24,
  /** Snow gained per second while rolling. */
  snowPerSecond: 14,
  maxSnow: 70,
  gravity: 1500,
  /** Upward speed of a burst with no snow, and the extra per unit of snow. */
  baseHopSpeed: 380,
  hopSpeedPerSnow: 4,
} as const;
