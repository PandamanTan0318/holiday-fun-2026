/** Every gameplay tuning number lives here. */
export const CONFIG = {
  /** Fixed simulation step, in seconds. */
  stepSeconds: 1 / 120,
  /** Longest frame that is simulated, so a background tab cannot fast-forward. */
  maxFrameSeconds: 0.1,
  /** Speed down the slope at the start of a run, in units per second. */
  speed: 280,
  /** Speed that a long run approaches but never passes. */
  topSpeed: 560,
  /** Distance over which about two thirds of the difficulty arrives. */
  difficultyDistance: 14000,
  /** Radius of the panda without any snow. */
  pandaRadius: 24,
  /** Snow gained per second while rolling. */
  snowPerSecond: 12,
  maxSnow: 70,
  gravity: 2200,
  /** Upward speed of a burst with no snow, and the extra per unit of snow. */
  baseHopSpeed: 660,
  hopSpeedPerSnow: 3,
  /** A press this long before landing still counts on landing. */
  pressBufferSeconds: 0.1,
  /** Presses are ignored this long after a crash, so mashing cannot skip it. */
  restartDelaySeconds: 0.6,
  /** A burst this close to a crash is a close call, worth extra points. */
  closeCallSeconds: 0.14,
  /** Extra points for a close call, as a share of the burst. */
  closeCallBonus: 0.5,
  /** Highest score multiplier. */
  maxCombo: 5,
  /** Golden bamboo makes snow grow this many times faster, for a while. */
  goldenGrowth: 3,
  /** How long it lasts, counted only while rolling. */
  goldenSeconds: 6,
  /** Distance from the panda's centre at which bamboo is caught. */
  bambooReach: 44,
  /** How close a rock gets to the panda's centre line before it counts. */
  rockReach: 14,
  /** The panda can roll this far past the lip of a gap before it falls. */
  gapGrace: 12,
  /** How the slope is laid out. Pairs run from the start to full difficulty. */
  course: {
    /** The slope is generated this far ahead and kept this far behind. */
    ahead: 2400,
    behind: 1000,
    /** Seconds of clear rolling before the first hazard. */
    firstHazardSeconds: 3.5,
    /** Seconds to roll between the longest possible landing and a hazard. */
    recoverySeconds: [0.9, 0.5],
    /** Up to this many extra seconds, chosen at random. */
    slackSeconds: [2, 0.9],
    gapChance: [0.15, 0.25],
    /** Length of each zone. They repeat in the order of `ZONES`. */
    zoneLength: 5000,
    /** Gap width in seconds of travel. */
    gapSeconds: [0.22, 0.34],
    rockWidth: [30, 50],
    /** Shortest rock, and the tallest at the start and at full difficulty. */
    minRockHeight: 16,
    maxRockHeight: [40, 60],
    /** Chance of bamboo above a hazard, and in the clear before one. */
    bambooOverHazardChance: 0.4,
    bambooInClearChance: 0.35,
    /** How often a zone has gaps and bamboo, as a multiple of the usual. */
    zones: {
      slopes: { gaps: 1, bamboo: 1 },
      grove: { gaps: 1, bamboo: 2.2 },
      boulders: { gaps: 0.25, bamboo: 0.8 },
      crevasses: { gaps: 3, bamboo: 1 },
    },
    bambooHeight: [90, 150],
    /** Chance that a bamboo shoot is golden, and where that starts. */
    goldenChance: 0.12,
    goldenFrom: 3000,
  },
} as const;
