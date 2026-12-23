import { describe, expect, it } from 'vitest';
import { CONFIG, createGame, zoneAt } from '../core';
import { HILL_SPEED, zoneOnHills } from './scenery';
import { spectatorAt } from './spectators';
import { rushFor, tensionFor } from './tension';

describe('tensionFor', () => {
  it('builds only once the snowball is big, and only while rolling', () => {
    const at = (share: number) => tensionFor({ ...createGame(), snow: CONFIG.maxSnow * share });
    expect(at(0.5)).toBe(0);
    expect(at(0.9)).toBeGreaterThan(at(0.7));
    expect(at(1)).toBeCloseTo(1);
    expect(tensionFor({ ...createGame(), phase: 'airborne', snow: CONFIG.maxSnow })).toBe(0);
  });
});

describe('rushFor', () => {
  it('runs from the starting speed to the top speed', () => {
    expect(rushFor({ ...createGame(), speed: CONFIG.speed })).toBe(0);
    expect(rushFor({ ...createGame(), speed: CONFIG.topSpeed })).toBe(1);
  });
});

describe('spectatorAt', () => {
  it('puts both kinds on the hill and leaves most places empty', () => {
    const places = Array.from({ length: 300 }, (_, i) => spectatorAt(i));
    expect(places).toContain('cub');
    expect(places).toContain('snowman');
    expect(places.filter((kind) => kind === null).length).toBeGreaterThan(150);
  });
});

describe('zoneOnHills', () => {
  it('shows the current zone in the middle of the view', () => {
    const width = 800;
    const { zoneLength } = CONFIG.course;
    for (let zone = 1; zone < 5; zone++) {
      const distance = zoneLength * (zone + 0.5);
      const middle = distance * HILL_SPEED + width / 2;
      expect(zoneOnHills(middle, width)).toBe(zoneAt(distance));
    }
  });
});
