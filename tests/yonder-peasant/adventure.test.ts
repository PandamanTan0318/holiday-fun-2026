import { describe, expect, it } from 'vitest';
import { GOALS, hint } from '../../yonder-peasant/src/hints';
import { offers, opening, play, type Line } from '../../yonder-peasant/src/play';
import { readTape } from '../../yonder-peasant/src/store';
import { match, nearest, parse, split } from '../../yonder-peasant/src/words';
import { BY_ID, MOST, ROOMS, START, THINGS, here, score, type RoomId, type State } from '../../yonder-peasant/src/world';
import { CURES, obey } from './robot';

const run = (state: State, ...lines: string[]): State => lines.reduce((now, line) => play(now, line).state, state);
const said = (state: State, line: string): string => play(state, line).lines.map(({ text }) => text).join(' ');
const at = (room: RoomId, more: Partial<State> = {}): State => ({ ...START, at: room, seen: [...new Set([...START.seen, room])], ...more });
const pressable = (lines: readonly Line[]): string[] => lines.flatMap(({ text }) => [...text.matchAll(/\{([^}|]+)(?:\|([^}]+))?\}/g)].map((found) => (found[2] ?? found[1])!));
/** The same every time. */
function dice(seed: number): () => number {
  let x = seed * 2654435761 + 1;
  return () => {
    x = Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9;
    x ^= x >>> 13;
    return (x >>> 0) / 2 ** 32;
  };
}

describe('the whole story', () => {
  it('is worth a hundred', () => expect(MOST).toBe(100));

  it('ends with every point for somebody who does what the minstrel says', () => {
    const { state, stuck } = obey(START);
    expect(stuck).toBeNull();
    expect(state.end).toBe('dine');
    expect(score(state)).toBe(100);
  });

  it('can be finished by pressing and never typing', () => {
    let state = START;
    let lines: readonly Line[] = opening();
    const press = (want: string): void => {
      const words = [...pressable(lines), ...state.held, ...pressable([{ kind: 'text', text: ROOMS[state.at].look(state) }])];
      expect(words.flatMap((word) => offers(state, word)), `${want} in ${state.at}`).toContain(want);
      const turn = play(state, want);
      state = turn.state;
      lines = turn.lines;
    };
    const go = (...ways: string[]): void => ways.forEach((way) => ({ state, lines } = play(state, way)));
    press('look out of the window'); press('take the cushion'); press('take the penny');
    go('up'); press('take the boots'); go('down');
    press('show the boots to the King');
    go('down'); press('take the letters'); press('read the letters'); go('up'); press('show the letters to the King');
    go('down', 'east'); press('take the candle'); go('west', 'south', 'east');
    press('put the cushion next to the cat'); press('take the pine logs'); press('take the cat');
    go('west', 'north'); press('give the cat to Boleslav');
    go('west'); press('thank the cook'); go('down'); press('thaw the tap'); press('fill the jug');
    go('up', 'east', 'up');
    expect(state.flags).toContain('out');
    go('down', 'south', 'south'); press('show the penny to the porter');
    go('south'); press('tread in the footsteps'); press('throw a log'); go('south');
    press('look at the snow'); press('follow the twigs'); go('east'); press('scrape the sign'); press('knock on the door');
    press('put the logs on the fire'); press('put the pie on the table'); press('put the wine on the table');
    press('ask the peasant his name'); press('give the orange to Stephen'); press('sing happy birthday'); press('tell the King his name');
    expect(state.end).toBe('dine');
    expect(score(state)).toBe(100);
  });

  it('cannot be got stuck in, whatever is pressed first', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const roll = dice(seed);
      let state = START;
      for (let i = 0; i < seed * 2; i++) {
        const things = here(state);
        const lines = roll() < 0.35 ? Object.keys(ROOMS[state.at].ways) : offers(state, things[Math.floor(roll() * things.length)]!.id);
        const before = state;
        state = play(state, lines[Math.floor(roll() * lines.length)] ?? 'wait').state;
        if (state.end) state = before;
      }
      const { state: after, stuck, typed } = obey(state);
      expect(stuck, `seed ${seed}: ${typed.slice(-6).join(', ')} at ${after.at}`).toBeNull();
      expect(after.end).toBe('dine');
    }
  });

  it('has a cure for every hint', () => expect(GOALS.map(({ id }) => id).sort()).toEqual(Object.keys(CURES).sort()));

  it('gets plainer hints when asked again, and starts again when things have moved on', () => {
    const first = play(START, 'hint');
    expect(first.lines[0]!.text).toContain('looked OUT');
    const second = play(first.state, 'hint');
    const third = play(second.state, 'hint');
    expect(third.lines[0]!.text).toContain('LOOK OUT OF THE WINDOW');
    expect(third.state.turns).toBe(0);
    expect(hint(run(third.state, 'look out')).next).toEqual({ about: 'cushion', step: 0 });
  });

  it('has a sadder end for going to bed, which can be taken back', () => {
    const slept = play(START, 'go to bed');
    expect(slept.state.end).toBe('bed');
    expect(slept.lines.at(-1)!.text).toContain('undo');
    expect(said(slept.state, 'look')).toContain('That was the end');
    expect(play(slept.state, 'undo').aside).toBe('undo');
  });

  it('notices when you know the answer already', () => {
    expect(said(START, 'tell the king it is stephen')).toContain('How can you possibly know');
    expect(said(START, 'stephen')).not.toContain('don’t know the word');
  });
});

