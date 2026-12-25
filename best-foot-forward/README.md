# Best Foot Forward

In Scotland it’s lucky if the first foot over your doorstep in the New Year belongs to a tall, dark stranger with a lump of
coal. You’re the stranger, you’ve got nine doors to get to, and you’re mostly leg.

## How it plays

- Press anywhere and drag: that’s the back foot. Let go to put it down. Press a foot to move that one instead. With the
  keyboard, hold the right arrow, and the up arrow for more height, and let go.
- Standing on one leg is tiring, and the ring under the boot shows how much is left. Both feet down gets it back.
- Ice slides feet apart, cats object, sheep don’t look, and the wind’s best met with both feet down.
- Coal, shortbread, salt and ginger wine are on the tray. What gets there decides what sort of year they have.
- Three marks for each door: nothing dropped, before the bells stop, and in few steps. Falling over means getting up at the
  last lamp. Three falls, and the next door’s open anyway.
- The long way home goes on until you fall. It’s different every day, and the same for everybody.
- Every step plays the next note of Auld Lang Syne.

## Where things are

| File | What’s in it |
| --- | --- |
| `src/walk.ts` | How somebody walks, leans, slips and falls, 120 times a second |
| `src/street.ts` | Lays a street a piece at a time, and knows what’s under a boot |
| `src/houses.ts` | The nine streets, who’s in, what they say, and the long way home |
| `src/draw.ts` | Draws everything |
| `src/sound.ts` | Boots, bells, livestock and an accordion |
| `src/store.ts` | What’s kept in the browser |
| `src/main.ts` | The hands, the clock and the cards |

`tests/best-foot-forward/walker.ts` is a robot that walks. The tests send it to every door, so a change to a street or to the
walking that can’t be managed shows up there. `bells` and `steps` in `houses.ts` are a bit more than it needs.
