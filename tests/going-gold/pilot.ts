import { Room, type Rival } from '../../going-gold/src/room';
import { PEOPLE, type Sale } from '../../going-gold/src/lots';

/** Somebody bidding, one of three ways: only on what they came for, carefully, or carefully while running everybody else up. */
export function attend(sale: Sale, random: () => number, how: 'only' | 'careful' | 'canny'): Room {
  const room = new Room(sale, random);
  let caspar = sale.kings > 0;
  while (!room.over) {
    room.open();
    const { lot } = room;
    let think = 0;
    let nudged = false;
    let most = 0;
    let follow: Rival | null = null;
    if (!lot) most = Infinity;
    else if (how !== 'only') {
      // Somebody who knows, and won't pay all of it, is worth following. Somebody who overpays isn't.
      const expert = room.rivals.find(({ id }) => PEOPLE[id].knows.includes(lot.kind) && PEOPLE[id].nerve < 0.95);
      const fool = room.rivals.some(({ id }) => PEOPLE[id].knows.includes(lot.kind) && PEOPLE[id].nerve > 0.95);
      most = expert ? lot.high * 1.4 : (lot.low + lot.high) * (fool ? 0.25 : 0.36);
      follow = expert && !fool ? expert : null;
      if (caspar && lot.high >= 18) [caspar, most, follow] = [false, lot.worth - 1, null];
    }
    for (let t = 0; room.selling && t < 6000; t++) {
      room.advance(0.1);
      think += 0.1;
      if (think < 1.2 || !room.canBid) continue;
      think = 0;
      if (follow && (follow.out || follow.id !== room.holder && room.price > lot!.low)) {
        // They've stopped, so one more than them and that's plenty.
        if (room.asking > most || room.price > lot!.high * 1.4 || nudged) continue;
        nudged = true;
      }
      // Up to half the price again, if somebody’s still keen and nobody’s showing.
      const keen = how === 'canny' && lot && room.asking < lot.low + (lot.high - lot.low) * 0.55 && room.rivals.some((rival) => rival.id === room.holder && !rival.telling);
      if (room.asking <= most || keen) room.bid();
    }
  }
  return room;
}