describe('the words', () => {
  it('only ever offers to press things that are there', () => {
    const bad: string[] = [];
    const seenAll: State[] = [];
    let state = START;
    for (const line of obey(START).typed) {
      const turn = play(state, line);
      state = turn.state;
      seenAll.push(state);
      for (const word of pressable(turn.lines)) if (!state.end && offers(state, word).length === 0) bad.push(`${word} after ${line} in ${state.at}`);
    }
    for (const one of seenAll)
      for (const thing of here(one))
        for (const line of ['look at', 'take', 'talk to', 'push', 'open', 'hug', 'eat', 'hit'].map((verb) => `${verb} ${thing.names[0]}`)) {
          const turn = play(one, line);
          if (turn.lines.length === 0 || turn.lines.some(({ text }) => !text || /undefined|\bthe the\b/.test(text))) bad.push(`${line} in ${one.at}`);
          for (const word of pressable(turn.lines)) if (!turn.state.end && offers(turn.state, word).length === 0) bad.push(`${word} after ${line} in ${turn.state.at}`);
        }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('only offers lines that it understands', () => {
    const bad: string[] = [];
    let state = START;
    for (const line of obey(START).typed) {
      state = play(state, line).state;
      if (state.end) break;
      for (const thing of here(state))
        for (const offer of offers(state, thing.id)) {
          const text = said(state, offer);
          if (/don’t know the word|can’t see any|You’re not sure what|Pardon|What do you want|presumably|haven’t got|to whom/.test(text)) bad.push(`${offer} in ${state.at}: ${text}`);
        }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it.each([
    ['take the cushion', 'take', 'cushion'], ['pick the cushion up', 'take', 'cushion'], ['pick up cushion', 'take', 'cushion'], ['x window', 'examine', 'window'], ['GET CUSHION!!', 'take', 'cushion'],
    ['put slippers on', 'wear', 'slippers'], ['blow the candle out', 'snuff', 'candle'], ['look out of the window', 'lookout', 'window'], ['cushion', 'examine', 'cushion'], ['St. Stephen', 'examine', 'saint stephen'],
  ])('reads “%s”', (typed, act, one) => {
    const asked = parse(typed);
    expect(asked).toMatchObject({ command: { act, one } });
  });

  it('forgives a slip and owns up to a word it does not have', () => {
    expect(nearest('cushoin')).toBe('cushion');
    expect(said(START, 'take cushoin')).toContain('(cushion, presumably)');
    expect(run(START, 'take cushoin').held).toEqual(['cushion']);
    expect(said(START, 'take helicopter')).toContain('I don’t know the word “helicopter”');
    for (const word of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) expect(said(START, word)).not.toContain('undefined');
  });

  it('does several things in one go', () => {
    expect(split('take the cushion and the penny, then go down')).toEqual(['take the cushion and the penny', 'go down']);
    expect(split('look out, take cushion and go down. east')).toEqual(['look out', 'take cushion', 'go down', 'east']);
    const state = run(START, 'take the cushion and the penny then down');
    expect(state.held).toEqual(['cushion', 'penny']);
    expect(state.at).toBe('hall');
  });

  it('knows what “it” is, and can be handed things either way round', () => {
    expect(run(START, 'look at cushion', 'take it').held).toEqual(['cushion']);
    const ready = at('solar', { held: ['boots'] });
    for (const line of ['give boots to king', 'give the king the boots', 'give king boots', 'hand the boots to him', 'give them to him', 'give him the boots', 'give it to him', 'show boots to the king']) expect(run({ ...ready, him: 'king', it: 'boots' }, line).flags, line).toContain('bootsOn');
  });

  it('knows the other ways of putting it', () => {
    const cook = at('kitchen');
    for (const line of ['thank cook', 'say thank you', 'thank you', 'say thank you to the cook', 'tell cook thank you', 'thank the cook for the dinner', 'praise the cook', 'thanks', 'compliment cook', 'give thanks to the cook', 'say thank you for the dinner', 'say well done', 'tell the cook it was lovely', 'tell cook dinner was delicious', 'praise the pie', 'thank her', 'tell her thank you']) expect(run(cook, line).held, line).toContain('pie');
    const hut = at('hut', { flags: ['told', 'out', 'open', 'treading', 'wolf', 'fire', 'pieDown', 'wineDown'], gone: ['boots', 'pie', 'jug', 'logs'] });
    for (const line of ['ask peasant his name', 'ask him his name', 'ask peasant about his name', 'ask what his name is', 'ask name', 'what is his name', 'whats your name', 'ask him who he is', 'ask man for name']) expect(run({ ...hut, it: 'peasant', him: 'king' }, line).flags, line).toContain('name');
    const known = { ...hut, flags: [...hut.flags, 'name' as const] };
    for (const line of ['tell king his name', 'tell king stephen', 'stephen', 'his name is stephen', 'this is stephen', 'he is Stephen!', 'Sire, this is Stephen', 'call him stephen', 'say his name', 'answer the king', 'tell king the answer', 'tell him his name', 'say stephen', 'answer stephen', 'tell the king that he is stephen', 'introduce stephen to the king', 'introduce him', 'tell king about stephen', 'say stephen to king', 'tell him stephen']) expect(run({ ...known, him: 'peasant' }, line).end, line).toBe('dine');
    const deep = at('deep', { flags: ['told', 'out', 'open'] });
    for (const line of ['tread in footsteps', 'follow king', 'follow him', 'step in the footprints', 'walk in his footsteps', 'mark my footsteps', 'follow the footprints', 'use footsteps', 'tread in the king’s footsteps', 'step in the king’s footprints', 'Mark my footsteps, good my page', 'walk in the footsteps', 'walk behind the king', 'tread in them', 'go in the king’s footsteps']) expect(run({ ...deep, him: 'king' }, line).at, line).toBe('crisp');
    const cellar = at('cellar', { held: ['jug', 'candle'], flags: ['light'] });
    for (const line of ['thaw tap', 'melt the ice with the candle', 'use candle on tap', 'hold candle under tap', 'warm tap with candle', 'put candle under tap']) expect(run(cellar, line).flags, line).toContain('thawed');
    for (const line of ['fill jug', 'take wine', 'put jug under tap', 'put wine in jug', 'use jug on tap', 'fill jug with wine', 'fill the jug from the barrel', 'pour wine into jug', 'turn on tap']) expect(run({ ...cellar, flags: ['light', 'thawed'] }, line).flags, line).toContain('full');
  });

  it('keeps nouns apart', () => {
    expect(match('king', here(START))?.id).toBe('king');
    expect(new Set(THINGS.map(({ id }) => id)).size).toBe(THINGS.length);
    expect(BY_ID.size).toBe(THINGS.length);
  });
});

describe('the snow', () => {
  const deep = at('deep', { flags: ['told', 'out', 'open'], seen: ['solar', 'gate', 'deep'] });
  it('never kills anybody', () => {
    let state = deep;
    for (let i = 0; i < 5; i++) state = play(state, 'south').state;
    expect(state).toMatchObject({ at: 'gate', cold: 0, end: null });
  });
  it('is warm in his footsteps', () => expect(run(deep, 'tread in footsteps')).toMatchObject({ at: 'crisp' }));
});

describe('the tape', () => {
  it('comes back as it was', () => {
    const state = { ...run(START, 'look out', 'take cushion', 'down'), hint: null, it: null };
    expect(readTape(JSON.stringify({ state, best: 8, ends: ['bed'] }))).toEqual({ state, best: 8, ends: ['bed'] });
  });
  it.each([null, '', '7', '[]', '{"state":{"at":"moon"}}', '{"state":{"at":"solar","held":["x"]}}', '{"best":-1,"ends":"x"}'])('shrugs at %s', (text) => {
    expect(readTape(text)).toEqual({ state: null, best: 0, ends: [] });
  });
});

describe('what the bug hunt found', () => {
  const hut = at('hut', { held: ['pie', 'logs', 'jug'], flags: ['told', 'bootsOn', 'out', 'open', 'treading', 'wolf', 'full'], gone: ['boots', 'cushion', 'penny'], seen: Object.keys(ROOMS) as RoomId[] });
  it.each(['go to the king', 'walk to king', 'go to king'])('stays with him for “%s”', (line) => expect(run(hut, line).at).toBe('hut'));
  it('puts several things in several places', () => expect(run(hut, 'put logs on fire and pie on table and wine on table').flags).toEqual(expect.arrayContaining(['fire', 'pieDown', 'wineDown'])));
  it('leaves things rather than leaving', () => expect(run(hut, 'leave pie on table')).toMatchObject({ at: 'hut', flags: expect.arrayContaining(['pieDown']) as string[] }));
  it.each(['make a fire', 'build a fire', 'light the fire'])('lights it for “%s”', (line) => expect(run(hut, line).flags).toContain('fire'));
  it('does not say that he has not said', () => expect(said({ ...hut, flags: [...hut.flags, 'name'] }, 'talk to stephen')).not.toContain('hasn’t said'));

  it('does not put on his boots and go before he has been told about anybody', () => {
    const ready = at('solar', { held: ['boots', 'pie', 'jug', 'logs'], flags: ['full'] });
    const booted = run(ready, 'give boots to king');
    expect(booted.flags).toEqual(['full', 'bootsOn']);
    expect(run(booted, 'look out')).toMatchObject({ flags: expect.arrayContaining(['told', 'out']) as string[], points: ['boots', 'told'] });
  });
  it('still shows the penny once he is up', () => expect(ROOMS.solar.look(at('solar', { flags: ['out', 'bootsOn', 'told'], gone: ['cushion', 'boots'] }))).toContain('{penny}'));
  it.each([['go down the stairs', 'hall'], ['down to the hall', 'hall'], ['go down to the hall', 'hall'], ['go to hall', 'hall'], ['go up the steps', 'battlements']])('goes the right way for “%s”', (line, to) => expect(run(START, line).at).toBe(to));
  it.each(['go through the gate', 'enter gate', 'out', 'go to the deep'])('goes through the gate for “%s”', (line) => {
    expect(run(at('gate', { flags: ['told', 'out', 'open'] }), line).at).toBe('deep');
    expect(run(at('gate'), line).at).toBe('gate');
  });
  it('scrapes the sign however it is put', () => {
    for (const line of ['wipe the sign with my sleeve', 'scrape the frost off the sign', 'clean sign', 'rub frost']) expect(run(at('fountain'), line).flags, line).toContain('sign');
  });
  it('makes the cat comfortable however it is put', () => {
    for (const line of ['put cushion on floor', 'put cushion beside cat', 'drop cushion', 'give cushion to cat', 'leave cushion', 'put cushion down', 'put cushion on logs']) expect(run(at('woodshed', { held: ['cushion'] }), line).flags, line).toContain('cushioned');
  });
  it('plays fetch', () => {
    for (const line of ['play fetch', 'throw log', 'throw a log for the wolf', 'throw stick', 'play with the wolf', 'give log to wolf', 'throw logs at wolf']) expect(run(at('crisp', { held: ['logs'], flags: ['out', 'treading', 'told', 'open'] }), line).flags, line).toContain('wolf');
  });
  it('does not correct a word that it has said itself', () => {
    for (const word of ['pear', 'bread', 'beard', 'lamb', 'bucket', 'floor']) expect(said(START, `look at ${word}`)).not.toMatch(/presumably|don’t know the word/);
    expect(said(at('chapel'), 'look at St. Stephen')).toContain('26 DECEMBER');
  });
  it('will not have anybody asleep in a verse', () => {
    expect(run(hut, 'sleep').end).toBeNull();
    expect(run(at('courtyard'), 'sleep').end).toBeNull();
    expect(run(at('hall'), 'sleep').end).toBe('bed');
  });
});

describe('what the second bug hunt found', () => {
  const served = at('hut', { flags: ['told', 'bootsOn', 'out', 'open', 'treading', 'wolf', 'full', 'pieDown', 'wineDown', 'fire'], held: ['orange'], gone: ['boots', 'cushion', 'penny', 'pie', 'jug', 'logs'] });
  const known: State = { ...served, flags: [...served.flags, 'name'] };
  it.each(['tell stephen happy birthday', 'say hello to stephen', 'say goodbye stephen', 'tell stephen a joke', 'introduce myself', 'introduce the wolf', 'talk to stephen', 'look at stephen', 'hug stephen'])('does not end at “%s”', (line) => expect(run(known, line).end).toBeNull());
  it.each(['happy birthday', 'say happy birthday', 'say happy birthday to him', 'wish him a happy birthday', 'tell him happy birthday', 'sing happy birthday to him', 'sing happy birthday'])('sings for “%s”', (line) => expect(run(served, line).points).toContain('sung'));
  it.each(['who are you', 'who is he', 'who is that', 'say what is your name', 'say who are you', 'ask peasant who he is', 'ask his name'])('asks for “%s”', (line) => expect(run(served, line).flags).toContain('name'));
  it.each(['say hello to peasant', 'ask him if he is happy', 'ask peasant if he wants pie', 'talk to him', 'ask peasant about the castle'])('does not give the name away for “%s”', (line) => expect(run(served, line).flags).not.toContain('name'));
  it('remembers what is in the hand from room to room', () => {
    expect(run(START, 'up', 'take boots', 'down', 'give them to him').flags).toContain('bootsOn');
    expect(run(at('hall'), 'take letters', 'up', 'show them to him').flags).toContain('shown');
  });
  it('walks up to people without going upstairs', () => {
    for (const [room, line] of [['hall', 'go up to boleslav'], ['hall', 'walk up to the minstrel'], ['solar', 'go up to the window'], ['solar', 'climb out of the window'], ['kitchen', 'walk up to the cook']] as const) expect(run(at(room), line).at, line).toBe(room);
    for (const line of ['go up the stairs', 'climb stairs', 'climb up', 'upstairs', 'go up to the battlements', 'climb']) expect(run(START, line).at, line).toBe('battlements');
  });
  it('lights things after other things', () => expect(run({ ...served, held: ['logs'], gone: [], flags: ['told', 'out'] }, 'sit down and light the fire').flags).toContain('fire'));
  it('gives several things to one person', () => {
    const state = run(at('hut', { flags: ['told', 'out', 'full'], held: ['pie', 'jug', 'orange'] }), 'give him the pie and the orange');
    expect(state.flags).toEqual(expect.arrayContaining(['pieDown', 'orange']));
  });
  it('knows who is meant when it is obvious', () => {
    expect(run(at('gate', { flags: ['told', 'out'], held: ['penny'] }), 'show penny').flags).toContain('open');
    expect(run(served, 'give orange').flags).toContain('orange');
  });
  it.each(['tell cook not good', 'say that was not very nice', 'tell cook that the king wants the best wine'])('is not thanks: “%s”', (line) => expect(run(at('kitchen'), line).held).toEqual([]));
  it('lets you not know', () => expect(said(START, 'I don’t know')).toContain('Nor do I'));
  it('treads and scrapes in still more ways', () => {
    for (const line of ['climb into the footsteps', 'get in footsteps', 'south in the footsteps', 'go south in the footsteps']) expect(run(at('deep', { flags: ['told', 'out', 'open'] }), line).at, line).toBe('crisp');
    for (const line of ['remove frost from sign', 'scrape ice']) expect(run(at('fountain'), line).flags, line).toContain('sign');
    for (const line of ['set the cushion down', 'lay cushion down', 'set down cushion']) expect(run(at('woodshed', { held: ['cushion'] }), line).flags, line).toContain('cushioned');
  });
});
