import { describe, expect, it } from 'vitest';
import { act, backwards, broken, callOut, comesOut, FINE, FULL, INKS, latched, locked, trouble, WRONGS, type Act, type Machine } from '../../mid-printer/src/machine';
import { helpline, JOBS, LAST, MANUAL, noteB, noteC, screen } from '../../mid-printer/src/words';

const does = (start: Machine, ...acts: readonly Act[]): Machine => acts.reduce((it, each) => act(it, each).it, start);
/** Does what the helpline says, reading it the way a person would. */
function obey(it: Machine): Act {
  const said = helpline(it).toLowerCase();
  if (/keep pulling until/.test(said) && it.open !== 'c') return { do: 'door', which: 'c' };
  if (/keep pulling until/.test(said)) return { do: 'tinsel' };
  if (/shut the door/.test(said)) return { do: 'door', which: it.open! };
  if (/switch it off first|the switch is on/.test(said)) return { do: 'power' };
  const door = /open door ([abc])/.exec(said)?.[1] ?? (/open the paper tray/.test(said) ? 'tray' : null);
  if (door) return { do: 'door', which: (it.open ?? door) as 'a' };
  if (/put some a4/.test(said)) return { do: 'load', paper: 'a4' };
  if (/slider/.test(said)) return { do: 'guide' };
  if (/three latches go/.test(said)) return { do: 'latch', at: it.latches.findIndex((up, i) => up !== latched(it.serial)[i]) };
  if (/gone hard/.test(said)) return { do: 'slot', at: it.slots.findIndex((ink) => ink && it.lumps[ink]) };
  if (/still lumpy/.test(said)) return { do: 'ink', ink: it.out.find((ink) => it.lumps[ink])! };
  if (/put the inks back/.test(said)) {
    const at = it.slots.indexOf(null);
    return it.out.at(-1) === INKS[at] || !it.out.includes(INKS[at]!) ? { do: 'slot', at } : { do: 'ink', ink: INKS[at]! };
  }
  if (/wrong slot/.test(said)) return { do: 'slot', at: it.slots.findIndex((ink, i) => ink && ink !== INKS[i]) };
  if (/turn the knob/.test(said)) return it.jam[0]!.turns ? { do: 'knob', way: it.jam[0]!.way } : { do: 'sheet' };
  if (/take everything out/.test(said)) return it.open ? { do: 'door', which: it.open } : { do: 'heaven' };
  return { do: 'go' };
}
/** The two that need the menu. */
function menus(it: Machine): Machine | null {
  const said = helpline(it);
  if (/darkness/.test(said)) return does(it, { do: 'menu' }, ...(it.menu ? [{ do: 'menu' } as const] : []), { do: 'ok' }, { do: 'up' }, { do: 'up' }, { do: 'up' }, { do: 'ok' }, { do: 'menu' });
  if (!/department code/.test(said)) return null;
  const code = backwards(/\d{4}/.exec(noteC(it))![0]);
  return does(it, { do: 'menu' }, { do: 'down' }, { do: 'down' }, { do: 'ok' }, ...[...code].flatMap((digit): Act[] => [...Array.from({ length: Number(digit) }, () => ({ do: 'up' }) as const), { do: 'ok' }]), { do: 'menu' });
}
function mend(start: Machine): number {
  let it = start;
  for (let i = 0; i < 200; i += 1) {
    const through = menus(it);
    if (through) {
      it = through;
      continue;
    }
    const did = act(it, obey(it));
    if (did.print === 'good') return i;
    ({ it } = did);
  }
  return -1;
}

