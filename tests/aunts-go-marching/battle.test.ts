import { describe, expect, it } from 'vitest';
import { AUNT_IDS, AUNTS, type AuntId } from '../../aunts-go-marching/src/aunts';
import { TUNE } from '../../aunts-go-marching/src/audio';
import { BABY_HOLD, BABY_REST, Battle, EARLY, FACE, felt, rosettes, STEP, type Happening } from '../../aunts-go-marching/src/battle';
import { ACROSS, ALL_HOUSES, along, carpetOf, DOWN, HOUSES, lengthOf, parseWave, REUNION, reunionWave, type House } from '../../aunts-go-marching/src/houses';
import { at, costOfNext, THING_IDS, THINGS, type Stats } from '../../aunts-go-marching/src/things';
import { play } from './robot';

/** A plain house with a corridor straight through the middle. */
const corridor = (...waves: string[]): House => ({ ...HOUSES[0]!, id: 'test', ways: [[[-1, 4], [12, 4]]], stuff: [], things: THING_IDS, purse: 5000, tough: 1, climb: 1, waves });
function run(battle: Battle, seconds: number): Happening[] {
  const news: Happening[] = [];
  for (let i = 0; i < seconds / STEP && !battle.over; i++) {
    battle.step();
    news.push(...battle.tell());
  }
  return news;
}
const count = (news: Happening[], what: Happening['what']): number => news.filter((one) => one.what === what).length;

describe.each(ALL_HOUSES.map((house) => [house.id, house] as const))('the plan of %s', (_, house) => {
  it('has ways in from outside that all end where you are', () => {
    const [me] = house.ways.map((way) => way.at(-1)!);
    for (const way of house.ways) {
      const [x, y] = way[0]!;
      expect(x < 0 || y < 0 || x >= ACROSS || y >= DOWN).toBe(true);
      expect(way.at(-1)).toEqual(me);
      way.slice(1).forEach(([bx, by], i) => expect(way[i]![0] === bx || way[i]![1] === by).toBe(true));
      expect(along(way, lengthOf(way))).toMatchObject({ x: me![0], y: me![1] });
    }
  });

  it('keeps the furniture off the carpet, and leaves plenty of room', () => {
    const carpet = carpetOf(house);
    const spots = house.stuff.map(([, x, y]) => `${x},${y}`);
    expect(new Set(spots).size).toBe(spots.length);
    for (const spot of spots) expect(carpet.has(spot), spot).toBe(false);
    for (const [, x, y] of house.stuff) expect(x >= 0 && y >= 0 && x < ACROSS && y < DOWN).toBe(true);
  });

  it('has waves that can be read', () => {
    for (const wave of house.waves) for (const { way = 0, count: many } of parseWave(wave)) expect(way < house.ways.length && many > 0).toBe(true);
  });
});

describe('holding the house', () => {
  it.each(HOUSES.map((house) => [house.id, house] as const))('can be done with a bit of everything: %s', (_, house) => {
    expect(play(house).over).toBe('held');
  });

  it.each(HOUSES.map((house) => [house.id, house] as const))('cannot be done by doing nothing: %s', (_, house) => {
    expect(play(house, { buys: false }).over).toBe('kissed');
  });

  it.each(['hotel', 'nanas'])('takes more than mince pies: %s', (id) => {
    expect(play(HOUSES.find((house) => house.id === id)!, { only: ['pies'] }).over).toBe('kissed');
  });

  it('comes out the same every time', () => {
    const [one, two] = [play(HOUSES[2]!), play(HOUSES[2]!)];
    expect([one.time, one.purse, one.kisses]).toEqual([two.time, two.purse, two.kisses]);
  });

  it('meets everybody, somewhere', () => {
    const met = new Set(HOUSES.flatMap(({ waves }) => waves.flatMap((wave) => parseWave(wave).map(({ kind }) => kind))));
    for (const { brings } of [...met].map((kind) => AUNTS[kind])) if (brings) met.add(brings);
    expect([...met].sort()).toEqual([...AUNT_IDS].sort());
  });
});

describe('the reunion', () => {
  it('gets worse for ever, and always the same way', () => {
    expect(reunionWave(17)).toEqual(reunionWave(17));
    for (let number = 1; number <= 200; number++) {
      const groups = reunionWave(number);
      expect(groups.length).toBeGreaterThan(0);
      for (const { count: many, gap } of groups) expect(many > 0 && many <= 40 && gap >= 0.25).toBe(true);
    }
    expect(reunionWave(10).some(({ kind }) => kind === 'hortensia')).toBe(true);
  });

  it('ends in kisses', () => {
    const battle = play(REUNION, { buys: false });
    expect(battle.over).toBe('kissed');
    expect(battle.seenOff).toBeLessThan(battle.wave);
  });
});

