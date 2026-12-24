# Gingerbread Bakery

A shop counter with a queue. Each customer wants one cookie: a shape, an icing
colour, a cover (a few dabs or frosted all over), a sprinkle count and, from the
fourth day, so many chocolate buttons or silver balls. The ticket shows what they
have in mind, and ticks off what is right as you go. Serve it before the customer
loses patience, which they only start to do once you have touched something.

- Drag on the cookie to pipe icing. Pick a colour first.
- Jars: press one, then click the cookie. Sprinkles can be shaken along by dragging.
- Undo takes back the last thing, a change of cutter included.
- Keyboard: click the board, then move with the arrow keys (Shift for finer steps),
  Space to pipe or shake, S for the next jar, Z to undo, M for the sound.
- A cookie of the wrong shape earns nothing. Otherwise each part that matches
  earns two coins, and a quick serve earns up to two more.
- A shift is six customers, and earns up to three stars. One star opens the next
  day. Twelve days bring four more cutters, two icings and two toppings, and after
  those the shop stays open for as long as you like.
- The best shift and the stars of each day are saved on this browser.

| File | What it does |
| ---- | ------------ |
| `src/shapes.ts` | The cookie outlines |
| `src/orders.ts` | Orders and judging |
| `src/days.ts` | What comes in on which day, the queue, and stars |
| `src/cookie.ts` | Draws a cookie. A cookie is its shape and a list of marks, which is how Undo works |
| `src/people.ts`, `src/shop.ts` | The customers and the shop |
| `src/audio.ts` | Sounds, all synthesised |
| `src/main.ts` | The counter |

`orders.ts` and `days.ts` are tested in `tests/gingerbread-bakery/`.
The globe on the home page is `home/src/gingerbread-bakery.ts`.
