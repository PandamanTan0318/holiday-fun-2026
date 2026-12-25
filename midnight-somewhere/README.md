# It’s Always Midnight Somewhere

A route-planning game at `/midnight-somewhere/`. The New Year’s a baby, and it has to be there when the clock strikes. You’re the stork.

## How it plays

Midnight takes 26 hours to get round the world, from Kiritimati to Baker Island. Pick a party you can reach before its midnight,
from the departures board or the globe, and fly. You leave ten minutes after the stroke, and midnight has moved on.

- **Cheers** are the score. Quiet parties give 1, lively ones 3 and loud ones 5.
- **The baby** gets fussed by noise, up to five. Quiet places settle it, and so does every whole hour between two midnights. Past
  five it bawls through the party, and nobody cheers.
- **Errands** are presents to pick up in one place and drop off in another, for 6 cheers.
- **Storms** take twice as long to cross, and warm winds half.

Each baby is a year, with its own weather, errands and twist, the same for everybody. Handing in the report opens the next one. You
can always go back a stop. Every midnight you’ve ever seen is a stamp in the passport.

Drag or use the arrow keys to turn the globe. Pinch, scroll, or use plus and minus to get closer.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/places.ts` | The 83 places, in order of midnight, and what goes on there |
| `src/night.ts` | The rules: flight times, the baby, presents, and what each year is like |
| `src/best.ts` | Finds the best night there is, exactly, in about 30 ms |
| `src/globe.ts` | The globe: the ball in WebGL, and everything on it in a 2D canvas. With no WebGL, the land is dots |
| `src/land.ts` | The coastlines, from [Natural Earth](https://www.naturalearthdata.com) (public domain), by way of `world-atlas` |
| `src/postcards.ts` | A picture for every place, as SVG |
| `src/stork.ts`, `src/sound.ts` | The stork, and the sound. Each midnight plays the next line of Auld Lang Syne |
| `src/store.ts` | What’s kept: `midnight-somewhere:passport`, `:flight` and `:sound` |

`best.ts` relies on `PLACES` being in order of midnight. A test checks that, and checks every midnight against the browser’s own time
zones. If a country changes its clocks, that test fails: change `ahead` and move the place. Changing the rules, the places or the
presents changes what old nights come to, and a saved night that can’t be flown any more is forgotten.

The fonts are Yellowtail (Apache 2.0) and Barlow and Barlow Condensed (OFL).
