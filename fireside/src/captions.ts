import type { Find } from './finds';

/** What the page says when something is clicked. Each click moves on to the next line. */
export const CAPTIONS: Record<Find | 'portrait' | 'boots' | 'stocking', readonly string[]> = {
  pudding: [
    'Pudding is a rescue dog. Today Pudding rescued the rug.',
    'The tail is awake. The rest of Pudding will follow.',
    'Pudding has decided that you are staying.',
  ],
  nutmeg: [
    'Nutmeg would like it known that this was Nutmeg\u2019s idea.',
    'A slow blink. That is the highest praise there is.',
    'The purring comes free with the fire.',
  ],
  soot: [
    'Soot keeps better time than the clock.',
    'Soot knocked nothing off the mantel today. The day is not over.',
    'Eight stockings\u2019 worth of cat on half a shelf.',
  ],
  fig: [
    'Fig rolls over. It takes a while, there is a lot of Fig.',
    'The jumper was knitted for a much shorter dog.',
    'Belly rubs are served at both ends.',
  ],
  treats: ['One for Pudding.', 'One for Nutmeg, who caught it on purpose.', 'One for Fig, who has been good since lunch.', 'One for Soot, by air mail.'],
  fire: ['Another log on.', 'Up go the sparks.', 'That should last until morning.'],
  yarn: ['Off it rolls.', 'This was going to be a scarf.', 'Nutmeg has opinions about yarn.'],
  cookies: ['That one was looking at you anyway.', 'Two is a balanced number of cookies.', 'And the last one, so that it isn\u2019t lonely.'],
  kitten: ['There is a kitten in the stocking. This is Button.', 'Button is not a present. Button lives here.', 'Button was asleep in the toe.'],
  clock: ['The mouse in the clock counts along.', 'The mouse in the clock is also up late.'],
  window: ['Was that a panda?', 'Somebody is still out there rolling downhill.', 'It looks cold out. It is very warm in here.'],
  tree: ['The tree changes its mind.', 'The tree tries on something else.'],
  portrait: [
    'The painting seems to be waiting for the garland to light up.',
    'You could swear that it blinked.',
    'Every small surprise in this room lights a bulb.',
  ],
  boots: ['Wrong chimney! Sorry! Carry on!'],
  stocking: ['A biscuit, for later.', 'A tin fish. Nutmeg asked for a real one.', 'A tennis ball, slightly used.'],
};

export const FINALE = 'All lit! Somebody climbs down from the painting to join the nap.';
export const AGAIN = 'Back to work, panda. The bulbs go out, ready to be found again.';
