import { describe, expect, it } from 'vitest';
import { Battle } from '../../aunts-go-marching/src/battle';
import { HOUSES } from '../../aunts-go-marching/src/houses';
import { EMPTY, isOpen, join, readLull, readPlans } from '../../aunts-go-marching/src/store';

describe('the plans', () => {
  it('come back without what makes no sense', () => {
    expect(readPlans('{"held":{"hall":3,"lounge":9,"igloo":1},"met":["dot","dot","bob",4,"mabel"],"reunion":7}')).toEqual({ held: { hall: 3 }, met: ['mabel', 'dot'], reunion: 7 });
    for (const text of [null, '', 'null', '7', '[]', '{"held":4,"met":{},"reunion":"lots"}']) expect(readPlans(text)).toEqual(EMPTY);
  });

  it('keep the best of two tabs', () => {
    expect(join({ held: { hall: 1, lounge: 3 }, met: ['dot'], reunion: 2 }, { held: { hall: 2 }, met: ['mabel'], reunion: 5 })).toEqual({ held: { hall: 2, lounge: 3 }, met: ['mabel', 'dot'], reunion: 5 });
  });

  it('open one house after another, and the reunion last', () => {
    const plans = { ...EMPTY, held: { hall: 1 } };
    expect(['hall', 'lounge', 'church', 'reunion', 'toString', ''].map((id) => isOpen(plans, id))).toEqual([true, true, false, false, false, false]);
    expect(isOpen({ ...EMPTY, held: Object.fromEntries(HOUSES.map(({ id }) => [id, 1])) }, 'reunion')).toBe(true);
  });
});

describe('an evening', () => {
  const evening = (): Battle => {
    const battle = new Battle(HOUSES[0]!);
    battle.place('pies', 3, 1);
    battle.place('pies', 5, 3);
    battle.letIn();
    while (!battle.quiet) battle.step();
    battle.place('pies', 0, 0);
    return battle;
  };

  it('comes back as it was', () => {
    const lull = evening().lull();
    const back = readLull(JSON.stringify(lull))!;
    expect(back).toEqual(lull);
    expect(Battle.resume(HOUSES[0]!, back).lull()).toEqual(lull);
  });

  it('is not saved with somebody in the house', () => {
    const battle = evening();
    battle.letIn();
    expect(battle.lull()).toBeNull();
  });

  it('is left alone if it is damaged', () => {
    const lull = evening().lull()!;
    const thing = lull.things[0]!;
    const bad: unknown[] = [null, 3, [], { ...lull, house: 'igloo' }, { ...lull, wave: 0 }, { ...lull, wave: 6 }, { ...lull, purse: -1 }, { ...lull, kisses: 10 }, { ...lull, baby: 'soon' }, { ...lull, things: {} }];
    for (const change of [{ kind: 'toString' }, { kind: 'cat' }, { x: 2, y: 2 }, { x: 6, y: 0 }, { x: 99 }, { level: 4 }, { branch: 2 }, { spent: null }, { fresh: 1 }]) bad.push({ ...lull, things: [{ ...thing, ...change }] });
    bad.push({ ...lull, things: [thing, thing] });
    for (const one of bad) expect(readLull(JSON.stringify(one)), JSON.stringify(one)).toBeNull();
    for (const text of [null, '', '{']) expect(readLull(text)).toBeNull();
  });
});
