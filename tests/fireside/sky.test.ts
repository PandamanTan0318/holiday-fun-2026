import { describe, expect, it } from 'vitest';
import { hourOf, outsideAt } from '../../fireside/src/sky';

describe('the sky outside the window', () => {
  it('is dark at night, light by day and in between at dawn and dusk', () => {
    for (const hour of [0, 3, 6, 18, 21, 23.99]) expect(outsideAt(hour)).toEqual({ top: 'rgb(20 42 94)', bottom: 'rgb(90 127 184)', light: 0 });
    for (const hour of [9.5, 12, 14.9]) expect(outsideAt(hour).light).toBe(1);
    for (const hour of [7.7, 16.6]) expect(outsideAt(hour).light).toBeCloseTo(0.5);
  });

  it('never jumps', () => {
    for (let hour = 0; hour < 23.95; hour += 0.05) expect(Math.abs(outsideAt(hour + 0.05).light - outsideAt(hour).light)).toBeLessThan(0.05);
  });

  it('reads the hour off a clock', () => {
    expect(hourOf(new Date(2026, 11, 24, 16, 30))).toBe(16.5);
  });
});
