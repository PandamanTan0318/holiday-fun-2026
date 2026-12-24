import { describe, expect, it } from 'vitest';
import { fromLink, toLink } from '../../shoebox-winter/src/link';
import { build, SCENES } from '../../shoebox-winter/src/scenes';
import { pack, unpack } from '../../shoebox-winter/src/store';

describe('a box by link', () => {
  it.each(SCENES.map(({ id }) => id))('brings %s back as it was', async (id) => {
    const world = build(id, 5);
    for (let i = 0; i < 300; i++) world.step();
    const box = pack(world);
    const code = await toLink(box);
    expect(code).toMatch(/^z[\w-]+$/);
    // Some places cut off long addresses.
    expect(code.length).toBeLessThan(8000);
    expect(await fromLink(code)).toBe(box);
    expect(unpack(await fromLink(code), 1)).not.toBeNull();
  });

  it('turns down links that are cut short, mistyped or far too long', async () => {
    const code = await toLink(pack(build('valley', 5)));
    expect(await fromLink('')).toBeNull();
    expect(await fromLink('z%%%')).toBeNull();
    expect(await fromLink(code.slice(0, code.length / 2))).toBeNull();
    expect(await fromLink('q' + code.slice(1))).toBeNull();
    expect(await fromLink(await toLink('n'.repeat(300_000)))).toBeNull();
  });

  it('reads the plain kind, from browsers that cannot squeeze', async () => {
    expect(await fromLink('p' + btoa('{"cells":""}'))).toBe('{"cells":""}');
  });
});
