import { describe, expect, it } from 'vitest';
import { answerTo, FISH, fishOf, lineFor, LINES, RELICS } from '../../fishful/src/fish';
import { EARSHOT, Lake, WARNING, type Event } from '../../fishful/src/lake';
import { choirNote, EMPTY, readBook, withOne } from '../../fishful/src/store';

const TICK = 1 / 60;
function dice(seed = 1): () => number {
  let a = seed;
  return () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
}
/** Everything that's said while it goes on. */
function wait(lake: Lake, seconds: number, each: () => void = () => undefined): Event[] {
  const out: Event[] = [];
  for (let t = 0; t < seconds; t += TICK) {
    each();
    lake.tick(TICK);
    out.push(...lake.said.splice(0));
  }
  return out;
}
const kinds = (said: readonly Event[]) => said.map(({ kind }) => kind);
/** A lake with everybody found who's higher up than `id`. */
function above(id: string): Lake {
  const at = FISH.findIndex((each) => each.id === id);
  const lake = new Lake(at, FISH.slice(0, at).map((each) => each.id), RELICS.map((each) => each.id), dice());
  lake.hook = fishOf(id).depth;
  return lake;
}
const careful = (lake: Lake) => () => {
  const { fight } = lake;
  lake.reeling = !!fight && fight.turn % 2 === 0 && fight.left > WARNING / 2;
};

describe('who’s in the lake', () => {
  it('has four to a part, deeper and deeper, each within the line that’s out by then', () => {
    expect(FISH).toHaveLength(16);
    FISH.forEach(({ depth, part }, i) => {
      expect(part).toBe(['soprano', 'alto', 'tenor', 'bass'][Math.floor(i / 4)]);
      expect(depth).toBeLessThan(lineFor(i) - 1);
      if (i) expect(depth).toBeGreaterThan(FISH[i - 1]!.depth);
    });
    expect(lineFor(16)).toBe(LINES[3]);
  });
  it('gives everybody fussy something to say about it', () => {
    for (const { fuss, huff, call, id } of FISH) {
      expect(!!huff, id).toBe(fuss !== 'same');
      if (fuss !== 'same') expect(answerTo({ call, fuss }).join(''), id).not.toBe(call.join(''));
      if (fuss === 'higher') expect(Math.max(...call), id).toBeLessThan(4);
    }
  });
  it('never has two within earshot who’d come to the same thing, or to part of it', () => {
    for (const one of FISH)
      for (const two of FISH) {
        if (one === two || Math.abs(one.depth - two.depth) > EARSHOT * 2 + 1) continue;
        expect(answerTo(one).join('').includes(answerTo(two).join('')), `${two.id} would come to ${one.id}'s`).toBe(false);
      }
  });
  it('keeps the relics where the line will get to them', () => {
    for (const { depth } of RELICS) expect(depth).toBeLessThan(LINES[3]);
  });
});
describe('fishing', () => {
  it.each(FISH.map(({ id }) => [id]))('%s can be heard, sung to and brought up', (id) => {
    const lake = above(id);
    const calls = wait(lake, 25);
    expect(calls.filter((each) => each.kind === 'note' && each.from === id).slice(0, fishOf(id).call.length).map((each) => each.kind === 'note' && each.note)).toEqual(fishOf(id).call);
    const said: Event[] = [];
    for (const note of answerTo(fishOf(id))) {
      lake.hum(note);
      said.push(...wait(lake, 0.3, careful(lake)));
    }
    said.push(...wait(lake, 45, careful(lake)));
    expect(kinds(said)).toContain('hooked');
    expect(kinds(said)).not.toContain('snap');
    expect(kinds(said)).toContain('landed');
    expect(lake.swimmers.some(({ fish }) => fish.id === id)).toBe(false);
  });
  it('says how it’s liked when it’s sung just as it was', () => {
    for (const { id, call } of FISH.filter((each) => each.fuss !== 'same')) {
      const lake = above(id);
      const said: Event[] = [];
      for (const note of call) {
        lake.hum(note);
        said.push(...wait(lake, 0.3));
      }
      said.push(...wait(lake, 1.6));
      expect(kinds(said), id).not.toContain('coming');
      expect(said, id).toContainEqual({ kind: 'huff', from: id });
    }
  });
  it('takes a tune after a pause for a new one, unless it’s all slow', () => {
    const lake = new Lake(4, ['minnie', 'prickett', 'fairground', 'iris'], RELICS.map(({ id }) => id));
    lake.hook = 17.5;
    const said: Event[] = [];
    const sing = (notes: readonly number[], gap: number) => {
      for (const note of notes) {
        lake.hum(note as 0);
        said.push(...wait(lake, gap));
      }
    };
    // Doreen’s, the wrong way round for her, and then Miss Pugh’s, which begins with what Doreen would like.
    sing([2, 1, 0], 0.3);
    wait(lake, 3);
    sing([1, 2], 0.3);
    expect(kinds(said)).not.toContain('coming');
    wait(lake, 6);
    sing([1, 2, 1], 2);
    expect(said).toContainEqual({ kind: 'coming', from: 'perch' });
  });
  it('breaks if it’s wound in regardless, and they come round after a sulk', () => {
    const lake = above('pike');
    for (const note of answerTo(fishOf('pike'))) lake.hum(note);
    const said = wait(lake, 20, () => (lake.reeling = true));
    expect(kinds(said)).toContain('snap');
    lake.reeling = false;
    wait(lake, 8);
    expect(lake.swimmers.find(({ fish }) => fish.id === 'pike')!.mood).toBe('about');
  });
  it('can’t be heard from far off', () => {
    const lake = above('minnie');
    lake.hook = 13;
    for (const note of answerTo(fishOf('minnie'))) lake.hum(note);
    expect(kinds(lake.said)).not.toContain('coming');
  });
  it('stops at the end of the line, and says so once', () => {
    const lake = new Lake(0, [], RELICS.map((each) => each.id), dice());
    lake.going = 1;
    const said = wait(lake, 4);
    expect(lake.hook).toBe(LINES[0]);
    expect(kinds(said).filter((kind) => kind === 'end')).toHaveLength(1);
  });
  it('hooks whatever’s in the way', () => {
    const lake = new Lake(0, [], [], dice());
    lake.going = 1;
    expect(wait(lake, 3)).toContainEqual({ kind: 'relic', relic: 'board' });
    expect(lake.going).toBe(0);
    expect(lake.relics).toHaveLength(RELICS.length - 1);
  });
});
describe('the choir book', () => {
  it('starts empty, whatever’s in there', () => {
    for (const text of [null, 'x', '4', '{}', '{"choir":[1,"nobody"],"sung":true}']) expect(readBook(text)).toEqual(EMPTY);
  });
  it('is kept', () => {
    const book = { choir: FISH.map(({ id }) => id), heard: ['eel'], fussed: [], relics: ['bell'], sung: true };
    expect(readBook(JSON.stringify(book))).toEqual(book);
    expect(withOne(['a'], 'a')).toEqual(['a']);
  });
  it('has a line for the home page', () => {
    const all = FISH.map(({ id }) => id);
    expect(choirNote(null)).toBeNull();
    expect(choirNote(JSON.stringify({ choir: all.slice(0, 3) }))).toBe('3 of 16 in the choir');
    expect(choirNote(JSON.stringify({ choir: all }))).toContain('nearly midnight');
    expect(choirNote(JSON.stringify({ choir: all, sung: true }))).toContain('sixteen');
  });
});
