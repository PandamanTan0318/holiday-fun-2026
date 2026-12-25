import { PEOPLE, type Goal } from './lots';
import type { Bidder, Lot, News } from './room';

const pick = <T>(all: readonly T[], n: number): T => all[n % all.length]!;
export const shekels = (many: number): string => `${many} ${many === 1 ? 'shekel' : 'shekels'}`;
export const nameOf = (who: Bidder): string => (who === 'you' ? 'You' : PEOPLE[who].name);

/** As they’re known to their friends. */
export const shortOf = (who: Bidder): string => nameOf(who).replace(/,.*/, '');

/** What Gabriel, or anybody else, says about it. */
export function told(news: News, n: number, goal: Goal): string {
  switch (news.kind) {
    case 'lot':
      return news.lot ? `“${news.lot.name}. ${news.lot.about}”` : `“And the last lot. ${goal.name}. ${goal.about}”`;
    case 'bid':
      return news.who === 'you' ? pick([`“${news.price}, the crown.”`, `“${news.price}, at the front.”`, `“${news.price}, the wise gentlemen.”`], n) : pick([`“${news.price}, ${PEOPLE[news.who].name}.”`, `“${news.price}. Thank you, ${PEOPLE[news.who].name}.”`], n);
    case 'tell':
      return PEOPLE[news.who].tells;
    case 'fidget':
      return PEOPLE[news.who].fidgets;
    case 'out':
      return pick([`${shortOf(news.who)} shakes no.`, `${shortOf(news.who)}’s out.`, `That’s enough for ${shortOf(news.who)}.`], n);
    case 'away':
      return `“Would the owner of the cart behind the camel please move it.” Off goes ${PEOPLE[news.who].name}.`;
    case 'call':
      return news.times === 1 ? '“Going.”' : '“Going.” Again.';
    case 'sold':
      return news.who ? `“Gold!” He means sold. ${nameOf(news.who)}, for ${news.price}.` : '“No? Nobody? Put it back in the van.”';
  }
}
/** How it turned out, once it’s known what it was worth. */
export function reckoned(who: Bidder | null, price: number, lot: Lot): string {
  const up = lot.worth - price;
  if (who === 'you') {
    const door = `The man at the back door gives you ${lot.worth} for it.`;
    return up > 0 ? `${door} That’s ${up} up.` : up < 0 ? `${door} That’s ${-up} down, and you had to carry it.` : `${door} All that, for nothing.`;
  }
  if (!who) return `It was worth ${lot.worth}, too.`;
  return up > 2 ? `It was worth ${lot.worth}. ${shortOf(who)}’s very pleased.` : up < -2 ? `It was worth ${lot.worth}. Nobody’s going to say anything.` : `It was worth ${lot.worth}, near enough.`;
}
/** When somebody else gets what you came for. */
export function gone(telephone: boolean, n: number): string[] {
  const quiet = telephone ? 'It’s gone. You could hear a pin drop, and then you could hear Mr Grype’s telephone.' : 'It’s gone. You could hear a pin drop. Gabriel drops one, to check.';
  return [pick([quiet, 'You all look at the purse. Then you all look at Balthazar.'], n), 'You’ll have to have another go. The star’s not going anywhere. That’s sort of the point of it.'];
}
