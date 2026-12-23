import { describe, expect, it } from 'vitest';
import { Transport } from '../../holiday/src/transport';

const stepsOf = (due: { step: number }[]): number[] => due.map(({ step }) => step);

describe('the sleigh', () => {
  it('stands still until it is played', () => {
    const transport = new Transport(120, 6);
    expect(transport.position(99)).toBe(6);
    expect(transport.due(99, 10)).toEqual([]);
  });

  it('hands out each step once, on time', () => {
    const transport = new Transport(120); // A quarter of a second to a step.
    transport.play(10, 0);
    expect(transport.due(10, 0.6)).toEqual([{ step: 0, time: 10 }, { step: 1, time: 10.25 }, { step: 2, time: 10.5 }]);
    expect(transport.due(10.1, 0.5)).toEqual([]);
    expect(stepsOf(transport.due(10.5, 0.3))).toEqual([3]);
    expect(transport.position(10.5)).toBeCloseTo(2);
  });

  it('picks up where it paused, without repeating a step', () => {
    const transport = new Transport(120);
    transport.play(0, 0);
    transport.due(0.6, 0);
    transport.pause(0.6);
    expect(transport.position(50)).toBeCloseTo(2.4);
    transport.play(50, 0);
    const [next] = transport.due(50, 0.2);
    expect(next?.step).toBe(3);
    expect(next?.time).toBeCloseTo(50.15);
  });

  it('keeps its place when the speed changes', () => {
    const transport = new Transport(120);
    transport.play(0, 0);
    transport.due(1, 0.01);
    transport.setTempo(1, 60);
    expect(transport.position(1)).toBeCloseTo(4);
    expect(transport.position(2)).toBeCloseTo(6);
    expect(transport.due(1, 0.6)).toEqual([{ step: 5, time: 1.5 }]);
  });

  it('skips what it missed after a long stall', () => {
    const transport = new Transport(120);
    transport.play(0, 0);
    expect(stepsOf(transport.due(60, 0.1))).toEqual([240]);
  });
});
