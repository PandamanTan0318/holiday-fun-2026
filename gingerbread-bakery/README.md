# Gingerbread Bakery

A shop counter with a queue. Each customer wants one cookie: a shape, an icing
colour, a cover (a few dabs or frosted all over), and a sprinkle count. Pick a
cookie from the tray, pipe icing on it and scatter sprinkles, then serve it
before the customer loses patience.

- Drag on the cookie to pipe icing. Pick a colour first.
- Sprinkles: press the Sprinkles button, then click the cookie to shake the jar.
- Keyboard: click the board, then move with the arrow keys (Shift for finer steps),
  Space to pipe or shake, and S to switch to sprinkles.
- A cookie of the wrong shape earns nothing. Otherwise each part that matches
  earns two coins, and a quick serve earns up to two more.
- A shift is six customers. The best shift is saved on this browser.

Code: `src/shapes.ts` (the cookie outlines), `src/orders.ts` (orders and
judging, unit tested in `tests/gingerbread-bakery/`), `src/main.ts` (the counter).
The globe on the home page is `home/src/gingerbread-bakery.ts`.