describe('aunts', () => {
  it('go home happy and leave some money, or kiss you', () => {
    const battle = new Battle(corridor('mabel 1', 'mabel 1'));
    battle.letIn();
    expect(count(run(battle, 30), 'kiss')).toBe(1);
    expect(battle.kisses).toBe(1);
    for (const x of [3, 5]) battle.place('pies', x, 3);
    const before = battle.purse;
    battle.letIn();
    expect(count(run(battle, 30), 'content')).toBe(1);
    expect(battle.over).toBe('held');
    expect(battle.purse).toBe(before + AUNTS.mabel.pays);
  });

  it('have their own ideas about what counts as a fuss', () => {
    expect(felt({ kind: 'mabel' }, 10, 'food')).toBe(10);
    expect(felt({ kind: 'prudence' }, 10, 'food')).toBe(2.5);
    expect(felt({ kind: 'prudence' }, 10, 'talk')).toBe(16);
    expect(felt({ kind: 'jean' }, 7, 'food')).toBe(2);
    expect(felt({ kind: 'jean' }, 3, 'food')).toBe(1);
  });

  it('may have brought a dog', () => {
    const battle = new Battle(corridor('bunty 1'));
    battle.place('pies', 2, 3);
    battle.letIn();
    const arrived = run(battle, 40).flatMap((news) => (news.what === 'arrive' ? [news.who] : []));
    expect(arrived.map(({ kind }) => kind)).toEqual(['bunty']);
    for (let i = 0; i < 4; i++) battle.place('pies', 3 + i, 3);
    const more = new Battle(corridor('bunty 1'));
    for (let i = 0; i < 6; i++) more.place('pies', 1 + i, 3);
    more.letIn();
    const both = run(more, 40).flatMap((news) => (news.what === 'arrive' ? [news.who] : []));
    expect(both.map(({ kind }) => kind)).toEqual(['bunty', 'bitsy']);
    expect(both[1]!.gone).toBeGreaterThan(1);
  });

  it('that are Nana cannot be stopped, and do no harm', () => {
    const battle = new Battle(corridor('mabel 1', 'nana 1'));
    for (let x = 0; x < 12; x++) battle.place(THING_IDS[x % 7]!, x, 3);
    battle.letIn();
    run(battle, 0.2);
    expect(battle.quiet).toBe(false);
    expect(battle.canLetIn).toBe(false);
    run(battle, 60);
    battle.letIn();
    run(battle, 1);
    expect(battle.showBaby()).toBe(false);
    const news = run(battle, 40);
    expect(count(news, 'nana')).toBe(1);
    expect(news.at(-1)!.what).toBe('held');
    expect(battle.kisses).toBe(0);
  });

  it('can never be kept for ever', () => {
    const tricks: ((battle: Battle) => void)[] = [
      (battle) => {
        const cat = battle.place('cat', 3, 3)!;
        for (let i = 0; i < 2; i++) battle.improve(cat, 1);
        for (let i = 0; i < 2; i++) battle.improve(battle.things[1] ?? battle.place('gramophone', 4, 3)!, 0);
      },
      (battle) => {
        for (const x of [3, 4, 6, 7]) {
          const thing = battle.place(x < 6 ? 'gramophone' : 'uncle', x, 3)!;
          for (let i = 0; i < 2; i++) battle.improve(thing, x < 6 ? 1 : 0);
        }
      },
    ];
    for (const trick of tricks) {
      for (const kind of ['gertrude', 'hortensia', 'carol'] as AuntId[]) {
        const battle = new Battle({ ...corridor(`${kind} 2 1`), tough: 1000 });
        trick(battle);
        battle.letIn();
        run(battle, 300);
        expect(battle.quiet || battle.over !== null, kind).toBe(true);
      }
    }
  });
});