describe('the printer', () => {
  it('prints when there’s nothing the matter', () => {
    expect(trouble(FINE)).toBeNull();
    expect(act(FINE, { do: 'go' }).print).toBe('good');
  });
  it('has something wrong with it for every job, and says so in its own words', () => {
    const said = JOBS.map(({ machine }) => screen(does(machine, { do: 'go' })));
    expect(said).toEqual(['TRAY EMPTY', 'FROSTY WIND MADE MOAN', 'EARTH STOOD HARD AS IRON', 'WATER LIKE A STONE', 'READY', 'ANGELS AND ARCHANGELS MAY HAVE GATHERED THERE', 'WHAT CAN I GIVE HIM POOR AS I AM. ENTER CODE', 'LOAD LETTER']);
    expect(act(JOBS[4]!.machine, { do: 'go' }).print).toBe('blank');
  });
  it('won’t let go of the tinsel while the fan’s on', () => {
    const it_ = does(JOBS[1]!.machine, { do: 'door', which: 'c' }, { do: 'tinsel' });
    expect(it_.tinsel).toBe(5);
    expect(does({ ...it_, on: false }, { do: 'tinsel' }).tinsel).toBe(4);
  });
  it('takes a jammed sheet back in if it’s turned the wrong way', () => {
    const jam = [{ way: 'left', turns: 1 }] as const;
    expect(does({ ...FINE, jam }, { do: 'knob', way: 'right' }).jam[0]!.turns).toBe(2);
    expect(does({ ...FINE, jam }, { do: 'sheet' }).jam).toHaveLength(1);
    expect(does({ ...FINE, jam }, { do: 'knob', way: 'left' }, { do: 'sheet' }).jam).toHaveLength(0);
  });
  it('prints in the wrong colours if the inks are the wrong way round', () => {
    const swapped = does(FINE, { do: 'slot', at: 0 }, { do: 'slot', at: 1 }, { do: 'slot', at: 0 }, { do: 'slot', at: 1 });
    expect(swapped.slots).toEqual(['holly', 'soot', 'star', 'berry']);
    expect(comesOut(swapped)).toBe('colours');
  });
  it('knows the difference between Letter and a letter', () => {
    const waiting = JOBS[LAST]!.machine;
    const american = does(waiting, { do: 'load', paper: 'letter' }, { do: 'guide' }, { do: 'go' });
    expect(screen(american)).toBe('LOAD LETTER. NOT THAT KIND');
    expect(act(does(waiting, { do: 'load', paper: 'mine' }), { do: 'go' }).print).toBe('good');
  });
  it('gets quieter and louder', () => {
    const loud = does(FINE, { do: 'menu' }, { do: 'down' }, { do: 'ok' }, { do: 'menu' });
    expect(screen(loud)).toBe('READY!!');
  });
  it('has never had a letter, if you go and look', () => {
    const about = does(FINE, { do: 'menu' }, { do: 'up' }, { do: 'up' }, { do: 'ok' }, { do: 'down' }, { do: 'down' });
    expect(screen(about)).toContain('LETTERS RECEIVED 0');
  });
});

describe('the manual', () => {
  it('has the latches right', () => {
    const table = MANUAL.find(({ picture }) => picture === 'latches')!.table!;
    for (let serial = 0; serial < 10; serial += 1) {
      const row = table.find(([range]) => {
        const [from, to] = range.split(' to ').map(Number);
        return serial >= from! && serial <= to!;
      })!;
      expect(row[1]).toBe(latched(serial).map((up) => (up ? 'up' : 'down')).join(', '));
    }
  });
  it('gives enough away about the inks to know what order they go in', () => {
    const all = INKS.flatMap((a) => INKS.flatMap((b) => INKS.flatMap((c) => INKS.map((d) => [a, b, c, d])))).filter((each) => new Set(each).size === 4);
    const right = all.filter((each) => each[0] === 'soot' && Math.abs(each.indexOf('holly') - each.indexOf('berry')) > 1 && each.indexOf('star') < each.indexOf('berry'));
    expect(right).toEqual([[...INKS]]);
  });
});

describe('the helpline', () => {
  it('can talk anybody through Christmas Eve', () => {
    JOBS.slice(0, LAST).forEach(({ machine }) => expect(mend(machine)).toBeGreaterThan(-1));
  });
  it('can talk anybody through anybody’s', () => {
    for (let seed = 1; seed <= 300; seed += 1) expect({ seed, mended: mend(callOut(seed, seed % 14)) > -1 }).toEqual({ seed, mended: true });
  });
});

describe('call-outs', () => {
  it.each(WRONGS)('%s is always something', (wrong) => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const it_ = broken(seed, [wrong]);
      expect(trouble(it_) !== null || comesOut(it_) !== 'good').toBe(true);
      expect(locked(it_)).toBe(wrong === 'drum');
      expect(it_.heaven >= FULL).toBe(wrong === 'heaven');
    }
  });
  it('leaves a note about the code', () => {
    const it_ = broken(4, ['code']);
    expect(noteC(it_)).toContain(backwards(it_.code!));
    expect(noteB(it_)).toContain('BACKWARDS');
    expect(noteC(FINE)).not.toMatch(/\d/);
  });
});
