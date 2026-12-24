import { CARDS, face, type Held, type Spirit } from '../../more-of-gravy/src/cards';
import type { Haunt } from '../../more-of-gravy/src/haunt';
import { buy, canBuy, canPractise, choose, haunting, knock, leave, practise, startNight, stopAt, thank, throwOut, walkOn, type Night } from '../../more-of-gravy/src/night';
import { STRANGERS } from '../../more-of-gravy/src/strangers';

/** How good a moment looks, to somebody who plays sensibly without thinking far ahead. */
function worth({ visit, night, coming, ...rest }: Haunt, haunt: Haunt): number {
  void rest;
  if (visit.over === 'thawed') return 10_000 + night.candle * 10;
  if (visit.over === 'out') return -10_000;
  const blow = haunt.huff(coming) * (coming.times ?? 1);
  const hurt = Math.max(0, blow - visit.shelter);
  const h = visit.hauntings;
  const stays = (h.links ?? 0) * 3 + (h.fiddler ?? 0) * 3 + (h.road ?? 0) * 9 + (h.robe ?? 0) * 3 + (h.open ?? 0) * 12 + (h.carols ?? 0) * 4 + (h.hood ?? 0) * 5 + (h.dark ?? 0) * 14;
  const left = Math.min(1, visit.frost / 45);
  const near = Math.max(0, visit.fright - visit.nerve + 3) * 0.4;
  return (
    -visit.frost * 1.05 - hurt * 1.35 - (hurt >= night.candle ? 500 : 0) + Math.min(visit.shelter, blow) * 0.01 + night.candle * 1.35 +
    Math.min(visit.fright, visit.nerve - 1) * 1.5 - near - visit.doubt + visit.homesick * 2.6 * left + Math.min(visit.drowsy, 3) * 2.5 + stays * left +
    visit.hand.length * 0.25 + visit.wisps * 0.2 + visit.next.wisps * 3 + visit.next.draw * 1.5 - visit.hand.filter(({ id }) => CARDS[id].suit === 'nuisance').length * 1.5
  );
}

/** Play the rest of a visit. */
export function playVisit(haunt: Haunt): void {
  for (let plays = 0; !haunt.visit.over; plays++) {
    if (plays > 3000) throw new Error(`${haunt.visit.who} went on for ever`);
    let best: Held | null = null;
    let most = worth(haunt, haunt);
    for (const card of haunt.visit.hand) {
      if (!haunt.canPlay(card)) continue;
      const copy = haunt.copy();
      const turn = copy.visit.turn;
      copy.play(card.key);
      const value = worth(copy, copy) - (copy.visit.turn !== turn ? 6 : 0);
      if (value > most) [best, most] = [card, value];
    }
    if (best) haunt.play(best.key);
    else haunt.endTurn();
    if (haunt.visit.turn > 60) return;
  }
}

/** Play a night to its end. */
export function playNight(spirit: Spirit, cold: number, seed: number, watch?: (night: Night) => void): Night {
  const night = startNight(spirit, cold, seed);
  for (let steps = 0; night.stage.at !== 'morning' && night.stage.at !== 'dark'; steps++) {
    if (steps > 200) throw new Error('The night never ended');
    watch?.(night);
    const { stage } = night;
    switch (stage.at) {
      case 'doors':
        knock(night, stage.doors[0]!);
        break;
      case 'visit': {
        playVisit(haunting(night)!);
        if (!night.visit!.over) night.visit!.over = 'out';
        leave(night);
        break;
      }
      case 'thanks': {
        const value = stage.cards.map(({ id, better }) => CARDS[id].rare + (better ? 1 : 0) + (CARDS[id].suit === spirit ? 0.5 : 0));
        thank(night, night.deck.length > 20 ? null : value.indexOf(Math.max(...value)));
        break;
      }
      case 'road':
        if (night.candle < night.candleMax * 0.7) stopAt(night, 'lamp');
        else stopAt(night, stage.stops[1]!);
        break;
      case 'tinker': {
        const card = [...night.deck].filter(canPractise).sort((a, b) => CARDS[b.id].rare - CARDS[a.id].rare)[0];
        if (!card || !practise(night, card.key)) walkOn(night);
        break;
      }
      case 'barrow':
        throwOut(night, (night.deck.find((card) => face(card).suit === 'nuisance') ?? night.deck.find(({ id }) => id === 'hands') ?? night.deck[0]!).key);
        break;
      case 'shop':
        if (!canBuy(night) || !buy(night, stage.toys[0]!)) walkOn(night);
        break;
      case 'stranger':
        if (!choose(night, (STRANGERS[stage.id].name.length + seed) % 2)) if (!choose(night, 0)) choose(night, 1);
        break;
      case 'told':
        walkOn(night);
        break;
    }
  }
  return night;
}
