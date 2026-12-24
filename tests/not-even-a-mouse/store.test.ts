import { describe, expect, it } from 'vitest';
import { ROOMS } from '../../not-even-a-mouse/src/rooms';
import { open, read, together, visited, type Saved } from '../../not-even-a-mouse/src/store';

describe('what is saved', () => {
  it.each([null, '', 'nonsense', '[]', '4', '{"attic":[]}', '{"attic":{"steps":-1}}', '{"attic":{"steps":"20"}}', '{"cellar":{"steps":20}}'])('starts afresh from %j', (text) => {
    expect(read(text)).toEqual({});
  });

  it('keeps what makes sense, and believes no record that can’t be', () => {
    expect(read('{"attic":{"steps":3,"cheese":"yes"},"study":{"steps":50,"cheese":true}}')).toEqual({ attic: { steps: 20, cheese: false }, study: { steps: 50, cheese: true } });
  });

  it('remembers the best of every visit', () => {
    let saved: Saved = visited({}, 'attic', { steps: 24, cheese: true });
    saved = visited(saved, 'attic', { steps: 20, cheese: false });
    saved = visited(saved, 'attic', { steps: 30, cheese: false });
    expect(saved).toEqual({ attic: { steps: 20, cheese: true } });
    expect(read(JSON.stringify(saved))).toEqual(saved);
  });
});

it('two tabs lose nothing of each other’s', () => {
  const [one, other] = [{ attic: { steps: 24, cheese: true }, study: { steps: 40, cheese: false } }, { attic: { steps: 20, cheese: false }, nanny: { steps: 30, cheese: false } }];
  expect(together(one, other)).toEqual({ attic: { steps: 20, cheese: true }, study: { steps: 40, cheese: false }, nanny: { steps: 30, cheese: false } });
});

it('three rooms that are not done are always open', () => {
  const which = (saved: Saved): number[] => ROOMS.flatMap((_, i) => (open(saved, i) ? [i] : []));
  expect(which({})).toEqual([0, 1, 2]);
  expect(which({ 'box-room': { steps: 20, cheese: false } })).toEqual([0, 1, 2, 3]);
  expect(which(Object.fromEntries(ROOMS.map(({ id }) => [id, { steps: 60, cheese: false }])))).toHaveLength(15);
  expect(open({}, 15)).toBe(false);
});