describe('things in the way', () => {
  it('get better every time', () => {
    const worth = ({ range, fuss, every, seats = 1, splash = 0, slow = 0, hold = 0, hurry = 0 }: Stats): number => (range * (fuss + slow * 9 + hurry * 40 + hold * 6) * seats * (1 + splash)) / every;
    for (const id of THING_IDS) {
      const one = worth(THINGS[id].stats);
      const two = worth(at(id, 2, 0).stats);
      expect(two, id).toBeGreaterThan(one);
      for (const branch of [0, 1] as const) expect(worth(at(id, 3, branch).stats), id).toBeGreaterThan(two);
      expect(costOfNext(id, 1)! < costOfNext(id, 2)!).toBe(true);
      expect(costOfNext(id, 3)).toBeNull();
    }
  });

  it('only go where there is room, for money, one to a square', () => {
    const battle = new Battle(HOUSES[0]!);
    expect(battle.place('pies', 2, 2)).toBeNull();
    expect(battle.place('pies', 6, 0)).toBeNull();
    expect(battle.place('pies', -1, 0)).toBeNull();
    expect(battle.place('cat', 0, 0)).toBeNull();
    expect(battle.place('pies', 0, 0)).not.toBeNull();
    expect(battle.place('uncle', 0, 0)).toBeNull();
    expect(battle.purse).toBe(100);
  });

  it('go back for nothing until the next knock, and for less after that', () => {
    const battle = new Battle(corridor('mabel 1', 'mabel 1'));
    battle.putAway(battle.place('pies', 0, 0)!);
    expect(battle.purse).toBe(5000);
    const pies = battle.place('pies', 0, 0)!;
    battle.letIn();
    expect(battle.worth(pies)).toBe(35);
    expect(battle.putAway(pies)).toBe(true);
    expect(battle.putAway(pies)).toBe(false);
  });

  it('seat an aunt once each, even if the chair has been out and in again', () => {
    const battle = new Battle(corridor('gertrude 1'));
    battle.place('chair', 3, 3);
    battle.letIn();
    let sat = 0;
    for (let i = 0; i < 30 / STEP; i++) {
      battle.step();
      sat += count(battle.tell(), 'sat');
      const [aunt] = battle.aunts;
      if (aunt?.seat === null && aunt.tried.length && aunt.gone < 7) {
        battle.putAway(battle.thingAt(3, 3)!);
        battle.place('chair', 3, 3);
      }
    }
    expect(sat).toBe(1);
  });

  it('work faster to music, but only the loudest', () => {
    const battle = new Battle(corridor('mabel 1'));
    const pies = battle.place('pies', 3, 3)!;
    expect(battle.hurryOf(pies)).toBe(1);
    battle.place('gramophone', 4, 3);
    battle.place('gramophone', 2, 3);
    expect(battle.hurryOf(pies)).toBe(1.25);
  });

  it('slow down the ones that can be slowed', () => {
    const reach = (kind: AuntId, uncle: boolean): number => {
      const battle = new Battle(corridor(`${kind} 1`));
      if (uncle) battle.place('uncle', 3, 3);
      battle.letIn();
      run(battle, 8);
      return battle.aunts[0]!.gone;
    };
    expect(reach('mabel', true)).toBeLessThan(reach('mabel', false) - 0.5);
    expect(reach('winifred', true)).toBeCloseTo(reach('winifred', false));
  });
});

describe('the baby', () => {
  it('stops everybody, and then needs a sleep', () => {
    const battle = new Battle(corridor('winifred 1; mabel 1'));
    expect(battle.showBaby()).toBe(false);
    battle.letIn();
    run(battle, 3);
    const where = battle.aunts.map(({ gone }) => gone);
    expect(battle.showBaby()).toBe(true);
    expect(battle.showBaby()).toBe(false);
    run(battle, BABY_HOLD - 0.2);
    expect(battle.aunts.map(({ gone }) => gone)).toEqual(where);
    run(battle, 1);
    expect(battle.aunts[0]!.gone).toBeGreaterThan(where[0]!);
    expect(battle.baby).toBeCloseTo(BABY_REST - BABY_HOLD - 0.8, 0);
  });
});

describe('waves', () => {
  it('can overlap, for a bit extra, and nothing is lost by it', () => {
    const evening = (early: boolean): Battle => {
      const battle = new Battle(corridor('dot 1', 'dot 1', 'dot 1'));
      for (let x = 1; x < 8; x++) battle.place('pies', x, 3);
      battle.letIn();
      run(battle, early ? 0.1 : 30);
      battle.letIn();
      run(battle, 30);
      expect(battle.seenOff).toBe(2);
      return battle;
    };
    expect(evening(true).purse).toBe(evening(false).purse + EARLY);
  });

  it('have to be spelt right', () => {
    expect(parseWave('mabel 6 1.2 @4 /1; dot 3 .5')).toEqual([{ kind: 'mabel', count: 6, gap: 1.2, wait: 4, way: 1 }, { kind: 'dot', count: 3, gap: 0.5, wait: 0 }]);
    for (const text of ['', 'mabel', 'uncle 3', 'toString 2', 'mabel 3 1 4']) expect(() => parseWave(text), text).toThrow();
  });
});

it('gives rosettes for a clean face', () => {
  expect([0, 1, 3, 4, FACE - 1].map(rosettes)).toEqual([3, 2, 2, 1, 1]);
});

it('plays a tune in whole bars', () => {
  const beats = TUNE.reduce((sum, [, long]) => sum + long, 0);
  expect(beats % 6).toBe(0);
});
