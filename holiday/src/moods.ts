export type Landmark = 'tree' | 'church' | 'star' | 'belfry' | 'menorah' | 'clock';

/** The weather and view for a song. */
export interface Mood {
  readonly sky: readonly [string, string, string];
  readonly hills: readonly [string, string];
  /** Moonlight laid over the houses. */
  readonly shade: string;
  readonly snow: string;
  readonly ice: string;
  readonly landmark: Landmark;
  /** Flakes, from 0 for a clear night to 1 for a blizzard, and their drift. */
  readonly flakes: number;
  readonly wind: number;
  readonly aurora?: boolean;
  readonly fireworks?: boolean;
}

export const MOODS: readonly Mood[] = [
  { sky: ['#0d3b40', '#2b7a74', '#f0b48a'], hills: ['#1f5f5f', '#174a4d'], shade: 'rgba(13,50,60,.22)', snow: '#eaf4ee', ice: '#79aeb0', landmark: 'tree', flakes: 0.4, wind: 0.25 },
  { sky: ['#0a1730', '#1c3a63', '#6f8fb0'], hills: ['#1a3355', '#122744'], shade: 'rgba(10,24,60,.4)', snow: '#d9e6f5', ice: '#5f83a8', landmark: 'church', flakes: 0.22, wind: 0.05 },
  { sky: ['#0b2c2a', '#14564a', '#7fc0a0'], hills: ['#12473f', '#0d3732'], shade: 'rgba(8,46,48,.32)', snow: '#e2f3ea', ice: '#66a596', landmark: 'tree', flakes: 0.25, wind: 0.1, aurora: true },
  { sky: ['#3b1f4a', '#93436a', '#f3a27c'], hills: ['#5e3160', '#46254f'], shade: 'rgba(60,24,70,.26)', snow: '#fbeeee', ice: '#b98aa5', landmark: 'tree', flakes: 0.4, wind: 0.2 },
  { sky: ['#0c1526', '#293a55', '#a98a6d'], hills: ['#26344b', '#1a263a'], shade: 'rgba(12,20,44,.4)', snow: '#e3e6ee', ice: '#71819c', landmark: 'star', flakes: 0.18, wind: 0.08 },
  { sky: ['#24333f', '#50697a', '#a9bcc6'], hills: ['#48606f', '#374c5a'], shade: 'rgba(36,56,72,.36)', snow: '#eef4f8', ice: '#8ba3b1', landmark: 'belfry', flakes: 1, wind: 1 },
  { sky: ['#0c1c4a', '#2447a0', '#a6c4ee'], hills: ['#1d3b86', '#142c68'], shade: 'rgba(12,30,90,.32)', snow: '#e8f0fd', ice: '#6e93cf', landmark: 'menorah', flakes: 0.25, wind: 0.1 },
  { sky: ['#120f24', '#33234f', '#8a4a6b'], hills: ['#2b2145', '#1e1734'], shade: 'rgba(20,14,48,.38)', snow: '#e6e0f0', ice: '#71628f', landmark: 'clock', flakes: 0.12, wind: 0.05, fireworks: true },
];
