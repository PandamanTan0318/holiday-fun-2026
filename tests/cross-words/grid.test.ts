import { describe, expect, it } from 'vitest';
import { lay, rings, type Grid } from '../../cross-words/src/grid';
import { another, EXTRA, MOST, POOL, PUZZLES, spilt, story } from '../../cross-words/src/words';

/** Every run of two or more letters, whichever way it goes. */
const runs = ({ wide, high, letters }: Grid): string[] => {
  const across = Array.from({ length: high }, (_, y) => letters.slice(y * wide, (y + 1) * wide));
  const down = Array.from({ length: wide }, (_, x) => Array.from({ length: high }, (_, y) => letters[y * wide + x]!));
  return [...across, ...down].flatMap((line) => line.map((letter) => letter ?? ' ').join('').split(/ +/)).filter((run) => run.length > 1);
};
const check = (grid: Grid, words: readonly string[]): void => {
  expect(grid.wide).toBeLessThanOrEqual(MOST.wide);
  expect(grid.high).toBeLessThanOrEqual(MOST.high);
  expect(runs(grid).sort()).toEqual([...words].sort());
  for (const { cells, word } of grid.entries) expect(cells.map((at) => grid.letters[at]).join('')).toBe(word);
};

describe('the five that come under the door', () => {
  it('have every word in, and nothing else', () => {
    PUZZLES.forEach(({ clues }, i) => check(story(i).grid, clues.map(({ answer }) => answer)));
  });
  it('spell what they’re meant to, in order', () => {
    PUZZLES.forEach(({ rings: message, says }, i) => {
      const { grid, rings: all } = story(i);
      expect(all.map((at) => grid.letters[at]).join('')).toBe(message);
      expect([...all].sort((a, b) => a - b)).toEqual(all);
      expect(says.replace(/[^A-Z]/g, '')).toBe(message);
    });
  });
  it('number the squares from the top, and share one when two words start there', () => {
    for (const { grid } of PUZZLES.map((_, i) => story(i))) {
      const first = new Map(grid.entries.map(({ number, cells }) => [number, cells[0]!]));
      const all = [...first].sort(([a], [b]) => a - b);
      expect(all.map(([number]) => number)).toEqual(all.map((_, i) => i + 1));
      expect(all.map(([, at]) => at)).toEqual(all.map(([, at]) => at).sort((a, b) => a - b));
    }
  });
});
describe('clues', () => {
  it('have a gap in, and don’t give the word away', () => {
    for (const { answer, line } of [...POOL, ...PUZZLES.flatMap(({ clues }) => clues)]) {
      expect(answer).toMatch(/^[A-Z]{3,11}$/);
      expect(line).toContain('____');
      expect(line.toUpperCase()).not.toMatch(new RegExp(`\\b${answer}\\b`));
    }
  });
  it('don’t say what another one’s answer is', () => {
    for (const { clues } of PUZZLES) expect(spilt(clues)).toBe(false);
    expect(spilt([{ answer: 'PIE', who: 'nan', line: 'A ____.' }, { answer: 'CAKE', who: 'nan', line: 'Not ____. Pie.' }])).toBe(true);
  });
  it('are all different in the pool', () => {
    expect(new Set(POOL.map(({ answer }) => answer)).size).toBe(POOL.length);
  });
});
describe('one after another', () => {
  it('always works out, and is the same each time', () => {
    for (let seed = 0; seed < 120; seed += 1) {
      const { grid, clues } = another(seed * 35791397);
      check(grid, clues.map(({ answer }) => answer));
      expect(clues).toHaveLength(EXTRA);
      expect(spilt(clues)).toBe(false);
      if (seed < 5) expect(another(seed * 35791397)).toEqual({ grid, clues, rings: [] });
    }
  });
});
it('says when a message won’t go in, or words won’t', () => {
  const grid = lay(['ROBIN', 'ANGEL'], MOST, 1)!;
  expect(rings(grid, 'ZZ')).toBeNull();
  expect(lay(['ROBIN', 'CAKE'], MOST, 1)).toBeNull();
});
