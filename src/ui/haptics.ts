import type { GameEvent } from '../core';

/** Vibration for an event, in milliseconds. 0 means none. */
export function buzzFor(event: GameEvent): number {
  switch (event.type) {
    case 'burst':
      return Math.round(12 + event.snow * 0.5);
    case 'crush':
      return 25;
    case 'crash':
      return 120;
    default:
      return 0;
  }
}

/** Buzz a phone that can. Desktop browsers and iPhones ignore it. */
export function buzz(event: GameEvent): void {
  const length = buzzFor(event);
  if (length > 0 && typeof navigator.vibrate === 'function') navigator.vibrate(length);
}
