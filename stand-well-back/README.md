# Stand Well Back

It’s nearly midnight in Little Drenching. There are six hundred people on the quay, a brass band, and a box of fireworks,
and somebody has to light them.

## How it plays

- Tap the sky to let one off where you tapped. Pick another on the shelf, or press `1` to `9`.
- Strike up the band, and whatever you light is kept, on the next half beat of the tune. Play it again to add more. The strip
  over the shelf is the whole show: press it to start from a bar, or press a dot to take that firework out.
- Pack your own. There are 127 places in a shell, and wherever a star goes in the shell is where it goes in the sky. Thrown
  as a ball it’s spun round, and thrown flat it’s a picture.
- The crowd likes a change, a big one, and being made to wait. They’re bored by the same thing twice.
- Eight people have asked for something, and one show can please all of them. A test proves it.
- The Bugle reviews the evening. A show can be sent as a link, and watching somebody else’s leaves yours alone.
- With the keyboard, the arrow keys aim and `Space` lights.

## Where things are

| File | What’s in it |
| --- | --- |
| `src/shells.ts` | What a shell is, the ten in the box, and where every star flies |
| `src/show.ts` | The show: what bursts, where and on which half beat, and the show as a link |
| `src/crowd.ts` | How loudly they gasp |
| `src/requests.ts` | What people have asked for |
| `src/paper.ts` | The review |
| `src/sky.ts` | Draws the fireworks, with WebGL |
| `src/town.ts` | Paints the harbour, once by night and once lit up |
| `src/sound.ts` | The bangs, the crowd, and the band |
| `src/store.ts` | What’s kept in the browser |
| `src/main.ts` | The shelf, the bench and the buttons |

To add a firework to the box, put it at the end of `BOX`. Links number them in order, so nothing may be moved or taken out.
Links number your own after the box, so one more in the box changes what old links with packed shells mean: raise the
version in `toText` and keep reading the old one.
