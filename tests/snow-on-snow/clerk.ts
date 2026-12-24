import { KNACKS, PERKS, TEACH_AT, HELPERS } from '../../snow-on-snow/src/helpers';
import { answer, atGlass, blow, costOf, gain, hire, known, learn, lessons, match, pairWait, pass, perSecond, perTap, plant, rateOf, steady, tap, thaw, waiting, type Winter } from '../../snow-on-snow/src/winter';

export interface Habits {
  /** Taps a second. */
  taps: number;
  /** Whether matching snowflakes get noticed. */
  pairs: boolean;
  thaws: boolean;
}
/** Plays a whole game the way somebody sensible might, and says when things happened. */
export function play(winter: Winter, habits: Habits, limit = 6 * 3600): { time: number; diary: string[]; reached: number[]; idle: number } {
  const diary: string[] = [];
  const reached: number[] = [];
  let luck = 0.37;
  const random = () => (luck = (luck * 997.13 + 0.1234) % 1);
  let pair = pairWait(winter, random());
  let stuck = 0;
  let idle = 0;
  let since = 0;
  const step = 0.5;
  while (winter.time < limit && !atGlass(winter)) {
    pass(winter, step);
    for (let i = 0; i < habits.taps * step; i++) tap(winter);
    if (habits.pairs && (pair -= step) <= 0) {
      match(winter, random());
      pair = pairWait(winter, random());
    }
    blow(winter);
    for (const complaint of waiting(winter)) answer(winter, complaint.id, random() < 0.5 ? 0 : 1);
    for (const perk of PERKS) plant(winter, perk.id);
    while (reached.length < winter.highest) {
      reached.push(winter.time);
      stuck = 0;
    }
    stuck += step;
    // Buys whatever pays for itself soonest, saving up for it when that’s not long.
    let bought = true;
    while (bought) {
      bought = false;
      const income = steady(winter) + habits.taps * perTap(winter) + 0.01;
      const wishes: { cost: number; worth: number; get: () => boolean }[] = [];
      HELPERS.forEach((_, kind) => {
        if (known(winter, kind)) wishes.push({ cost: costOf(winter, kind), worth: rateOf(winter, kind), get: () => hire(winter, kind) });
      });
      for (const lesson of lessons(winter)) {
        const kind = HELPERS.findIndex((helper) => TEACH_AT.some((_, n) => `${helper.id}${n}` === lesson.id));
        const worth = kind >= 0 ? rateOf(winter, kind) * winter.owned[kind]! : (KNACKS.find((knack) => knack.id === lesson.id)!.double ? perTap(winter) : steady(winter) * 0.02) * habits.taps;
        wishes.push({ cost: lesson.cost, worth, get: () => learn(winter, lesson.id) });
      }
      const wait = (wish: { cost: number; worth: number }) => Math.max(0, wish.cost - winter.flakes) / income + wish.cost / (wish.worth + 1e-9);
      wishes.sort((a, b) => wait(a) - wait(b));
      if (wishes[0]!.cost <= winter.flakes) {
        bought = wishes[0]!.get();
        idle = Math.max(idle, since);
        since = 0;
      }
    }
    since += step;
    if (habits.thaws && stuck > 100 && gain(winter) >= Math.max(5, winter.carrots * 0.5)) {
      diary.push(`${(winter.time / 60).toFixed(1)}m thaw ${winter.number}: 10^${Math.log10(winter.total).toFixed(1)}, ${perSecond(winter).toExponential(1)}/s, +${gain(winter)} carrots to ${winter.carrots}, owned ${winter.owned.join()}`);
      thaw(winter);
      stuck = 0;
    }
  }
  return { time: winter.time, diary, reached, idle };
}
