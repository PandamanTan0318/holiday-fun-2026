# Snow on Snow on Snow

A counting game at `/snow-on-snow/`. The village of Little Shivering would like a white Christmas, just a light
dusting, and you’re on the Snow Desk with one snowflake.

## How it plays

- **Tap the sky** for a snowflake, or hold it down. Every tap is the next note of “In the Bleak Midwinter”.
- **Helpers** make snow by themselves. Each costs 15% more than the last one like it.
- **Tricks** are learnt at 10, 25 and 50 of a helper, and make three times the snow. From 100 on, every fifty more
  doubles it.
- **Letters** come when something goes under. Both answers help, in different ways, for good.
- **Wind** builds up, and then you can let it blow: four times the snow for a few seconds.
- **Matching snowflakes** drift past now and then. Find the two that are the same.
- **A thaw** melts everything and leaves carrots. Every carrot makes more snow for good, and they buy things too.
- It goes on snowing at half speed while you’re away, for up to eight hours.

There’s an end, about an hour in. Don’t read `src/ending.ts` first.

## How it works

- `src/winter.ts` is the whole game, with no screen: what’s saved, what things cost and what a second does.
- `src/helpers.ts`, `src/landmarks.ts` and `src/complaints.ts` are the lists. A landmark’s `at` is the power of ten of
  this winter’s snow that covers it, and its `metres` are only for the picture.
- `src/scene.ts` draws the view. Everything’s at its real height, and the camera fits the snow to the screen.
  `src/sights.ts` has the landmarks, `src/crew.ts` the helpers and `src/flake.ts` the snowflakes.
- `src/sound.ts` makes the bells and the wind. `src/store.ts` saves, and mends whatever it finds.
- With two windows open, the one used last saves and the other follows.

`tests/snow-on-snow/clerk.ts` is a robot that plays a whole game. If you change a cost, it says how long the game has
become. Browser tests are in `e2e/`.

The lettering is Rowdies and the words are Rubik, both under the Open Font License (`fonts/`).
